/** Direction-safe routing for arbitrary coordinates and ordered waypoints. */
import { TrailGraph } from '../graph/TrailGraph';
import { RouteResult, RouteStatus, RoutingAlgorithm, LatLngPoint, SnapResult, TrailNode, TrailSegment } from '../../types/trail';
import { findRouteAStar } from './astar';
import { findRouteDijkstra } from './dijkstra';
import { snapPointToTrailGraph, slicePolylineBetween, DEFAULT_MAX_SNAP_METERS } from '../gis/trailSnapping';

export interface PlanRouteParams {
  startNodeId: string;
  destinationNodeId: string;
  algorithm: RoutingAlgorithm;
  graph: TrailGraph;
  walkingSpeedKmH?: number;
}

export function planShortestRoute(params: PlanRouteParams): RouteResult {
  const { startNodeId, destinationNodeId, algorithm, graph, walkingSpeedKmH = 4 } = params;
  return algorithm === 'A*'
    ? findRouteAStar(startNodeId, destinationNodeId, graph, { walkingSpeedKmH })
    : findRouteDijkstra(startNodeId, destinationNodeId, graph, { walkingSpeedKmH });
}

export interface SnapAccessPolicy {
  maxDistanceMeters: number;
  strictTrailOnly: true;
}

export const DEFAULT_SNAP_POLICY: SnapAccessPolicy = {
  maxDistanceMeters: DEFAULT_MAX_SNAP_METERS,
  strictTrailOnly: true,
};

export interface PlanRouteFromCoordinatesParams {
  sourcePoint: LatLngPoint;
  destinationPoint: LatLngPoint;
  algorithm: RoutingAlgorithm;
  graph: TrailGraph;
  walkingSpeedKmH?: number;
  maxSnapDistanceMeters?: number;
}

export interface PlanRouteThroughCoordinatesParams extends PlanRouteFromCoordinatesParams {
  waypoints?: LatLngPoint[];
}

const validCoordinate = (point: LatLngPoint) =>
  Number.isFinite(point.latitude) && Number.isFinite(point.longitude) &&
  Math.abs(point.latitude) <= 90 && Math.abs(point.longitude) <= 180;

function failedRoute(
  status: RouteStatus,
  message: string,
  algorithm: RoutingAlgorithm,
  walkingSpeedKmH: number,
  snaps: SnapResult[] = []
): RouteResult {
  return {
    success: false, status, message, algorithm,
    pathNodeIds: [], pathNodes: [], pathSegments: [], steps: [],
    totalDistanceMeters: 0, totalDistanceKm: 0,
    totalOptimizationCost: 0, optimizationCostUnit: 'meters',
    estimatedDurationMinutes: 0, walkingSpeedKmH, routeCoordinates: [],
    statistics: { executionTimeMs: 0, nodesEvaluated: 0, queueOperations: 0 },
    sourceSnap: snaps[0], destinationSnap: snaps.at(-1), waypointSnaps: snaps.slice(1, -1),
  };
}

interface AccessPoint {
  entryIndex: number;
  nodeId: string;
  nodeName: string;
  snap: SnapResult;
  alongMeters: number;
}

/** Splits every affected segment once, preserving stored direction and geometry. */
function buildAugmentedGraph(graph: TrailGraph, snaps: SnapResult[]) {
  const nodes: TrailNode[] = graph.getAllNodes().map((node) => ({ ...node }));
  const routeNodeIds = snaps.map((snap) => snap.snappedNode.id);
  const groups = new Map<string, AccessPoint[]>();

  snaps.forEach((snap, entryIndex) => {
    const segment = snap.snappedSegmentId ? graph.getSegment(snap.snappedSegmentId) : undefined;
    const along = snap.distanceAlongSegmentMeters;
    const geometryLength = snap.segmentGeometryLengthMeters;
    if (!segment || !snap.snappedPoint || along === undefined || !geometryLength) return;
    if (along <= 1) { routeNodeIds[entryIndex] = segment.startNodeId; return; }
    if (geometryLength - along <= 1) { routeNodeIds[entryIndex] = segment.endNodeId; return; }
    const access: AccessPoint = {
      entryIndex,
      nodeId: `__route_access_${entryIndex}__`,
      nodeName: entryIndex === 0 ? 'Selected start' : entryIndex === snaps.length - 1 ? 'Selected destination' : `Waypoint ${entryIndex}`,
      snap,
      alongMeters: along,
    };
    groups.set(segment.id, [...(groups.get(segment.id) ?? []), access]);
  });

  const splitIds = new Set(groups.keys());
  const segments: TrailSegment[] = graph.getAllSegments()
    .filter((segment) => !splitIds.has(segment.id))
    .map((segment) => ({ ...segment, coordinates: segment.coordinates.map((point) => [...point] as [number, number]) }));

  for (const [segmentId, accessPoints] of groups) {
    const segment = graph.getSegment(segmentId)!;
    const geometryLength = accessPoints[0].snap.segmentGeometryLengthMeters!;
    const sorted = [...accessPoints].sort((a, b) => a.alongMeters - b.alongMeters);
    const unique: AccessPoint[] = [];
    for (const access of sorted) {
      const existing = unique.at(-1);
      if (existing && Math.abs(existing.alongMeters - access.alongMeters) <= 0.5) {
        routeNodeIds[access.entryIndex] = existing.nodeId;
      } else {
        unique.push(access);
        routeNodeIds[access.entryIndex] = access.nodeId;
        nodes.push({
          id: access.nodeId, name: access.nodeName,
          lat: access.snap.snappedPoint!.latitude, lng: access.snap.snappedPoint!.longitude,
          type: 'junction',
        });
      }
    }

    const chain = [
      { nodeId: segment.startNodeId, alongMeters: 0 },
      ...unique.map((item) => ({ nodeId: item.nodeId, alongMeters: item.alongMeters })),
      { nodeId: segment.endNodeId, alongMeters: geometryLength },
    ];
    for (let index = 0; index < chain.length - 1; index++) {
      const from = chain[index];
      const to = chain[index + 1];
      const fraction = (to.alongMeters - from.alongMeters) / geometryLength;
      if (!Number.isFinite(fraction) || fraction <= 0) continue;
      segments.push({
        ...segment,
        id: `${segment.id}__split_${index}`,
        startNodeId: from.nodeId,
        endNodeId: to.nodeId,
        distanceMeters: Math.max(1, segment.distanceMeters * fraction),
        coordinates: slicePolylineBetween(segment.coordinates, from.alongMeters, to.alongMeters),
      });
    }
  }

  return {
    graph: new TrailGraph({ areaName: graph.areaName, region: 'Temporary route graph', disclaimer: graph.disclaimer, nodes, segments }),
    routeNodeIds,
  };
}

export function planRouteThroughCoordinates(params: PlanRouteThroughCoordinatesParams): RouteResult {
  const {
    sourcePoint, destinationPoint, waypoints = [], algorithm, graph,
    walkingSpeedKmH = 4,
    maxSnapDistanceMeters = DEFAULT_SNAP_POLICY.maxDistanceMeters,
  } = params;
  const selectedPoints = [sourcePoint, ...waypoints, destinationPoint];
  if (!Number.isFinite(maxSnapDistanceMeters) || maxSnapDistanceMeters <= 0) {
    return failedRoute('validation_error', 'Maximum trail access distance must be a positive finite number.', algorithm, walkingSpeedKmH);
  }
  const invalidIndex = selectedPoints.findIndex((point) => !validCoordinate(point));
  if (invalidIndex >= 0) {
    return failedRoute('validation_error', `Selected point ${invalidIndex + 1} is not a valid WGS84 coordinate.`, algorithm, walkingSpeedKmH);
  }
  const validation = graph.validate();
  if (!validation.isValid) {
    return failedRoute('validation_error', `Trail dataset is invalid: ${validation.errors[0]}`, algorithm, walkingSpeedKmH);
  }

  const snaps = selectedPoints.map((point) => snapPointToTrailGraph(point, graph, maxSnapDistanceMeters));
  const rejectedIndex = snaps.findIndex((snap) => !snap.isWithinThreshold);
  if (rejectedIndex >= 0) {
    const snap = snaps[rejectedIndex];
    const label = rejectedIndex === 0 ? 'Starting location' : rejectedIndex === snaps.length - 1 ? 'Destination' : `Waypoint ${rejectedIndex}`;
    return failedRoute(
      'out_of_bounds',
      `${label} is ${Math.round(snap.distanceMeters)}m from the nearest verified open trail, exceeding the ${maxSnapDistanceMeters}m access policy. No off-trail route was invented.`,
      algorithm, walkingSpeedKmH, snaps
    );
  }

  const augmented = buildAugmentedGraph(graph, snaps);
  const legs: RouteResult[] = [];
  for (let index = 0; index < augmented.routeNodeIds.length - 1; index++) {
    const leg = planShortestRoute({
      startNodeId: augmented.routeNodeIds[index], destinationNodeId: augmented.routeNodeIds[index + 1],
      algorithm, graph: augmented.graph, walkingSpeedKmH,
    });
    if (!leg.success) {
      return { ...failedRoute(leg.status, `Route leg ${index + 1} failed: ${leg.message}`, algorithm, walkingSpeedKmH, snaps), statistics: leg.statistics };
    }
    legs.push(leg);
  }

  const pathNodeIds: string[] = [];
  const pathNodes: TrailNode[] = [];
  const routeCoordinates: [number, number][] = [];
  for (const leg of legs) {
    pathNodeIds.push(...(pathNodeIds.length ? leg.pathNodeIds.slice(1) : leg.pathNodeIds));
    pathNodes.push(...(pathNodes.length ? leg.pathNodes.slice(1) : leg.pathNodes));
    for (const coordinate of leg.routeCoordinates) {
      const previous = routeCoordinates.at(-1);
      if (!previous || Math.abs(previous[0] - coordinate[0]) >= 1e-9 || Math.abs(previous[1] - coordinate[1]) >= 1e-9) routeCoordinates.push(coordinate);
    }
  }

  const totalDistanceMeters = legs.reduce((sum, leg) => sum + leg.totalDistanceMeters, 0);
  return {
    success: true, status: 'success',
    message: `Verified route found through ${waypoints.length} waypoint${waypoints.length === 1 ? '' : 's'} using ${algorithm}.`,
    algorithm, pathNodeIds, pathNodes,
    pathSegments: legs.flatMap((leg) => leg.pathSegments),
    steps: legs.flatMap((leg) => leg.steps),
    totalDistanceMeters,
    totalDistanceKm: Number((totalDistanceMeters / 1000).toFixed(2)),
    totalOptimizationCost: legs.reduce((sum, leg) => sum + (leg.totalOptimizationCost ?? leg.totalDistanceMeters), 0),
    optimizationCostUnit: 'meters',
    estimatedDurationMinutes: Math.max(1, Math.round((totalDistanceMeters / 1000 / Math.max(0.1, walkingSpeedKmH)) * 60)),
    walkingSpeedKmH, routeCoordinates,
    statistics: {
      executionTimeMs: legs.reduce((sum, leg) => sum + leg.statistics.executionTimeMs, 0),
      nodesEvaluated: legs.reduce((sum, leg) => sum + leg.statistics.nodesEvaluated, 0),
      queueOperations: legs.reduce((sum, leg) => sum + leg.statistics.queueOperations, 0),
    },
    sourceSnap: snaps[0], destinationSnap: snaps.at(-1), waypointSnaps: snaps.slice(1, -1),
    waypoints, maxSnapDistanceMeters, datasetId: graph.areaName, datasetVersion: '1',
  };
}

export function planRouteFromCoordinates(params: PlanRouteFromCoordinatesParams): RouteResult {
  return planRouteThroughCoordinates({ ...params, waypoints: [] });
}

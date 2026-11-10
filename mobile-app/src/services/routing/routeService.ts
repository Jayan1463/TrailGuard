/**
 * TRAILGUARD Mobile: Unified Route Planning Service
 *
 * Supports both predefined trail node routing and arbitrary map coordinate routing
 * with intelligent snapping and boundary validation.
 */

import { TrailGraph } from '../graph/TrailGraph';
import { RouteResult, RoutingAlgorithm, LatLngPoint, SnapResult, TrailNode, TrailSegment } from '../../types/trail';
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
  const { startNodeId, destinationNodeId, algorithm, graph, walkingSpeedKmH = 4.0 } = params;

  if (algorithm === 'A*') {
    return findRouteAStar(startNodeId, destinationNodeId, graph, { walkingSpeedKmH });
  } else {
    return findRouteDijkstra(startNodeId, destinationNodeId, graph, { walkingSpeedKmH });
  }
}

export interface PlanRouteFromCoordinatesParams {
  sourcePoint: LatLngPoint;
  destinationPoint: LatLngPoint;
  algorithm: RoutingAlgorithm;
  graph: TrailGraph;
  walkingSpeedKmH?: number;
  maxSnapDistanceMeters?: number;
}

export function planRouteFromCoordinates(params: PlanRouteFromCoordinatesParams): RouteResult {
  const {
    sourcePoint,
    destinationPoint,
    algorithm,
    graph,
    walkingSpeedKmH = 4.0,
    maxSnapDistanceMeters = DEFAULT_MAX_SNAP_METERS,
  } = params;

  // 1. Snap both coordinates to the closest point on an open trail polyline.
  const sourceSnap: SnapResult = snapPointToTrailGraph(sourcePoint, graph, maxSnapDistanceMeters);
  const destSnap: SnapResult = snapPointToTrailGraph(destinationPoint, graph, maxSnapDistanceMeters);

  // 2. Boundary Verification: ensure points are within supported trail coverage
  if (!sourceSnap.isWithinThreshold) {
    return {
      success: false,
      status: 'out_of_bounds',
      message: `Starting location is outside the Silverpine Alpine Reserve trail network (${(sourceSnap.distanceMeters / 1000).toFixed(1)} km from the nearest open trail). Nearest trail endpoint is "${sourceSnap.snappedNode.name}".`,
      algorithm,
      pathNodeIds: [],
      pathNodes: [],
      pathSegments: [],
      steps: [],
      totalDistanceMeters: 0,
      totalDistanceKm: 0,
      estimatedDurationMinutes: 0,
      walkingSpeedKmH,
      routeCoordinates: [],
      statistics: { executionTimeMs: 0, nodesEvaluated: 0, queueOperations: 0 },
      sourceSnap,
      destinationSnap: destSnap,
    };
  }

  if (!destSnap.isWithinThreshold) {
    return {
      success: false,
      status: 'out_of_bounds',
      message: `Destination location is outside the Silverpine Alpine Reserve trail network (${(destSnap.distanceMeters / 1000).toFixed(1)} km from the nearest open trail). Nearest trail endpoint is "${destSnap.snappedNode.name}".`,
      algorithm,
      pathNodeIds: [],
      pathNodes: [],
      pathSegments: [],
      steps: [],
      totalDistanceMeters: 0,
      totalDistanceKm: 0,
      estimatedDurationMinutes: 0,
      walkingSpeedKmH,
      routeCoordinates: [],
      statistics: { executionTimeMs: 0, nodesEvaluated: 0, queueOperations: 0 },
      sourceSnap,
      destinationSnap: destSnap,
    };
  }

  // 3. Insert temporary access nodes at the exact snapped positions. Each access
  // node connects to both endpoints of its segment with proportional edge costs.
  // This prevents the old nearest-node shortcut from adding or removing large
  // portions of a trail from the calculated route.
  const nodes: TrailNode[] = graph.getAllNodes().map((node) => ({ ...node }));
  const segments: TrailSegment[] = graph.getAllSegments().map((segment) => ({
    ...segment,
    coordinates: segment.coordinates.map((coordinate) => [...coordinate] as [number, number]),
  }));

  const addAccessNode = (snap: SnapResult, id: string, name: string): string => {
    const segment = snap.snappedSegmentId ? graph.getSegment(snap.snappedSegmentId) : undefined;
    const snappedPoint = snap.snappedPoint;
    const along = snap.distanceAlongSegmentMeters;
    const geometryLength = snap.segmentGeometryLengthMeters;
    if (!segment || !snappedPoint || along === undefined || !geometryLength) return snap.snappedNode.id;
    if (along <= 1) return segment.startNodeId;
    if (geometryLength - along <= 1) return segment.endNodeId;

    nodes.push({ id, name, lat: snappedPoint.latitude, lng: snappedPoint.longitude, type: 'junction' });
    const addConnector = (suffix: string, endpointId: string, from: number, to: number) => {
      const ratio = Math.abs(to - from) / geometryLength;
      segments.push({
        id: `${id}-${suffix}`,
        name: `${segment.name} access`,
        startNodeId: id,
        endNodeId: endpointId,
        distanceMeters: Math.max(1, Math.round(segment.distanceMeters * ratio)),
        status: 'open',
        difficulty: segment.difficulty,
        bidirectional: true,
        coordinates: slicePolylineBetween(segment.coordinates, from, to),
      });
    };
    addConnector('start', segment.startNodeId, along, 0);
    addConnector('end', segment.endNodeId, along, geometryLength);
    return id;
  };

  const startNodeId = addAccessNode(sourceSnap, '__route_source__', 'Selected start');
  const destinationNodeId = addAccessNode(destSnap, '__route_destination__', 'Selected destination');

  // When both points lie on the same trail, connect them directly so the search
  // never detours through a segment endpoint.
  if (
    startNodeId.startsWith('__route_') &&
    destinationNodeId.startsWith('__route_') &&
    sourceSnap.snappedSegmentId === destSnap.snappedSegmentId &&
    sourceSnap.distanceAlongSegmentMeters !== undefined &&
    destSnap.distanceAlongSegmentMeters !== undefined &&
    sourceSnap.segmentGeometryLengthMeters
  ) {
    const segment = graph.getSegment(sourceSnap.snappedSegmentId!);
    if (segment) {
      const distanceAlong = Math.abs(destSnap.distanceAlongSegmentMeters - sourceSnap.distanceAlongSegmentMeters);
      segments.push({
        id: '__route_direct__',
        name: segment.name,
        startNodeId,
        endNodeId: destinationNodeId,
        distanceMeters: Math.max(1, Math.round(segment.distanceMeters * distanceAlong / sourceSnap.segmentGeometryLengthMeters)),
        status: 'open',
        difficulty: segment.difficulty,
        bidirectional: true,
        coordinates: slicePolylineBetween(segment.coordinates, sourceSnap.distanceAlongSegmentMeters, destSnap.distanceAlongSegmentMeters),
      });
    }
  }

  const routingGraph = new TrailGraph({
    areaName: graph.areaName,
    region: 'Temporary route graph',
    disclaimer: graph.disclaimer,
    nodes,
    segments,
  });

  // 4. Compute the optimal path through the augmented graph.
  const routeResult = planShortestRoute({
    startNodeId,
    destinationNodeId,
    algorithm,
    graph: routingGraph,
    walkingSpeedKmH,
  });

  // Attach snapping metadata
  return {
    ...routeResult,
    sourceSnap,
    destinationSnap: destSnap,
  };
}

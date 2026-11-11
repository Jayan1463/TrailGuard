/**
 * TRAILGUARD Mobile: A* Shortest-Path Algorithm
 */

import { TrailGraph } from '../graph/TrailGraph';
import { PriorityQueue } from '../graph/PriorityQueue';
import { haversineDistanceMeters } from '../gis/haversine';
import { reconstructRoute, PredecessorInfo } from './routeReconstruction';
import { RouteResult } from '../../types/trail';

export interface RouteSearchOptions {
  walkingSpeedKmH?: number;
}

export function findRouteAStar(
  startNodeId: string,
  destinationNodeId: string,
  graph: TrailGraph,
  options: RouteSearchOptions = {}
): RouteResult {
  const startTime = Date.now();
  const walkingSpeedKmH = options.walkingSpeedKmH ?? 4.0;

  if (startNodeId === destinationNodeId) {
    const elapsed = Date.now() - startTime;
    return {
      success: false,
      status: 'validation_error',
      message: 'Start point and destination are identical. Please choose distinct locations.',
      algorithm: 'A*',
      pathNodeIds: [],
      pathNodes: [],
      pathSegments: [],
      steps: [],
      totalDistanceMeters: 0,
      totalDistanceKm: 0,
      estimatedDurationMinutes: 0,
      walkingSpeedKmH,
      routeCoordinates: [],
      statistics: {
        executionTimeMs: elapsed,
        nodesEvaluated: 0,
        queueOperations: 0,
      },
    };
  }

  const startNode = graph.getNode(startNodeId);
  const destNode = graph.getNode(destinationNodeId);

  if (!startNode || !destNode) {
    const elapsed = Date.now() - startTime;
    return {
      success: false,
      status: 'validation_error',
      message: !startNode
        ? `Starting point "${startNodeId}" was not found in the trail network.`
        : `Destination "${destinationNodeId}" was not found in the trail network.`,
      algorithm: 'A*',
      pathNodeIds: [],
      pathNodes: [],
      pathSegments: [],
      steps: [],
      totalDistanceMeters: 0,
      totalDistanceKm: 0,
      estimatedDurationMinutes: 0,
      walkingSpeedKmH,
      routeCoordinates: [],
      statistics: {
        executionTimeMs: elapsed,
        nodesEvaluated: 0,
        queueOperations: 0,
      },
    };
  }

  const openSet = new PriorityQueue<{ nodeId: string; gScore: number }>();
  const gScore = new Map<string, number>();
  const cameFrom = new Map<string, PredecessorInfo>();
  const closedSet = new Set<string>();

  gScore.set(startNodeId, 0);

  const initialH = haversineDistanceMeters(
    startNode.lat,
    startNode.lng,
    destNode.lat,
    destNode.lng
  ) * graph.getHeuristicScale();
  openSet.enqueue({ nodeId: startNodeId, gScore: 0 }, initialH);

  let nodesEvaluated = 0;

  while (!openSet.isEmpty()) {
    const queued = openSet.dequeueItem()!.element;
    const currentId = queued.nodeId;

    // The heap may contain an older entry after a better route to this node was
    // discovered. Ignoring it avoids duplicate expansion and incorrect metrics.
    if (queued.gScore !== gScore.get(currentId) || closedSet.has(currentId)) continue;
    nodesEvaluated++;

    if (currentId === destinationNodeId) {
      const elapsed = Date.now() - startTime;
      return reconstructRoute(
        startNodeId,
        destinationNodeId,
        cameFrom,
        graph,
        'A*',
        elapsed,
        nodesEvaluated,
        openSet.operationCount,
        walkingSpeedKmH
      );
    }

    closedSet.add(currentId);

    const currentG = gScore.get(currentId) ?? Infinity;
    const neighbors = graph.getNeighbors(currentId);

    for (const edge of neighbors) {
      const neighborId = edge.toNodeId;
      if (closedSet.has(neighborId)) continue;
      if (!Number.isFinite(edge.distanceMeters) || edge.distanceMeters <= 0) continue;

      const tentativeG = currentG + edge.distanceMeters;
      const neighborG = gScore.get(neighborId) ?? Infinity;

      if (tentativeG < neighborG) {
        cameFrom.set(neighborId, {
          predecessorNodeId: currentId,
          edge,
        });
        gScore.set(neighborId, tentativeG);

        const neighborNode = graph.getNode(neighborId)!;
        const hScore = haversineDistanceMeters(
          neighborNode.lat,
          neighborNode.lng,
          destNode.lat,
          destNode.lng
        ) * graph.getHeuristicScale();
        const totalF = tentativeG + hScore;
        openSet.enqueue({ nodeId: neighborId, gScore: tentativeG }, totalF);
      }
    }
  }

  const elapsed = Date.now() - startTime;
  return {
    success: false,
    status: 'no_route',
    message: `Destination "${destNode.name}" is unreachable from "${startNode.name}". Connected trail segments may be closed or physically disconnected.`,
    algorithm: 'A*',
    pathNodeIds: [],
    pathNodes: [],
    pathSegments: [],
    steps: [],
    totalDistanceMeters: 0,
    totalDistanceKm: 0,
    estimatedDurationMinutes: 0,
    walkingSpeedKmH,
    routeCoordinates: [],
    statistics: {
      executionTimeMs: elapsed,
      nodesEvaluated,
      queueOperations: openSet.operationCount,
    },
  };
}

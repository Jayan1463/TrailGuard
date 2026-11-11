/**
 * TRAILGUARD Mobile: Dijkstra's Reference Shortest-Path Algorithm
 */

import { TrailGraph } from '../graph/TrailGraph';
import { PriorityQueue } from '../graph/PriorityQueue';
import { reconstructRoute, PredecessorInfo } from './routeReconstruction';
import { RouteResult } from '../../types/trail';
import { RouteSearchOptions } from './astar';

export function findRouteDijkstra(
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
      algorithm: 'Dijkstra',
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
      algorithm: 'Dijkstra',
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

  const openSet = new PriorityQueue<{ nodeId: string; distance: number }>();
  const dist = new Map<string, number>();
  const cameFrom = new Map<string, PredecessorInfo>();
  const visited = new Set<string>();

  dist.set(startNodeId, 0);
  openSet.enqueue({ nodeId: startNodeId, distance: 0 }, 0);

  let nodesEvaluated = 0;

  while (!openSet.isEmpty()) {
    const queued = openSet.dequeueItem()!.element;
    const currentId = queued.nodeId;
    if (queued.distance !== dist.get(currentId) || visited.has(currentId)) continue;
    nodesEvaluated++;

    if (currentId === destinationNodeId) {
      const elapsed = Date.now() - startTime;
      return reconstructRoute(
        startNodeId,
        destinationNodeId,
        cameFrom,
        graph,
        'Dijkstra',
        elapsed,
        nodesEvaluated,
        openSet.operationCount,
        walkingSpeedKmH
      );
    }

    visited.add(currentId);

    const currentDist = dist.get(currentId) ?? Infinity;
    const neighbors = graph.getNeighbors(currentId);

    for (const edge of neighbors) {
      const neighborId = edge.toNodeId;
      if (visited.has(neighborId)) continue;
      if (!Number.isFinite(edge.distanceMeters) || edge.distanceMeters <= 0) continue;

      const newDist = currentDist + edge.distanceMeters;
      const neighborDist = dist.get(neighborId) ?? Infinity;

      if (newDist < neighborDist) {
        cameFrom.set(neighborId, {
          predecessorNodeId: currentId,
          edge,
        });
        dist.set(neighborId, newDist);
        openSet.enqueue({ nodeId: neighborId, distance: newDist }, newDist);
      }
    }
  }

  const elapsed = Date.now() - startTime;
  return {
    success: false,
    status: 'no_route',
    message: `Destination "${destNode.name}" is unreachable from "${startNode.name}". Connected trail segments may be closed or physically disconnected.`,
    algorithm: 'Dijkstra',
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

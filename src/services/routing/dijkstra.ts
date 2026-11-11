/**
 * TRAILGUARD: Dijkstra's Shortest-Path Algorithm
 *
 * Implements classic Dijkstra's uniform-cost search algorithm over the trail graph.
 * - Explores frontiers strictly by cumulative distance g(n) without heuristic bias (h(n) = 0).
 * - Serves as an independent reference implementation to mathematically verify A* optimality.
 * - Operates over the same validated, usable trail graph and safety constraints.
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
  const startTime = performance.now();
  const walkingSpeedKmH = options.walkingSpeedKmH ?? 4.0;

  // Validation 1: Start equals Destination
  if (startNodeId === destinationNodeId) {
    const elapsed = performance.now() - startTime;
    return {
      success: false,
      status: 'validation_error',
      message: 'Start point and destination are identical. Please select distinct locations.',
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
        executionTimeMs: Number(elapsed.toFixed(3)),
        nodesEvaluated: 0,
        queueOperations: 0,
      },
    };
  }

  // Validation 2: Nodes existence
  const startNode = graph.getNode(startNodeId);
  const destNode = graph.getNode(destinationNodeId);

  if (!startNode) {
    const elapsed = performance.now() - startTime;
    return {
      success: false,
      status: 'validation_error',
      message: `Starting node "${startNodeId}" was not found in the trail network.`,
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
        executionTimeMs: Number(elapsed.toFixed(3)),
        nodesEvaluated: 0,
        queueOperations: 0,
      },
    };
  }

  if (!destNode) {
    const elapsed = performance.now() - startTime;
    return {
      success: false,
      status: 'validation_error',
      message: `Destination node "${destinationNodeId}" was not found in the trail network.`,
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
        executionTimeMs: Number(elapsed.toFixed(3)),
        nodesEvaluated: 0,
        queueOperations: 0,
      },
    };
  }

  // Search state initialization
  const openSet = new PriorityQueue<{ nodeId: string; distance: number }>();
  const dist = new Map<string, number>();
  const cameFrom = new Map<string, PredecessorInfo>();
  const visited = new Set<string>();

  dist.set(startNodeId, 0);
  openSet.enqueue({ nodeId: startNodeId, distance: 0 }, 0);

  let nodesEvaluated = 0;

  while (!openSet.isEmpty()) {
    const queued = openSet.dequeue()!;
    const currentId = queued.nodeId;
    if (queued.distance !== dist.get(currentId) || visited.has(currentId)) continue;
    nodesEvaluated++;

    // Destination reached
    if (currentId === destinationNodeId) {
      const elapsed = performance.now() - startTime;
      return reconstructRoute(
        startNodeId,
        destinationNodeId,
        cameFrom,
        graph,
        'Dijkstra',
        Number(elapsed.toFixed(3)),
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
        // In Dijkstra's algorithm, priority is purely the distance from origin
        openSet.enqueue({ nodeId: neighborId, distance: newDist }, newDist);
      }
    }
  }

  // Destination unreachable
  const elapsed = performance.now() - startTime;
  return {
    success: false,
    status: 'no_route',
    message: `Destination "${destNode.name}" is unreachable from "${startNode.name}". Connected trail segments may be closed or physically separated.`,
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
      executionTimeMs: Number(elapsed.toFixed(3)),
      nodesEvaluated,
      queueOperations: openSet.operationCount,
    },
  };
}

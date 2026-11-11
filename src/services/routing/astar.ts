/**
 * TRAILGUARD: A* Shortest-Path Algorithm
 *
 * Implements A* heuristic search over the trekking trail graph.
 * - Heuristic: Haversine great-circle geographic distance to destination.
 *   Since great-circle distance is <= any actual curved physical trail distance,
 *   the heuristic is strictly admissible (never overestimates) and monotonic (consistent).
 * - Priority Queue: Binary Min-Heap ordering nodes by f(n) = g(n) + h(n).
 * - Safety Enforcement: Operates strictly over usable open trail segments.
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
  const startTime = performance.now();
  const walkingSpeedKmH = options.walkingSpeedKmH ?? 4.0;

  // Validation 1: Start equals Destination
  if (startNodeId === destinationNodeId) {
    const elapsed = performance.now() - startTime;
    return {
      success: false,
      status: 'validation_error',
      message: 'Start point and destination are identical. Please select distinct locations.',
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
        executionTimeMs: Number(elapsed.toFixed(3)),
        nodesEvaluated: 0,
        queueOperations: 0,
      },
    };
  }

  // Validation 2: Nodes must exist in graph
  const startNode = graph.getNode(startNodeId);
  const destNode = graph.getNode(destinationNodeId);

  if (!startNode) {
    const elapsed = performance.now() - startTime;
    return {
      success: false,
      status: 'validation_error',
      message: `Starting node "${startNodeId}" was not found in the trail network.`,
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
        executionTimeMs: Number(elapsed.toFixed(3)),
        nodesEvaluated: 0,
        queueOperations: 0,
      },
    };
  }

  // Search State Initialization
  const openSet = new PriorityQueue<{ nodeId: string; gScore: number }>();
  const gScore = new Map<string, number>();
  const fScore = new Map<string, number>();
  const cameFrom = new Map<string, PredecessorInfo>();
  const closedSet = new Set<string>();

  gScore.set(startNodeId, 0);

  // Admissible Haversine heuristic
  const initialH = haversineDistanceMeters(
    startNode.lat,
    startNode.lng,
    destNode.lat,
    destNode.lng
  ) * graph.getHeuristicScale();
  fScore.set(startNodeId, initialH);
  openSet.enqueue({ nodeId: startNodeId, gScore: 0 }, initialH);

  let nodesEvaluated = 0;

  while (!openSet.isEmpty()) {
    const queued = openSet.dequeue()!;
    const currentId = queued.nodeId;
    if (queued.gScore !== gScore.get(currentId) || closedSet.has(currentId)) continue;
    nodesEvaluated++;

    // Destination reached
    if (currentId === destinationNodeId) {
      const elapsed = performance.now() - startTime;
      return reconstructRoute(
        startNodeId,
        destinationNodeId,
        cameFrom,
        graph,
        'A*',
        Number(elapsed.toFixed(3)),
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
        // Discovered a lower-cost path to neighbor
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
        fScore.set(neighborId, totalF);

        openSet.enqueue({ nodeId: neighborId, gScore: tentativeG }, totalF);
      }
    }
  }

  // Exhausted all reachable nodes without reaching destination
  const elapsed = performance.now() - startTime;
  return {
    success: false,
    status: 'no_route',
    message: `Destination "${destNode.name}" is unreachable from "${startNode.name}". Connected trail segments may be closed or physically separated.`,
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
      executionTimeMs: Number(elapsed.toFixed(3)),
      nodesEvaluated,
      queueOperations: openSet.operationCount,
    },
  };
}

/**
 * TRAILGUARD: Unified Route Service
 *
 * Provides a clean high-level interface for calculating shortest suitable routes
 * using either A* or Dijkstra's algorithm.
 */

import { TrailGraph } from '../graph/TrailGraph';
import { RouteResult, RoutingAlgorithm } from '../../types/trail';
import { findRouteAStar } from './astar';
import { findRouteDijkstra } from './dijkstra';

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

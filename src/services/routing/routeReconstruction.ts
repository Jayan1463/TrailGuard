/**
 * TRAILGUARD: Route Reconstruction Utility
 *
 * Backtracks from destination to start node via parent-pointers (cameFrom).
 * Assembles:
 * 1. Ordered sequence of trail nodes.
 * 2. Ordered sequence of trail segments.
 * 3. Step-by-step RouteStep items with directional coordinate orientation.
 * 4. Continuous route polyline coordinates [lat, lng] seamlessly oriented
 *    from start to destination.
 * 5. Accurate total distance and estimated duration.
 */

import { TrailGraph, GraphEdge } from '../graph/TrailGraph';
import { RouteResult, RouteStep, TrailNode, TrailSegment } from '../../types/trail';
import { haversineDistanceMeters } from '../gis/haversine';

export interface PredecessorInfo {
  predecessorNodeId: string;
  edge: GraphEdge;
}

export function reconstructRoute(
  startNodeId: string,
  destinationNodeId: string,
  cameFrom: Map<string, PredecessorInfo>,
  graph: TrailGraph,
  algorithm: 'A*' | 'Dijkstra',
  executionTimeMs: number,
  nodesEvaluated: number,
  queueOperations: number,
  walkingSpeedKmH: number = 4.0
): RouteResult {
  const pathNodeIds: string[] = [destinationNodeId];
  const reversedEdges: GraphEdge[] = [];

  let curr = destinationNodeId;
  while (curr !== startNodeId) {
    const prev = cameFrom.get(curr);
    if (!prev) {
      return {
        success: false,
        status: 'no_route',
        message: `Failed to backtrack path from ${destinationNodeId} to ${startNodeId}.`,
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
        statistics: {
          executionTimeMs,
          nodesEvaluated,
          queueOperations,
        },
      };
    }
    reversedEdges.push(prev.edge);
    curr = prev.predecessorNodeId;
    pathNodeIds.push(curr);
  }

  // Reverse to get start -> destination order
  pathNodeIds.reverse();
  const orderedEdges = reversedEdges.reverse();

  const pathNodes: TrailNode[] = [];
  for (const nodeId of pathNodeIds) {
    const node = graph.getNode(nodeId);
    if (node) pathNodes.push(node);
  }

  const pathSegments: TrailSegment[] = [];
  const steps: RouteStep[] = [];
  const continuousCoords: [number, number][] = [];
  let totalDistanceMeters = 0;

  for (let i = 0; i < orderedEdges.length; i++) {
    const edge = orderedEdges[i];
    const fromNode = graph.getNode(edge.fromNodeId)!;
    const toNode = graph.getNode(edge.toNodeId)!;
    pathSegments.push(edge.segment);
    totalDistanceMeters += edge.distanceMeters;

    // Check segment geometry direction:
    // If edge is traversed in reverse (startNodeId !== edge.fromNodeId), reverse coordinate order
    let stepCoords = [...edge.segment.coordinates];
    if (edge.segment.startNodeId !== edge.fromNodeId) {
      stepCoords = [...stepCoords].reverse();
    }

    const first = stepCoords[0];
    const last = stepCoords[stepCoords.length - 1];
    if (!first || !last ||
      haversineDistanceMeters(fromNode.lat, fromNode.lng, first[0], first[1]) > 5 ||
      haversineDistanceMeters(toNode.lat, toNode.lng, last[0], last[1]) > 5) {
      return {
        success: false, status: 'validation_error',
        message: `Route geometry for segment "${edge.segment.id}" does not meet its graph endpoints.`,
        algorithm, pathNodeIds: [], pathNodes: [], pathSegments: [], steps: [],
        totalDistanceMeters: 0, totalDistanceKm: 0, estimatedDurationMinutes: 0,
        walkingSpeedKmH, routeCoordinates: [],
        statistics: { executionTimeMs, nodesEvaluated, queueOperations },
      };
    }

    steps.push({
      segmentId: edge.segment.id,
      segmentName: edge.segment.name,
      fromNode,
      toNode,
      distanceMeters: edge.distanceMeters,
      difficulty: edge.segment.difficulty,
      status: edge.segment.status,
      coordinates: stepCoords,
    });

    // Merge coordinates into continuous path without duplicating junction vertices
    if (continuousCoords.length === 0) {
      continuousCoords.push(...stepCoords);
    } else {
      // Append step coordinates excluding the first vertex if it matches the last existing vertex
      const firstNew = stepCoords[0];
      const lastExisting = continuousCoords[continuousCoords.length - 1];
      const isDuplicate =
        Math.abs(firstNew[0] - lastExisting[0]) < 1e-6 &&
        Math.abs(firstNew[1] - lastExisting[1]) < 1e-6;

      if (!isDuplicate) {
        return {
          success: false, status: 'validation_error',
          message: `Route geometry is disconnected before segment "${edge.segment.id}".`,
          algorithm, pathNodeIds: [], pathNodes: [], pathSegments: [], steps: [],
          totalDistanceMeters: 0, totalDistanceKm: 0, estimatedDurationMinutes: 0,
          walkingSpeedKmH, routeCoordinates: [],
          statistics: { executionTimeMs, nodesEvaluated, queueOperations },
        };
      }
      continuousCoords.push(...stepCoords.slice(1));
    }
  }

  const totalDistanceKm = Number((totalDistanceMeters / 1000).toFixed(2));
  // Estimated walking duration: duration = (distance_km / speed_km_h) * 60 minutes
  const estimatedDurationMinutes = Math.round((totalDistanceKm / walkingSpeedKmH) * 60);

  return {
    success: true,
    status: 'success',
    message: `Shortest suitable route found via ${orderedEdges.length} trail segments.`,
    algorithm,
    pathNodeIds,
    pathNodes,
    pathSegments,
    steps,
    totalDistanceMeters,
    totalDistanceKm,
    estimatedDurationMinutes,
    walkingSpeedKmH,
    routeCoordinates: continuousCoords,
    statistics: {
      executionTimeMs,
      nodesEvaluated,
      queueOperations,
    },
  };
}

/**
 * TRAILGUARD Mobile: Route Reconstruction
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

    let stepCoords = [...edge.segment.coordinates];
    if (edge.segment.startNodeId !== edge.fromNodeId) {
      stepCoords = [...stepCoords].reverse();
    }

    const first = stepCoords[0];
    const last = stepCoords[stepCoords.length - 1];
    const endpointMismatch = !first || !last ||
      haversineDistanceMeters(fromNode.lat, fromNode.lng, first[0], first[1]) > 5 ||
      haversineDistanceMeters(toNode.lat, toNode.lng, last[0], last[1]) > 5;
    if (endpointMismatch) {
      return {
        success: false,
        status: 'validation_error',
        message: `Route geometry for segment "${edge.segment.id}" is not contiguous with its graph endpoints.`,
        algorithm,
        pathNodeIds: [], pathNodes: [], pathSegments: [], steps: [],
        totalDistanceMeters: 0, totalDistanceKm: 0,
        totalOptimizationCost: 0, optimizationCostUnit: 'meters',
        estimatedDurationMinutes: 0, walkingSpeedKmH,
        routeCoordinates: [],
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

    if (continuousCoords.length === 0) {
      continuousCoords.push(...stepCoords);
    } else {
      const firstNew = stepCoords[0];
      const lastExisting = continuousCoords[continuousCoords.length - 1];
      const isDuplicate =
        Math.abs(firstNew[0] - lastExisting[0]) < 1e-6 &&
        Math.abs(firstNew[1] - lastExisting[1]) < 1e-6;

      if (!isDuplicate) {
        return {
          success: false,
          status: 'validation_error',
          message: `Route geometry is disconnected before segment "${edge.segment.id}".`,
          algorithm,
          pathNodeIds: [], pathNodes: [], pathSegments: [], steps: [],
          totalDistanceMeters: 0, totalDistanceKm: 0,
          totalOptimizationCost: 0, optimizationCostUnit: 'meters',
          estimatedDurationMinutes: 0, walkingSpeedKmH,
          routeCoordinates: [],
          statistics: { executionTimeMs, nodesEvaluated, queueOperations },
        };
      }
      for (const coordinate of stepCoords.slice(1)) {
        const previous = continuousCoords[continuousCoords.length - 1];
        if (!previous || Math.abs(previous[0] - coordinate[0]) >= 1e-9 || Math.abs(previous[1] - coordinate[1]) >= 1e-9) {
          continuousCoords.push(coordinate);
        }
      }
    }
  }

  const totalDistanceKm = Number((totalDistanceMeters / 1000).toFixed(2));
  const safeWalkingSpeedKmH = walkingSpeedKmH > 0 ? walkingSpeedKmH : 4.0;
  const estimatedDurationMinutes = Math.max(1, Math.round((totalDistanceMeters / 1000 / safeWalkingSpeedKmH) * 60));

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
    totalOptimizationCost: totalDistanceMeters,
    optimizationCostUnit: 'meters',
    estimatedDurationMinutes,
    walkingSpeedKmH: safeWalkingSpeedKmH,
    routeCoordinates: continuousCoords,
    statistics: {
      executionTimeMs,
      nodesEvaluated,
      queueOperations,
    },
  };
}

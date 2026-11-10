/**
 * TRAILGUARD Mobile: Route Reconstruction
 */

import { TrailGraph, GraphEdge } from '../graph/TrailGraph';
import { RouteResult, RouteStep, TrailNode, TrailSegment } from '../../types/trail';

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

      const coordsToAdd = isDuplicate ? stepCoords.slice(1) : stepCoords;
      continuousCoords.push(...coordsToAdd);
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

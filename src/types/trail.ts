/**
 * TRAILGUARD: Intelligent Offline-Capable Trekking Safety and Route Intelligence System
 * Module 1: Shortest Suitable Trekking Path Planning
 *
 * Core Data Models & Type Definitions
 */

export type TrailNodeType =
  | 'trailhead'
  | 'junction'
  | 'viewpoint'
  | 'campsite'
  | 'shelter'
  | 'destination';

export type TrailStatus = 'open' | 'closed' | 'restricted';

export type TrailDifficulty = 'easy' | 'moderate' | 'challenging' | 'alpine';

export interface TrailNode {
  id: string;
  name: string;
  lat: number;
  lng: number;
  type: TrailNodeType;
  elevationMeters?: number;
  description?: string;
}

export interface TrailSegment {
  id: string;
  name: string;
  startNodeId: string;
  endNodeId: string;
  distanceMeters: number;
  status: TrailStatus;
  statusReason?: string;
  difficulty: TrailDifficulty;
  bidirectional: boolean;
  /** Ordered coordinates [lat, lng] representing the actual curved trail geometry */
  coordinates: [number, number][];
}

export interface TrailNetworkDataset {
  areaName: string;
  region: string;
  disclaimer: string;
  nodes: TrailNode[];
  segments: TrailSegment[];
}

export type RoutingAlgorithm = 'A*' | 'Dijkstra';

export interface SearchStatistics {
  executionTimeMs: number;
  nodesEvaluated: number;
  queueOperations: number;
}

export interface RouteStep {
  segmentId: string;
  segmentName: string;
  fromNode: TrailNode;
  toNode: TrailNode;
  distanceMeters: number;
  difficulty: TrailDifficulty;
  status: TrailStatus;
  coordinates: [number, number][];
}

export type RouteStatus = 'success' | 'no_route' | 'validation_error';

export interface RouteResult {
  success: boolean;
  status: RouteStatus;
  message: string;
  algorithm: RoutingAlgorithm;
  pathNodeIds: string[];
  pathNodes: TrailNode[];
  pathSegments: TrailSegment[];
  steps: RouteStep[];
  totalDistanceMeters: number;
  totalDistanceKm: number;
  estimatedDurationMinutes: number;
  walkingSpeedKmH: number;
  /** Flattened continuous route coordinates [lat, lng] in directional order from start to finish */
  routeCoordinates: [number, number][];
  statistics: SearchStatistics;
}

export interface SavedRoute {
  id: string;
  name: string;
  startNodeId: string;
  startNodeName: string;
  destinationNodeId: string;
  destinationNodeName: string;
  totalDistanceMeters: number;
  totalDistanceKm: number;
  estimatedDurationMinutes: number;
  algorithm: RoutingAlgorithm;
  createdAt: string;
  routeCoordinates: [number, number][];
  pathNodeIds: string[];
  stepsCount: number;
}

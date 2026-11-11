/**
 * TRAILGUARD Mobile: Core Types and Models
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
  /** Ordered coordinates [lat, lng] representing curved trail geometry */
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

export type RouteStatus = 'success' | 'no_route' | 'validation_error' | 'out_of_bounds';

export interface LatLngPoint {
  latitude: number;
  longitude: number;
}

export type RouteSelectionTarget = 'source' | 'destination' | 'waypoint';

export interface SnapResult {
  originalPoint: LatLngPoint;
  snappedNode: TrailNode;
  /** Exact closest point on the routable trail geometry. */
  snappedPoint?: LatLngPoint;
  /** Open segment used for segment-level snapping. */
  snappedSegmentId?: string;
  /** Distance along the segment geometry from its start coordinate. */
  distanceAlongSegmentMeters?: number;
  /** Total geodesic length of the segment polyline. */
  segmentGeometryLengthMeters?: number;
  distanceMeters: number;
  isWithinThreshold: boolean;
  thresholdMeters: number;
  message: string;
}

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
  /** Search objective value. Kept separate from physical distance for future weighted policies. */
  totalOptimizationCost?: number;
  optimizationCostUnit?: 'meters' | 'weighted_meters';
  estimatedDurationMinutes: number;
  walkingSpeedKmH: number;
  /** Ordered continuous route coordinates [lat, lng] */
  routeCoordinates: [number, number][];
  statistics: SearchStatistics;
  sourceSnap?: SnapResult;
  destinationSnap?: SnapResult;
  waypointSnaps?: SnapResult[];
  waypoints?: LatLngPoint[];
  maxSnapDistanceMeters?: number;
  datasetId?: string;
  datasetVersion?: string;
}

export interface SavedRoute {
  schemaVersion?: 2;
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
  sourceCoordinates?: LatLngPoint;
  destinationCoordinates?: LatLngPoint;
  waypoints?: LatLngPoint[];
  maxSnapDistanceMeters?: number;
  totalOptimizationCost?: number;
  optimizationCostUnit?: 'meters' | 'weighted_meters';
  datasetId?: string;
  datasetVersion?: string;
}

export interface GeocodingResult {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  description?: string;
  type?: string;
  isTrailNode?: boolean;
}

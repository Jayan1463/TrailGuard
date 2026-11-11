/**
 * TRAILGUARD Mobile: Trail Graph Model & Usability Enforcement
 */

import { TrailNode, TrailSegment, TrailNetworkDataset } from '../../types/trail';
import { haversineDistanceMeters, polylineDistanceMeters } from '../gis/haversine';

export interface GraphEdge {
  fromNodeId: string;
  toNodeId: string;
  distanceMeters: number;
  segment: TrailSegment;
}

export interface GraphValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  nodeCount: number;
  segmentCount: number;
  usableEdgeCount: number;
}

export class TrailGraph {
  public readonly nodes: Map<string, TrailNode> = new Map();
  public readonly segments: Map<string, TrailSegment> = new Map();
  public readonly adjacencyList: Map<string, GraphEdge[]> = new Map();
  public readonly areaName: string;
  public readonly disclaimer: string;
  private heuristicScale = 1;
  private initializationErrors: string[] = [];

  constructor(dataset: TrailNetworkDataset) {
    this.areaName = dataset.areaName;
    this.disclaimer = dataset.disclaimer;
    this.initialize(dataset);
  }

  private initialize(dataset: TrailNetworkDataset): void {
    const nodeIds = new Set<string>();
    for (const node of dataset.nodes) {
      if (nodeIds.has(node.id)) {
        this.initializationErrors.push(`Duplicate node id "${node.id}".`);
        continue;
      }
      nodeIds.add(node.id);
      if (!Number.isFinite(node.lat) || !Number.isFinite(node.lng) || Math.abs(node.lat) > 90 || Math.abs(node.lng) > 180) {
        this.initializationErrors.push(`Node "${node.id}" has invalid coordinates.`);
      }
      this.nodes.set(node.id, node);
      this.adjacencyList.set(node.id, []);
    }

    const segmentIds = new Set<string>();
    for (const segment of dataset.segments) {
      if (segmentIds.has(segment.id)) {
        this.initializationErrors.push(`Duplicate segment id "${segment.id}".`);
        continue;
      }
      segmentIds.add(segment.id);
      this.segments.set(segment.id, segment);

      // Usability rule: only 'open' segments form edges in the usable routing graph.
      // Closed and restricted segments are preserved for map display but excluded from routing.
      if (segment.status !== 'open') {
        continue;
      }

      if (!Number.isFinite(segment.distanceMeters) || segment.distanceMeters <= 0) {
        continue;
      }

      if (this.nodes.has(segment.startNodeId) && this.nodes.has(segment.endNodeId)) {
        const startNode = this.nodes.get(segment.startNodeId)!;
        const endNode = this.nodes.get(segment.endNodeId)!;
        const directMeters = haversineDistanceMeters(startNode.lat, startNode.lng, endNode.lat, endNode.lng);
        if (Number.isFinite(directMeters) && directMeters > 0) {
          this.heuristicScale = Math.min(this.heuristicScale, segment.distanceMeters / directMeters);
        }
        this.adjacencyList.get(segment.startNodeId)?.push({
          fromNodeId: segment.startNodeId,
          toNodeId: segment.endNodeId,
          distanceMeters: segment.distanceMeters,
          segment,
        });

        if (segment.bidirectional) {
          this.adjacencyList.get(segment.endNodeId)?.push({
            fromNodeId: segment.endNodeId,
            toNodeId: segment.startNodeId,
            distanceMeters: segment.distanceMeters,
            segment,
          });
        }
      }
    }
  }

  public getNode(nodeId: string): TrailNode | undefined {
    return this.nodes.get(nodeId);
  }

  public getAllNodes(): TrailNode[] {
    return Array.from(this.nodes.values());
  }

  public getSegment(segmentId: string): TrailSegment | undefined {
    return this.segments.get(segmentId);
  }

  public getAllSegments(): TrailSegment[] {
    return Array.from(this.segments.values());
  }

  public getNeighbors(nodeId: string): GraphEdge[] {
    return this.adjacencyList.get(nodeId) || [];
  }

  /**
   * Multiplier that keeps geographic A* estimates admissible even when an
   * imported dataset contains edge costs below straight-line distance.
   */
  public getHeuristicScale(): number {
    return Math.max(0, Math.min(1, this.heuristicScale));
  }

  public validate(): GraphValidationResult {
    const errors: string[] = [...this.initializationErrors];
    const warnings: string[] = [];

    if (this.nodes.size === 0) errors.push('Graph contains no trail nodes.');
    if (this.segments.size === 0) errors.push('Graph contains no trail segments.');

    let usableEdges = 0;
    for (const segment of this.segments.values()) {
      if (!this.nodes.has(segment.startNodeId)) {
        errors.push(`Segment "${segment.id}" references missing start node "${segment.startNodeId}".`);
      }
      if (!this.nodes.has(segment.endNodeId)) {
        errors.push(`Segment "${segment.id}" references missing end node "${segment.endNodeId}".`);
      }
      if (!Number.isFinite(segment.distanceMeters) || segment.distanceMeters <= 0) {
        errors.push(`Segment "${segment.id}" has invalid distance: ${segment.distanceMeters}m.`);
      }
      if (segment.coordinates.length < 2) {
        errors.push(`Segment "${segment.id}" must contain at least two coordinates.`);
      }

      const startNode = this.nodes.get(segment.startNodeId);
      const endNode = this.nodes.get(segment.endNodeId);
      if (startNode && endNode && segment.coordinates.length >= 2) {
        const [firstLat, firstLng] = segment.coordinates[0];
        const [lastLat, lastLng] = segment.coordinates[segment.coordinates.length - 1];
        const startGap = haversineDistanceMeters(startNode.lat, startNode.lng, firstLat, firstLng);
        const endGap = haversineDistanceMeters(endNode.lat, endNode.lng, lastLat, lastLng);
        if (startGap > 3 || endGap > 3) {
          errors.push(`Segment "${segment.id}" geometry does not meet its endpoint nodes.`);
        }

        const geometryMeters = polylineDistanceMeters(segment.coordinates);
        if (segment.distanceMeters + 1 < geometryMeters) {
          errors.push(`Segment "${segment.id}" cost (${segment.distanceMeters}m) is shorter than its mapped geometry (${Math.round(geometryMeters)}m), which would invalidate A*.`);
        } else if (segment.distanceMeters > geometryMeters * 1.35) {
          warnings.push(`Segment "${segment.id}" cost is more than 35% longer than its mapped geometry.`);
        }
      }
      if (segment.status === 'open') {
        usableEdges += segment.bidirectional ? 2 : 1;
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      nodeCount: this.nodes.size,
      segmentCount: this.segments.size,
      usableEdgeCount: usableEdges,
    };
  }
}

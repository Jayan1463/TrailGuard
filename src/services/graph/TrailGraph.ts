/**
 * TRAILGUARD: Graph Model and Validation Engine
 *
 * Constructs and validates a graph representation of the trekking trail network.
 * Provides filtered adjacency structures enforcing trail suitability and safety rules:
 * - Excludes closed trail segments (safety hazard, rockfall, flood)
 * - Excludes restricted trail segments (special clearance required, avalanche)
 * - Handles bidirectional/unidirectional edge orientation
 */

import { TrailNode, TrailSegment, TrailNetworkDataset } from '../../types/trail';
import { haversineDistanceMeters } from '../gis/haversine';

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

  constructor(dataset: TrailNetworkDataset) {
    this.areaName = dataset.areaName;
    this.disclaimer = dataset.disclaimer;
    this.initialize(dataset);
  }

  private initialize(dataset: TrailNetworkDataset): void {
    // 1. Index all nodes
    for (const node of dataset.nodes) {
      this.nodes.set(node.id, node);
      this.adjacencyList.set(node.id, []);
    }

    // 2. Index all segments and populate adjacency list
    for (const segment of dataset.segments) {
      this.segments.set(segment.id, segment);

      // Usability rule: only 'open' segments form edges in the usable routing graph.
      // Closed and restricted segments are preserved in the dataset for visual map display,
      // but omitted from the pathfinding adjacency list.
      if (segment.status !== 'open') {
        continue;
      }
      if (!Number.isFinite(segment.distanceMeters) || segment.distanceMeters <= 0) continue;

      // Forward edge
      if (this.nodes.has(segment.startNodeId) && this.nodes.has(segment.endNodeId)) {
        const start = this.nodes.get(segment.startNodeId)!;
        const end = this.nodes.get(segment.endNodeId)!;
        const directMeters = haversineDistanceMeters(start.lat, start.lng, end.lat, end.lng);
        if (directMeters > 0) this.heuristicScale = Math.min(this.heuristicScale, segment.distanceMeters / directMeters);
        this.adjacencyList.get(segment.startNodeId)?.push({
          fromNodeId: segment.startNodeId,
          toNodeId: segment.endNodeId,
          distanceMeters: segment.distanceMeters,
          segment,
        });

        // Reverse edge if bidirectional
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

  public getHeuristicScale(): number {
    return Math.max(0, Math.min(1, this.heuristicScale));
  }

  /**
   * Performs rigorous integrity validation on the trail graph.
   */
  public validate(): GraphValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (this.nodes.size === 0) {
      errors.push('Graph contains no trail nodes.');
    }

    if (this.segments.size === 0) {
      errors.push('Graph contains no trail segments.');
    }

    let usableEdges = 0;

    for (const segment of this.segments.values()) {
      if (!this.nodes.has(segment.startNodeId)) {
        errors.push(`Segment "${segment.id}" references missing start node "${segment.startNodeId}".`);
      }
      if (!this.nodes.has(segment.endNodeId)) {
        errors.push(`Segment "${segment.id}" references missing end node "${segment.endNodeId}".`);
      }
      if (!Number.isFinite(segment.distanceMeters) || segment.distanceMeters <= 0) {
        errors.push(`Segment "${segment.id}" has invalid non-positive distance: ${segment.distanceMeters}m.`);
      }
      if (!segment.coordinates || segment.coordinates.length < 2) {
        warnings.push(`Segment "${segment.id}" has fewer than 2 geometry coordinate points.`);
      }

      if (segment.status === 'open') {
        usableEdges += segment.bidirectional ? 2 : 1;
      }
    }

    // Verify isolated nodes
    for (const [nodeId, edges] of this.adjacencyList.entries()) {
      if (edges.length === 0) {
        warnings.push(`Node "${nodeId}" has zero usable outbound trail connections.`);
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

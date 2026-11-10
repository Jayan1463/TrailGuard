/**
 * TRAILGUARD Mobile: Trail Graph Model & Usability Enforcement
 */

import { TrailNode, TrailSegment, TrailNetworkDataset } from '../../types/trail';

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

  constructor(dataset: TrailNetworkDataset) {
    this.areaName = dataset.areaName;
    this.disclaimer = dataset.disclaimer;
    this.initialize(dataset);
  }

  private initialize(dataset: TrailNetworkDataset): void {
    for (const node of dataset.nodes) {
      this.nodes.set(node.id, node);
      this.adjacencyList.set(node.id, []);
    }

    for (const segment of dataset.segments) {
      this.segments.set(segment.id, segment);

      // Usability rule: only 'open' segments form edges in the usable routing graph.
      // Closed and restricted segments are preserved for map display but excluded from routing.
      if (segment.status !== 'open') {
        continue;
      }

      if (this.nodes.has(segment.startNodeId) && this.nodes.has(segment.endNodeId)) {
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

  public validate(): GraphValidationResult {
    const errors: string[] = [];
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
      if (segment.distanceMeters <= 0) {
        errors.push(`Segment "${segment.id}" has invalid distance: ${segment.distanceMeters}m.`);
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

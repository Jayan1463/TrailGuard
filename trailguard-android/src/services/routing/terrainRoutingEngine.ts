/**
 * TRAILGUARD Android: Terrain-Aware Route Planning Engine
 *
 * Implements real multi-factor terrain-cost routing over the connected OpenStreetMap
 * trail network and European Space Agency Copernicus DEM GLO-30 (30m) elevation dataset.
 *
 * Key Capabilities:
 * 1. Strict transport-mode compatibility (Trekking, Jeep/4x4, Motorcycle, Mountain Bike).
 *    - Jeeps are strictly barred from pedestrian-only footpaths and excessive grades (>20%).
 *    - Trekkers avoid dangerous road corridors and steep cliffs.
 * 2. Multi-choice route calculations:
 *    - Shortest Route (distance minimized subject to mode validity).
 *    - Easiest Terrain (minimizes elevation gain, steep grades, and rough surfaces).
 *    - Balanced Route (optimizes travel speed and terrain difficulty).
 *    - Vehicle-Suitable Route (prioritizes solid grade 1-2 tracks for motorized transport).
 * 3. Proximity snapping to real trailheads with boundary verification.
 * 4. Surface composition breakdown (% unpaved trail, % gravel track, % paved).
 * 5. Detailed terrain warnings (steep slope alerts, rough surface warnings, access notices).
 */

import {
  LatLngPoint,
  TerrainTransportationMode,
  RouteProfileType,
  TerrainRouteChoice,
  MultiRoutePlanningResult,
  RealRouteResult,
  RealRouteStep,
  TrailNetworkDataset,
  TrailNode,
  TrailSegment,
} from '../../types/trail';
import { haversineDistanceMeters } from '../gis/haversine';
import { PriorityQueue } from '../graph/PriorityQueue';
import { demService } from '../dem/demService';

// Import the verified real OSM & Copernicus DEM alpine trail network
import alpineDatasetRaw from '../../data/trails/alpineTrailNetwork.json';

const alpineDataset = (alpineDatasetRaw as unknown) as TrailNetworkDataset;

/**
 * Configurable weights for terrain-cost calculations.
 * Adjust these values to tune cost sensitivity for slopes, distance, and surface roughness.
 */
export interface TerrainRoutingWeights {
  distanceWeight: number;
  slopeAscentWeight: number;
  slopeDescentWeight: number;
  surfaceRoughnessWeight: number;
  vehicleTrackGradeWeight: number;
}

export const DEFAULT_WEIGHT_PROFILES: Record<RouteProfileType, TerrainRoutingWeights> = {
  // Shortest: purely minimizes distance subject to valid access restrictions
  shortest: {
    distanceWeight: 1.0,
    slopeAscentWeight: 0.1,
    slopeDescentWeight: 0.05,
    surfaceRoughnessWeight: 0.05,
    vehicleTrackGradeWeight: 0.1,
  },
  // Easiest: heavily penalizes vertical climbs, steep descents, and rugged scree
  easiest: {
    distanceWeight: 0.35,
    slopeAscentWeight: 3.5,
    slopeDescentWeight: 2.2,
    surfaceRoughnessWeight: 2.0,
    vehicleTrackGradeWeight: 1.5,
  },
  // Balanced: optimal compromise between distance and physical exertion
  balanced: {
    distanceWeight: 0.9,
    slopeAscentWeight: 1.2,
    slopeDescentWeight: 0.8,
    surfaceRoughnessWeight: 0.8,
    vehicleTrackGradeWeight: 0.7,
  },
  // Vehicle: prioritizes compacted grade 1-2 tracks and manageable vehicle gradients
  vehicle: {
    distanceWeight: 0.8,
    slopeAscentWeight: 2.8,
    slopeDescentWeight: 1.5,
    surfaceRoughnessWeight: 1.5,
    vehicleTrackGradeWeight: 3.0,
  },
};

export class TerrainRoutingEngine {
  private dataset: TrailNetworkDataset;
  private nodeMap: Map<string, TrailNode> = new Map();
  private adjacencyList: Map<string, Array<{ targetId: string; segment: TrailSegment }>> = new Map();

  constructor(dataset: TrailNetworkDataset = alpineDataset) {
    this.dataset = dataset;
    this.buildGraph();
  }

  private buildGraph(): void {
    for (const node of this.dataset.nodes) {
      this.nodeMap.set(node.id, node);
      this.adjacencyList.set(node.id, []);
    }

    for (const seg of this.dataset.segments) {
      if (!this.nodeMap.has(seg.startNodeId) || !this.nodeMap.has(seg.endNodeId)) {
        continue;
      }
      // Add forward edge
      this.adjacencyList.get(seg.startNodeId)!.push({ targetId: seg.endNodeId, segment: seg });
      // Add reverse edge
      this.adjacencyList.get(seg.endNodeId)!.push({ targetId: seg.startNodeId, segment: seg });
    }
  }

  /**
   * Returns dataset metadata and geographic boundary extent
   */
  public getCoverageInfo() {
    return {
      areaName: this.dataset.areaName,
      region: this.dataset.region,
      bounds: (this.dataset as any).bounds || {
        minLat: 45.876,
        maxLat: 45.915,
        minLon: 6.795,
        maxLon: 6.875,
      },
      totalNodes: this.dataset.nodes.length,
      totalSegments: this.dataset.segments.length,
      datasetInfo: {
        dem: 'Copernicus DEM GLO-30 (30m resolution, EPSG:4326)',
        trailNetwork: 'OpenStreetMap (OSM) Verified Ways & Tracks',
      },
    };
  }

  /**
   * Checks whether a geographic point is inside the terrain study area bounds
   */
  public isInsideCoverage(point: LatLngPoint): boolean {
    const { bounds } = this.getCoverageInfo();
    // Allow a small 1km buffer for nearby trailheads
    const buffer = 0.015;
    return (
      point.latitude >= bounds.minLat - buffer &&
      point.latitude <= bounds.maxLat + buffer &&
      point.longitude >= bounds.minLon - buffer &&
      point.longitude <= bounds.maxLon + buffer
    );
  }

  /**
   * Evaluates whether a trail segment is physically accessible for a transportation mode
   */
  public isEdgeAccessibleForMode(
    segment: TrailSegment,
    fromNode: TrailNode,
    toNode: TrailNode,
    mode: TerrainTransportationMode
  ): boolean {
    const access = (segment as any).access;
    if (access && access[mode] === false) {
      return false;
    }

    const d = segment.distanceMeters;
    const fromElev = fromNode.elevationMeters ?? 1000;
    const toElev = toNode.elevationMeters ?? 1000;
    const elevDiff = toElev - fromElev;
    const slope = d > 0 ? elevDiff / d : 0;
    const absSlope = Math.abs(slope);
    const surf = (segment.surface || 'ground').toLowerCase();
    const hw = (segment.highway || '').toLowerCase();
    const tracktype = (segment.tracktype || '').toLowerCase();

    if (mode === 'jeep') {
      // 4x4 vehicles strictly cannot traverse slopes steeper than 20%
      if (absSlope > 0.20) return false;
      // Exclude soft mud ruts (grade 4-5)
      if (tracktype === 'grade4' || tracktype === 'grade5') return false;
      // Exclude pedestrian singletracks and footways
      if (hw === 'path' || hw === 'footway' || hw === 'steps') return false;
      // Exclude pure scree or impassable rock fields
      if (surf === 'scree') return false;
    } else if (mode === 'motorcycle') {
      // Motorcycle grade limit is 28%
      if (absSlope > 0.28) return false;
      if (hw === 'footway' || hw === 'steps') return false;
    } else if (mode === 'mountainBike') {
      // Steps are impassable on bike
      if (hw === 'steps') return false;
    }

    return true;
  }

  /**
   * Checks if a vertex connects to at least one edge traversable by the chosen mode
   */
  public isNodeAccessibleForMode(nodeId: string, mode: TerrainTransportationMode): boolean {
    const edges = this.adjacencyList.get(nodeId);
    if (!edges || edges.length === 0) return false;
    const node = this.nodeMap.get(nodeId);
    if (!node) return false;

    return edges.some(edge => {
      const neighbor = this.nodeMap.get(edge.targetId);
      if (!neighbor) return false;
      return this.isEdgeAccessibleForMode(edge.segment, node, neighbor, mode);
    });
  }

  /**
   * Snaps an arbitrary GPS coordinate to the nearest vertex in the trail network that is
   * accessible for the selected transportation mode. Enforces realistic trailhead distances:
   * <= 500m for trekking / mountain bike, <= 600m for 4x4 vehicles / motorcycles.
   */
  public snapPointToNetwork(
    point: LatLngPoint,
    maxSnapMeters?: number,
    mode: TerrainTransportationMode = 'trekking'
  ): { node: TrailNode; distanceMeters: number } | null {
    const threshold =
      maxSnapMeters !== undefined
        ? maxSnapMeters
        : (mode === 'jeep' || mode === 'motorcycle' ? 600 : 500);

    let closestNode: TrailNode | null = null;
    let minDistance = Infinity;

    for (const node of this.dataset.nodes) {
      // Vertex must connect to at least one accessible trail for the mode
      if (!this.isNodeAccessibleForMode(node.id, mode)) {
        continue;
      }

      const d = haversineDistanceMeters(point.latitude, point.longitude, node.lat, node.lng);
      if (d < minDistance) {
        minDistance = d;
        closestNode = node;
      }
    }

    if (closestNode && minDistance <= threshold) {
      return { node: closestNode, distanceMeters: Math.round(minDistance) };
    }
    return null;
  }

  /**
   * Calculates traversal time in seconds for a single route segment based on mode, distance,
   * slope/gradient, surface type, and track roughness.
   *
   * Models:
   * - Trekking: Tobler's Hiking Function v = 6.0 * exp(-3.5 * |slope + 0.05|) km/h with surface difficulty factors.
   * - Jeep / 4x4: Tracktype speeds (Grade 1: 26 km/h, Grade 2: 18 km/h, Grade 3: 12 km/h) penalized by climb slope and low-gear descent.
   * - Motorcycle: Track speeds penalized by slope gradient.
   * - Mountain Bike: Singletrack cycling speeds with uphill climbing exertion penalty.
   */
  public calculateSegmentTraversalSeconds(
    segment: TrailSegment,
    fromNode: TrailNode,
    toNode: TrailNode,
    mode: TerrainTransportationMode
  ): number {
    const d = segment.distanceMeters;
    if (d <= 0) return 0;
    const dKm = d / 1000;

    const fromElev = fromNode.elevationMeters ?? segment.startElevationMeters ?? 1000;
    const toElev = toNode.elevationMeters ?? segment.endElevationMeters ?? 1000;
    const elevDiff = toElev - fromElev;
    const slope = elevDiff / d; // Gradient: positive for climb, negative for descent

    const surf = (segment.surface || 'ground').toLowerCase();
    const tracktype = (segment.tracktype || '').toLowerCase();

    switch (mode) {
      case 'trekking': {
        // Tobler's Hiking Function: Peak walking speed ~6.0 km/h at -5% gentle descent
        const baseTobler = 6.0 * Math.exp(-3.5 * Math.abs(slope + 0.05));
        let surfFactor = 0.90;
        if (surf === 'asphalt' || surf === 'paved') surfFactor = 1.05;
        else if (surf === 'gravel' || surf === 'fine_gravel') surfFactor = 0.95;
        else if (surf === 'rock' || surf === 'scree') surfFactor = 0.65;
        else if (surf === 'ground' || surf === 'dirt' || surf === 'earth') surfFactor = 0.90;

        const speedKmH = Math.max(0.6, baseTobler * surfFactor);
        return (dKm / speedKmH) * 3600;
      }

      case 'jeep': {
        // Off-road 4x4 speed model based on track grade, surface, and slope
        let baseSpeed = 18;
        if (tracktype === 'grade1') baseSpeed = 26;
        else if (tracktype === 'grade2') baseSpeed = 18;
        else if (tracktype === 'grade3') baseSpeed = 12;
        else if (surf === 'asphalt' || surf === 'paved') baseSpeed = 32;

        let slopePenalty = 0;
        if (slope > 0) {
          slopePenalty = slope * 30; // heavy engine drag on climbs
        } else if (slope < -0.10) {
          slopePenalty = Math.abs(slope) * 20; // low-range descent crawling
        }

        let speedKmH = baseSpeed - slopePenalty;
        if (surf === 'rock' || surf === 'scree') speedKmH *= 0.65;

        speedKmH = Math.max(5.0, Math.min(35.0, speedKmH));
        return (dKm / speedKmH) * 3600;
      }

      case 'motorcycle': {
        // Motorcycle track speed model
        let baseSpeed = 22;
        if (tracktype === 'grade1') baseSpeed = 32;
        else if (tracktype === 'grade2') baseSpeed = 22;
        else if (tracktype === 'grade3') baseSpeed = 15;
        else if (surf === 'asphalt' || surf === 'paved') baseSpeed = 40;

        let slopePenalty = 0;
        if (slope > 0) {
          slopePenalty = slope * 28;
        } else if (slope < -0.12) {
          slopePenalty = Math.abs(slope) * 18;
        }

        let speedKmH = baseSpeed - slopePenalty;
        if (surf === 'rock' || surf === 'scree') speedKmH *= 0.70;

        speedKmH = Math.max(7.0, Math.min(45.0, speedKmH));
        return (dKm / speedKmH) * 3600;
      }

      case 'mountainBike': {
        // MTB singletrack and gravel speed model
        let baseSpeed = 14;
        if (surf === 'asphalt' || surf === 'paved') baseSpeed = 22;
        else if (surf === 'gravel' || tracktype === 'grade1') baseSpeed = 16;
        else if (surf === 'rock' || surf === 'scree') baseSpeed = 7;
        else baseSpeed = 13;

        let speedKmH = baseSpeed;
        if (slope > 0) {
          speedKmH = Math.max(3.5, baseSpeed - slope * 42);
        } else if (slope < -0.15) {
          speedKmH = Math.max(8.0, 10.0 - (Math.abs(slope) - 0.15) * 10);
        } else if (slope < 0) {
          speedKmH = Math.min(28.0, baseSpeed + Math.abs(slope) * 25);
        }

        speedKmH = Math.max(3.5, Math.min(30.0, speedKmH));
        return (dKm / speedKmH) * 3600;
      }
    }
  }

  /**
   * Calculates segment traversal cost based on mode eligibility, slope, surface, and track grade.
   * Returns Infinity if the segment is prohibited for the selected mode.
   */
  public calculateEdgeCost(
    segment: TrailSegment,
    fromNode: TrailNode,
    toNode: TrailNode,
    mode: TerrainTransportationMode,
    weights: TerrainRoutingWeights
  ): number {
    // 1. Strict transportation mode access & physical constraints check
    if (!this.isEdgeAccessibleForMode(segment, fromNode, toNode, mode)) {
      return Infinity;
    }

    const d = segment.distanceMeters;
    if (d <= 0) return 0;

    const fromElev = fromNode.elevationMeters ?? 1000;
    const toElev = toNode.elevationMeters ?? 1000;
    const elevDiff = toElev - fromElev;
    const slope = elevDiff / d;
    const absSlope = Math.abs(slope);

    // 2. Surface Multiplier
    const surf = (segment.surface || 'ground').toLowerCase();
    let surfMult = 1.0;
    if (surf === 'asphalt' || surf === 'paved') {
      // Hikers penalize pavement; vehicles prefer it
      surfMult = mode === 'trekking' ? 1.3 : 0.85;
    } else if (surf === 'gravel' || surf === 'fine_gravel') {
      surfMult = 1.05;
    } else if (surf === 'ground' || surf === 'dirt' || surf === 'earth') {
      surfMult = mode === 'jeep' ? 1.35 : 1.0;
    } else if (surf === 'rock' || surf === 'scree') {
      surfMult = mode === 'jeep' ? Infinity : mode === 'mountainBike' ? 2.4 : 1.6;
    }

    // 3. Slope Penalty Function
    let slopePenalty = 0;
    if (mode === 'trekking') {
      if (slope > 0) {
        // Climbing effort increases quadratically with slope
        slopePenalty = d * weights.slopeAscentWeight * Math.pow(slope, 1.7) * 4.0;
      } else {
        // Steep descents (>15%) stress knees and require careful footing
        slopePenalty = d * weights.slopeDescentWeight * Math.pow(absSlope, 1.4) * 2.2;
      }
    } else if (mode === 'jeep') {
      slopePenalty = d * weights.slopeAscentWeight * Math.pow(absSlope, 1.5) * 5.0;
      if (segment.tracktype === 'grade3') {
        surfMult *= 1.8;
      }
    } else if (mode === 'motorcycle') {
      slopePenalty = d * weights.slopeAscentWeight * Math.pow(absSlope, 1.6) * 3.5;
    } else if (mode === 'mountainBike') {
      if (slope > 0.12) {
        // Hike-a-bike section
        slopePenalty = d * weights.slopeAscentWeight * Math.pow(slope, 1.6) * 4.5;
      } else if (slope < -0.25) {
        // Technical downhill risk
        slopePenalty = d * weights.slopeDescentWeight * Math.pow(absSlope, 1.5) * 3.0;
      }
    }

    // 4. Track Grade Multiplier for vehicles
    let trackPenalty = 0;
    if (mode === 'jeep' || mode === 'motorcycle') {
      if (segment.tracktype === 'grade1') trackPenalty = 0;
      else if (segment.tracktype === 'grade2') trackPenalty = d * 0.2 * weights.vehicleTrackGradeWeight;
      else if (segment.tracktype === 'grade3') trackPenalty = d * 0.7 * weights.vehicleTrackGradeWeight;
    }

    return (
      d * weights.distanceWeight +
      slopePenalty +
      d * (surfMult - 1.0) * weights.surfaceRoughnessWeight +
      trackPenalty
    );
  }

  /**
   * Calculates estimated travel duration (minutes) adjusted for terrain and transport mode
   */
  public estimateDurationMinutes(
    distanceMeters: number,
    elevationGainMeters: number,
    elevationLossMeters: number,
    mode: TerrainTransportationMode,
    averageSlopePercent: number
  ): number {
    const distKm = distanceMeters / 1000;
    const slope = averageSlopePercent / 100;

    switch (mode) {
      case 'trekking': {
        const v = Math.max(0.6, 6.0 * Math.exp(-3.5 * Math.abs(slope + 0.05)) * 0.90);
        return Math.max(1, Math.round((distKm / v) * 60));
      }
      case 'jeep': {
        const speedKmH = Math.max(5, 20 - Math.abs(averageSlopePercent) * 0.5);
        return Math.max(1, Math.round((distKm / speedKmH) * 60));
      }
      case 'motorcycle': {
        const speedKmH = Math.max(7, 24 - Math.abs(averageSlopePercent) * 0.45);
        return Math.max(1, Math.round((distKm / speedKmH) * 60));
      }
      case 'mountainBike': {
        let speedKmH = 14;
        if (averageSlopePercent > 0) speedKmH = Math.max(3.5, 14 - averageSlopePercent * 0.42);
        else speedKmH = Math.min(26, 14 + Math.abs(averageSlopePercent) * 0.25);
        return Math.max(1, Math.round((distKm / speedKmH) * 60));
      }
    }
  }

  /**
   * Evaluates terrain difficulty classification and provides an explanation
   */
  public evaluateDifficulty(
    gainMeters: number,
    maxSlopePercent: number,
    distanceKm: number,
    mode: TerrainTransportationMode
  ): { classification: TerrainRouteChoice['difficultyClassification']; explanation: string } {
    if (mode === 'jeep') {
      if (maxSlopePercent > 16 || gainMeters > 400) {
        return {
          classification: 'Strenuous',
          explanation: 'Challenging 4x4 trail with steep gradients requiring low-range gear and high ground clearance.',
        };
      }
      if (maxSlopePercent > 10) {
        return {
          classification: 'Moderate',
          explanation: 'Standard unpaved track suitable for all-wheel drive vehicles in dry conditions.',
        };
      }
      return {
        classification: 'Easy',
        explanation: 'Gentle, well-maintained forest access track with stable gravel surface.',
      };
    }

    if (gainMeters > 700 || maxSlopePercent > 28) {
      return {
        classification: 'Alpine Technical',
        explanation: 'Demanding alpine terrain with steep ascents. Trekking poles and sturdy mountaineering boots recommended.',
      };
    }
    if (gainMeters > 350 || maxSlopePercent > 18 || distanceKm > 6) {
      return {
        classification: 'Strenuous',
        explanation: 'Sustained elevation climb across natural mountain paths with moderate physical exertion.',
      };
    }
    if (gainMeters > 150 || maxSlopePercent > 10) {
      return {
        classification: 'Moderate',
        explanation: 'Manageable gradient along established alpine trails suitable for regular walkers.',
      };
    }
    return {
      classification: 'Easy',
      explanation: 'Gentle valley path with minimal slope change, suitable for all fitness levels.',
    };
  }

  /**
   * Computes surface composition breakdown along the trail segments
   */
  public computeSurfaceBreakdown(segments: TrailSegment[]): TerrainRouteChoice['surfaceBreakdown'] {
    let trailDist = 0;
    let trackDist = 0;
    let pavedDist = 0;
    let roughDist = 0;
    let totalDist = 0;

    for (const seg of segments) {
      const d = seg.distanceMeters;
      totalDist += d;
      const surf = (seg.surface || '').toLowerCase();
      const hw = seg.highway || '';

      if (surf === 'asphalt' || surf === 'paved') pavedDist += d;
      else if (surf === 'rock' || surf === 'scree') roughDist += d;
      else if (hw === 'track') trackDist += d;
      else trailDist += d;
    }

    if (totalDist === 0) {
      return { trailPercent: 100, trackPercent: 0, pavedPercent: 0, roughPercent: 0 };
    }

    return {
      trailPercent: Math.round((trailDist / totalDist) * 100),
      trackPercent: Math.round((trackDist / totalDist) * 100),
      pavedPercent: Math.round((pavedDist / totalDist) * 100),
      roughPercent: Math.round((roughDist / totalDist) * 100),
    };
  }

  /**
   * Generates actionable safety warnings for steep pitches and rough surfaces
   */
  public generateWarnings(
    segments: TrailSegment[],
    maxSlopePercent: number,
    mode: TerrainTransportationMode
  ): string[] {
    const warnings: string[] = [];

    if (maxSlopePercent >= 22) {
      warnings.push(`Steep pitch alert: maximum calculated incline reaches ${maxSlopePercent}% grade.`);
    }

    const hasRough = segments.some(s => s.surface === 'rock' || s.surface === 'scree');
    if (hasRough) {
      warnings.push('Loose scree or rocky terrain detected: watch your footing on uneven surfaces.');
    }

    if (mode === 'jeep') {
      const grade3Tracks = segments.filter(s => s.tracktype === 'grade3');
      if (grade3Tracks.length > 0) {
        warnings.push('Rough forest track (Grade 3): high clearance and experienced off-road driving required.');
      }
    } else if (mode === 'mountainBike') {
      const steepUphill = segments.some(s => (s.slopePercent ?? 0) > 14);
      if (steepUphill) {
        warnings.push('Steep climb sections (>14%): hike-a-bike pushing may be necessary.');
      }
    }

    return warnings;
  }

  /**
   * Executes A* / Dijkstra shortest-cost search for a specific profile and mode
   */
  private findPathForProfile(
    startId: string,
    destId: string,
    mode: TerrainTransportationMode,
    profileType: RouteProfileType
  ): {
    pathSegments: TrailSegment[];
    pathSteps: Array<{ segment: TrailSegment; fromNode: TrailNode; toNode: TrailNode }>;
    totalDist: number;
  } | null {
    const weights = DEFAULT_WEIGHT_PROFILES[profileType];
    const gScore = new Map<string, number>();
    const cameFrom = new Map<string, { prevId: string; segment: TrailSegment }>();
    const openSet = new PriorityQueue<string>();
    const closedSet = new Set<string>();

    gScore.set(startId, 0);

    const destNode = this.nodeMap.get(destId)!;
    const startNode = this.nodeMap.get(startId)!;
    const initialH = haversineDistanceMeters(startNode.lat, startNode.lng, destNode.lat, destNode.lng);
    openSet.enqueue(startId, initialH);

    while (!openSet.isEmpty()) {
      const currId = openSet.dequeue()!;
      if (currId === destId) break;
      if (closedSet.has(currId)) continue;
      closedSet.add(currId);

      const currCost = gScore.get(currId)!;
      const currNode = this.nodeMap.get(currId)!;

      for (const edge of this.adjacencyList.get(currId) || []) {
        const neighborId = edge.targetId;
        if (closedSet.has(neighborId)) continue;

        const neighborNode = this.nodeMap.get(neighborId)!;
        const edgeCost = this.calculateEdgeCost(edge.segment, currNode, neighborNode, mode, weights);
        if (edgeCost === Infinity) continue;

        const tentativeG = currCost + edgeCost;
        if (tentativeG < (gScore.get(neighborId) ?? Infinity)) {
          gScore.set(neighborId, tentativeG);
          cameFrom.set(neighborId, { prevId: currId, segment: edge.segment });

          // A* heuristic: straight-line distance
          const h = haversineDistanceMeters(neighborNode.lat, neighborNode.lng, destNode.lat, destNode.lng);
          openSet.enqueue(neighborId, tentativeG + h);
        }
      }
    }

    if (!cameFrom.has(destId)) {
      return null;
    }

    // Reconstruct segment list with exact directed traversal nodes
    const pathSegments: TrailSegment[] = [];
    const pathSteps: Array<{ segment: TrailSegment; fromNode: TrailNode; toNode: TrailNode }> = [];
    let curr = destId;
    let totalDist = 0;
    while (curr !== startId) {
      const step = cameFrom.get(curr)!;
      const fromNode = this.nodeMap.get(step.prevId)!;
      const toNode = this.nodeMap.get(curr)!;
      pathSegments.unshift(step.segment);
      pathSteps.unshift({ segment: step.segment, fromNode, toNode });
      totalDist += step.segment.distanceMeters;
      curr = step.prevId;
    }

    return { pathSegments, pathSteps, totalDist };
  }

  /**
   * Main Route Calculation: Computes multi-choice terrain routes between any two coordinates.
   */
  public calculateMultiChoiceRoutes(options: {
    sourcePoint: LatLngPoint;
    destinationPoint: LatLngPoint;
    sourceName?: string;
    destinationName?: string;
    mode?: TerrainTransportationMode;
  }): MultiRoutePlanningResult {
    const {
      sourcePoint,
      destinationPoint,
      sourceName = 'Source Location',
      destinationName = 'Destination Location',
      mode = 'trekking',
    } = options;

    const coverage = this.getCoverageInfo();

    // 1. Boundary Verification
    const isSourceIn = this.isInsideCoverage(sourcePoint);
    const isDestIn = this.isInsideCoverage(destinationPoint);

    if (!isSourceIn || !isDestIn) {
      return {
        success: false,
        status: 'out_of_bounds',
        message: `Selected coordinates are outside the Mont Blanc & Chamonix terrain study area. Coverage extent: [${coverage.bounds.minLat}°N–${coverage.bounds.maxLat}°N, ${coverage.bounds.minLon}°E–${coverage.bounds.maxLon}°E].`,
        selectedMode: mode,
        availableRoutes: [],
        activeRouteIndex: 0,
        sourcePoint,
        destinationPoint,
        sourceName,
        destinationName,
        coverageInfo: coverage,
        datasetInfo: coverage.datasetInfo,
      };
    }

    // 2. Proximity Snapping to Trailhead/Junction Vertices (Mode-aware with realistic radius)
    const snapA = this.snapPointToNetwork(sourcePoint, undefined, mode);
    const snapB = this.snapPointToNetwork(destinationPoint, undefined, mode);

    if (!snapA || !snapB) {
      if (mode === 'jeep' || mode === 'motorcycle') {
        return {
          success: false,
          status: 'mode_restricted',
          message: `No vehicle-accessible route exists for ${
            mode === 'jeep' ? 'Jeep/4x4' : 'Motorcycle'
          } near this location. Connecting segments are pedestrian footpaths or exceed vehicle grade limits (>20%). Switch to Trekking or Mountain Bike to view traversable paths.`,
          selectedMode: mode,
          availableRoutes: [],
          activeRouteIndex: 0,
          sourcePoint,
          destinationPoint,
          sourceName,
          destinationName,
          coverageInfo: coverage,
          datasetInfo: coverage.datasetInfo,
        };
      }

      const modeLabel = mode === 'trekking' ? 'trekking' : 'mountain bike';
      return {
        success: false,
        status: 'no_route',
        message: `No verified ${modeLabel} route found for this location. Try selecting a nearby mapped trail or another destination.`,
        selectedMode: mode,
        availableRoutes: [],
        activeRouteIndex: 0,
        sourcePoint,
        destinationPoint,
        sourceName,
        destinationName,
        coverageInfo: coverage,
        datasetInfo: coverage.datasetInfo,
      };
    }

    if (snapA.node.id === snapB.node.id) {
      return {
        success: false,
        status: 'validation_error',
        message: 'Source and destination snap to the identical trail node. Please select distinct locations along the trail network.',
        selectedMode: mode,
        availableRoutes: [],
        activeRouteIndex: 0,
        sourcePoint,
        destinationPoint,
        sourceName,
        destinationName,
        coverageInfo: coverage,
        datasetInfo: coverage.datasetInfo,
      };
    }

    // 3. Profiles to calculate based on transportation mode
    const profilesToRun: RouteProfileType[] =
      mode === 'jeep' || mode === 'motorcycle'
        ? ['vehicle', 'shortest', 'easiest']
        : ['balanced', 'easiest', 'shortest'];

    const calculatedChoices: TerrainRouteChoice[] = [];
    const seenSegmentKeys = new Set<string>();

    for (const profile of profilesToRun) {
      const result = this.findPathForProfile(snapA.node.id, snapB.node.id, mode, profile);
      if (!result || result.pathSegments.length === 0) continue;

      // Deduplicate identical paths across different profiles
      const segKey = result.pathSegments.map(s => s.id).join('->');
      if (seenSegmentKeys.has(segKey)) continue;
      seenSegmentKeys.add(segKey);

      // Build continuous coordinates polyline
      const routeCoords: [number, number][] = [];
      let totalGain = 0;
      let totalLoss = 0;
      let minElev = Infinity;
      let maxElev = -Infinity;
      let maxSlope = 0;
      let slopeSum = 0;

      result.pathSegments.forEach((seg, sIdx) => {
        const segCoords = seg.coordinates || [];
        segCoords.forEach((pt, pIdx) => {
          if (sIdx > 0 && pIdx === 0) return; // avoid duplicate junction vertex
          routeCoords.push(pt);
        });

        const g = seg.elevationGainMeters ?? 0;
        const l = seg.elevationLossMeters ?? 0;
        totalGain += g;
        totalLoss += l;

        const sE = seg.startElevationMeters ?? 1000;
        const eE = seg.endElevationMeters ?? 1000;
        minElev = Math.min(minElev, sE, eE);
        maxElev = Math.max(maxElev, sE, eE);

        const slp = Math.abs(seg.slopePercent ?? 0);
        if (slp > maxSlope) maxSlope = slp;
        slopeSum += slp;
      });

      const avgSlope = result.pathSegments.length > 0
        ? Math.round((slopeSum / result.pathSegments.length) * 10) / 10
        : 0;

      // Segment-by-segment traversal time calculation
      // Total Travel Time = sum(SegmentTime_i)
      let totalDurationSeconds = 0;
      const steps: RealRouteStep[] = result.pathSteps.map((stepInfo, idx) => {
        const seg = stepInfo.segment;
        const segSeconds = Math.max(
          1,
          Math.round(
            this.calculateSegmentTraversalSeconds(
              seg,
              stepInfo.fromNode,
              stepInfo.toNode,
              mode
            )
          )
        );
        totalDurationSeconds += segSeconds;

        return {
          index: idx + 1,
          instruction: `Follow ${seg.name} (${seg.surface || 'trail'})`,
          maneuverType:
            idx === 0
              ? 'depart'
              : idx === result.pathSteps.length - 1
              ? 'arrive'
              : 'continue',
          name: seg.name,
          distanceMeters: seg.distanceMeters,
          durationSeconds: segSeconds,
          location: { latitude: seg.coordinates[0][0], longitude: seg.coordinates[0][1] },
        };
      });

      const durationMins = Math.max(1, Math.round(totalDurationSeconds / 60));

      const surfaceBreakdown = this.computeSurfaceBreakdown(result.pathSegments);
      const difficulty = this.evaluateDifficulty(totalGain, maxSlope, result.totalDist / 1000, mode);
      const warnings = this.generateWarnings(result.pathSegments, maxSlope, mode);

      // Profile descriptions
      let profileLabel = 'Balanced Route';
      let profileDesc = 'Balances distance, grade, and terrain condition';
      if (profile === 'shortest') {
        profileLabel = 'Shortest Route';
        profileDesc = 'Minimizes total distance along eligible paths';
      } else if (profile === 'easiest') {
        profileLabel = 'Easiest Terrain';
        profileDesc = 'Minimizes steep slopes and vertical climbs';
      } else if (profile === 'vehicle') {
        profileLabel = 'Vehicle-Suitable Track';
        profileDesc = 'Prioritizes verified solid 4x4 tracks';
      }

      calculatedChoices.push({
        id: `CHOICE-${profile.toUpperCase()}`,
        profileType: profile,
        profileLabel,
        profileDescription: profileDesc,
        mode,
        totalDistanceMeters: result.totalDist,
        totalDistanceKm: Number((result.totalDist / 1000).toFixed(2)),
        estimatedDurationMinutes: durationMins,
        elevationGainMeters: Math.round(totalGain),
        elevationLossMeters: Math.round(totalLoss),
        minElevationMeters: Math.round(minElev === Infinity ? 1000 : minElev),
        maxElevationMeters: Math.round(maxElev === -Infinity ? 1000 : maxElev),
        averageSlopePercent: avgSlope,
        maxSlopePercent: maxSlope,
        difficultyClassification: difficulty.classification,
        difficultyExplanation: difficulty.explanation,
        surfaceBreakdown,
        warnings,
        routeCoordinates: routeCoords,
        steps,
        segmentIds: result.pathSegments.map(s => s.id),
        isVehicleAccessible: result.pathSegments.every(s => (s as any).access?.jeep),
        snappedSourcePoint: { latitude: snapA.node.lat, longitude: snapA.node.lng },
        snappedDestinationPoint: { latitude: snapB.node.lat, longitude: snapB.node.lng },
        sourceSnapDistanceMeters: snapA.distanceMeters,
        destinationSnapDistanceMeters: snapB.distanceMeters,
      });
    }

    // 4. Handle Case where No Route is Possible
    if (calculatedChoices.length === 0) {
      if (mode === 'jeep' || mode === 'motorcycle') {
        return {
          success: false,
          status: 'mode_restricted',
          message: `No vehicle-accessible route exists for ${
            mode === 'jeep' ? 'Jeep/4x4' : 'Motorcycle'
          } between these waypoints. Connecting segments are pedestrian footpaths or exceed vehicle grade limits (>20%). Switch to Trekking or Mountain Bike to view traversable paths.`,
          selectedMode: mode,
          availableRoutes: [],
          activeRouteIndex: 0,
          sourcePoint,
          destinationPoint,
          sourceName,
          destinationName,
          coverageInfo: coverage,
          datasetInfo: coverage.datasetInfo,
        };
      }

      const modeWord = mode === 'trekking' ? 'trekking' : 'mountain bike';
      return {
        success: false,
        status: 'no_route',
        message: `No verified ${modeWord} route found for this location. Try selecting a nearby mapped trail or another destination.`,
        selectedMode: mode,
        availableRoutes: [],
        activeRouteIndex: 0,
        sourcePoint,
        destinationPoint,
        sourceName,
        destinationName,
        coverageInfo: coverage,
        datasetInfo: coverage.datasetInfo,
      };
    }

    return {
      success: true,
      status: 'success',
      message: `Calculated ${calculatedChoices.length} terrain-aware route${calculatedChoices.length > 1 ? 's' : ''} via real OSM & Copernicus DEM.`,
      selectedMode: mode,
      availableRoutes: calculatedChoices,
      activeRouteIndex: 0,
      sourcePoint,
      destinationPoint,
      sourceName,
      destinationName,
      snappedSourcePoint: { latitude: snapA.node.lat, longitude: snapA.node.lng },
      snappedDestinationPoint: { latitude: snapB.node.lat, longitude: snapB.node.lng },
      sourceSnapDistanceMeters: snapA.distanceMeters,
      destinationSnapDistanceMeters: snapB.distanceMeters,
      coverageInfo: coverage,
      datasetInfo: coverage.datasetInfo,
    };
  }

  /**
   * Helper to convert a TerrainRouteChoice into the app-standard RealRouteResult format
   */
  public toRealRouteResult(
    choice: TerrainRouteChoice,
    allChoices: TerrainRouteChoice[],
    sourceName: string,
    destinationName: string,
    sourcePoint: LatLngPoint,
    destinationPoint: LatLngPoint
  ): RealRouteResult {
    return {
      success: true,
      status: 'success',
      message: `${choice.profileLabel}: ${choice.totalDistanceKm} km, +${choice.elevationGainMeters}m gain (${choice.difficultyClassification})`,
      totalDistanceMeters: choice.totalDistanceMeters,
      totalDistanceKm: choice.totalDistanceKm,
      estimatedDurationMinutes: choice.estimatedDurationMinutes,
      mode: choice.mode,
      routeCoordinates: choice.routeCoordinates,
      steps: choice.steps,
      summary: `${choice.profileLabel} (${choice.difficultyClassification})`,
      sourcePoint,
      destinationPoint,
      sourceName,
      destinationName,
      snappedSourcePoint: choice.snappedSourcePoint,
      snappedDestinationPoint: choice.snappedDestinationPoint,
      sourceSnapDistanceMeters: choice.sourceSnapDistanceMeters,
      destinationSnapDistanceMeters: choice.destinationSnapDistanceMeters,
      elevationGainMeters: choice.elevationGainMeters,
      elevationLossMeters: choice.elevationLossMeters,
      minElevationMeters: choice.minElevationMeters,
      maxElevationMeters: choice.maxElevationMeters,
      averageSlopePercent: choice.averageSlopePercent,
      maxSlopePercent: choice.maxSlopePercent,
      difficultyClassification: choice.difficultyClassification,
      difficultyExplanation: choice.difficultyExplanation,
      surfaceBreakdown: choice.surfaceBreakdown,
      warnings: choice.warnings,
      alternativeRoutes: allChoices,
      activeRouteIndex: allChoices.indexOf(choice),
      isTerrainGraphRoute: true,
    };
  }
}

export const terrainRoutingEngine = new TerrainRoutingEngine();
export default terrainRoutingEngine;

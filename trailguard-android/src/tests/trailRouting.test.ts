import { describe, it, expect, vi, beforeEach } from 'vitest';
import { haversineDistanceMeters } from '../services/gis/haversine';
import { snapPointToNearestTrailNode } from '../services/gis/trailSnapping';
import { TrailGraph } from '../services/graph/TrailGraph';
import { findShortestPathAStar } from '../services/routing/astar';
import { findShortestPathDijkstra } from '../services/routing/dijkstra';
import { planRoute } from '../services/routing/routeService';
import { exportToGeoJSON, exportToGPX } from '../services/export/routeExport';
import { savedRoutesStorage } from '../services/storage/savedRoutesStorage';
import { sampleTrailData } from '../data/sampleTrailData';

// Mock AsyncStorage for headless Vitest testing
const mockStorage: Record<string, string> = {};
vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: vi.fn(async (key: string) => mockStorage[key] || null),
    setItem: vi.fn(async (key: string, value: string) => {
      mockStorage[key] = value;
    }),
    removeItem: vi.fn(async (key: string) => {
      delete mockStorage[key];
    }),
    clear: vi.fn(async () => {
      Object.keys(mockStorage).forEach((k) => delete mockStorage[k]);
    }),
  },
}));

describe('TRAILGUARD Module 1: Comprehensive Test Suite', () => {
  beforeEach(() => {
    Object.keys(mockStorage).forEach((k) => delete mockStorage[k]);
  });

  // 1. Haversine Distance Calculation
  describe('Haversine GIS Geodesic Distance', () => {
    it('calculates zero distance between identical points', () => {
      const d = haversineDistanceMeters(46.5385, 8.4182, 46.5385, 8.4182);
      expect(d).toBe(0);
    });

    it('is symmetric: dist(A, B) === dist(B, A)', () => {
      const d1 = haversineDistanceMeters(46.5385, 8.4182, 46.5535, 8.4278);
      const d2 = haversineDistanceMeters(46.5535, 8.4278, 46.5385, 8.4182);
      expect(d1).toBeCloseTo(d2, 5);
      expect(d1).toBeGreaterThan(1000);
    });

    it('satisfies admissibility: straight-line distance is <= actual trail distance', () => {
      // Direct haversine distance between N-01 and N-02
      const straightLine = haversineDistanceMeters(46.5385, 8.4182, 46.5452, 8.4315);
      // Actual segment S-01 distance in dataset
      const segS01 = sampleTrailData.segments.find((s) => s.id === 'S-01')!;
      expect(straightLine).toBeLessThanOrEqual(segS01.distanceMeters);
    });
  });

  // 2. Trail Snapping & Proximity Threshold
  describe('Proximity Snapping to Trail Network', () => {
    it('snaps coordinates within 1000m to the closest trail node', () => {
      // Tap slightly offset from N-01 (46.5385, 8.4182) by ~40m
      const tapPoint = { latitude: 46.5388, longitude: 8.4185 };
      const snap = snapPointToNearestTrailNode(tapPoint, sampleTrailData, 1000);

      expect(snap.isWithinThreshold).toBe(true);
      expect(snap.snappedNode.id).toBe('N-01');
      expect(snap.distanceMeters).toBeLessThan(100);
      expect(snap.distanceMeters).toBeGreaterThan(0);
    });

    it('rejects coordinates exceeding 1000m threshold with safety warning', () => {
      // Far point outside Silverpine reserve
      const farPoint = { latitude: 47.05, longitude: 9.50 };
      const snap = snapPointToNearestTrailNode(farPoint, sampleTrailData, 1000);

      expect(snap.isWithinThreshold).toBe(false);
      expect(snap.distanceMeters).toBeGreaterThan(1000);
      expect(snap.message).toContain('outside the Silverpine Alpine Reserve trail network');
    });
  });

  // 3. Graph Construction & Hazard Edge Exclusion
  describe('Graph Construction and Hazard Edge Exclusion', () => {
    it('builds graph and excludes closed segment S-07 (rockfall hazard)', () => {
      const graph = new TrailGraph(sampleTrailData);
      // S-07 connects N-04 and N-08, but S-07 is closed
      const neighborsN04 = graph.getNeighbors('N-04');
      const edgeToN08 = neighborsN04.find((e) => e.targetNodeId === 'N-08');
      expect(edgeToN08).toBeUndefined();
    });

    it('excludes restricted segment S-14 (seasonal flood risk)', () => {
      const graph = new TrailGraph(sampleTrailData);
      // S-14 connects N-07 and N-09, but S-14 is restricted
      const neighborsN07 = graph.getNeighbors('N-07');
      const edgeToN09 = neighborsN07.find((e) => e.targetNodeId === 'N-09');
      expect(edgeToN09).toBeUndefined();
    });

    it('correctly maps bidirectional connections for open trails', () => {
      const graph = new TrailGraph(sampleTrailData);
      // S-01 connects N-01 and N-02
      const neighborsFromN01 = graph.getNeighbors('N-01');
      const neighborsFromN02 = graph.getNeighbors('N-02');

      expect(neighborsFromN01.some((e) => e.targetNodeId === 'N-02')).toBe(true);
      expect(neighborsFromN02.some((e) => e.targetNodeId === 'N-01')).toBe(true);
    });
  });

  // 4. A* and Dijkstra Algorithm Search
  describe('Shortest Path Calculations: A* and Dijkstra', () => {
    it('A* finds path from Pine Valley Trailhead (N-01) to Cedar Ridge Junction (N-04)', () => {
      const graph = new TrailGraph(sampleTrailData);
      const result = findShortestPathAStar(graph, 'N-01', 'N-04');

      expect(result.success).toBe(true);
      expect(result.pathNodeIds[0]).toBe('N-01');
      expect(result.pathNodeIds[result.pathNodeIds.length - 1]).toBe('N-04');
      expect(result.totalDistanceMeters).toBeGreaterThan(0);
      expect(result.steps.length).toBeGreaterThanOrEqual(2);
    });

    it('Dijkstra finds path from Pine Valley Trailhead (N-01) to Cedar Ridge Junction (N-04)', () => {
      const graph = new TrailGraph(sampleTrailData);
      const result = findShortestPathDijkstra(graph, 'N-01', 'N-04');

      expect(result.success).toBe(true);
      expect(result.pathNodeIds[0]).toBe('N-01');
      expect(result.pathNodeIds[result.pathNodeIds.length - 1]).toBe('N-04');
      expect(result.totalDistanceMeters).toBeGreaterThan(0);
    });

    it('verifies cost equivalence between A* and Dijkstra', () => {
      const graph = new TrailGraph(sampleTrailData);
      const astar = findShortestPathAStar(graph, 'N-01', 'N-08');
      const dijkstra = findShortestPathDijkstra(graph, 'N-01', 'N-08');

      expect(astar.success).toBe(true);
      expect(dijkstra.success).toBe(true);
      // Costs must be identical within floating point precision
      expect(astar.totalDistanceMeters).toBeCloseTo(dijkstra.totalDistanceMeters, 2);
    });

    it('routes successfully around closed segment S-07 via alternate path', () => {
      // Routing between N-04 and N-08 (direct S-07 is closed, so path must detour)
      const graph = new TrailGraph(sampleTrailData);
      const result = findShortestPathAStar(graph, 'N-04', 'N-08');

      expect(result.success).toBe(true);
      // Verify S-07 is NOT in any of the route steps
      const usesS07 = result.steps.some((step) => step.segmentId === 'S-07');
      expect(usesS07).toBe(false);
    });

    it('returns success: false when destination is unreachable (N-18 Eagle Perch Outpost)', () => {
      const graph = new TrailGraph(sampleTrailData);
      const result = findShortestPathAStar(graph, 'N-01', 'N-18');

      expect(result.success).toBe(false);
      expect(result.status).toBe('no_route');
      expect(result.pathNodeIds).toHaveLength(0);
      expect(result.totalDistanceMeters).toBe(0);
    });
  });

  // 5. Unified Route Planning Service
  describe('Unified Route Service with Snapping', () => {
    it('plans route from arbitrary tap coordinates near N-01 and N-04', () => {
      const coordA = { latitude: 46.5388, longitude: 8.4185 }; // ~40m from N-01
      const coordB = { latitude: 46.5538, longitude: 8.4280 }; // ~30m from N-04

      const route = planRoute(coordA, coordB, sampleTrailData, { algorithm: 'A*' });

      expect(route.success).toBe(true);
      expect(route.sourceSnap?.snappedNode.id).toBe('N-01');
      expect(route.destinationSnap?.snappedNode.id).toBe('N-04');
      expect(route.totalDistanceKm).toBeGreaterThan(1);
      expect(route.estimatedDurationMinutes).toBeGreaterThan(0);
      expect(route.routeCoordinates.length).toBeGreaterThan(2);
    });

    it('fails when starting point is out of bounds (> 1000m from any trail)', () => {
      const farCoordA = { latitude: 47.50, longitude: 9.99 };
      const coordB = { latitude: 46.5535, longitude: 8.4278 };

      const route = planRoute(farCoordA, coordB, sampleTrailData);

      expect(route.success).toBe(false);
      expect(route.status).toBe('out_of_bounds');
      expect(route.message).toContain('Starting location');
    });
  });

  // 6. Route Export Formats
  describe('Route Exporter: GeoJSON (RFC 7946) & GPX 1.1', () => {
    it('exports RFC 7946 compliant GeoJSON with [longitude, latitude] coordinate order', () => {
      const graph = new TrailGraph(sampleTrailData);
      const route = findShortestPathAStar(graph, 'N-01', 'N-04');
      const geoJsonStr = exportToGeoJSON(route);

      expect(typeof geoJsonStr).toBe('string');
      const parsed = JSON.parse(geoJsonStr);

      expect(parsed.type).toBe('FeatureCollection');
      expect(parsed.metadata.standard).toBe('RFC 7946');
      expect(parsed.features.length).toBeGreaterThanOrEqual(1);

      // Verify LineString coordinate order [lng, lat]
      const lineFeature = parsed.features.find((f: any) => f.geometry.type === 'LineString');
      expect(lineFeature).toBeDefined();
      const firstCoord = lineFeature.geometry.coordinates[0];
      // In Silverpine, Longitude is ~8.41 to 8.46, Latitude is ~46.53 to 46.58
      expect(firstCoord[0]).toBeGreaterThan(8.0); // lng
      expect(firstCoord[0]).toBeLessThan(9.0);
      expect(firstCoord[1]).toBeGreaterThan(46.0); // lat
      expect(firstCoord[1]).toBeLessThan(47.0);
    });

    it('exports standard GPX 1.1 XML with metadata, waypoints, and trackpoints', () => {
      const graph = new TrailGraph(sampleTrailData);
      const route = findShortestPathAStar(graph, 'N-01', 'N-04');
      const gpxStr = exportToGPX(route);

      expect(gpxStr).toContain('<?xml version="1.0" encoding="UTF-8"?>');
      expect(gpxStr).toContain('<gpx version="1.1"');
      expect(gpxStr).toContain('<metadata>');
      expect(gpxStr).toContain('<trk>');
      expect(gpxStr).toContain('<trkseg>');
      expect(gpxStr).toContain('<trkpt lat="');
      expect(gpxStr).toContain('lon="');
      expect(gpxStr).toContain('<wpt lat="');
    });
  });

  // 7. Route Persistence Storage
  describe('Saved Routes Persistence Service', () => {
    it('saves a calculated mobile route with its mode and navigation steps', async () => {
      const source = { latitude: 11.01, longitude: 76.96 };
      const destination = { latitude: 11.02, longitude: 76.98 };
      const saved = await savedRoutesStorage.saveRealRoute({
        success: true, status: 'success', message: 'Ready',
        totalDistanceMeters: 2800, totalDistanceKm: 2.8, estimatedDurationMinutes: 34,
        mode: 'trekking', routeCoordinates: [[11.01, 76.96], [11.02, 76.98]],
        steps: [{ index: 0, distanceMeters: 2800, durationSeconds: 2040, instruction: 'Continue', name: 'Trail', maneuverType: 'continue', location: source }],
        summary: 'Trail route', sourcePoint: source, destinationPoint: destination,
        sourceName: 'Origin', destinationName: 'Summit', routeSource: 'offTrail',
      });
      const [restored] = await savedRoutesStorage.getAll();
      expect(restored.id).toBe(saved.id);
      expect(restored.mode).toBe('trekking');
      expect(restored.algorithm).toBe('Off-trail');
      expect(restored.navigationSteps?.[0].instruction).toBe('Continue');
      expect(exportToGPX(restored)).toContain('<trkpt lat="');
    });

    it('persists, retrieves, and deletes routes via AsyncStorage', async () => {
      const graph = new TrailGraph(sampleTrailData);
      const route = findShortestPathAStar(graph, 'N-01', 'N-04');

      // 1. Initial should be empty
      const initial = await savedRoutesStorage.getAll();
      expect(initial).toHaveLength(0);

      // 2. Save route
      const saved = await savedRoutesStorage.save(route, 'My Test Alpine Route');
      expect(saved.id).toBeDefined();
      expect(saved.name).toBe('My Test Alpine Route');

      // 3. Retrieve
      const loaded = await savedRoutesStorage.getAll();
      expect(loaded).toHaveLength(1);
      expect(loaded[0].id).toBe(saved.id);
      expect(loaded[0].name).toBe('My Test Alpine Route');

      // 4. Delete
      await savedRoutesStorage.delete(saved.id);
      const afterDelete = await savedRoutesStorage.getAll();
      expect(afterDelete).toHaveLength(0);
    });
  });
});

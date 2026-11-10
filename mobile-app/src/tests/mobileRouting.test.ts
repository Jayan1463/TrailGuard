import { describe, it, expect } from 'vitest';
import { SAMPLE_TRAIL_NETWORK } from '../data/sampleTrailData';
import { TrailGraph } from '../services/graph/TrailGraph';
import { findRouteAStar } from '../services/routing/astar';
import { findRouteDijkstra } from '../services/routing/dijkstra';
import { snapPointToTrailNetwork } from '../services/gis/trailSnapping';
import { planRouteFromCoordinates } from '../services/routing/routeService';
import { generateGeoJSON, generateGPX } from '../services/export/routeExport';
import { formatCoordinates } from '../services/geocoding/geocodingService';
import { haversineDistanceMeters } from '../services/gis/haversine';

describe('TRAILGUARD Mobile: Core Routing & Snapping Test Suite', () => {
  const graph = new TrailGraph(SAMPLE_TRAIL_NETWORK);

  it('1. A* finds shortest path in sample graph', () => {
    const result = findRouteAStar('N-01', 'N-04', graph);
    expect(result.success).toBe(true);
    expect(result.pathNodeIds).toEqual(['N-01', 'N-02', 'N-04']);
    expect(result.totalDistanceMeters).toBe(2360);
  });

  it('2. Dijkstra finds shortest path in sample graph', () => {
    const result = findRouteDijkstra('N-01', 'N-04', graph);
    expect(result.success).toBe(true);
    expect(result.pathNodeIds).toEqual(['N-01', 'N-02', 'N-04']);
    expect(result.totalDistanceMeters).toBe(2360);
  });

  it('3. Both algorithms return identical minimum total cost', () => {
    const astar = findRouteAStar('N-01', 'N-10', graph);
    const dijkstra = findRouteDijkstra('N-01', 'N-10', graph);
    expect(astar.success).toBe(true);
    expect(dijkstra.success).toBe(true);
    expect(astar.totalDistanceMeters).toBe(dijkstra.totalDistanceMeters);
  });

  it('4. Closed segment S-07 is strictly excluded from routing', () => {
    const result = findRouteAStar('N-02', 'N-08', graph);
    expect(result.success).toBe(true);
    const segmentIds = result.pathSegments.map((s) => s.id);
    expect(segmentIds).not.toContain('S-07');
    expect(segmentIds).toContain('S-03');
    expect(segmentIds).toContain('S-08');
  });

  it('5. Restricted segment S-14 is strictly excluded from routing', () => {
    const result = findRouteAStar('N-07', 'N-10', graph);
    expect(result.success).toBe(true);
    const segmentIds = result.pathSegments.map((s) => s.id);
    expect(segmentIds).not.toContain('S-14');
  });

  it('6. Snapping engine snaps arbitrary nearby coordinates to closest trail node', () => {
    // Coordinate near Pine Valley Trailhead (N-01: lat 46.5385, lng 8.4182)
    const arbitraryNearPoint = { latitude: 46.5390, longitude: 8.4190 };
    const snap = snapPointToTrailNetwork(arbitraryNearPoint, graph.getAllNodes(), 1000);

    expect(snap.snappedNode.id).toBe('N-01');
    expect(snap.isWithinThreshold).toBe(true);
    expect(snap.distanceMeters).toBeLessThan(200);
    expect(snap.message).toContain('Pine Valley Trailhead');
  });

  it('7. Coordinates far outside the reserve are flagged as out-of-bounds', () => {
    // Coordinate in Zurich / Milan far away
    const farPoint = { latitude: 47.3769, longitude: 8.5417 };
    const snap = snapPointToTrailNetwork(farPoint, graph.getAllNodes(), 1000);

    expect(snap.isWithinThreshold).toBe(false);
    expect(snap.message).toContain('outside the Silverpine Alpine Reserve');
  });

  it('8. Arbitrary coordinate route planning executes with snapping and boundaries', () => {
    const sourcePoint = { latitude: 46.5390, longitude: 8.4185 }; // near N-01
    const destinationPoint = { latitude: 46.5615, longitude: 8.4218 }; // near N-05

    const route = planRouteFromCoordinates({
      sourcePoint,
      destinationPoint,
      algorithm: 'A*',
      graph,
    });

    expect(route.success).toBe(true);
    expect(route.sourceSnap?.snappedNode.id).toBe('N-01');
    expect(route.destinationSnap?.snappedNode.id).toBe('N-05');
    expect(route.pathNodeIds).toContain('N-01');
    expect(route.pathNodeIds).toContain('N-05');
  });

  it('9. Isolated destination N-18 returns no_route result', () => {
    const result = findRouteAStar('N-01', 'N-18', graph);
    expect(result.success).toBe(false);
    expect(result.status).toBe('no_route');
    expect(result.message).toContain('unreachable');
  });

  it('10. Same node selection produces validation_error', () => {
    const result = findRouteAStar('N-01', 'N-01', graph);
    expect(result.success).toBe(false);
    expect(result.status).toBe('validation_error');
  });

  it('11. Exported GeoJSON adheres to RFC 7946 [lng, lat] coordinate order', () => {
    const route = findRouteAStar('N-01', 'N-02', graph);
    const jsonStr = generateGeoJSON(route);
    const geoJson = JSON.parse(jsonStr);

    expect(geoJson.type).toBe('FeatureCollection');
    const lineFeature = geoJson.features.find((f: any) => f.geometry.type === 'LineString');
    expect(lineFeature).toBeDefined();

    const [firstLng, firstLat] = lineFeature.geometry.coordinates[0];
    expect(firstLng).toBeCloseTo(route.routeCoordinates[0][1], 4);
    expect(firstLat).toBeCloseTo(route.routeCoordinates[0][0], 4);
  });

  it('12. Exported GPX contains valid XML tags, wpt and trkpt elements', () => {
    const route = findRouteAStar('N-01', 'N-04', graph);
    const gpxStr = generateGPX(route);

    expect(gpxStr).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(gpxStr).toContain('<gpx version="1.1" creator="TRAILGUARD Mobile"');
    expect(gpxStr).toContain('<trk>');
    expect(gpxStr).toContain('<trkseg>');
    expect(gpxStr).toContain('<trkpt lat=');
  });

  it('13. Haversine distance calculator computes accurate geodesic meters', () => {
    const p1 = { lat: 46.5385, lng: 8.4182 };
    const p2 = { lat: 46.5452, lng: 8.4231 };
    const dist = haversineDistanceMeters(p1.lat, p1.lng, p2.lat, p2.lng);

    expect(dist).toBeGreaterThan(800);
    expect(dist).toBeLessThan(1000);
  });

  it('14. Coordinate formatter outputs cardinal hemispheres correctly', () => {
    const formatted = formatCoordinates(46.5385, 8.4182);
    expect(formatted).toBe('46.5385° N, 8.4182° E');
  });
});

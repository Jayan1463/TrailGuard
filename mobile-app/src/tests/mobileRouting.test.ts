import { describe, it, expect } from 'vitest';
import { SAMPLE_TRAIL_NETWORK } from '../data/sampleTrailData';
import { TrailGraph } from '../services/graph/TrailGraph';
import { findRouteAStar } from '../services/routing/astar';
import { findRouteDijkstra } from '../services/routing/dijkstra';
import { snapPointToTrailNetwork } from '../services/gis/trailSnapping';
import { planRouteFromCoordinates, planRouteThroughCoordinates } from '../services/routing/routeService';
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
    expect(route.pathNodeIds[0]).toBe('__route_access_0__');
    expect(route.pathNodeIds[route.pathNodeIds.length - 1]).toBe('__route_access_1__');
    expect(route.routeCoordinates[0][0]).toBeCloseTo(route.sourceSnap!.snappedPoint!.latitude, 5);
    expect(route.routeCoordinates.at(-1)![0]).toBeCloseTo(route.destinationSnap!.snappedPoint!.latitude, 5);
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

  it('15. Segment-level snapping uses a direct partial edge on the same trail', () => {
    const segment = SAMPLE_TRAIL_NETWORK.segments.find((item) => item.id === 'S-01')!;
    const sourcePoint = { latitude: 46.5402, longitude: 8.4218 };
    const destinationPoint = { latitude: 46.5425, longitude: 8.4262 };
    const route = planRouteFromCoordinates({ sourcePoint, destinationPoint, algorithm: 'A*', graph });

    expect(route.success).toBe(true);
    expect(route.sourceSnap?.snappedSegmentId).toBe('S-01');
    expect(route.destinationSnap?.snappedSegmentId).toBe('S-01');
    expect(route.pathSegments.every((item) => item.id.startsWith('S-01__split_'))).toBe(true);
    expect(route.totalDistanceMeters).toBeGreaterThan(0);
    expect(route.totalDistanceMeters).toBeLessThan(segment.distanceMeters);
  });

  it('16. Reconstructed cost equals the exact sum of selected edge costs', () => {
    const route = planRouteFromCoordinates({
      sourcePoint: { latitude: 46.5394, longitude: 8.4210 },
      destinationPoint: { latitude: 46.5705, longitude: 8.4320 },
      algorithm: 'Dijkstra',
      graph,
    });
    expect(route.success).toBe(true);
    expect(route.totalDistanceMeters).toBe(route.steps.reduce((sum, step) => sum + step.distanceMeters, 0));
    expect(route.routeCoordinates.length).toBeGreaterThan(route.pathSegments.length);
  });

  it('17. A* and Dijkstra agree for every node pair in each connected component', () => {
    const nodes = graph.getAllNodes();
    for (const start of nodes) {
      for (const destination of nodes) {
        if (start.id === destination.id) continue;
        const astar = findRouteAStar(start.id, destination.id, graph);
        const dijkstra = findRouteDijkstra(start.id, destination.id, graph);
        expect(astar.success, `${start.id} -> ${destination.id}`).toBe(dijkstra.success);
        expect(astar.totalDistanceMeters, `${start.id} -> ${destination.id}`).toBe(dijkstra.totalDistanceMeters);
      }
    }
  });

  it('18. Dataset graph passes endpoint, geometry and admissibility validation', () => {
    const validation = graph.validate();
    expect(validation.errors).toEqual([]);
    expect(validation.isValid).toBe(true);
    expect(validation.usableEdgeCount).toBeGreaterThan(0);
  });

  it('19. Segment-snapped A* and Dijkstra return the same optimal cost', () => {
    const openSegments = SAMPLE_TRAIL_NETWORK.segments.filter((segment) => segment.status === 'open');
    const pointAt = (segmentIndex: number, coordinateIndex: number) => {
      const coordinate = openSegments[segmentIndex].coordinates[coordinateIndex];
      return { latitude: coordinate[0] + 0.00005, longitude: coordinate[1] - 0.00004 };
    };
    const pairs = [[0, 3], [2, 8], [5, 12], [9, 17]];
    for (const [sourceIndex, destinationIndex] of pairs) {
      const sourcePoint = pointAt(sourceIndex, 1);
      const destinationPoint = pointAt(destinationIndex, 2);
      const astar = planRouteFromCoordinates({ sourcePoint, destinationPoint, algorithm: 'A*', graph });
      const dijkstra = planRouteFromCoordinates({ sourcePoint, destinationPoint, algorithm: 'Dijkstra', graph });
      expect(astar.success).toBe(dijkstra.success);
      expect(astar.totalDistanceMeters).toBe(dijkstra.totalDistanceMeters);
    }
  });

  it('20. A* scales its heuristic for imperfect imported edge costs', () => {
    const imperfectGraph = new TrailGraph({
      areaName: 'Heuristic regression',
      region: 'Test',
      disclaimer: 'Test only',
      nodes: [
        { id: 'A', name: 'A', lat: 0, lng: 0, type: 'trailhead' },
        { id: 'B', name: 'B', lat: 1, lng: 0, type: 'junction' },
        { id: 'D', name: 'D', lat: 0, lng: 0.01, type: 'destination' },
      ],
      segments: [
        { id: 'AD', name: 'Direct', startNodeId: 'A', endNodeId: 'D', distanceMeters: 100, status: 'open', difficulty: 'easy', bidirectional: true, coordinates: [[0, 0], [0, 0.01]] },
        { id: 'AB', name: 'Imported A-B', startNodeId: 'A', endNodeId: 'B', distanceMeters: 1, status: 'open', difficulty: 'easy', bidirectional: true, coordinates: [[0, 0], [1, 0]] },
        { id: 'BD', name: 'Imported B-D', startNodeId: 'B', endNodeId: 'D', distanceMeters: 1, status: 'open', difficulty: 'easy', bidirectional: true, coordinates: [[1, 0], [0, 0.01]] },
      ],
    });
    const astar = findRouteAStar('A', 'D', imperfectGraph);
    const dijkstra = findRouteDijkstra('A', 'D', imperfectGraph);
    expect(astar.totalDistanceMeters).toBe(2);
    expect(astar.totalDistanceMeters).toBe(dijkstra.totalDistanceMeters);
  });

  it('21. Temporary segment splits preserve one-way direction', () => {
    const directedGraph = new TrailGraph({
      areaName: 'Directed trail', region: 'Test', disclaimer: 'Test',
      nodes: [
        { id: 'A', name: 'A', lat: 0, lng: 0, type: 'trailhead' },
        { id: 'B', name: 'B', lat: 0, lng: 0.01, type: 'destination' },
      ],
      segments: [{
        id: 'AB', name: 'One way', startNodeId: 'A', endNodeId: 'B',
        distanceMeters: 1200, status: 'open', difficulty: 'easy', bidirectional: false,
        coordinates: [[0, 0], [0, 0.01]],
      }],
    });
    const west = { latitude: 0, longitude: 0.003 };
    const east = { latitude: 0, longitude: 0.007 };
    expect(planRouteFromCoordinates({ sourcePoint: west, destinationPoint: east, algorithm: 'A*', graph: directedGraph, maxSnapDistanceMeters: 50 }).success).toBe(true);
    const reverse = planRouteFromCoordinates({ sourcePoint: east, destinationPoint: west, algorithm: 'A*', graph: directedGraph, maxSnapDistanceMeters: 50 });
    expect(reverse.success).toBe(false);
    expect(reverse.status).toBe('no_route');
  });

  it('22. Ordered waypoints create continuous independently searched legs', () => {
    const source = SAMPLE_TRAIL_NETWORK.nodes.find((node) => node.id === 'N-01')!;
    const waypoint = SAMPLE_TRAIL_NETWORK.nodes.find((node) => node.id === 'N-02')!;
    const destination = SAMPLE_TRAIL_NETWORK.nodes.find((node) => node.id === 'N-04')!;
    const route = planRouteThroughCoordinates({
      sourcePoint: { latitude: source.lat, longitude: source.lng },
      waypoints: [{ latitude: waypoint.lat, longitude: waypoint.lng }],
      destinationPoint: { latitude: destination.lat, longitude: destination.lng },
      algorithm: 'Dijkstra', graph,
    });
    expect(route.success).toBe(true);
    expect(route.waypointSnaps).toHaveLength(1);
    expect(route.pathNodeIds).toContain('N-02');
    expect(route.routeCoordinates[0]).toEqual([source.lat, source.lng]);
    expect(route.routeCoordinates.at(-1)).toEqual([destination.lat, destination.lng]);
  });

  it('23. Reconstructed step geometry is contiguous and totals remain separate', () => {
    const route = planRouteFromCoordinates({
      sourcePoint: { latitude: 46.5394, longitude: 8.4210 },
      destinationPoint: { latitude: 46.5705, longitude: 8.4320 },
      algorithm: 'A*', graph,
    });
    expect(route.success).toBe(true);
    for (let index = 1; index < route.steps.length; index++) {
      expect(route.steps[index - 1].coordinates.at(-1)).toEqual(route.steps[index].coordinates[0]);
    }
    expect(route.totalOptimizationCost).toBe(route.steps.reduce((sum, step) => sum + step.distanceMeters, 0));
  });

  it('24. Invalid non-finite and non-positive costs are rejected and excluded', () => {
    const invalidGraph = new TrailGraph({
      areaName: 'Invalid', region: 'Test', disclaimer: 'Test',
      nodes: [
        { id: 'A', name: 'A', lat: 0, lng: 0, type: 'trailhead' },
        { id: 'B', name: 'B', lat: 0, lng: 0.01, type: 'destination' },
      ],
      segments: [{ id: 'bad', name: 'Bad', startNodeId: 'A', endNodeId: 'B', distanceMeters: 0, status: 'open', difficulty: 'easy', bidirectional: true, coordinates: [[0, 0], [0, 0.01]] }],
    });
    expect(invalidGraph.validate().isValid).toBe(false);
    expect(findRouteDijkstra('A', 'B', invalidGraph).success).toBe(false);
  });

  it('25. GeoJSON export preserves ordered waypoint and routing metadata', () => {
    const source = SAMPLE_TRAIL_NETWORK.nodes.find((node) => node.id === 'N-01')!;
    const waypoint = SAMPLE_TRAIL_NETWORK.nodes.find((node) => node.id === 'N-02')!;
    const destination = SAMPLE_TRAIL_NETWORK.nodes.find((node) => node.id === 'N-04')!;
    const route = planRouteThroughCoordinates({
      sourcePoint: { latitude: source.lat, longitude: source.lng },
      waypoints: [{ latitude: waypoint.lat, longitude: waypoint.lng }],
      destinationPoint: { latitude: destination.lat, longitude: destination.lng },
      algorithm: 'A*', graph, maxSnapDistanceMeters: 500,
    });
    const geoJson = JSON.parse(generateGeoJSON(route));
    const waypointFeature = geoJson.features.find((feature: any) => feature.id === 'waypoint-1');
    expect(waypointFeature.geometry.coordinates).toEqual([waypoint.lng, waypoint.lat]);
    expect(geoJson.features[0].properties.maxSnapDistanceMeters).toBe(500);
    expect(geoJson.features[0].properties.datasetId).toBe(SAMPLE_TRAIL_NETWORK.areaName);
  });
});

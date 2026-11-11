import { describe, it, expect } from 'vitest';
import { SAMPLE_TRAIL_NETWORK } from '../data/sampleTrailData';
import { TrailGraph } from '../services/graph/TrailGraph';
import { findRouteAStar } from '../services/routing/astar';
import { findRouteDijkstra } from '../services/routing/dijkstra';
import { haversineDistanceMeters } from '../services/gis/haversine';
import { generateGeoJSON, generateGPX } from '../services/export/routeExport';
import { TrailNetworkDataset } from '../types/trail';

describe('TRAILGUARD Shortest Suitable Trekking Path Planning - Test Suite', () => {
  const graph = new TrailGraph(SAMPLE_TRAIL_NETWORK);

  // 1. A* finds the shortest path in a simple graph
  it('1. A* finds the shortest path in a simple graph', () => {
    // Simple custom graph: A -> B (100m direct detour), A -> C (40m), C -> B (30m).
    // Shortest path A -> C -> B = 70m.
    const simpleDataset: TrailNetworkDataset = {
      areaName: 'Simple Test Area',
      region: 'Test Region',
      disclaimer: 'Test dataset',
      nodes: [
        { id: 'A', name: 'Node A', lat: 46.0000, lng: 8.0000, type: 'trailhead' },
        { id: 'B', name: 'Node B', lat: 46.0004, lng: 8.0004, type: 'destination' },
        { id: 'C', name: 'Node C', lat: 46.0002, lng: 8.0002, type: 'junction' },
      ],
      segments: [
        {
          id: 'S_AB',
          name: 'Direct Path (Detour)',
          startNodeId: 'A',
          endNodeId: 'B',
          distanceMeters: 100,
          status: 'open',
          difficulty: 'moderate',
          bidirectional: true,
          coordinates: [
            [46.0000, 8.0000],
            [46.0004, 8.0004],
          ],
        },
        {
          id: 'S_AC',
          name: 'Path AC',
          startNodeId: 'A',
          endNodeId: 'C',
          distanceMeters: 40,
          status: 'open',
          difficulty: 'easy',
          bidirectional: true,
          coordinates: [
            [46.0000, 8.0000],
            [46.0002, 8.0002],
          ],
        },
        {
          id: 'S_CB',
          name: 'Path CB',
          startNodeId: 'C',
          endNodeId: 'B',
          distanceMeters: 30,
          status: 'open',
          difficulty: 'easy',
          bidirectional: true,
          coordinates: [
            [46.0002, 8.0002],
            [46.0004, 8.0004],
          ],
        },
      ],
    };
    const simpleGraph = new TrailGraph(simpleDataset);
    const result = findRouteAStar('A', 'B', simpleGraph);

    expect(result.success).toBe(true);
    expect(result.pathNodeIds).toEqual(['A', 'C', 'B']);
    expect(result.totalDistanceMeters).toBe(70);
  });

  // 2. Dijkstra finds the shortest path in the same graph
  it('2. Dijkstra finds the shortest path in the same simple graph', () => {
    const simpleDataset: TrailNetworkDataset = {
      areaName: 'Simple Test Area',
      region: 'Test Region',
      disclaimer: 'Test dataset',
      nodes: [
        { id: 'A', name: 'Node A', lat: 46.0000, lng: 8.0000, type: 'trailhead' },
        { id: 'B', name: 'Node B', lat: 46.0004, lng: 8.0004, type: 'destination' },
        { id: 'C', name: 'Node C', lat: 46.0002, lng: 8.0002, type: 'junction' },
      ],
      segments: [
        {
          id: 'S_AB',
          name: 'Direct Path (Detour)',
          startNodeId: 'A',
          endNodeId: 'B',
          distanceMeters: 100,
          status: 'open',
          difficulty: 'moderate',
          bidirectional: true,
          coordinates: [
            [46.0000, 8.0000],
            [46.0004, 8.0004],
          ],
        },
        {
          id: 'S_AC',
          name: 'Path AC',
          startNodeId: 'A',
          endNodeId: 'C',
          distanceMeters: 40,
          status: 'open',
          difficulty: 'easy',
          bidirectional: true,
          coordinates: [
            [46.0000, 8.0000],
            [46.0002, 8.0002],
          ],
        },
        {
          id: 'S_CB',
          name: 'Path CB',
          startNodeId: 'C',
          endNodeId: 'B',
          distanceMeters: 30,
          status: 'open',
          difficulty: 'easy',
          bidirectional: true,
          coordinates: [
            [46.0002, 8.0002],
            [46.0004, 8.0004],
          ],
        },
      ],
    };
    const simpleGraph = new TrailGraph(simpleDataset);
    const result = findRouteDijkstra('A', 'B', simpleGraph);

    expect(result.success).toBe(true);
    expect(result.pathNodeIds).toEqual(['A', 'C', 'B']);
    expect(result.totalDistanceMeters).toBe(70);
  });

  // 3. Both algorithms return the same minimum total cost
  it('3. Both algorithms return the same minimum total cost on sample graph', () => {
    // Pine Valley Trailhead (N-01) to Eagle Rock Viewpoint (N-05)
    const resultAStar = findRouteAStar('N-01', 'N-05', graph);
    const resultDijkstra = findRouteDijkstra('N-01', 'N-05', graph);

    expect(resultAStar.success).toBe(true);
    expect(resultDijkstra.success).toBe(true);
    expect(resultAStar.totalDistanceMeters).toBe(resultDijkstra.totalDistanceMeters);
    expect(resultAStar.pathNodeIds).toEqual(resultDijkstra.pathNodeIds);
  });

  // 4. Closed segments are excluded
  it('4. Closed segments are excluded from routing', () => {
    // S-07 connects N-02 (Whispering Creek) directly to N-08 (Highland Ridge) with distance 1980m,
    // but S-07 is marked CLOSED.
    // The usable route must route via N-03 (Lower Falls Rest Camp):
    // N-02 -> N-03 (1410m) + N-03 -> N-08 (1420m) = 2830m.
    const result = findRouteAStar('N-02', 'N-08', graph);

    expect(result.success).toBe(true);
    // Ensure S-07 is NOT in the path segments
    const segmentIds = result.pathSegments.map((s) => s.id);
    expect(segmentIds).not.toContain('S-07');
    expect(segmentIds).toContain('S-03');
    expect(segmentIds).toContain('S-08');
    expect(result.totalDistanceMeters).toBe(2830);
  });

  // 5. Restricted segments are excluded
  it('5. Restricted segments are excluded from routing', () => {
    // Glacier Basin Shelter (N-07) to Granite Peak Summit (N-10).
    // S-14 connects N-07 directly to N-10 with distance 1220m, but S-14 is RESTRICTED (avalanche risk).
    // The usable routing must route through N-06 (Timberline Pass) and N-11 (North Saddle):
    // N-07 -> N-06 (1160m) + N-06 -> N-11 (1480m) + N-11 -> N-10 (1010m) = 3650m.
    const result = findRouteAStar('N-07', 'N-10', graph);

    expect(result.success).toBe(true);
    const segmentIds = result.pathSegments.map((s) => s.id);
    expect(segmentIds).not.toContain('S-14');
    expect(result.pathNodeIds).toEqual(['N-07', 'N-06', 'N-11', 'N-10']);
    expect(result.totalDistanceMeters).toBe(3650);
  });

  // 6. A disconnected destination produces a no-route result
  it('6. A disconnected destination produces a no-route result', () => {
    // Sentinel Crag Observation Point (N-18) and Blackwood Chasm Outpost (N-17) are isolated
    // because inbound segments S-22 and S-23 are closed.
    const result = findRouteAStar('N-01', 'N-18', graph);

    expect(result.success).toBe(false);
    expect(result.status).toBe('no_route');
    expect(result.pathNodeIds).toHaveLength(0);
    expect(result.totalDistanceMeters).toBe(0);
    expect(result.message).toContain('unreachable');
  });

  // 7. Start equal to destination is handled correctly
  it('7. Start equal to destination produces a validation error', () => {
    const result = findRouteAStar('N-01', 'N-01', graph);

    expect(result.success).toBe(false);
    expect(result.status).toBe('validation_error');
    expect(result.message).toContain('identical');
  });

  // 8. The route starts and ends at the selected nodes
  it('8. The route starts and ends at the selected nodes', () => {
    const startId = 'N-01';
    const destId = 'N-10';
    const result = findRouteAStar(startId, destId, graph);

    expect(result.success).toBe(true);
    expect(result.pathNodeIds[0]).toBe(startId);
    expect(result.pathNodeIds[result.pathNodeIds.length - 1]).toBe(destId);
  });

  // 9. The reconstructed route contains valid, connected segments
  it('9. The reconstructed route contains valid, connected segments', () => {
    const result = findRouteAStar('N-01', 'N-10', graph);

    expect(result.success).toBe(true);
    expect(result.steps.length).toBeGreaterThan(0);

    // Verify each step's toNode matches the next step's fromNode
    for (let i = 0; i < result.steps.length - 1; i++) {
      expect(result.steps[i].toNode.id).toBe(result.steps[i + 1].fromNode.id);
    }

    // Verify first step starts at start node and last step ends at destination
    expect(result.steps[0].fromNode.id).toBe('N-01');
    expect(result.steps[result.steps.length - 1].toNode.id).toBe('N-10');
  });

  // 10. Total distance equals the sum of the selected edge distances
  it('10. Total distance equals the sum of the selected edge distances', () => {
    const result = findRouteAStar('N-01', 'N-10', graph);

    expect(result.success).toBe(true);
    const sumDistances = result.pathSegments.reduce((acc, seg) => acc + seg.distanceMeters, 0);
    expect(result.totalDistanceMeters).toBe(sumDistances);
    expect(result.totalDistanceKm).toBe(Number((sumDistances / 1000).toFixed(2)));
  });

  // 11. A* uses a valid admissible heuristic for the graph's edge costs
  it('11. A* uses a valid heuristic: Haversine distance is strictly <= trail network distances', () => {
    // For every segment in the network, the great-circle Haversine distance between its
    // endpoints must be <= the physical trail segment distance.
    for (const segment of graph.getAllSegments()) {
      const startNode = graph.getNode(segment.startNodeId)!;
      const endNode = graph.getNode(segment.endNodeId)!;
      const haversineDist = haversineDistanceMeters(
        startNode.lat,
        startNode.lng,
        endNode.lat,
        endNode.lng
      );

      // Admissibility condition: h(n, goal) <= true_cost(n, goal)
      expect(haversineDist).toBeLessThanOrEqual(segment.distanceMeters);
    }
  });

  // 12. Exported GeoJSON contains expected route coordinates with correct [lng, lat] ordering
  it('12. Exported GeoJSON contains valid coordinates in RFC 7946 [lng, lat] order', () => {
    const result = findRouteAStar('N-01', 'N-04', graph);
    expect(result.success).toBe(true);

    const geoJsonString = generateGeoJSON(result, 'Test Route');
    const geoJson = JSON.parse(geoJsonString);

    expect(geoJson.type).toBe('FeatureCollection');
    expect(geoJson.features.length).toBeGreaterThan(0);

    const lineFeature = geoJson.features.find((f: any) => f.geometry.type === 'LineString');
    expect(lineFeature).toBeDefined();

    const coords = lineFeature.geometry.coordinates;
    expect(coords.length).toBe(result.routeCoordinates.length);

    // Verify first coordinate is [lng, lat]
    const [firstLng, firstLat] = coords[0];
    const [expectedLat, expectedLng] = result.routeCoordinates[0];
    expect(firstLng).toBeCloseTo(expectedLng, 4);
    expect(firstLat).toBeCloseTo(expectedLat, 4);
  });

  // 13. Multi-pair comparison between A* and Dijkstra across sample graph
  it('13. Multi-pair comparison: A* and Dijkstra yield identical optimal distances across multiple node pairs', () => {
    const testPairs: [string, string][] = [
      ['N-01', 'N-02'],
      ['N-01', 'N-04'],
      ['N-01', 'N-06'],
      ['N-01', 'N-08'],
      ['N-01', 'N-10'],
      ['N-16', 'N-09'],
      ['N-13', 'N-05'],
      ['N-15', 'N-07'],
      ['N-03', 'N-11'],
    ];

    for (const [start, dest] of testPairs) {
      const astar = findRouteAStar(start, dest, graph);
      const dijkstra = findRouteDijkstra(start, dest, graph);

      expect(astar.success).toBe(true);
      expect(dijkstra.success).toBe(true);
      expect(astar.totalDistanceMeters).toBe(dijkstra.totalDistanceMeters);
    }
  });

  it('14. A* scales its heuristic when imported costs are below geographic metres', () => {
    const imported = new TrailGraph({
      areaName: 'Imported', region: 'Test', disclaimer: 'Test',
      nodes: [
        { id: 'A', name: 'A', lat: 0, lng: 0, type: 'trailhead' },
        { id: 'B', name: 'B', lat: 1, lng: 0, type: 'junction' },
        { id: 'D', name: 'D', lat: 0, lng: 0.01, type: 'destination' },
      ],
      segments: [
        { id: 'AD', name: 'Direct', startNodeId: 'A', endNodeId: 'D', distanceMeters: 100, status: 'open', difficulty: 'easy', bidirectional: true, coordinates: [[0, 0], [0, 0.01]] },
        { id: 'AB', name: 'Imported AB', startNodeId: 'A', endNodeId: 'B', distanceMeters: 1, status: 'open', difficulty: 'easy', bidirectional: true, coordinates: [[0, 0], [1, 0]] },
        { id: 'BD', name: 'Imported BD', startNodeId: 'B', endNodeId: 'D', distanceMeters: 1, status: 'open', difficulty: 'easy', bidirectional: true, coordinates: [[1, 0], [0, 0.01]] },
      ],
    });
    const astar = findRouteAStar('A', 'D', imported);
    const dijkstra = findRouteDijkstra('A', 'D', imported);
    expect(astar.totalDistanceMeters).toBe(2);
    expect(astar.totalDistanceMeters).toBe(dijkstra.totalDistanceMeters);
  });
});

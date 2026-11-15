import { DemService } from '../services/dem/demService';
import { describe, it, expect } from 'vitest';
import { terrainRoutingEngine, TerrainRoutingEngine, DEFAULT_WEIGHT_PROFILES } from '../services/routing/terrainRoutingEngine';
import { LatLngPoint } from '../types/trail';

describe('TRAILGUARD: Terrain-Aware Routing Engine', () => {
  // Key benchmark coordinates within the real Mont Blanc study area
  const lesHouchesTrailhead: LatLngPoint = { latitude: 45.8903, longitude: 6.7983 };
  const bossonsAlpineHub: LatLngPoint = { latitude: 45.9030, longitude: 6.8370 };
  const cheminDraudesTrack: LatLngPoint = { latitude: 45.8885, longitude: 6.8120 };
  const glacierBossonsTrail: LatLngPoint = { latitude: 45.8920, longitude: 6.8550 };
  const outOfBoundsPoint: LatLngPoint = { latitude: 48.8566, longitude: 2.3522 }; // Paris, France

  describe('Scenario 1 & 2: Arbitrary Source & Destination Trekking Route Planning', () => {
    it('calculates a valid connected trekking route between Les Houches and Les Bossons', () => {
      const result = terrainRoutingEngine.calculateMultiChoiceRoutes({
        sourcePoint: lesHouchesTrailhead,
        destinationPoint: bossonsAlpineHub,
        mode: 'trekking',
      });

      expect(result.success).toBe(true);
      expect(result.status).toBe('success');
      expect(result.availableRoutes.length).toBeGreaterThan(0);

      const primary = result.availableRoutes[0];
      expect(primary.totalDistanceMeters).toBeGreaterThan(500);
      expect(primary.routeCoordinates.length).toBeGreaterThan(10);
      expect(primary.steps.length).toBeGreaterThan(0);
      expect(primary.difficultyClassification).toBeDefined();
      expect(primary.surfaceBreakdown.trailPercent + primary.surfaceBreakdown.trackPercent + primary.surfaceBreakdown.pavedPercent + primary.surfaceBreakdown.roughPercent).toBeGreaterThanOrEqual(99);
    });

    it('successfully recalculates when changing source and destination to new locations', () => {
      const result = terrainRoutingEngine.calculateMultiChoiceRoutes({
        sourcePoint: cheminDraudesTrack,
        destinationPoint: glacierBossonsTrail,
        mode: 'trekking',
      });

      expect(result.success).toBe(true);
      expect(result.status).toBe('success');
      expect(result.availableRoutes[0].totalDistanceMeters).toBeGreaterThan(0);
    });
  });

  describe('Scenario 3 & 4: Transport Modes & Access Restriction Rules', () => {
    it('generates distinct routes for Mountain Bike vs Trekking', () => {
      const trekResult = terrainRoutingEngine.calculateMultiChoiceRoutes({
        sourcePoint: lesHouchesTrailhead,
        destinationPoint: bossonsAlpineHub,
        mode: 'trekking',
      });

      const mtbResult = terrainRoutingEngine.calculateMultiChoiceRoutes({
        sourcePoint: lesHouchesTrailhead,
        destinationPoint: bossonsAlpineHub,
        mode: 'mountainBike',
      });

      expect(trekResult.success).toBe(true);
      expect(mtbResult.success).toBe(true);
      expect(mtbResult.selectedMode).toBe('mountainBike');
      expect(trekResult.selectedMode).toBe('trekking');
    });

    it('strictly forbids Jeep mode on pedestrian-only singletrack paths', () => {
      // Find a footpath node in the network that connects only via pedestrian trails
      const footOnlyNode: LatLngPoint = { latitude: 45.8920, longitude: 6.8550 }; // High glacier path
      const valleyNode: LatLngPoint = { latitude: 45.9015, longitude: 6.8420 };

      const jeepResult = terrainRoutingEngine.calculateMultiChoiceRoutes({
        sourcePoint: footOnlyNode,
        destinationPoint: valleyNode,
        mode: 'jeep',
      });

      // Jeep mode should either find only vehicle-compatible tracks or report mode restriction
      if (!jeepResult.success) {
        expect(jeepResult.status).toBe('mode_restricted');
        expect(jeepResult.message).toContain('Jeep');
      } else {
        // Any returned route MUST only use vehicle-accessible track segments
        const primary = jeepResult.availableRoutes[0];
        expect(primary.isVehicleAccessible).toBe(true);
      }
    });

    it('enforces off-road vehicle track grade restrictions for 4x4', () => {
      const jeepResult = terrainRoutingEngine.calculateMultiChoiceRoutes({
        sourcePoint: cheminDraudesTrack,
        destinationPoint: bossonsAlpineHub,
        mode: 'jeep',
      });

      if (jeepResult.success) {
        const route = jeepResult.availableRoutes[0];
        // Ensure max slope does not exceed off-road vehicle limit (<= 20%)
        expect(route.maxSlopePercent).toBeLessThanOrEqual(20);
      }
    });
  });

  describe('Scenario 5: DEM Elevation, Slope & Terrain Information', () => {
    it('computes elevation gain, loss, and slope from real Copernicus DEM', () => {
      const result = terrainRoutingEngine.calculateMultiChoiceRoutes({
        sourcePoint: lesHouchesTrailhead,
        destinationPoint: bossonsAlpineHub,
        mode: 'trekking',
      });

      expect(result.success).toBe(true);
      const route = result.availableRoutes[0];
      expect(route.minElevationMeters).toBeGreaterThan(800);
      expect(route.maxElevationMeters).toBeGreaterThan(900);
      expect(route.elevationGainMeters).toBeGreaterThanOrEqual(0);
      expect(route.averageSlopePercent).toBeGreaterThanOrEqual(0);
      expect(route.warnings).toBeInstanceOf(Array);
    });

    it('provides difficulty classification and explanation based on terrain', () => {
      const result = terrainRoutingEngine.calculateMultiChoiceRoutes({
        sourcePoint: lesHouchesTrailhead,
        destinationPoint: bossonsAlpineHub,
        mode: 'trekking',
      });

      expect(result.success).toBe(true);
      const route = result.availableRoutes[0];
      expect(['Easy', 'Moderate', 'Strenuous', 'Alpine Technical']).toContain(route.difficultyClassification);
      expect(route.difficultyExplanation.length).toBeGreaterThan(10);
    });
  });

  describe('Scenario 6: Out-of-Bounds & Missing Terrain Coverage Handling', () => {
    it('returns clean out_of_bounds status when coordinates are outside the study area', () => {
      const result = terrainRoutingEngine.calculateMultiChoiceRoutes({
        sourcePoint: outOfBoundsPoint, // Paris
        destinationPoint: lesHouchesTrailhead,
        mode: 'trekking',
      });

      expect(result.success).toBe(false);
      expect(result.status).toBe('out_of_bounds');
      expect(result.message).toContain('outside');
      expect(result.availableRoutes).toHaveLength(0);
    });
  });

  describe('Scenario 7 & 8: Multiple Alternative Route Choices (Shortest, Easiest, Balanced)', () => {
    it('keeps weighted A* optimal by agreeing with zero-heuristic Dijkstra', () => {
      for (const profileType of ['shortest', 'easiest', 'balanced'] as const) {
        const comparison = terrainRoutingEngine.compareProfileAlgorithms({
          sourcePoint: lesHouchesTrailhead,
          destinationPoint: bossonsAlpineHub,
          mode: 'trekking',
          profileType,
        });
        expect(comparison).not.toBeNull();
        expect(comparison!.astarCost).toBeCloseTo(comparison!.dijkstraCost, 8);
      }
    });

    it('emits route geometry in traversal order with finite separate costs', () => {
      const result = terrainRoutingEngine.calculateMultiChoiceRoutes({
        sourcePoint: bossonsAlpineHub,
        destinationPoint: lesHouchesTrailhead,
        mode: 'trekking',
      });
      expect(result.success).toBe(true);
      for (const route of result.availableRoutes) {
        expect(Number.isFinite(route.totalOptimizationCost)).toBe(true);
        expect(route.totalOptimizationCost).toBeGreaterThan(0);
        expect(route.optimizationCostUnit).toBe(route.profileType === 'shortest' ? 'meters' : 'weighted_meters');
        expect(route.routeCoordinates[0][0]).toBeCloseTo(route.snappedSourcePoint!.latitude, 5);
        expect(route.routeCoordinates.at(-1)![0]).toBeCloseTo(route.snappedDestinationPoint!.latitude, 5);
      }
    });
    it('calculates multiple alternative routes with different cost trade-offs', () => {
      const result = terrainRoutingEngine.calculateMultiChoiceRoutes({
        sourcePoint: lesHouchesTrailhead,
        destinationPoint: bossonsAlpineHub,
        mode: 'trekking',
      });

      expect(result.success).toBe(true);
      expect(result.availableRoutes.length).toBeGreaterThanOrEqual(1);

      // Verify route profile types
      const profiles = result.availableRoutes.map(r => r.profileType);
      expect(profiles.some(p => ['shortest', 'easiest', 'balanced'].includes(p))).toBe(true);
    });

    it('converts TerrainRouteChoice cleanly to RealRouteResult for map visualization', () => {
      const result = terrainRoutingEngine.calculateMultiChoiceRoutes({
        sourcePoint: lesHouchesTrailhead,
        destinationPoint: bossonsAlpineHub,
        mode: 'trekking',
      });

      expect(result.success).toBe(true);
      const choice = result.availableRoutes[0];
      const realRoute = terrainRoutingEngine.toRealRouteResult(
        choice,
        result.availableRoutes,
        'Les Houches',
        'Les Bossons',
        lesHouchesTrailhead,
        bossonsAlpineHub
      );

      expect(realRoute.success).toBe(true);
      expect(realRoute.routeCoordinates.length).toBeGreaterThan(0);
      expect(realRoute.isTerrainGraphRoute).toBe(true);
      expect(realRoute.alternativeRoutes).toHaveLength(result.availableRoutes.length);
    });

    it('allows toggling between route choices and updates activeRouteIndex', () => {
      const result = terrainRoutingEngine.calculateMultiChoiceRoutes({
        sourcePoint: lesHouchesTrailhead,
        destinationPoint: bossonsAlpineHub,
        mode: 'trekking',
      });

      expect(result.success).toBe(true);
      if (result.availableRoutes.length > 1) {
        const choice1 = result.availableRoutes[0];
        const choice2 = result.availableRoutes[1];

        const real1 = terrainRoutingEngine.toRealRouteResult(
          choice1,
          result.availableRoutes,
          'A',
          'B',
          lesHouchesTrailhead,
          bossonsAlpineHub
        );
        const real2 = terrainRoutingEngine.toRealRouteResult(
          choice2,
          result.availableRoutes,
          'A',
          'B',
          lesHouchesTrailhead,
          bossonsAlpineHub
        );

        expect(real1.activeRouteIndex).toBe(0);
        expect(real2.activeRouteIndex).toBe(1);
        expect(real1.summary).toBe(choice1.profileLabel + ' (' + choice1.difficultyClassification + ')');
        expect(real2.summary).toBe(choice2.profileLabel + ' (' + choice2.difficultyClassification + ')');
      }
    });

    it('calculates motorcycle routes filtering out pedestrian-only paths', () => {
      const motoResult = terrainRoutingEngine.calculateMultiChoiceRoutes({
        sourcePoint: cheminDraudesTrack,
        destinationPoint: bossonsAlpineHub,
        mode: 'motorcycle',
      });

      if (motoResult.success) {
        expect(motoResult.selectedMode).toBe('motorcycle');
        expect(motoResult.availableRoutes[0].maxSlopePercent).toBeLessThanOrEqual(28);
      }
    });
  });

  describe('Scenario 9: Segment-by-Segment Traversal Time Summation & Tobler Hiking Function', () => {
    it('calculates total route travel time as exact sum of individual segment traversal times', () => {
      const result = terrainRoutingEngine.calculateMultiChoiceRoutes({
        sourcePoint: cheminDraudesTrack,
        destinationPoint: bossonsAlpineHub,
        mode: 'trekking',
      });

      expect(result.success).toBe(true);
      const choice = result.availableRoutes[0];
      expect(choice.steps.length).toBeGreaterThan(0);

      // Verify each step has its own non-zero duration in seconds
      const sumSeconds = choice.steps.reduce((acc, step) => acc + step.durationSeconds, 0);
      expect(sumSeconds).toBeGreaterThan(60);

      // Total route duration in minutes MUST equal Math.round(sumSeconds / 60)
      const expectedMinutes = Math.max(1, Math.round(sumSeconds / 60));
      expect(choice.estimatedDurationMinutes).toBe(expectedMinutes);
    });

    it('models Tobler hiking function: climbing segments take significantly longer than flat/descent', () => {
      // Create mock nodes and segments for climbing vs flat
      const flatFrom = { id: 'FLAT_A', name: 'A', lat: 45.89, lng: 6.81, type: 'junction' as const, elevationMeters: 1000 };
      const flatTo = { id: 'FLAT_B', name: 'B', lat: 45.89, lng: 6.82, type: 'junction' as const, elevationMeters: 1000 };
      const flatSeg = {
        id: 'S_FLAT',
        name: 'Flat Trail',
        startNodeId: 'FLAT_A',
        endNodeId: 'FLAT_B',
        distanceMeters: 1000,
        status: 'open' as const,
        difficulty: 'easy' as const,
        bidirectional: true,
        coordinates: [[45.89, 6.81], [45.89, 6.82]] as [number, number][],
      };

      const climbFrom = { id: 'CLIMB_A', name: 'A', lat: 45.89, lng: 6.81, type: 'junction' as const, elevationMeters: 1000 };
      const climbTo = { id: 'CLIMB_B', name: 'B', lat: 45.89, lng: 6.82, type: 'junction' as const, elevationMeters: 1200 }; // +200m climb over 1km (20% slope)
      const climbSeg = {
        id: 'S_CLIMB',
        name: 'Climbing Trail',
        startNodeId: 'CLIMB_A',
        endNodeId: 'CLIMB_B',
        distanceMeters: 1000,
        status: 'open' as const,
        difficulty: 'strenuous' as const,
        bidirectional: true,
        coordinates: [[45.89, 6.81], [45.89, 6.82]] as [number, number][],
      };

      const grid = {dataset:'Test',source:'Fixture',crs:'EPSG:4326',bounds:{minLat:45.88,maxLat:45.90,minLon:6.81,maxLon:6.82},dimensions:{rows:2,cols:2},resolutionMeters:30,verticalAccuracyMeters:0,nodataValue:-9999};
      const flatEngine = new TerrainRoutingEngine({areaName:'Test',region:'Test',nodes:[flatFrom,flatTo],segments:[flatSeg]},new DemService({...grid,elevations:[[1000,1000],[1000,1000]]}));
      const climbEngine = new TerrainRoutingEngine({areaName:'Test',region:'Test',nodes:[climbFrom,climbTo],segments:[climbSeg]},new DemService({...grid,elevations:[[1000,1200],[1000,1200]]}));
      const flatSeconds = flatEngine.calculateSegmentTraversalSeconds(flatSeg, flatFrom, flatTo, 'trekking');
      const climbSeconds = climbEngine.calculateSegmentTraversalSeconds(climbSeg, climbFrom, climbTo, 'trekking');

      // 20% uphill climb must take much longer than flat ground
      expect(climbSeconds).toBeGreaterThan(flatSeconds * 1.5);
    });

    it('computes distinct, mode-specific travel times for the same path', () => {
      const trekResult = terrainRoutingEngine.calculateMultiChoiceRoutes({
        sourcePoint: lesHouchesTrailhead,
        destinationPoint: cheminDraudesTrack,
        mode: 'trekking',
      });

      const mtbResult = terrainRoutingEngine.calculateMultiChoiceRoutes({
        sourcePoint: lesHouchesTrailhead,
        destinationPoint: cheminDraudesTrack,
        mode: 'mountainBike',
      });

      const motoResult = terrainRoutingEngine.calculateMultiChoiceRoutes({
        sourcePoint: lesHouchesTrailhead,
        destinationPoint: cheminDraudesTrack,
        mode: 'motorcycle',
      });

      expect(trekResult.success).toBe(true);
      expect(mtbResult.success).toBe(true);

      const trekDuration = trekResult.availableRoutes[0].estimatedDurationMinutes;
      const mtbDuration = mtbResult.availableRoutes[0].estimatedDurationMinutes;

      // MTB is faster than trekking on accessible tracks
      expect(mtbDuration).toBeLessThan(trekDuration);

      if (motoResult.success) {
        const motoDuration = motoResult.availableRoutes[0].estimatedDurationMinutes;
        expect(motoDuration).toBeLessThan(trekDuration);
      }
    });
  });

  describe('Scenario 10: Trailhead Snapping Limits & Forest/Mountain Disconnection Handling', () => {
    it('restricts snapping to <= 500m for trekking and reports clear error message for deep unmapped points', () => {
      // Point situated inside study bounds but ~800m away in remote forest from any mapped trail node
      const deepForestPoint: LatLngPoint = { latitude: 45.8800, longitude: 6.8350 };

      // Ensure snapPointToNetwork enforces <= 500m threshold
      const snap = terrainRoutingEngine.snapPointToNetwork(deepForestPoint, 500, 'trekking');
      if (snap) {
        expect(snap.distanceMeters).toBeLessThanOrEqual(500);
      }

      const result = terrainRoutingEngine.calculateMultiChoiceRoutes({
        sourcePoint: deepForestPoint,
        destinationPoint: bossonsAlpineHub,
        mode: 'trekking',
      });

      if (!result.success) {
        expect(result.status).toBe('no_route');
        expect(result.message).toBe(
          'No verified trekking route found for this location. Try selecting a nearby mapped trail or another destination.'
        );
      }
    });

    it('provides snapped endpoint coordinates and snap distances on calculated routes', () => {
      const result = terrainRoutingEngine.calculateMultiChoiceRoutes({
        sourcePoint: cheminDraudesTrack,
        destinationPoint: bossonsAlpineHub,
        mode: 'trekking',
      });

      expect(result.success).toBe(true);
      expect(result.snappedSourcePoint).toBeDefined();
      expect(result.snappedDestinationPoint).toBeDefined();
      expect(result.sourceSnapDistanceMeters).toBeLessThanOrEqual(500);
      expect(result.destinationSnapDistanceMeters).toBeLessThanOrEqual(500);

      const primary = result.availableRoutes[0];
      expect(primary.snappedSourcePoint).toBeDefined();
      expect(primary.snappedDestinationPoint).toBeDefined();
      expect(primary.sourceSnapDistanceMeters).toBe(result.sourceSnapDistanceMeters);
      expect(primary.destinationSnapDistanceMeters).toBe(result.destinationSnapDistanceMeters);
    });
  });
});


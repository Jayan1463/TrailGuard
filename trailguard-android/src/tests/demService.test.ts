import { describe, it, expect } from 'vitest';
import { demService, BENCHMARK_LANDMARKS } from '../services/dem/demService';

describe('DEM Dataset & Terrain Analysis Service', () => {
  describe('Dataset Metadata & Bounds', () => {
    it('returns Copernicus DEM GLO-30 metadata with EPSG:4326', () => {
      const meta = demService.getMetadata();
      expect(meta.dataset).toBe('Copernicus DEM GLO-30');
      expect(meta.crs).toBe('EPSG:4326');
      expect(meta.resolutionMeters).toBe(30);
      expect(meta.bounds.minLat).toBe(45.75);
      expect(meta.bounds.maxLat).toBe(46.00);
      expect(meta.bounds.minLon).toBe(6.70);
      expect(meta.bounds.maxLon).toBe(7.05);
    });

    it('correctly identifies coordinates inside the Mont Blanc study area', () => {
      // Mont Blanc Summit
      expect(demService.isPointInCoverage({ latitude: 45.8326, longitude: 6.8652 })).toBe(true);
      // Chamonix Town
      expect(demService.isPointInCoverage({ latitude: 45.9237, longitude: 6.8694 })).toBe(true);
      // Courmayeur
      expect(demService.isPointInCoverage({ latitude: 45.7969, longitude: 6.9688 })).toBe(true);
    });

    it('correctly identifies coordinates outside coverage', () => {
      // Paris, France
      expect(demService.isPointInCoverage({ latitude: 48.8566, longitude: 2.3522 })).toBe(false);
      // New York, USA
      expect(demService.isPointInCoverage({ latitude: 40.7128, longitude: -74.0060 })).toBe(false);
      // Tokyo, Japan
      expect(demService.isPointInCoverage({ latitude: 35.6762, longitude: 139.6503 })).toBe(false);
    });
  });

  describe('Point Elevation Lookup & Ground-Truth Calibration', () => {
    it('returns elevation matching Mont Blanc summit benchmark within 1% error', () => {
      const result = demService.getElevationAtPoint({ latitude: 45.8326, longitude: 6.8652 });
      expect(result.isInsideCoverage).toBe(true);
      expect(result.elevationMeters).not.toBeNull();
      // Mont Blanc official height is 4808m; DEM is ~4791m-4810m
      expect(result.elevationMeters!).toBeGreaterThan(4700);
      expect(result.elevationMeters!).toBeLessThan(4820);
      expect(result.landmarkName).toBe('Mont Blanc Summit');
    });

    it('returns elevation matching Chamonix Valley floor benchmark', () => {
      const result = demService.getElevationAtPoint({ latitude: 45.9237, longitude: 6.8694 });
      expect(result.isInsideCoverage).toBe(true);
      expect(result.elevationMeters).not.toBeNull();
      // Chamonix town altitude is ~1035m
      expect(result.elevationMeters!).toBeGreaterThan(1000);
      expect(result.elevationMeters!).toBeLessThan(1100);
      expect(result.landmarkName).toBe('Chamonix-Mont-Blanc');
    });

    it('returns elevation matching Courmayeur benchmark', () => {
      const result = demService.getElevationAtPoint({ latitude: 45.7969, longitude: 6.9688 });
      expect(result.isInsideCoverage).toBe(true);
      expect(result.elevationMeters).not.toBeNull();
      // Courmayeur altitude is ~1224m
      expect(result.elevationMeters!).toBeGreaterThan(1180);
      expect(result.elevationMeters!).toBeLessThan(1260);
      expect(result.landmarkName).toBe('Courmayeur');
    });

    it('returns null elevation for points outside the coverage area without throwing', () => {
      const result = demService.getElevationAtPoint({ latitude: 51.5074, longitude: -0.1278 }); // London
      expect(result.isInsideCoverage).toBe(false);
      expect(result.elevationMeters).toBeNull();
    });

    it('validates all registered landmark benchmark coordinates', () => {
      for (const lm of BENCHMARK_LANDMARKS) {
        const res = demService.getElevationAtPoint({ latitude: lm.latitude, longitude: lm.longitude });
        expect(res.isInsideCoverage).toBe(true);
        expect(res.elevationMeters).not.toBeNull();
        expect(res.elevationMeters!).toBeGreaterThan(900); // Lowest point in study area is valley > 900m
        expect(res.elevationMeters!).toBeLessThan(4820); // Summit
      }
    });
  });

  describe('Slope & Distance Calculation', () => {
    it('calculates geodesic distance accurately', () => {
      // Chamonix (45.9237, 6.8694) to Les Houches (45.8903, 6.7983) is ~6.6 km
      const p1 = { latitude: 45.9237, longitude: 6.8694 };
      const p2 = { latitude: 45.8903, longitude: 6.7983 };
      const dist = demService.calculateDistanceMeters(p1, p2);
      expect(dist).toBeGreaterThan(6000);
      expect(dist).toBeLessThan(7500);
    });

    it('calculates flat slope correctly', () => {
      const slope = demService.calculateSlope(1000, 1002, 100);
      expect(slope.gradePercent).toBe(2);
      expect(slope.category).toBe('flat');
    });

    it('calculates moderate and steep slopes correctly', () => {
      // 20% grade
      const moderate = demService.calculateSlope(1000, 1200, 1000);
      expect(moderate.gradePercent).toBe(20);
      expect(moderate.category).toBe('moderate');

      // 40% grade (steep alpine climb)
      const steep = demService.calculateSlope(1000, 1400, 1000);
      expect(steep.gradePercent).toBe(40);
      expect(steep.category).toBe('steep');

      // 60% grade (severe alpine couloir)
      const severe = demService.calculateSlope(1000, 1600, 1000);
      expect(severe.gradePercent).toBe(60);
      expect(severe.category).toBe('severe');
    });

    it('handles negative slopes (descents) gracefully', () => {
      const descent = demService.calculateSlope(2000, 1500, 1000);
      expect(descent.gradePercent).toBe(-50);
      expect(descent.category).toBe('severe');
    });
  });

  describe('Route Elevation Profile Generation', () => {
    it('generates a real elevation profile for a route in the Chamonix valley', () => {
      // Route from Les Houches (1004m) to Chamonix (1038m)
      const routeCoords: [number, number][] = [
        [45.8903, 6.7983],
        [45.9050, 6.8350],
        [45.9237, 6.8694],
      ];

      const profile = demService.generateRouteProfile(routeCoords, 100);
      expect(profile.hasCoverage).toBe(true);
      expect(profile.coveragePercent).toBe(100);
      expect(profile.minElevationMeters).toBeGreaterThan(950);
      expect(profile.maxElevationMeters).toBeLessThan(1200);
      expect(profile.elevationGainMeters).toBeGreaterThan(0);
      expect(profile.profilePoints.length).toBeGreaterThan(10);
      expect(profile.profilePoints[0].elevationMeters).toBeGreaterThan(950);
      expect(profile.profilePoints[profile.profilePoints.length - 1].elevationMeters).toBeGreaterThan(1000);
    });

    it('generates a steep alpine climb profile from Chamonix to Mont Blanc', () => {
      // Climb from Chamonix Valley (1038m) towards Mont Blanc (4791m)
      const climbCoords: [number, number][] = [
        [45.9237, 6.8694],
        [45.8794, 6.8875],
        [45.8326, 6.8652],
      ];

      const profile = demService.generateRouteProfile(climbCoords, 150);
      expect(profile.hasCoverage).toBe(true);
      expect(profile.minElevationMeters).toBeLessThan(1100);
      expect(profile.maxElevationMeters).toBeGreaterThan(4500);
      expect(profile.elevationGainMeters).toBeGreaterThan(3500);
      expect(profile.maxSlopePercent).toBeGreaterThan(25);
    });

    it('reports no coverage when route is outside DEM study area', () => {
      // Route in London, UK
      const londonCoords: [number, number][] = [
        [51.5074, -0.1278],
        [51.5150, -0.1000],
      ];

      const profile = demService.generateRouteProfile(londonCoords);
      expect(profile.hasCoverage).toBe(false);
      expect(profile.coveragePercent).toBe(0);
      expect(profile.profilePoints.length).toBe(0);
      expect(profile.boundsDescription).toContain('45.75');
    });

    it('handles empty or single-point routes gracefully without errors', () => {
      const empty = demService.generateRouteProfile([]);
      expect(empty.hasCoverage).toBe(false);
      expect(empty.profilePoints).toEqual([]);

      const single = demService.generateRouteProfile([[45.8326, 6.8652]]);
      expect(single.hasCoverage).toBe(false);
    });
  });
});

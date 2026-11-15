import { describe, it, expect } from 'vitest';
import {
  calculateDistanceMeters,
  getMinimumDistanceToRoute,
  initializeNavigationSession,
  processLocationUpdate,
  formatETA,
} from '../services/navigation/navigationEngine';
import { LatLngPoint, RealRouteResult } from '../types/trail';

describe('TRAILGUARD Navigation Engine', () => {
  const sampleRoute: RealRouteResult = {
    success: true,
    status: 'success',
    message: 'Route OK',
    totalDistanceMeters: 2500,
    totalDistanceKm: 2.5,
    estimatedDurationMinutes: 10,
    mode: 'driving',
    routeCoordinates: [
      [40.7128, -74.006],
      [40.72, -74.006],
      [40.73, -74.006],
    ],
    steps: [
      {
        index: 0,
        instruction: 'Head north on Centre St',
        maneuverType: 'depart',
        name: 'Centre St',
        distanceMeters: 800,
        durationSeconds: 190,
        location: { latitude: 40.7128, longitude: -74.006 },
      },
      {
        index: 1,
        instruction: 'Turn right onto Canal St',
        maneuverType: 'turn',
        maneuverModifier: 'right',
        name: 'Canal St',
        distanceMeters: 1000,
        durationSeconds: 240,
        location: { latitude: 40.72, longitude: -74.006 },
      },
      {
        index: 2,
        instruction: 'Arrive at destination',
        maneuverType: 'arrive',
        name: 'Destination',
        distanceMeters: 700,
        durationSeconds: 170,
        location: { latitude: 40.73, longitude: -74.006 },
      },
    ],
    summary: 'via Centre St',
    sourcePoint: { latitude: 40.7128, longitude: -74.006 },
    destinationPoint: { latitude: 40.73, longitude: -74.006 },
    sourceName: 'Start',
    destinationName: 'End',
  };

  describe('Geodesic and Polyline Distance', () => {
    it('calculates zero distance for identical coordinates', () => {
      const d = calculateDistanceMeters(40.7128, -74.006, 40.7128, -74.006);
      expect(d).toBe(0);
    });

    it('calculates positive distance between separated points', () => {
      const d = calculateDistanceMeters(40.7128, -74.006, 40.72, -74.006);
      expect(d).toBeGreaterThan(700);
      expect(d).toBeLessThan(900);
    });

    it('computes distance to route accurately', () => {
      // Point directly on the segment (lat 40.715, lon -74.006)
      const onRoutePoint: LatLngPoint = { latitude: 40.715, longitude: -74.006 };
      const dOnRoute = getMinimumDistanceToRoute(onRoutePoint, sampleRoute.routeCoordinates);
      expect(dOnRoute).toBeCloseTo(0, 0);

      // Point 500m to the east
      const offRoutePoint: LatLngPoint = { latitude: 40.715, longitude: -74.0 };
      const dOffRoute = getMinimumDistanceToRoute(offRoutePoint, sampleRoute.routeCoordinates);
      expect(dOffRoute).toBeGreaterThan(100);
    });
  });

  describe('Session Lifecycle and Progression', () => {
    it('initializes session at step 0 with full remaining distance and ETA', () => {
      const session = initializeNavigationSession(sampleRoute);
      expect(session.isActive).toBe(true);
      expect(session.currentStepIndex).toBe(0);
      expect(session.remainingDistanceMeters).toBe(2500);
      expect(session.remainingDurationMinutes).toBe(10);
      expect(session.isOffRoute).toBe(false);
      expect(session.estimatedArrivalTime).toMatch(/\d{1,2}:\d{2}\s(AM|PM)/);
    });

    it('advances to step 1 when user approaches maneuver within 30m', () => {
      const initial = initializeNavigationSession(sampleRoute);

      // User moves right near step 0 location (within 20m)
      const nearManeuverPoint: LatLngPoint = { latitude: 40.71281, longitude: -74.00601 };
      const updated = processLocationUpdate(initial, nearManeuverPoint, sampleRoute);

      expect(updated.currentStepIndex).toBe(1);
      // A fix at departure must not discard the entire first leg.
      expect(updated.remainingDistanceMeters).toBeGreaterThan(2490);
      expect(updated.remainingDistanceMeters).toBeLessThanOrEqual(2500);
    });

    it('requires consecutive off-route samples before warning', () => {
      const initial = initializeNavigationSession(sampleRoute);

      // User wanders 200m away from the route
      const deviatedPoint: LatLngPoint = { latitude: 40.715, longitude: -74.002 };
      const first = processLocationUpdate(initial, deviatedPoint, sampleRoute);
      const updated = processLocationUpdate(first, deviatedPoint, sampleRoute);

      expect(first.isOffRoute).toBe(false);
      expect(updated.isOffRoute).toBe(true);
    });

    it('uses reported GPS accuracy to avoid a false off-route warning', () => {
      const initial = initializeNavigationSession(sampleRoute);
      const noisyPoint: LatLngPoint = { latitude: 40.715, longitude: -74.0048 };
      const first = processLocationUpdate(initial, noisyPoint, sampleRoute, undefined, undefined, 120);
      const second = processLocationUpdate(first, noisyPoint, sampleRoute, undefined, undefined, 120);
      expect(second.isOffRoute).toBe(false);
      expect(second.consecutiveOffRouteSamples).toBe(0);
    });

    it('keeps off-route as false when user remains on corridor', () => {
      const initial = initializeNavigationSession(sampleRoute);

      // User within 15m of route
      const onTrackPoint: LatLngPoint = { latitude: 40.716, longitude: -74.00605 };
      const updated = processLocationUpdate(initial, onTrackPoint, sampleRoute);

      expect(updated.isOffRoute).toBe(false);
    });
  });
});

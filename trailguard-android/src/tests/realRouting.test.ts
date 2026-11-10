import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  calculateRealRoute,
  formatDistance,
  formatDuration,
  buildInstructionText,
} from '../services/routing/realRoutingService';
import { LatLngPoint } from '../types/trail';

describe('TRAILGUARD Real Routing Service', () => {
  describe('Distance and Duration Formatters', () => {
    it('formats short distances in meters', () => {
      expect(formatDistance(120)).toBe('120 m');
      expect(formatDistance(850.4)).toBe('850 m');
      expect(formatDistance(999)).toBe('999 m');
    });

    it('formats longer distances in kilometers', () => {
      expect(formatDistance(1000)).toBe('1.0 km');
      expect(formatDistance(4520)).toBe('4.5 km');
      expect(formatDistance(125000)).toBe('125.0 km');
    });

    it('formats duration under one hour in minutes', () => {
      expect(formatDuration(45)).toBe('1 min');
      expect(formatDuration(300)).toBe('5 min');
      expect(formatDuration(2520)).toBe('42 min');
    });

    it('formats duration over one hour in hours and minutes', () => {
      expect(formatDuration(3600)).toBe('1 hr');
      expect(formatDuration(5400)).toBe('1 hr 30 min');
      expect(formatDuration(7200)).toBe('2 hr');
      expect(formatDuration(9300)).toBe('2 hr 35 min');
    });
  });

  describe('Turn-by-Turn Instruction Builder', () => {
    it('generates depart instructions correctly', () => {
      const text = buildInstructionText({
        maneuver: { type: 'depart', modifier: 'north' },
        name: 'Broadway',
      });
      expect(text).toBe('Head north on Broadway');
    });

    it('generates turn instructions correctly', () => {
      const text = buildInstructionText({
        maneuver: { type: 'turn', modifier: 'right' },
        name: 'Main Street',
      });
      expect(text).toBe('Turn right onto Main Street');
    });

    it('generates arrive instruction correctly', () => {
      const text = buildInstructionText({
        maneuver: { type: 'arrive' },
        name: '',
      });
      expect(text).toBe('Arrive at your destination');
    });

    it('generates fork and ramp instructions', () => {
      const forkText = buildInstructionText({
        maneuver: { type: 'fork', modifier: 'left' },
        name: 'Highway 101',
      });
      expect(forkText).toBe('Take the left fork onto Highway 101');

      const rampText = buildInstructionText({
        maneuver: { type: 'on ramp', modifier: 'slight-right' },
        name: 'Interstate 95',
      });
      expect(rampText).toBe('Take ramp slight right onto Interstate 95');
    });
  });

  describe('Route Calculation Engine', () => {
    const pointA: LatLngPoint = { latitude: 40.7128, longitude: -74.006 };
    const pointB: LatLngPoint = { latitude: 40.7589, longitude: -73.9851 };

    it('rejects invalid or missing coordinates gracefully', async () => {
      const result = await calculateRealRoute({
        sourcePoint: { latitude: NaN, longitude: -74.006 },
        destinationPoint: pointB,
      });

      expect(result.success).toBe(false);
      expect(result.status).toBe('invalid_request');
      expect(result.routeCoordinates).toHaveLength(0);
    });

    it('parses valid OSRM response with steps, polyline, and distance', async () => {
      // Mock global fetch
      const mockOsrmResponse = {
        code: 'Ok',
        routes: [
          {
            distance: 6200,
            duration: 900,
            weight_name: 'routability',
            geometry: {
              coordinates: [
                [-74.006, 40.7128],
                [-73.995, 40.73],
                [-73.9851, 40.7589],
              ],
            },
            legs: [
              {
                summary: 'via 6th Ave',
                steps: [
                  {
                    maneuver: { type: 'depart', modifier: 'north', location: [-74.006, 40.7128] },
                    name: 'Centre St',
                    distance: 1200,
                    duration: 200,
                  },
                  {
                    maneuver: { type: 'turn', modifier: 'right', location: [-73.995, 40.73] },
                    name: '6th Ave',
                    distance: 4000,
                    duration: 550,
                  },
                  {
                    maneuver: { type: 'arrive', location: [-73.9851, 40.7589] },
                    name: 'Times Square',
                    distance: 1000,
                    duration: 150,
                  },
                ],
              },
            ],
          },
        ],
      };

      const originalFetch = globalThis.fetch;
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => mockOsrmResponse,
      } as any);

      try {
        const result = await calculateRealRoute({
          sourcePoint: pointA,
          destinationPoint: pointB,
          sourceName: 'City Hall',
          destinationName: 'Times Square',
          mode: 'driving',
        });

        expect(result.success).toBe(true);
        expect(result.status).toBe('success');
        expect(result.totalDistanceMeters).toBe(6200);
        expect(result.totalDistanceKm).toBeCloseTo(6.2, 1);
        expect(result.estimatedDurationMinutes).toBe(15);
        expect(result.routeCoordinates).toHaveLength(3);
        // Note: converted to [lat, lng]
        expect(result.routeCoordinates[0]).toEqual([40.7128, -74.006]);
        expect(result.steps).toHaveLength(3);
        expect(result.steps[0].instruction).toBe('Head north on Centre St');
        expect(result.steps[1].instruction).toBe('Turn right onto 6th Ave');
        expect(result.steps[2].instruction).toBe('Arrive at your destination');
      } finally {
        globalThis.fetch = originalFetch;
      }
    });

    it('handles OSRM NoRoute error without crashing', async () => {
      const originalFetch = globalThis.fetch;
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ code: 'NoRoute', routes: [] }),
      } as any);

      try {
        const result = await calculateRealRoute({
          sourcePoint: pointA,
          destinationPoint: pointB,
        });

        expect(result.success).toBe(false);
        expect(result.status).toBe('no_route');
        expect(result.message).toContain('No connected route found');
        expect(result.routeCoordinates).toHaveLength(0);
      } finally {
        globalThis.fetch = originalFetch;
      }
    });

    it('handles network failure gracefully', async () => {
      const originalFetch = globalThis.fetch;
      globalThis.fetch = vi.fn().mockRejectedValue(new Error('Network request failed'));

      try {
        const result = await calculateRealRoute({
          sourcePoint: pointA,
          destinationPoint: pointB,
        });

        expect(result.success).toBe(false);
        expect(result.status).toBe('network_error');
        expect(result.message).toContain('Network connection error');
      } finally {
        globalThis.fetch = originalFetch;
      }
    });
  });
});

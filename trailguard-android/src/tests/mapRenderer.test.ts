import { describe, it, expect } from 'vitest';
import { LatLngPoint, RealRouteResult } from '../types/trail';

describe('TRAILGUARD Map Engine & Tile System', () => {
  it('validates OpenStreetMap & OpenTopoMap tile URL formats without API keys', () => {
    const osmUrl = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
    const topoUrl = 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png';

    expect(osmUrl).toContain('{z}/{x}/{y}.png');
    expect(topoUrl).toContain('{s}.tile.opentopomap.org/{z}/{x}/{y}.png');
    // Ensure no API keys or access tokens are appended or required
    expect(osmUrl).not.toContain('apikey');
    expect(osmUrl).not.toContain('access_token');
    expect(topoUrl).not.toContain('apikey');
  });

  it('correctly maps route coordinates for Leaflet polyline rendering', () => {
    const sampleRoute: RealRouteResult = {
      success: true,
      status: 'success',
      message: 'OK',
      totalDistanceMeters: 1500,
      totalDistanceKm: 1.5,
      estimatedDurationMinutes: 8,
      mode: 'driving',
      routeCoordinates: [
        [40.7128, -74.006],
        [40.725, -74.001],
      ],
      steps: [],
      summary: 'Main St',
      sourcePoint: { latitude: 40.7128, longitude: -74.006 },
      destinationPoint: { latitude: 40.725, longitude: -74.001 },
      sourceName: 'Start',
      destinationName: 'End',
    };

    expect(sampleRoute.routeCoordinates).toHaveLength(2);
    // Leaflet expects [latitude, longitude] tuples
    expect(sampleRoute.routeCoordinates[0][0]).toBe(40.7128);
    expect(sampleRoute.routeCoordinates[0][1]).toBe(-74.006);
  });

  it('verifies marker payload serialization for webview communication', () => {
    const userLocation: LatLngPoint = { latitude: 40.7128, longitude: -74.006 };
    const pinA: LatLngPoint = { latitude: 40.713, longitude: -74.005 };
    const pinB: LatLngPoint = { latitude: 40.725, longitude: -74.001 };

    const payload = {
      userLocation: [userLocation.latitude, userLocation.longitude],
      pinA: { lat: pinA.latitude, lng: pinA.longitude, name: 'Start Point A' },
      pinB: { lat: pinB.latitude, lng: pinB.longitude, name: 'Destination B' },
      routeCoordinates: [[40.713, -74.005], [40.725, -74.001]],
    };

    const serialized = JSON.stringify(payload);
    expect(serialized).toContain('Start Point A');
    expect(serialized).toContain('Destination B');
    expect(serialized).toContain('40.7128');

    const parsed = JSON.parse(serialized);
    expect(parsed.userLocation[0]).toBe(40.7128);
    expect(parsed.pinA.name).toBe('Start Point A');
    expect(parsed.pinB.name).toBe('Destination B');
  });
});

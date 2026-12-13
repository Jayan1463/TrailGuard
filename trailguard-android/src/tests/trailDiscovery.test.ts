import { describe, expect, it } from 'vitest';
import { bundledAlpineTrails, nearbyTrailsFromGeoJson } from '../services/explore/trailDiscovery';

const center = { latitude: 45.8, longitude: 6.8 };

describe('Explore trail discovery', () => {
  it('builds the offline library from named mapped segments with real geometry', () => {
    const trails = bundledAlpineTrails();
    expect(trails.length).toBeGreaterThan(4);
    expect(new Set(trails.map(trail => trail.segment.name)).size).toBe(trails.length);
    expect(trails.every(trail => trail.source === 'alpine' && trail.segment.coordinates.length >= 2 && trail.segment.distanceMeters >= 120)).toBe(true);
  });

  it('measures nearby geometry and includes unnamed mapped paths and excludes private paths', () => {
    const geojson = JSON.stringify({ features: [
      { properties: { osm_id: 1, name: 'Ridge Walk', highway: 'path' }, geometry: { type: 'LineString', coordinates: [[6.8, 45.8], [6.8, 45.802]] } },
      { properties: { osm_id: 2, name: 'Private Lane', highway: 'track', access: 'private' }, geometry: { type: 'LineString', coordinates: [[6.8, 45.8], [6.8, 45.802]] } },
      { properties: { osm_id: 3, highway: 'path' }, geometry: { type: 'LineString', coordinates: [[6.8, 45.8], [6.8, 45.802]] } },
    ] });
    const trails = nearbyTrailsFromGeoJson(geojson, center);
    expect(trails).toHaveLength(2);
    expect(trails[1].segment.name).toBe('Unnamed mapped path');
    expect(trails[0].segment.name).toBe('Ridge Walk');
    expect(trails[0].segment.distanceMeters).toBeGreaterThan(200);
    expect(trails[0].segment.coordinates).toEqual([[45.8, 6.8], [45.802, 6.8]]);
  });
});

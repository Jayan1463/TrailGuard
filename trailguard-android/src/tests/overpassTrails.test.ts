import { describe, expect, it } from 'vitest';
import { overpassTrailQuery, overpassWaysToGeoJson } from '../services/import/overpassTrails';
import { importTrailText } from '../services/import/dataImport';
import { demService } from '../services/dem/demService';

describe('Overpass trail import', () => {
  it('bounds the search area', () => {
    expect(overpassTrailQuery({ latitude: 45.8, longitude: 6.8 })).toContain('around:2000,45.8,6.8');
    expect(() => overpassTrailQuery({ latitude: 45.8, longitude: 6.8 }, 50_000)).toThrow();
  });

  it('preserves access tags and geometry for the existing trail importer', () => {
    const geojson = overpassWaysToGeoJson({ elements: [{
      type: 'way', id: 42, tags: { highway: 'path', name: 'Forest path', access: 'private' },
      geometry: [{ lat: 45.8, lon: 6.8 }, { lat: 45.801, lon: 6.801 }],
    }] });
    const network = importTrailText(geojson, 'geojson', demService, 'OSM test');
    expect(network.segments).toHaveLength(1);
    expect(network.segments[0].name).toBe('Forest path');
    expect(network.segments[0]?.access?.trekking).toBe(false);
  });

  it('rejects empty and malformed responses', () => {
    expect(() => overpassWaysToGeoJson({ elements: [] })).toThrow('No mapped trail ways');
    expect(() => overpassWaysToGeoJson({ elements: [{ type: 'way', id: 1, geometry: [{ lat: 90, lon: 0 }, { lat: 1, lon: 1 }] }] })).toThrow('No mapped trail ways');
  });

  it('excludes OSM foot=private from trekking access', () => {
    const geojson = overpassWaysToGeoJson({ elements: [{
      type: 'way', id: 43, tags: { highway: 'path', foot: 'private' },
      geometry: [{ lat: 45.8, lon: 6.8 }, { lat: 45.801, lon: 6.801 }],
    }] });
    expect(importTrailText(geojson, 'geojson', demService).segments[0]?.access?.trekking).toBe(false);
  });
});

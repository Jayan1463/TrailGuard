import { describe, expect, it } from 'vitest';
import { demStacSearchUrl, parseDemStacItems } from '../services/import/copernicusStac';

describe('Copernicus DEM STAC discovery', () => {
  it('uses the GLO-30 collection with a bounded search box', () => {
    const url = demStacSearchUrl({ latitude: 45.8, longitude: 6.8 });
    expect(url).toContain('/collections/cop-dem-glo-30-dged-cog/items?bbox=');
    const bbox = new URL(url).searchParams.get('bbox')?.split(',').map(Number);
    expect(bbox).toHaveLength(4);
    expect(bbox![0]).toBeLessThan(6.8);
    expect(bbox![2]).toBeGreaterThan(6.8);
    expect(() => demStacSearchUrl({ latitude: 0, longitude: 0 }, 100)).toThrow();
  });

  it('keeps only items with a DEM asset', () => {
    expect(parseDemStacItems({ features: [
      { id: 'tile-1', assets: { data: { href: 's3://eodata/tile-1.tif' } } },
      { id: 'thumbnail-only', assets: { thumbnail: { href: 'https://example.com/a.jpg' } } },
    ] })).toEqual([{ id: 'tile-1', assetHref: 's3://eodata/tile-1.tif' }]);
  });
});

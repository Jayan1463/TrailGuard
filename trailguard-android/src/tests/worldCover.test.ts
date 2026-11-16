import { describe, expect, it } from 'vitest';
import { writeArrayBuffer } from 'geotiff';
import { importWorldCoverGeoTiff, mergeWorldCoverClasses } from '../services/import/worldCover';
import type { DEMDatasetHeader } from '../types/dem';

const dem: DEMDatasetHeader = {
  dataset: 'Test DEM', source: 'Fixture', crs: 'EPSG:4326',
  bounds: { minLat: 0.0005, maxLat: 0.0015, minLon: 0.0005, maxLon: 0.0015 },
  dimensions: { rows: 2, cols: 2 }, resolutionMeters: 100,
  verticalAccuracyMeters: 1, nodataValue: -9999,
  elevations: [[100, 100], [100, 100]],
};

describe('WorldCover terrain overlay', () => {
  it('maps land-cover classes to DEM cells and retains existing constraints', () => {
    const cells = mergeWorldCoverClasses(dem, [
      { row: 0, col: 0, blocked: true, hazardPenalty: 500 },
    ], (lat, lon) => lat > 0.001 && lon < 0.001 ? 10 : lat > 0.001 ? 80 : 30);
    expect(cells).toHaveLength(2);
    expect(cells.find(cell => cell.row === 0 && cell.col === 0)).toMatchObject({
      blocked: true, hazardPenalty: 500, landCoverMultiplier: 2,
    });
    expect(cells.find(cell => cell.row === 0 && cell.col === 1)?.blocked).toBe(true);
  });

  it('ignores unknown classes without inventing coverage', () => {
    expect(mergeWorldCoverClasses(dem, [], () => null)).toEqual([]);
    expect(mergeWorldCoverClasses(dem, [], () => 255)).toEqual([]);
  });

  it('reads a geographic WorldCover class GeoTIFF on the DEM grid', async () => {
    const buffer = writeArrayBuffer([10, 80, 30, 70], {
      width: 2, height: 2, GeographicTypeGeoKey: 4326,
      ModelPixelScale: [0.001, 0.001, 0],
      ModelTiepoint: [0, 0, 0, 0, 0.002, 0],
    });
    const cells = await importWorldCoverGeoTiff(buffer, dem);
    expect(cells.find(cell => cell.row === 0 && cell.col === 0)?.landCoverMultiplier).toBe(2);
    expect(cells.find(cell => cell.row === 0 && cell.col === 1)?.blocked).toBe(true);
    expect(cells.find(cell => cell.row === 1 && cell.col === 1)?.landCoverMultiplier).toBe(4);
  });
});

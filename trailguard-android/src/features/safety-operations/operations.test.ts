import { describe, expect, it, vi } from 'vitest';
import { assessRecord, loadOperations } from './operations';
import type { OperationsProviders, SourceRecord, WeatherReport } from './operations';

const now = Date.parse('2026-12-05T10:00:00Z');
const weather: SourceRecord<WeatherReport> = {
  value: { summary: 'Cloudy', temperatureC: 12 }, source: 'Official mountain station',
  observedAt: '2026-12-05T09:30:00Z', retrievedAt: '2026-12-05T09:31:00Z',
};

describe('operations feeds', () => {
  it('reports source, age, and available status for a dated report', () => {
    expect(assessRecord(weather, 60 * 60_000, now)).toMatchObject({
      availability: 'available', ageMinutes: 30, record: weather,
    });
  });

  it('marks old or expired reports stale', () => {
    expect(assessRecord(weather, 10 * 60_000, now).availability).toBe('stale');
    expect(assessRecord({ ...weather, expiresAt: '2026-12-05T09:59:00Z' }, 60 * 60_000, now).availability).toBe('stale');
  });

  it('rejects missing provenance and impossible timestamps', () => {
    expect(assessRecord({ ...weather, source: '' }, 60 * 60_000, now).availability).toBe('unavailable');
    expect(assessRecord({ ...weather, observedAt: '2026-12-05T11:00:00Z' }, 60 * 60_000, now).availability).toBe('unavailable');
  });

  it('keeps missing, failed, and malformed feeds unavailable independently', async () => {
    const providers: OperationsProviders = {
      weather: { id: 'weather', load: vi.fn(async () => ({ ...weather, value: { summary: '' } })) },
      trailClosures: { id: 'trails', load: vi.fn(async () => { throw Error('offline'); }) },
    };
    const snapshot = await loadOperations(providers, {}, now);
    expect(snapshot.weather.availability).toBe('unavailable');
    expect(snapshot.trailClosures.availability).toBe('unavailable');
    expect(snapshot.rangerWarnings.availability).toBe('unavailable');
  });

  it('passes route context to each provider and accepts sourced empty arrays', async () => {
    const load = vi.fn(async () => ({ value: [], source: 'Park service',
      observedAt: '2026-12-05T09:30:00Z', retrievedAt: '2026-12-05T09:31:00Z' }));
    const context = { trailId: 'route-1' };
    const snapshot = await loadOperations({ trailClosures: { id: 'park', load } }, context, now);
    expect(load).toHaveBeenCalledWith(context);
    expect(snapshot.trailClosures.availability).toBe('available');
    expect(snapshot.trailClosures.record?.value).toEqual([]);
  });
});

import { describe, expect, it } from 'vitest';
import { createTripSafetySession, evaluateSafetyLocation } from '../services/safety/safetyEngine';
import { DEFAULT_SAFETY_CONFIG } from '../services/safety/safetyTypes';

const start = { latitude: 11, longitude: 77, timestamp: 1_000, accuracyMeters: 8 };
const destination = { latitude: 11.01, longitude: 77.01 };

function session() {
  return createTripSafetySession({
    destination,
    destinationName: 'Summit',
    estimatedDurationMinutes: 60,
    initialLocation: start,
    now: start.timestamp,
  });
}

describe('trip safety evaluation', () => {
  it('finishes monitoring when the destination radius is reached', () => {
    const result = evaluateSafetyLocation(session(), { ...destination, timestamp: 5_000, accuracyMeters: 6 });
    expect(result.reachedDestination).toBe(true);
    expect(result.session.active).toBe(false);
    expect(result.session.completionReason).toBe('arrived');
  });

  it('triggers a stationary alert after the configured duration', () => {
    const now = start.timestamp + DEFAULT_SAFETY_CONFIG.stationaryThresholdMs + 1;
    const result = evaluateSafetyLocation(session(), { ...start, timestamp: now });
    expect(result.triggerReason).toBe('stationary');
  });

  it('does not treat an inaccurate GPS fix as stationary', () => {
    const now = start.timestamp + DEFAULT_SAFETY_CONFIG.stationaryThresholdMs + 1;
    const result = evaluateSafetyLocation(session(), { ...start, timestamp: now, accuracyMeters: 180 });
    expect(result.triggerReason).toBeUndefined();
  });

  it('suppresses stationary checks during a planned rest', () => {
    const active = session();
    const now = start.timestamp + DEFAULT_SAFETY_CONFIG.stationaryThresholdMs + 1;
    active.rests = [{
      id: 'rest-1',
      label: 'Water break',
      location: start,
      startedAt: start.timestamp,
      plannedEndAt: now + 60_000,
    }];
    const result = evaluateSafetyLocation(active, { ...start, timestamp: now });
    expect(result.triggerReason).toBeUndefined();
  });

  it('starts a fresh stationary window when a planned rest ends', () => {
    const active = session();
    const restEnd = start.timestamp + 20 * 60_000;
    active.rests = [{
      id: 'rest-1',
      label: 'Lunch',
      location: start,
      startedAt: start.timestamp,
      plannedEndAt: restEnd,
    }];
    const result = evaluateSafetyLocation(active, { ...start, timestamp: restEnd });
    expect(result.triggerReason).toBeUndefined();
    expect(result.session.stationaryAnchor.timestamp).toBe(restEnd);
    expect(result.session.rests[0].endedAt).toBe(restEnd);
  });

  it('triggers overdue only after the ETA grace period', () => {
    const active = session();
    const before = evaluateSafetyLocation(active, {
      ...start,
      latitude: 11.002,
      timestamp: active.plannedArrivalAt + DEFAULT_SAFETY_CONFIG.overdueGraceMs - 1,
    });
    expect(before.triggerReason).toBeUndefined();
    const after = evaluateSafetyLocation(before.session, {
      ...start,
      latitude: 11.004,
      timestamp: active.plannedArrivalAt + DEFAULT_SAFETY_CONFIG.overdueGraceMs + 1,
    });
    expect(after.triggerReason).toBe('overdue');
  });

  it('requests BLE escalation only after five-alert deadline', () => {
    const active = session();
    active.currentAlert = {
      id: 'alert-1',
      reason: 'stationary',
      startedAt: 2_000,
      escalationAt: 10_000,
      notificationIds: ['1', '2', '3', '4', '5'],
    };
    expect(evaluateSafetyLocation(active, { ...start, latitude: 11.002, timestamp: 9_999 }).shouldEscalateBle).toBe(false);
    expect(evaluateSafetyLocation(active, { ...start, latitude: 11.002, timestamp: 10_000 }).shouldEscalateBle).toBe(true);
  });
});

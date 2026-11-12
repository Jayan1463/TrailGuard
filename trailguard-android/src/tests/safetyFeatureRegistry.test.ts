import { describe, expect, it } from 'vitest';
import { SAFETY_FEATURE_DEFINITIONS, SAFETY_FEATURES } from '../features/safety-core';

describe('safety feature ownership registry', () => {
  it('preserves the screen feature order', () => {
    expect(SAFETY_FEATURES.map(feature => feature.id)).toEqual([
      'offline_maps', 'offline_routing', 'gps_trek_tracking', 'sos_alert',
      'emergency_contacts', 'ble_nearby_alerts', 'satellite_comm',
      'battery_monitoring', 'safety_checkins', 'control_centre',
    ]);
  });

  it('has unique ids and order values', () => {
    const ids = SAFETY_FEATURE_DEFINITIONS.map(feature => feature.id);
    const orders = SAFETY_FEATURE_DEFINITIONS.map(feature => feature.order);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(orders).size).toBe(orders.length);
  });

  it('assigns two pending features to every member-owned area', () => {
    const memberAreas = [
      'offline-navigation', 'trek-telemetry', 'emergency-network', 'safety-operations',
    ];
    memberAreas.forEach(area => {
      const features = SAFETY_FEATURE_DEFINITIONS.filter(feature => feature.area === area);
      expect(features).toHaveLength(2);
      expect(features.every(feature => feature.statusLabel === 'Will be implemented later')).toBe(true);
    });
  });

  it('keeps working safety features owned by the shared core', () => {
    const activeFeatures = SAFETY_FEATURE_DEFINITIONS.filter(feature => feature.area === 'active-safety');
    expect(activeFeatures.map(feature => feature.id)).toEqual(['ble_nearby_alerts', 'safety_checkins']);
  });
});

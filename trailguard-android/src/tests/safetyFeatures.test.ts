import { describe, it, expect } from 'vitest';
import { SAFETY_FEATURES } from '../data/safetyFeaturesData';

describe('TRAILGUARD Additional Safety Features Specification', () => {
  it('contains exactly 10 future feature cards', () => {
    expect(SAFETY_FEATURES).toHaveLength(10);
  });

  it('marks BLE relay and safety check-ins active without claiming other roadmap items', () => {
    expect(SAFETY_FEATURES.find(feature => feature.id === 'ble_nearby_alerts')?.statusLabel).toBe('Active');
    expect(SAFETY_FEATURES.find(feature => feature.id === 'safety_checkins')?.statusLabel).toBe('Active');
    expect(SAFETY_FEATURES.filter(feature => !['ble_nearby_alerts', 'safety_checkins'].includes(feature.id)).every(feature => feature.statusLabel === 'Will be implemented later')).toBe(true);
  });

  it('contains all 10 required roadmap features', () => {
    const titles = SAFETY_FEATURES.map((f) => f.title);

    const expectedTitles = [
      'Offline Maps',
      'Offline Route Planning',
      'GPS Trek Tracking',
      'SOS Emergency Alert',
      'Emergency Contact Management',
      'BLE Nearby Safety Alerts',
      'Satellite Emergency Communication',
      'Battery and Connectivity Monitoring',
      'Safety Check-ins',
      'Trekking Control Centre',
    ];

    expectedTitles.forEach((expected) => {
      expect(titles).toContain(expected);
    });
  });

  it('each feature includes an id, category, icon, and comprehensive description', () => {
    SAFETY_FEATURES.forEach((feature) => {
      expect(feature.id).toBeTruthy();
      expect(feature.category).toBeTruthy();
      expect(feature.iconName).toBeTruthy();
      expect(feature.description.length).toBeGreaterThan(25);
    });
  });
});

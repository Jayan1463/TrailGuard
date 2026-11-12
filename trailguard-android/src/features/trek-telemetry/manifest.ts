import { SafetyFeatureDefinition } from '../safety-core/safetyFeatureTypes';

export const TREK_TELEMETRY_FEATURES: SafetyFeatureDefinition[] = [
  {
    id: 'gps_trek_tracking', title: 'GPS Trek Tracking', statusLabel: 'Will be implemented later',
    description: 'Low-power background GPS trail recording with elevation gain tracking, pacing cadence, waypoint pinning, and standard GPX/KML route export.',
    iconName: 'Footprints', category: 'Trail Telemetry', order: 3, area: 'trek-telemetry',
  },
  {
    id: 'battery_monitoring', title: 'Battery and Connectivity Monitoring', statusLabel: 'Will be implemented later',
    description: 'Smart adaptive power governor that dynamically optimizes GPS polling frequency and displays cellular signal dead-zone warnings.',
    iconName: 'BatteryCharging', category: 'Hardware Diagnostics', order: 8, area: 'trek-telemetry',
  },
];

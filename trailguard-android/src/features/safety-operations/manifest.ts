import { SafetyFeatureDefinition } from '../safety-core/safetyFeatureTypes';

export const SAFETY_OPERATIONS_FEATURES: SafetyFeatureDefinition[] = [
  {
    id: 'satellite_comm', title: 'Satellite Emergency Communication', statusLabel: 'Will be implemented later',
    description: 'Integration with external Iridium / Garmin inReach / Android 14+ satellite messaging protocols for guaranteed transmission in deep backcountry.',
    iconName: 'Satellite', category: 'Satellite Uplink', order: 7, area: 'safety-operations',
  },
  {
    id: 'control_centre', title: 'Trekking Control Centre', statusLabel: 'Will be implemented later',
    description: 'Centralized dispatcher dashboard uniting real-time mountain meteorological radar, avalanche warnings, park ranger bulletins, and trail closures.',
    iconName: 'Sliders', category: 'Operations & Alerts', order: 10, area: 'safety-operations',
  },
];

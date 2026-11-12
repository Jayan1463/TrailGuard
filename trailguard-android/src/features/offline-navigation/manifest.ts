import { SafetyFeatureDefinition } from '../safety-core/safetyFeatureTypes';

export const OFFLINE_NAVIGATION_FEATURES: SafetyFeatureDefinition[] = [
  {
    id: 'offline_maps', title: 'Offline Maps', statusLabel: 'Will be implemented later',
    description: 'Download high-resolution topographic terrain vector tiles and trail overlays directly to local device storage for completely zero-reception exploration.',
    iconName: 'HardDrive', category: 'Cartography & Storage', order: 1, area: 'offline-navigation',
  },
  {
    id: 'offline_routing', title: 'Offline Route Planning', statusLabel: 'Will be implemented later',
    description: 'Embedded on-device A* and Contraction Hierarchies graph engine capable of calculating complete routes and detours without an active internet connection.',
    iconName: 'Compass', category: 'Navigation Engine', order: 2, area: 'offline-navigation',
  },
];

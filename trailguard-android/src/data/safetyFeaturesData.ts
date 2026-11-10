/**
 * TRAILGUARD Android: More Safety Features Roadmap Data
 *
 * All features are informational placeholders explicitly marked "Will be implemented later".
 */

import { FutureFeatureItem } from '../types/trail';

export const SAFETY_FEATURES: FutureFeatureItem[] = [
  {
    id: 'offline_maps',
    title: 'Offline Maps',
    statusLabel: 'Will be implemented later',
    description:
      'Download high-resolution topographic terrain vector tiles and trail overlays directly to local device storage for completely zero-reception exploration.',
    iconName: 'HardDrive',
    category: 'Cartography & Storage',
  },
  {
    id: 'offline_routing',
    title: 'Offline Route Planning',
    statusLabel: 'Will be implemented later',
    description:
      'Embedded on-device A* and Contraction Hierarchies graph engine capable of calculating complete routes and detours without an active internet connection.',
    iconName: 'Compass',
    category: 'Navigation Engine',
  },
  {
    id: 'gps_trek_tracking',
    title: 'GPS Trek Tracking',
    statusLabel: 'Will be implemented later',
    description:
      'Low-power background GPS trail recording with elevation gain tracking, pacing cadence, waypoint pinning, and standard GPX/KML route export.',
    iconName: 'Footprints',
    category: 'Trail Telemetry',
  },
  {
    id: 'sos_alert',
    title: 'SOS Emergency Alert',
    statusLabel: 'Will be implemented later',
    description:
      'One-tap SOS distress broadcaster formatted with real GPS coordinates, heading, and battery telemetry for first responder dispatch.',
    iconName: 'ShieldAlert',
    category: 'Emergency Dispatch',
  },
  {
    id: 'emergency_contacts',
    title: 'Emergency Contact Management',
    statusLabel: 'Will be implemented later',
    description:
      'Designate primary, secondary, and mountain rescue contacts with automatic SMS notification templates and designated check-in thresholds.',
    iconName: 'Users',
    category: 'Safety Network',
  },
  {
    id: 'ble_nearby_alerts',
    title: 'BLE Nearby Safety Alerts',
    statusLabel: 'Will be implemented later',
    description:
      'Peer-to-peer Bluetooth Low Energy mesh beacons to discover and communicate with other verified TRAILGUARD trekkers within a 100-meter radius.',
    iconName: 'Radio',
    category: 'Mesh Proximity',
  },
  {
    id: 'satellite_comm',
    title: 'Satellite Emergency Communication',
    statusLabel: 'Will be implemented later',
    description:
      'Integration with external Iridium / Garmin inReach / Android 14+ satellite messaging protocols for guaranteed transmission in deep backcountry.',
    iconName: 'Satellite',
    category: 'Satellite Uplink',
  },
  {
    id: 'battery_monitoring',
    title: 'Battery and Connectivity Monitoring',
    statusLabel: 'Will be implemented later',
    description:
      'Smart adaptive power governor that dynamically optimizes GPS polling frequency and displays cellular signal dead-zone warnings.',
    iconName: 'BatteryCharging',
    category: 'Hardware Diagnostics',
  },
  {
    id: 'safety_checkins',
    title: 'Safety Check-ins',
    statusLabel: 'Will be implemented later',
    description:
      'Automated scheduled countdown timers that alert trusted contacts with last known coordinates if you fail to check in by your expected finish time.',
    iconName: 'Clock',
    category: 'Automated Monitoring',
  },
  {
    id: 'control_centre',
    title: 'Trekking Control Centre',
    statusLabel: 'Will be implemented later',
    description:
      'Centralized dispatcher dashboard uniting real-time mountain meteorological radar, avalanche warnings, park ranger bulletins, and trail closures.',
    iconName: 'Sliders',
    category: 'Operations & Alerts',
  },
];

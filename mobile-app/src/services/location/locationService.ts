/**
 * TRAILGUARD Mobile: Location Service
 *
 * Handles native GPS location access and permissions via Expo Location.
 * Strictly adheres to privacy and reliability rules:
 * - Never returns hardcoded coordinates (e.g. Coimbatore or fake locations) as live GPS.
 * - Distinguishes actual device GPS from demonstration trail data.
 * - Handles permission denial gracefully without crashes.
 */

import * as Location from 'expo-location';
import { LatLngPoint } from '../../types/trail';

export interface LocationPermissionState {
  granted: boolean;
  canAskAgain: boolean;
  status: Location.PermissionStatus;
}

export interface UserLocationResult {
  location: LatLngPoint | null;
  accuracyMeters: number | null;
  timestamp: number | null;
  error?: string;
}

export async function checkLocationPermission(): Promise<LocationPermissionState> {
  try {
    const { status, canAskAgain, granted } = await Location.getForegroundPermissionsAsync();
    return { granted, canAskAgain, status };
  } catch (error: any) {
    console.warn('Error checking location permission:', error);
    return {
      granted: false,
      canAskAgain: true,
      status: Location.PermissionStatus.UNDETERMINED,
    };
  }
}

export async function requestLocationPermission(): Promise<LocationPermissionState> {
  try {
    const { status, canAskAgain, granted } = await Location.requestForegroundPermissionsAsync();
    return { granted, canAskAgain, status };
  } catch (error: any) {
    console.warn('Error requesting location permission:', error);
    return {
      granted: false,
      canAskAgain: false,
      status: Location.PermissionStatus.DENIED,
    };
  }
}

export async function getCurrentDeviceLocation(): Promise<UserLocationResult> {
  try {
    const perm = await checkLocationPermission();
    if (!perm.granted) {
      const req = await requestLocationPermission();
      if (!req.granted) {
        return {
          location: null,
          accuracyMeters: null,
          timestamp: null,
          error: 'Location permission was denied. You can still select locations manually on the map.',
        };
      }
    }

    const position = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });

    return {
      location: {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      },
      accuracyMeters: position.coords.accuracy ?? null,
      timestamp: position.timestamp,
    };
  } catch (error: any) {
    console.warn('Error fetching device GPS location:', error);
    return {
      location: null,
      accuracyMeters: null,
      timestamp: null,
      error: 'Unable to retrieve current GPS location. Ensure location services are enabled.',
    };
  }
}

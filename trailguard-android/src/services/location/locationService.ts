/**
 * TRAILGUARD Android: Device Location & GPS Service
 *
 * Handles Android foreground location permissions, high-accuracy device GPS,
 * and live movement tracking via Expo Location.
 * NEVER silently substitutes fixed coordinates or hardcoded demo cities.
 */

import * as Location from 'expo-location';
import { LatLngPoint } from '../../types/trail';

export interface LocationPermissionStatus {
  granted: boolean;
  canAskAgain: boolean;
  status: Location.PermissionStatus;
}

export interface CurrentLocationResult {
  success: boolean;
  location: LatLngPoint | null;
  error?: string;
  isPermissionDenied?: boolean;
  isGpsDisabled?: boolean;
}

let activeLocationSubscription: Location.LocationSubscription | null = null;

export async function checkLocationPermission(): Promise<LocationPermissionStatus> {
  try {
    const perm = await Location.getForegroundPermissionsAsync();
    return {
      granted: perm.granted,
      canAskAgain: perm.canAskAgain,
      status: perm.status,
    };
  } catch (error: any) {
    return {
      granted: false,
      canAskAgain: true,
      status: Location.PermissionStatus.UNDETERMINED,
    };
  }
}

export async function requestLocationPermission(): Promise<LocationPermissionStatus> {
  try {
    const perm = await Location.requestForegroundPermissionsAsync();
    return {
      granted: perm.granted,
      canAskAgain: perm.canAskAgain,
      status: perm.status,
    };
  } catch (error: any) {
    return {
      granted: false,
      canAskAgain: false,
      status: Location.PermissionStatus.DENIED,
    };
  }
}

/**
 * Retrieves the device's real physical GPS location.
 * Does not return any mocked, fixed, or synthetic position.
 */
export async function getCurrentDeviceLocation(): Promise<CurrentLocationResult> {
  try {
    const perm = await checkLocationPermission();
    if (!perm.granted) {
      const req = await requestLocationPermission();
      if (!req.granted) {
        return {
          success: false,
          location: null,
          isPermissionDenied: true,
          error: 'Location permission was denied. Please allow location access in your device settings to view your position and navigate.',
        };
      }
    }

    // Check if location services (GPS) are enabled on the Android device
    const servicesEnabled = await Location.hasServicesEnabledAsync();
    if (!servicesEnabled) {
      return {
        success: false,
        location: null,
        isGpsDisabled: true,
        error: 'Location services (GPS) are turned off on your device. Please turn on GPS in your Android settings.',
      };
    }

    // Attempt high-accuracy GPS fix with reasonable timeout
    const loc = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.High,
      timeInterval: 5000,
    });

    return {
      success: true,
      location: {
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
      },
    };
  } catch (error: any) {
    // Attempt fallback to last known physical position if fresh GPS fix times out
    try {
      const lastKnown = await Location.getLastKnownPositionAsync();
      if (lastKnown) {
        return {
          success: true,
          location: {
            latitude: lastKnown.coords.latitude,
            longitude: lastKnown.coords.longitude,
          },
        };
      }
    } catch {
      // Ignore fallback failure
    }

    return {
      success: false,
      location: null,
      error: error?.message || 'Unable to retrieve GPS fix from device hardware.',
    };
  }
}

/**
 * Subscribes to real-time physical GPS updates on Android device.
 * Used during active navigation or live map tracking.
 */
export async function watchDeviceLocation(
  onLocationUpdate: (pos: LatLngPoint, heading?: number, speedMs?: number, accuracy?: number) => void,
  onError?: (err: Error) => void
): Promise<() => void> {
  // Clear any existing subscription
  if (activeLocationSubscription) {
    activeLocationSubscription.remove();
    activeLocationSubscription = null;
  }

  const perm = await checkLocationPermission();
  if (!perm.granted) {
    const req = await requestLocationPermission();
    if (!req.granted) {
      if (onError) onError(new Error('Location permission denied'));
      return () => {};
    }
  }

  try {
    activeLocationSubscription = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.High,
        distanceInterval: 3, // meters
        timeInterval: 2000, // milliseconds
      },
      (location) => {
        onLocationUpdate(
          {
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
          },
          location.coords.heading ?? undefined,
          location.coords.speed ?? undefined,
          location.coords.accuracy ?? undefined
        );
      }
    );

    return () => {
      if (activeLocationSubscription) {
        activeLocationSubscription.remove();
        activeLocationSubscription = null;
      }
    };
  } catch (err: any) {
    if (onError) onError(err);
    return () => {};
  }
}

export function stopWatchingLocation(): void {
  if (activeLocationSubscription) {
    activeLocationSubscription.remove();
    activeLocationSubscription = null;
  }
}

export const locationService = {
  checkPermission: async (): Promise<'granted' | 'denied' | 'undetermined'> => {
    const perm = await checkLocationPermission();
    if (perm.granted) return 'granted';
    if (perm.status === Location.PermissionStatus.DENIED && !perm.canAskAgain) return 'denied';
    return 'undetermined';
  },
  requestPermission: async (): Promise<boolean> => {
    const perm = await requestLocationPermission();
    return perm.granted;
  },
  getCurrentPosition: async (): Promise<LatLngPoint | null> => {
    const res = await getCurrentDeviceLocation();
    if (res.success && res.location) return res.location;
    if (res.error) throw new Error(res.error);
    return null;
  },
  checkLocationPermission,
  requestLocationPermission,
  getCurrentDeviceLocation,
  watchDeviceLocation,
  stopWatchingLocation,
};

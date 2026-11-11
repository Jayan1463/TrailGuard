/**
 * TRAILGUARD Android: Real-Time Navigation Engine
 *
 * Tracks user progress along a calculated route, advances turn-by-turn
 * steps when waypoints are reached, computes live ETA and remaining distance,
 * and detects off-route deviations for automatic recalculation.
 */

import { LatLngPoint, RealRouteResult, NavigationSessionState } from '../../types/trail';

export interface NavigationPolicy {
  stepCompletionMeters: number;
  offRouteMeters: number;
  requiredConsecutiveOffRouteSamples: number;
  accuracyMultiplier: number;
}

export const DEFAULT_NAVIGATION_POLICY: NavigationPolicy = {
  stepCompletionMeters: 30,
  offRouteMeters: 65,
  requiredConsecutiveOffRouteSamples: 2,
  accuracyMultiplier: 1.5,
};

/**
 * Calculates geodesic distance between two points in meters using Haversine formula.
 */
export function calculateDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371000; // Earth radius in meters
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Calculates shortest distance from a point to a line segment in meters.
 */
function distanceToSegmentMeters(
  p: LatLngPoint,
  a: LatLngPoint,
  b: LatLngPoint
): number {
  const dAB = calculateDistanceMeters(a.latitude, a.longitude, b.latitude, b.longitude);
  if (dAB === 0) {
    return calculateDistanceMeters(p.latitude, p.longitude, a.latitude, a.longitude);
  }

  // Projection factor t
  const dAP = calculateDistanceMeters(a.latitude, a.longitude, p.latitude, p.longitude);
  const dBP = calculateDistanceMeters(b.latitude, b.longitude, p.latitude, p.longitude);

  // If closest to an endpoint
  if (dAP * dAP > dAB * dAB + dBP * dBP) return dBP;
  if (dBP * dBP > dAB * dAB + dAP * dAP) return dAP;

  // Approximate perpendicular distance via triangle area (Heron's formula)
  const s = (dAB + dAP + dBP) / 2;
  const area = Math.sqrt(Math.max(0, s * (s - dAB) * (s - dAP) * (s - dBP)));
  return (2 * area) / dAB;
}

/**
 * Finds minimum distance between user GPS position and the entire route polyline.
 */
export function getMinimumDistanceToRoute(
  userPos: LatLngPoint,
  routeCoordinates: [number, number][]
): number {
  if (routeCoordinates.length < 2) return Infinity;

  let minDistance = Infinity;
  for (let i = 0; i < routeCoordinates.length - 1; i++) {
    const a: LatLngPoint = {
      latitude: routeCoordinates[i][0],
      longitude: routeCoordinates[i][1],
    };
    const b: LatLngPoint = {
      latitude: routeCoordinates[i + 1][0],
      longitude: routeCoordinates[i + 1][1],
    };

    const dist = distanceToSegmentMeters(userPos, a, b);
    if (dist < minDistance) {
      minDistance = dist;
    }
  }

  return minDistance;
}

/**
 * Formats a Date object into a clean local ETA string like "5:42 PM".
 */
export function formatETA(targetTime: Date): string {
  let hours = targetTime.getHours();
  const minutes = targetTime.getMinutes();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12; // '0' should be '12'
  const minutesStr = minutes < 10 ? `0${minutes}` : `${minutes}`;
  return `${hours}:${minutesStr} ${ampm}`;
}

/**
 * Initializes a new navigation session from a calculated route.
 */
export function initializeNavigationSession(
  route: RealRouteResult,
  userLocation?: LatLngPoint | null
): NavigationSessionState {
  const now = new Date();
  const etaDate = new Date(now.getTime() + route.estimatedDurationMinutes * 60000);

  let initialStepIndex = 0;
  let distanceToNext = 0;

  if (route.steps.length > 0) {
    const firstStep = route.steps[0];
    if (userLocation) {
      distanceToNext = calculateDistanceMeters(
        userLocation.latitude,
        userLocation.longitude,
        firstStep.location.latitude,
        firstStep.location.longitude
      );
    } else {
      distanceToNext = firstStep.distanceMeters;
    }
  }

  return {
    isActive: true,
    currentStepIndex: initialStepIndex,
    remainingDistanceMeters: route.totalDistanceMeters,
    remainingDurationMinutes: route.estimatedDurationMinutes,
    estimatedArrivalTime: formatETA(etaDate),
    distanceToNextStepMeters: distanceToNext,
    isOffRoute: false,
    isRerouting: false,
    consecutiveOffRouteSamples: 0,
  };
}

/**
 * Updates navigation session on receiving a new GPS fix.
 */
export function processLocationUpdate(
  currentState: NavigationSessionState,
  userLocation: LatLngPoint,
  route: RealRouteResult,
  heading?: number,
  speedMs?: number,
  horizontalAccuracyMeters?: number,
  policy: NavigationPolicy = DEFAULT_NAVIGATION_POLICY
): NavigationSessionState {
  if (!currentState.isActive || !route.success || route.steps.length === 0) {
    return currentState;
  }

  let { currentStepIndex } = currentState;
  const currentStep = route.steps[currentStepIndex];

  // 1. Distance to current step's maneuver point
  const distToManeuver = calculateDistanceMeters(
    userLocation.latitude,
    userLocation.longitude,
    currentStep.location.latitude,
    currentStep.location.longitude
  );

  // 2. Advance step if reached or passed
  if (
    distToManeuver <= Math.max(policy.stepCompletionMeters, (horizontalAccuracyMeters ?? 0) * policy.accuracyMultiplier) &&
    currentStepIndex < route.steps.length - 1
  ) {
    currentStepIndex += 1;
  }

  // 3. Compute remaining distance along upcoming steps
  let remainingDistance = 0;
  for (let i = currentStepIndex; i < route.steps.length; i++) {
    remainingDistance += route.steps[i].distanceMeters;
  }

  // 4. Compute remaining duration based on average speed (or remaining steps)
  const remainingFraction =
    route.totalDistanceMeters > 0 ? remainingDistance / route.totalDistanceMeters : 0;
  const remainingDuration = Math.max(1, Math.round(route.estimatedDurationMinutes * remainingFraction));

  // 5. Update ETA
  const now = new Date();
  const etaDate = new Date(now.getTime() + remainingDuration * 60000);

  // 6. Check off-route condition
  const distanceToPolyline = getMinimumDistanceToRoute(
    userLocation,
    route.routeCoordinates
  );
  const offRouteThreshold = Math.max(
    policy.offRouteMeters,
    (horizontalAccuracyMeters ?? 0) * policy.accuracyMultiplier
  );
  const outsideCorridor = distanceToPolyline > offRouteThreshold;
  const consecutiveOffRouteSamples = outsideCorridor
    ? (currentState.consecutiveOffRouteSamples ?? 0) + 1
    : 0;
  const isOffRoute = consecutiveOffRouteSamples >= policy.requiredConsecutiveOffRouteSamples;

  return {
    ...currentState,
    currentStepIndex,
    remainingDistanceMeters: Math.round(remainingDistance),
    remainingDurationMinutes: remainingDuration,
    estimatedArrivalTime: formatETA(etaDate),
    distanceToNextStepMeters: Math.round(distToManeuver),
    isOffRoute,
    consecutiveOffRouteSamples,
    lastKnownHeading: heading,
    lastKnownSpeedMs: speedMs,
  };
}

export const navigationEngine = {
  calculateDistanceMeters,
  getMinimumDistanceToRoute,
  formatETA,
  initializeNavigationSession,
  processLocationUpdate,
};

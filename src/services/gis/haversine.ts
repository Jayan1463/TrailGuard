/**
 * TRAILGUARD: Haversine Geographic Distance Utility
 *
 * Computes great-circle distance between two geographic coordinates on a spherical Earth model.
 * In a trekking trail network, great-circle distance is guaranteed to be <= the physical trail
 * distance between any two points (as trails bend, contour, and navigate terrain).
 * Therefore, Haversine is strictly ADMISSIBLE and CONSISTENT as an A* heuristic.
 */

const EARTH_RADIUS_METERS = 6371000; // Mean Earth radius in meters

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/**
 * Calculates great-circle distance in meters between two coordinates.
 */
export function haversineDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const phi1 = toRadians(lat1);
  const phi2 = toRadians(lat2);
  const deltaPhi = toRadians(lat2 - lat1);
  const deltaLambda = toRadians(lon2 - lon1);

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return EARTH_RADIUS_METERS * c;
}

/**
 * Computes total polyline distance in meters along an ordered array of [lat, lng] coordinates.
 */
export function polylineDistanceMeters(coordinates: [number, number][]): number {
  if (coordinates.length < 2) return 0;
  let total = 0;
  for (let i = 0; i < coordinates.length - 1; i++) {
    const [lat1, lng1] = coordinates[i];
    const [lat2, lng2] = coordinates[i + 1];
    total += haversineDistanceMeters(lat1, lng1, lat2, lng2);
  }
  return total;
}

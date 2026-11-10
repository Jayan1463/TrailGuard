/**
 * TRAILGUARD Mobile: Trail Snapping Engine
 *
 * Connects arbitrary map coordinates to the validated trail network.
 * Requirements:
 * - Never invents false trails or straight lines across terrain.
 * - Detects proximity to existing trail nodes.
 * - If point is within acceptable threshold (e.g., 1000m), snaps to the nearest node
 *   and provides transparent explanation.
 * - If point is outside the reserve dataset, warns that no verified trail data exists
 *   and suggests the nearest trailhead.
 */

import { TrailNode, LatLngPoint, SnapResult } from '../../types/trail';
import { haversineDistanceMeters } from './haversine';

export const DEFAULT_MAX_SNAP_METERS = 1000; // 1.0 km proximity threshold

export function snapPointToTrailNetwork(
  point: LatLngPoint,
  nodes: TrailNode[],
  thresholdMeters: number = DEFAULT_MAX_SNAP_METERS
): SnapResult {
  if (nodes.length === 0) {
    throw new Error('Trail network has no nodes available for snapping.');
  }

  let nearestNode: TrailNode = nodes[0];
  let minDistance = haversineDistanceMeters(
    point.latitude,
    point.longitude,
    nodes[0].lat,
    nodes[0].lng
  );

  for (let i = 1; i < nodes.length; i++) {
    const node = nodes[i];
    const dist = haversineDistanceMeters(
      point.latitude,
      point.longitude,
      node.lat,
      node.lng
    );
    if (dist < minDistance) {
      minDistance = dist;
      nearestNode = node;
    }
  }

  const roundedDist = Math.round(minDistance);
  const isWithinThreshold = minDistance <= thresholdMeters;

  let message = '';
  if (roundedDist < 25) {
    message = `Exact match at ${nearestNode.name}.`;
  } else if (isWithinThreshold) {
    message = `Point snapped ${roundedDist}m to nearest trail node: "${nearestNode.name}".`;
  } else {
    const distKm = (minDistance / 1000).toFixed(1);
    message = `Selected coordinate is outside the Silverpine Alpine Reserve (${distKm} km from nearest trailhead "${nearestNode.name}"). Route planning requires a verified connected trail.`;
  }

  return {
    originalPoint: point,
    snappedNode: nearestNode,
    distanceMeters: roundedDist,
    isWithinThreshold,
    thresholdMeters,
    message,
  };
}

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

import { TrailGraph } from '../graph/TrailGraph';
import { TrailNode, LatLngPoint, SnapResult } from '../../types/trail';
import { haversineDistanceMeters, polylineDistanceMeters } from './haversine';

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
    snappedPoint: { latitude: nearestNode.lat, longitude: nearestNode.lng },
    distanceMeters: roundedDist,
    isWithinThreshold,
    thresholdMeters,
    message,
  };
}

interface ProjectedPoint {
  point: LatLngPoint;
  distanceMeters: number;
  distanceAlongMeters: number;
}

/**
 * Finds the closest point on a polyline using a local equirectangular projection.
 * The projection is stable for the short trail segments used by the app, while
 * final distances are still measured with Haversine.
 */
export function closestPointOnPolyline(point: LatLngPoint, coordinates: [number, number][]): ProjectedPoint {
  if (coordinates.length === 0) {
    throw new Error('Cannot snap to an empty trail geometry.');
  }

  const originLatRadians = (point.latitude * Math.PI) / 180;
  const metersPerLatDegree = 111_320;
  const metersPerLngDegree = Math.cos(originLatRadians) * 111_320;
  const toXY = ([lat, lng]: [number, number]) => ({
    x: (lng - point.longitude) * metersPerLngDegree,
    y: (lat - point.latitude) * metersPerLatDegree,
  });

  let bestPoint = { latitude: coordinates[0][0], longitude: coordinates[0][1] };
  let bestDistance = haversineDistanceMeters(point.latitude, point.longitude, bestPoint.latitude, bestPoint.longitude);
  let bestDistanceAlong = 0;
  let traversedMeters = 0;

  for (let index = 0; index < coordinates.length - 1; index++) {
    const start = coordinates[index];
    const end = coordinates[index + 1];
    const a = toXY(start);
    const b = toXY(end);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const denominator = dx * dx + dy * dy;
    const fraction = denominator === 0 ? 0 : Math.max(0, Math.min(1, -(a.x * dx + a.y * dy) / denominator));
    const candidate: LatLngPoint = {
      latitude: start[0] + (end[0] - start[0]) * fraction,
      longitude: start[1] + (end[1] - start[1]) * fraction,
    };
    const candidateDistance = haversineDistanceMeters(point.latitude, point.longitude, candidate.latitude, candidate.longitude);
    const segmentMeters = haversineDistanceMeters(start[0], start[1], end[0], end[1]);

    if (candidateDistance < bestDistance) {
      bestDistance = candidateDistance;
      bestPoint = candidate;
      bestDistanceAlong = traversedMeters + segmentMeters * fraction;
    }
    traversedMeters += segmentMeters;
  }

  return { point: bestPoint, distanceMeters: bestDistance, distanceAlongMeters: bestDistanceAlong };
}

/** Snap to the closest usable trail geometry rather than merely the closest node. */
export function snapPointToTrailGraph(
  point: LatLngPoint,
  graph: TrailGraph,
  thresholdMeters: number = DEFAULT_MAX_SNAP_METERS
): SnapResult {
  const openSegments = graph.getAllSegments().filter((segment) => segment.status === 'open');
  if (openSegments.length === 0) {
    return snapPointToTrailNetwork(point, graph.getAllNodes(), thresholdMeters);
  }

  let bestSegment = openSegments[0];
  let bestProjection = closestPointOnPolyline(point, bestSegment.coordinates);

  for (let index = 1; index < openSegments.length; index++) {
    const candidateSegment = openSegments[index];
    const projection = closestPointOnPolyline(point, candidateSegment.coordinates);
    if (projection.distanceMeters < bestProjection.distanceMeters) {
      bestSegment = candidateSegment;
      bestProjection = projection;
    }
  }

  const startNode = graph.getNode(bestSegment.startNodeId)!;
  const endNode = graph.getNode(bestSegment.endNodeId)!;
  const geometryLength = polylineDistanceMeters(bestSegment.coordinates);
  const nearestNode = bestProjection.distanceAlongMeters <= geometryLength / 2 ? startNode : endNode;
  const roundedDistance = Math.round(bestProjection.distanceMeters);
  const isWithinThreshold = bestProjection.distanceMeters <= thresholdMeters;
  const message = roundedDistance < 10
    ? `Matched to ${bestSegment.name}.`
    : isWithinThreshold
      ? `Connected ${roundedDistance}m to ${bestSegment.name}.`
      : `Selected coordinate is ${(bestProjection.distanceMeters / 1000).toFixed(1)} km from the nearest routable trail, ${bestSegment.name}.`;

  return {
    originalPoint: point,
    snappedNode: nearestNode,
    snappedPoint: bestProjection.point,
    snappedSegmentId: bestSegment.id,
    distanceAlongSegmentMeters: bestProjection.distanceAlongMeters,
    segmentGeometryLengthMeters: geometryLength,
    distanceMeters: roundedDistance,
    isWithinThreshold,
    thresholdMeters,
    message,
  };
}

/** Returns a polyline slice between two distances measured from the first coordinate. */
export function slicePolylineBetween(
  coordinates: [number, number][],
  fromMeters: number,
  toMeters: number
): [number, number][] {
  const total = polylineDistanceMeters(coordinates);
  const clampedFrom = Math.max(0, Math.min(total, fromMeters));
  const clampedTo = Math.max(0, Math.min(total, toMeters));
  const forward = clampedFrom <= clampedTo;
  const low = Math.min(clampedFrom, clampedTo);
  const high = Math.max(clampedFrom, clampedTo);
  const result: [number, number][] = [];
  let traversed = 0;

  const interpolate = (a: [number, number], b: [number, number], fraction: number): [number, number] => [
    a[0] + (b[0] - a[0]) * fraction,
    a[1] + (b[1] - a[1]) * fraction,
  ];

  for (let index = 0; index < coordinates.length - 1; index++) {
    const start = coordinates[index];
    const end = coordinates[index + 1];
    const edgeLength = haversineDistanceMeters(start[0], start[1], end[0], end[1]);
    const edgeStart = traversed;
    const edgeEnd = traversed + edgeLength;
    if (edgeEnd >= low && edgeStart <= high && edgeLength > 0) {
      const startFraction = Math.max(0, (low - edgeStart) / edgeLength);
      const endFraction = Math.min(1, (high - edgeStart) / edgeLength);
      const first = interpolate(start, end, startFraction);
      const last = interpolate(start, end, endFraction);
      if (result.length === 0) result.push(first);
      if (endFraction > startFraction) result.push(last);
    }
    traversed = edgeEnd;
  }

  if (result.length === 1) result.push(result[0]);
  return forward ? result : result.reverse();
}

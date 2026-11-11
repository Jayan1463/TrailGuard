/**
 * TRAILGUARD Mobile: Route Export Utilities (GeoJSON & GPX)
 */

import { RouteResult } from '../../types/trail';

export function generateGeoJSON(route: RouteResult, routeName?: string): string {
  validateRouteGeometry(route);
  const name =
    routeName ||
    `TRAILGUARD Route: ${route.pathNodes[0]?.name ?? 'Start'} to ${
      route.pathNodes[route.pathNodes.length - 1]?.name ?? 'End'
    }`;

  // Convert to GeoJSON [lng, lat] format
  const geoJsonCoordinates: [number, number][] = route.routeCoordinates.map(([lat, lng]) => [
    lng,
    lat,
  ]);

  const featureCollection = {
    type: 'FeatureCollection',
    metadata: {
      generator: 'TRAILGUARD Android Mobile Trekking Intelligence System',
      generatedAt: new Date().toISOString(),
      disclaimer: 'Demonstration route data. Validate with official alpine topographic charts.',
    },
    features: [
      {
        type: 'Feature',
        id: 'route-geometry',
        geometry: {
          type: 'LineString',
          coordinates: geoJsonCoordinates,
        },
        properties: {
          name,
          startNodeId: route.pathNodeIds[0],
          startNodeName: route.pathNodes[0]?.name,
          destinationNodeId: route.pathNodeIds[route.pathNodeIds.length - 1],
          destinationNodeName: route.pathNodes[route.pathNodes.length - 1]?.name,
          totalDistanceMeters: route.totalDistanceMeters,
          totalDistanceKm: route.totalDistanceKm,
          estimatedDurationMinutes: route.estimatedDurationMinutes,
          algorithm: route.algorithm,
          segmentCount: route.pathSegments.length,
          executionTimeMs: route.statistics.executionTimeMs,
          optimizationCost: route.totalOptimizationCost ?? route.totalDistanceMeters,
          optimizationCostUnit: route.optimizationCostUnit ?? 'meters',
          maxSnapDistanceMeters: route.maxSnapDistanceMeters,
          datasetId: route.datasetId,
          datasetVersion: route.datasetVersion,
        },
      },
      ...(route.pathNodes.length > 0
        ? [
            {
              type: 'Feature',
              id: 'start-point',
              geometry: {
                type: 'Point',
                coordinates: [route.pathNodes[0].lng, route.pathNodes[0].lat],
              },
              properties: {
                role: 'start',
                name: route.pathNodes[0].name,
              },
            },
            {
              type: 'Feature',
              id: 'destination-point',
              geometry: {
                type: 'Point',
                coordinates: [
                  route.pathNodes[route.pathNodes.length - 1].lng,
                  route.pathNodes[route.pathNodes.length - 1].lat,
                ],
              },
              properties: {
                role: 'destination',
                name: route.pathNodes[route.pathNodes.length - 1].name,
              },
            },
          ]
        : []),
      ...(route.waypoints ?? []).map((point, index) => ({
        type: 'Feature',
        id: `waypoint-${index + 1}`,
        geometry: {
          type: 'Point',
          coordinates: [point.longitude, point.latitude],
        },
        properties: {
          role: 'waypoint',
          order: index + 1,
        },
      })),
    ],
  };

  return JSON.stringify(featureCollection, null, 2);
}

export function generateGPX(route: RouteResult, routeName?: string): string {
  validateRouteGeometry(route);
  const name =
    routeName ||
    `TRAILGUARD Route: ${route.pathNodes[0]?.name ?? 'Start'} to ${
      route.pathNodes[route.pathNodes.length - 1]?.name ?? 'End'
    }`;
  const timestamp = new Date().toISOString();

  const selectedPoints = [
    route.sourceSnap?.originalPoint,
    ...(route.waypoints ?? []),
    route.destinationSnap?.originalPoint,
  ].filter((point): point is { latitude: number; longitude: number } => Boolean(point));
  const selectedWaypointsXml = selectedPoints
    .map((point, index) =>
      `  <wpt lat="${point.latitude.toFixed(6)}" lon="${point.longitude.toFixed(6)}"><name>${index === 0 ? 'Selected start' : index === selectedPoints.length - 1 ? 'Selected destination' : `Waypoint ${index}`}</name></wpt>`
    )
    .join('\n');

  const waypointsXml = route.pathNodes
    .map(
      (node) =>
        `  <wpt lat="${node.lat.toFixed(6)}" lon="${node.lng.toFixed(6)}">
    <name>${escapeXml(node.name)}</name>
    <desc>Node ID: ${node.id} (${node.type})</desc>
  </wpt>`
    )
    .join('\n');

  const trackpointsXml = route.routeCoordinates
    .map(
      ([lat, lng]) =>
        `      <trkpt lat="${lat.toFixed(6)}" lon="${lng.toFixed(6)}" />`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="TRAILGUARD Mobile"
  xmlns="http://www.topografix.com/GPX/1/1">
  <metadata>
    <name>${escapeXml(name)}</name>
    <desc>${route.algorithm} shortest suitable route. Distance: ${route.totalDistanceKm} km</desc>
    <time>${timestamp}</time>
  </metadata>
${waypointsXml}
${selectedWaypointsXml}
  <trk>
    <name>${escapeXml(name)}</name>
    <trkseg>
${trackpointsXml}
    </trkseg>
  </trk>
</gpx>`;
}

function validateRouteGeometry(route: RouteResult): void {
  if (!route.success || route.routeCoordinates.length < 2) {
    throw new Error('Cannot export a route without valid connected geometry.');
  }
  for (const [latitude, longitude] of route.routeCoordinates) {
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
      throw new Error('Cannot export route geometry containing invalid WGS84 coordinates.');
    }
  }
}

function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

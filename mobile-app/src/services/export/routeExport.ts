/**
 * TRAILGUARD Mobile: Route Export Utilities (GeoJSON & GPX)
 */

import { RouteResult } from '../../types/trail';

export function generateGeoJSON(route: RouteResult, routeName?: string): string {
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
    ],
  };

  return JSON.stringify(featureCollection, null, 2);
}

export function generateGPX(route: RouteResult, routeName?: string): string {
  const name =
    routeName ||
    `TRAILGUARD Route: ${route.pathNodes[0]?.name ?? 'Start'} to ${
      route.pathNodes[route.pathNodes.length - 1]?.name ?? 'End'
    }`;
  const timestamp = new Date().toISOString();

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
  <trk>
    <name>${escapeXml(name)}</name>
    <trkseg>
${trackpointsXml}
    </trkseg>
  </trk>
</gpx>`;
}

function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

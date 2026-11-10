/**
 * TRAILGUARD: Route Export Utility (GeoJSON & GPX)
 *
 * Conforms strictly to geospatial standards:
 * - GeoJSON RFC 7946: Coordinates MUST be formatted as [longitude, latitude].
 * - GPX 1.1 XML Schema: Trackpoints formatted as <trkpt lat="..." lon="...">.
 */

import { RouteResult } from '../../types/trail';

/**
 * Generates an RFC 7946 compliant GeoJSON FeatureCollection from a calculated route.
 * IMPORTANT: GeoJSON uses [longitude, latitude] coordinate ordering.
 */
export function generateGeoJSON(route: RouteResult, routeName?: string): string {
  const name = routeName || `TRAILGUARD Route: ${route.pathNodes[0]?.name ?? 'Start'} to ${route.pathNodes[route.pathNodes.length - 1]?.name ?? 'End'}`;

  // Convert internal [lat, lng] to GeoJSON standard [lng, lat]
  const geoJsonCoordinates: [number, number][] = route.routeCoordinates.map(([lat, lng]) => [
    lng,
    lat,
  ]);

  const featureCollection = {
    type: 'FeatureCollection',
    metadata: {
      generator: 'TRAILGUARD Intelligent Trekking Route Intelligence System',
      module: 'Module 1 - Shortest Suitable Trekking Path Planning',
      generatedAt: new Date().toISOString(),
      disclaimer: 'Demonstration route data. Validate with official topological maps.',
    },
    features: [
      // Feature 1: The Trail Route LineString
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
          waypointCount: route.pathNodes.length,
          executionTimeMs: route.statistics.executionTimeMs,
        },
      },
      // Feature 2: Start Point
      {
        type: 'Feature',
        id: 'start-point',
        geometry: {
          type: 'Point',
          coordinates: [route.pathNodes[0].lng, route.pathNodes[0].lat],
        },
        properties: {
          role: 'start',
          nodeId: route.pathNodes[0].id,
          name: route.pathNodes[0].name,
          type: route.pathNodes[0].type,
        },
      },
      // Feature 3: Destination Point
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
          nodeId: route.pathNodes[route.pathNodes.length - 1].id,
          name: route.pathNodes[route.pathNodes.length - 1].name,
          type: route.pathNodes[route.pathNodes.length - 1].type,
        },
      },
      // Waypoint features for intermediate nodes
      ...route.pathNodes.slice(1, -1).map((node, index) => ({
        type: 'Feature',
        id: `waypoint-${node.id}`,
        geometry: {
          type: 'Point',
          coordinates: [node.lng, node.lat],
        },
        properties: {
          role: 'intermediate_waypoint',
          order: index + 1,
          nodeId: node.id,
          name: node.name,
          type: node.type,
        },
      })),
    ],
  };

  return JSON.stringify(featureCollection, null, 2);
}

/**
 * Generates GPX 1.1 compliant XML for outdoor GPS navigation devices.
 */
export function generateGPX(route: RouteResult, routeName?: string): string {
  const name = routeName || `TRAILGUARD Route: ${route.pathNodes[0]?.name ?? 'Start'} to ${route.pathNodes[route.pathNodes.length - 1]?.name ?? 'End'}`;
  const timestamp = new Date().toISOString();

  const waypointsXml = route.pathNodes
    .map(
      (node) =>
        `  <wpt lat="${node.lat.toFixed(6)}" lon="${node.lng.toFixed(6)}">
    <name>${escapeXml(node.name)}</name>
    <desc>Node ID: ${node.id} (${node.type})</desc>
    <type>${node.type}</type>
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
<gpx version="1.1" creator="TRAILGUARD - Intelligent Trekking Safety System"
  xmlns="http://www.topografix.com/GPX/1/1"
  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
  xsi:schemaLocation="http://www.topografix.com/GPX/1/1 http://www.topografix.com/GPX/1/1/gpx.xsd">
  <metadata>
    <name>${escapeXml(name)}</name>
    <desc>Calculated using ${route.algorithm} shortest path algorithm. Distance: ${route.totalDistanceKm} km (${route.totalDistanceMeters} m).</desc>
    <time>${timestamp}</time>
  </metadata>
${waypointsXml}
  <trk>
    <name>${escapeXml(name)}</name>
    <desc>TRAILGUARD Planned Trekking Route - ${route.algorithm}</desc>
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

/**
 * Triggers a client-side file download in the browser.
 */
export function downloadFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

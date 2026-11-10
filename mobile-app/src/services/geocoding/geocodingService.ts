/**
 * TRAILGUARD Mobile: Geocoding & Place Search Service
 *
 * Implements dual-mode place search:
 * 1. Offline First: Searches all known trail nodes in the local trail dataset.
 * 2. Online Fallback: Queries OpenStreetMap Nominatim geocoding with usage policy adherence.
 * 3. Manual Coordinate Parsing: Parses lat/lng strings.
 */

import { TrailNode, GeocodingResult, LatLngPoint } from '../../types/trail';

export function searchLocalTrailNodes(
  query: string,
  nodes: TrailNode[]
): GeocodingResult[] {
  if (!query || query.trim().length === 0) return [];

  const lower = query.toLowerCase().trim();
  const matches = nodes.filter(
    (n) =>
      n.name.toLowerCase().includes(lower) ||
      n.id.toLowerCase().includes(lower) ||
      n.type.toLowerCase().includes(lower) ||
      (n.description && n.description.toLowerCase().includes(lower))
  );

  return matches.map((n) => ({
    id: `local_${n.id}`,
    name: n.name,
    latitude: n.lat,
    longitude: n.lng,
    description: `[${n.type.toUpperCase()}] • ${n.elevationMeters ? `${n.elevationMeters}m • ` : ''}${n.description || ''}`,
    type: n.type,
    isTrailNode: true,
  }));
}

export async function searchOnlinePlaces(query: string): Promise<GeocodingResult[]> {
  if (!query || query.trim().length < 3) return [];

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 3500);

  try {
    const encoded = encodeURIComponent(query.trim());
    const url = `https://nominatim.openstreetmap.org/search?q=${encoded}&format=json&limit=5&addressdetails=1`;

    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'TRAILGUARD-Mobile-Trekking/1.0 (offline-trekking-intelligence)',
        'Accept': 'application/json',
      },
    });

    clearTimeout(timeoutId);

    if (!res.ok) return [];

    const data = await res.json();
    if (!Array.isArray(data)) return [];

    return data.map((item: any, idx: number) => ({
      id: `osm_${item.place_id || idx}`,
      name: item.display_name?.split(',')[0] || item.name || query,
      latitude: parseFloat(item.lat),
      longitude: parseFloat(item.lon),
      description: item.display_name,
      type: item.type || 'place',
      isTrailNode: false,
    }));
  } catch (error) {
    // Graceful offline fallback
    clearTimeout(timeoutId);
    return [];
  }
}

export async function searchPlacesCombined(
  query: string,
  nodes: TrailNode[]
): Promise<GeocodingResult[]> {
  const localResults = searchLocalTrailNodes(query, nodes);
  if (localResults.length >= 3) {
    return localResults;
  }

  // Attempt online search for additional results
  try {
    const onlineResults = await searchOnlinePlaces(query);
    return [...localResults, ...onlineResults];
  } catch {
    return localResults;
  }
}

export function parseManualCoordinates(input: string): LatLngPoint | null {
  if (!input) return null;
  const cleaned = input.trim();

  // Pattern: "46.5452, 8.4315" or "46.5452 8.4315"
  const parts = cleaned.split(/[\s,]+/).map((p) => p.replace(/[^\d.-]/g, ''));
  if (parts.length >= 2) {
    const lat = parseFloat(parts[0]);
    const lng = parseFloat(parts[1]);

    if (!isNaN(lat) && !isNaN(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      return { latitude: lat, longitude: lng };
    }
  }

  return null;
}

export function formatCoordinates(lat: number, lng: number): string {
  const latCard = lat >= 0 ? 'N' : 'S';
  const lngCard = lng >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(4)}° ${latCard}, ${Math.abs(lng).toFixed(4)}° ${lngCard}`;
}

/**
 * TRAILGUARD: Local Storage Manager for Planned Routes
 *
 * Persists calculated trekking routes to browser localStorage for offline retrieval.
 * Includes defensive error handling against quota exceedance and corrupted storage data.
 */

import { SavedRoute, RouteResult } from '../../types/trail';

const STORAGE_KEY = 'trailguard_saved_routes_v1';

export function getSavedRoutes(): SavedRoute[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidSavedRoute);
  } catch (error) {
    console.error('Failed to read saved routes from localStorage:', error);
    return [];
  }
}

export function saveRoute(route: RouteResult, customName?: string): SavedRoute {
  const routes = getSavedRoutes();

  const startNode = route.pathNodes[0];
  const destNode = route.pathNodes[route.pathNodes.length - 1];

  const defaultName = `${startNode?.name ?? 'Start'} to ${destNode?.name ?? 'Destination'} (${route.totalDistanceKm} km)`;
  const name = customName && customName.trim().length > 0 ? customName.trim() : defaultName;

  const newSavedRoute: SavedRoute = {
    id: `route_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    name,
    startNodeId: route.pathNodeIds[0],
    startNodeName: startNode?.name ?? 'Unknown',
    destinationNodeId: route.pathNodeIds[route.pathNodeIds.length - 1],
    destinationNodeName: destNode?.name ?? 'Unknown',
    totalDistanceMeters: route.totalDistanceMeters,
    totalDistanceKm: route.totalDistanceKm,
    estimatedDurationMinutes: route.estimatedDurationMinutes,
    algorithm: route.algorithm,
    createdAt: new Date().toISOString(),
    routeCoordinates: route.routeCoordinates,
    pathNodeIds: route.pathNodeIds,
    stepsCount: route.pathSegments.length,
  };

  const updatedRoutes = [newSavedRoute, ...routes];
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedRoutes));
  } catch (error) {
    console.error('Failed to save route to localStorage:', error);
    throw new Error('Could not persist route: Local storage quota exceeded or storage disabled.');
  }

  return newSavedRoute;
}

export function deleteSavedRoute(id: string): void {
  try {
    const routes = getSavedRoutes();
    const filtered = routes.filter((r) => r.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
  } catch (error) {
    console.error('Failed to delete route from localStorage:', error);
  }
}

export function clearAllSavedRoutes(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.error('Failed to clear saved routes:', error);
  }
}

function isValidSavedRoute(item: any): item is SavedRoute {
  return (
    item &&
    typeof item.id === 'string' &&
    typeof item.name === 'string' &&
    typeof item.startNodeId === 'string' &&
    typeof item.destinationNodeId === 'string' &&
    typeof item.totalDistanceMeters === 'number' &&
    Array.isArray(item.routeCoordinates) &&
    Array.isArray(item.pathNodeIds)
  );
}

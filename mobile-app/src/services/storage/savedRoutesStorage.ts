/**
 * TRAILGUARD Mobile: Local Storage Manager
 *
 * Persists calculated trekking routes using React Native AsyncStorage.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { SavedRoute, RouteResult, LatLngPoint } from '../../types/trail';

const STORAGE_KEY = '@trailguard_saved_routes_v1';

export async function getSavedRoutes(): Promise<SavedRoute[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidSavedRoute);
  } catch (error) {
    console.warn('Failed to read saved routes from AsyncStorage:', error);
    return [];
  }
}

export async function saveRoute(
  route: RouteResult,
  customName?: string,
  sourceCoordinates?: LatLngPoint,
  destinationCoordinates?: LatLngPoint
): Promise<SavedRoute> {
  const routes = await getSavedRoutes();

  const startNode = route.pathNodes[0];
  const destNode = route.pathNodes[route.pathNodes.length - 1];

  const defaultName = `${startNode?.name ?? 'Start'} to ${destNode?.name ?? 'Destination'} (${route.totalDistanceKm} km)`;
  const name = customName && customName.trim().length > 0 ? customName.trim() : defaultName;

  const newSavedRoute: SavedRoute = {
    schemaVersion: 2,
    id: `route_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    name,
    startNodeId: route.pathNodeIds[0] || 'custom_start',
    startNodeName: startNode?.name ?? 'Selected Location',
    destinationNodeId: route.pathNodeIds[route.pathNodeIds.length - 1] || 'custom_dest',
    destinationNodeName: destNode?.name ?? 'Selected Location',
    totalDistanceMeters: route.totalDistanceMeters,
    totalDistanceKm: route.totalDistanceKm,
    estimatedDurationMinutes: route.estimatedDurationMinutes,
    algorithm: route.algorithm,
    createdAt: new Date().toISOString(),
    routeCoordinates: route.routeCoordinates,
    pathNodeIds: route.pathNodeIds,
    stepsCount: route.pathSegments.length,
    sourceCoordinates,
    destinationCoordinates,
    waypoints: route.waypoints ?? [],
    maxSnapDistanceMeters: route.maxSnapDistanceMeters,
    totalOptimizationCost: route.totalOptimizationCost,
    optimizationCostUnit: route.optimizationCostUnit,
    datasetId: route.datasetId,
    datasetVersion: route.datasetVersion,
  };

  const updatedRoutes = [newSavedRoute, ...routes];
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updatedRoutes));
  } catch (error) {
    console.error('Failed to save route to AsyncStorage:', error);
    throw new Error('Could not persist route: Local storage error.');
  }

  return newSavedRoute;
}

export async function deleteSavedRoute(id: string): Promise<void> {
  try {
    const routes = await getSavedRoutes();
    const filtered = routes.filter((r) => r.id !== id);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
  } catch (error) {
    console.error('Failed to delete route from AsyncStorage:', error);
  }
}

export async function clearAllSavedRoutes(): Promise<void> {
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.error('Failed to clear saved routes:', error);
  }
}

function isValidSavedRoute(item: any): item is SavedRoute {
  return (
    item &&
    typeof item.id === 'string' &&
    typeof item.name === 'string' &&
    typeof item.totalDistanceMeters === 'number' &&
    Array.isArray(item.routeCoordinates)
  );
}

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { View, StyleSheet, Alert } from 'react-native';
import type MapView from 'react-native-maps';
import { ThemeColors } from '../theme/colors';
import { useTheme } from '../theme/ThemeContext';
import { Header } from '../components/common/Header';
import { LocationSearchBar } from '../components/search/LocationSearchBar';
import { LocationPermissionBanner } from '../components/common/LocationPermissionBanner';
import { CoordinateInputModal } from '../components/common/CoordinateInputModal';
import { SourceDestinationSelector } from '../components/routing/SourceDestinationSelector';
import { InteractiveMap } from '../components/map/InteractiveMap';
import { MapControls } from '../components/map/MapControls';
import { RouteDetailsSheet } from '../components/routing/RouteDetailsSheet';
import { snapPointToTrailGraph } from '../services/gis/trailSnapping';
import { TrailGraph } from '../services/graph/TrailGraph';
import { SAMPLE_TRAIL_NETWORK } from '../data/sampleTrailData';
import {
  planRouteThroughCoordinates,
} from '../services/routing/routeService';
import {
  checkLocationPermission,
  requestLocationPermission,
  getCurrentDeviceLocation,
} from '../services/location/locationService';
import { saveRoute } from '../services/storage/savedRoutesStorage';
import {
  LatLngPoint,
  RouteResult,
  RoutingAlgorithm,
  TrailNode,
  RouteSelectionTarget,
} from '../types/trail';

const routeFitCoordinates = (route: RouteResult, source: LatLngPoint | null, destination: LatLngPoint | null, waypoints: LatLngPoint[]) => {
  const coordinates = route.routeCoordinates.map(([lat, lng]) => ({ latitude: lat, longitude: lng }));
  if (source) coordinates.push(source);
  coordinates.push(...waypoints);
  if (destination) coordinates.push(destination);
  return coordinates;
};

interface MapScreenProps {
  onOpenDatasetInfo?: () => void;
  loadedSavedRoute?: RouteResult | null;
  requestedNode?: TrailNode | null;
  defaultWalkingSpeed?: number;
  onClearLoadedRoute?: () => void;
  onClearRequestedNode?: () => void;
}

export const MapScreen: React.FC<MapScreenProps> = ({
  onOpenDatasetInfo,
  loadedSavedRoute,
  requestedNode,
  defaultWalkingSpeed = 4,
  onClearLoadedRoute,
  onClearRequestedNode,
}) => {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const mapRef = useRef<MapView>(null);
  const graph = useMemo(() => new TrailGraph(SAMPLE_TRAIL_NETWORK), []);
  const nodes = useMemo(() => SAMPLE_TRAIL_NETWORK.nodes, []);
  const segments = useMemo(() => SAMPLE_TRAIL_NETWORK.segments, []);

  // Selection & Route States
  const [sourcePoint, setSourcePoint] = useState<LatLngPoint | null>({
    latitude: 46.5385,
    longitude: 8.4182,
  }); // Default Pine Valley
  const [destinationPoint, setDestinationPoint] = useState<LatLngPoint | null>({
    latitude: 46.5612,
    longitude: 8.4215,
  }); // Default Eagle Rock
  const [sourceLabel, setSourceLabel] = useState<string | undefined>('Pine Valley Trailhead (N-01)');
  const [destinationLabel, setDestinationLabel] = useState<string | undefined>('Eagle Rock Viewpoint (N-05)');
  const [waypoints, setWaypoints] = useState<LatLngPoint[]>([]);

  const [selectionMode, setSelectionMode] = useState<RouteSelectionTarget>('source');
  const [algorithm, setAlgorithm] = useState<RoutingAlgorithm>('A*');
  const [walkingSpeedKmH, setWalkingSpeedKmH] = useState<number>(defaultWalkingSpeed);
  const [maxSnapDistanceMeters, setMaxSnapDistanceMeters] = useState(500);
  const [routeResult, setRouteResult] = useState<RouteResult | null>(null);
  const [comparisonRoute, setComparisonRoute] = useState<RouteResult | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);

  const [routeNotice, setRouteNotice] = useState<string>();
  const coverageIssue = useMemo(() => {
    const points = [{ point: sourcePoint, label: 'Start' }, ...waypoints.map((point, i) => ({ point, label: `Stop ${i + 1}` })), { point: destinationPoint, label: 'Destination' }];
    for (const { point, label } of points) {
      if (!point) continue;
      const snap = snapPointToTrailGraph(point, graph, maxSnapDistanceMeters);
      if (!snap.isWithinThreshold) {
        const distance = snap.distanceMeters >= 1000 ? `${Math.round(snap.distanceMeters / 1000).toLocaleString()} km` : `${Math.round(snap.distanceMeters)} m`;
        return `${label} is ${distance} from the demo trails. Choose a point within ${maxSnapDistanceMeters} m of a demo trail.`;
      }
    }
  }, [sourcePoint, destinationPoint, waypoints, graph, maxSnapDistanceMeters]);

  // Invalidate stale routes for every input method, including GPS and search.
  useEffect(() => {
    setRouteNotice(undefined);
    setRouteResult(null);
    setComparisonRoute(null);
  }, [sourcePoint, destinationPoint, waypoints, algorithm, maxSnapDistanceMeters]);

  // GPS & Permission States
  const [userLocation, setUserLocation] = useState<LatLngPoint | null>(null);
  const [showPermissionBanner, setShowPermissionBanner] = useState(false);
  const [isPermissionDenied, setIsPermissionDenied] = useState(false);

  // Modal State
  const [isCoordModalVisible, setIsCoordModalVisible] = useState(false);

  // 1. Initial Location & Permission Check
  useEffect(() => {
    async function initLocation() {
      const perm = await checkLocationPermission();
      if (!perm.granted) {
        setShowPermissionBanner(true);
      } else {
        const loc = await getCurrentDeviceLocation();
        if (loc.location) {
          setUserLocation(loc.location);
        }
      }
    }
    initLocation();
  }, []);

  const pendingSavedRoute = useRef<RouteResult | null>(null);
  // Handle externally loaded saved route
  useEffect(() => {
    if (loadedSavedRoute) {
      const savedWaypoints = loadedSavedRoute.waypoints ?? [];
      pendingSavedRoute.current = { ...loadedSavedRoute, waypoints: savedWaypoints };
      setRouteResult(loadedSavedRoute);
      setComparisonRoute(null);
      setWaypoints(savedWaypoints);
      if (loadedSavedRoute.pathNodes.length >= 2) {
        const start = loadedSavedRoute.pathNodes[0];
        const dest = loadedSavedRoute.pathNodes[loadedSavedRoute.pathNodes.length - 1];
        setSourcePoint({ latitude: start.lat, longitude: start.lng });
        setDestinationPoint({ latitude: dest.lat, longitude: dest.lng });
        setSourceLabel(start.name);
        setDestinationLabel(dest.name);
      }
    }
  }, [loadedSavedRoute]);

  useEffect(() => {
    if (pendingSavedRoute.current && waypoints === pendingSavedRoute.current.waypoints) {
      setRouteResult(pendingSavedRoute.current);
      pendingSavedRoute.current = null;
    }
  }, [sourcePoint, destinationPoint, waypoints]);

  useEffect(() => {
    setWalkingSpeedKmH(defaultWalkingSpeed);
    const updatePace = (route: RouteResult | null) => route ? {
      ...route, walkingSpeedKmH: defaultWalkingSpeed,
      estimatedDurationMinutes: Math.max(1, Math.round(route.totalDistanceMeters / 1000 / Math.max(0.1, defaultWalkingSpeed) * 60)),
    } : null;
    setRouteResult(updatePace);
    setComparisonRoute(updatePace);
  }, [defaultWalkingSpeed]);

  useEffect(() => {
    if (!requestedNode) return;
    const point = { latitude: requestedNode.lat, longitude: requestedNode.lng };
    setDestinationPoint(point);
    setDestinationLabel(`[${requestedNode.id}] ${requestedNode.name}`);
    setSelectionMode('destination');
    mapRef.current?.animateToRegion({ ...point, latitudeDelta: 0.03, longitudeDelta: 0.03 });
    onClearRequestedNode?.();
  }, [requestedNode, onClearRequestedNode]);

  // The bundled graph routes offline. Tile/search connectivity must never block it.
  const handleCalculateRoute = useCallback(async (speedOverride = walkingSpeedKmH) => {
    if (!sourcePoint || !destinationPoint) {
      Alert.alert('Incomplete Selection', 'Please select both a source point and a destination on the map.');
      return;
    }

    setRouteNotice(undefined);
    setIsCalculating(true);
    try {
      const res = planRouteThroughCoordinates({
        sourcePoint,
        destinationPoint,
        waypoints,
        algorithm,
        graph,
        walkingSpeedKmH: speedOverride,
        maxSnapDistanceMeters,
      });

      if (res.success) {
        setRouteResult(res);
        const comparison = planRouteThroughCoordinates({
          sourcePoint,
          destinationPoint,
          waypoints,
          algorithm: algorithm === 'A*' ? 'Dijkstra' : 'A*',
          graph,
          walkingSpeedKmH: speedOverride,
          maxSnapDistanceMeters,
        });
        setComparisonRoute(comparison.success ? comparison : null);
      } else {
        setRouteResult(null);
        setComparisonRoute(null);
        setRouteNotice(res.message);
      }
    } catch (err: any) {
      setRouteNotice('We could not calculate this route. Adjust your points and try again.');
    } finally {
      setIsCalculating(false);
    }
  }, [sourcePoint, destinationPoint, waypoints, algorithm, graph, walkingSpeedKmH, maxSnapDistanceMeters]);

  // Marker Drag Handlers
  const handleDragSource = (coord: LatLngPoint) => {
    setRouteResult(null); setComparisonRoute(null);
    setSourcePoint(coord);
    setSourceLabel(`Coord: ${coord.latitude.toFixed(4)}, ${coord.longitude.toFixed(4)}`);
  };

  const handleDragDestination = (coord: LatLngPoint) => {
    setRouteResult(null); setComparisonRoute(null);
    setDestinationPoint(coord);
    setDestinationLabel(`Coord: ${coord.latitude.toFixed(4)}, ${coord.longitude.toFixed(4)}`);
  };

  // Map Tap Handler (Supports choosing source/dest anywhere on the map)
  const handleMapTap = (coord: LatLngPoint) => {
    setRouteResult(null); setComparisonRoute(null);
    if (selectionMode === 'source') {
      setSourcePoint(coord);
      setSourceLabel(undefined);
      setSelectionMode('destination'); // auto advance to destination selection
    } else if (selectionMode === 'destination') {
      setDestinationPoint(coord);
      setDestinationLabel(undefined);
    } else {
      setWaypoints((current) => [...current, coord]);
    }
  };

  // Node selection from map callout or search
  const handleSelectNode = (node: TrailNode, target: 'source' | 'destination') => {
    const point = { latitude: node.lat, longitude: node.lng };
    if (target === 'source') {
      setSourcePoint(point);
      setSourceLabel(`[${node.id}] ${node.name}`);
      setSelectionMode('destination');
    } else {
      setDestinationPoint(point);
      setDestinationLabel(`[${node.id}] ${node.name}`);
    }
    mapRef.current?.animateToRegion({
      latitude: node.lat,
      longitude: node.lng,
      latitudeDelta: 0.03,
      longitudeDelta: 0.03,
    });
  };

  // Enable Location Permission action
  const handleEnableLocation = async () => {
    const req = await requestLocationPermission();
    if (req.granted) {
      setShowPermissionBanner(false);
      setIsPermissionDenied(false);
      const loc = await getCurrentDeviceLocation();
      if (loc.location) {
        setUserLocation(loc.location);
        mapRef.current?.animateToRegion({
          latitude: loc.location.latitude,
          longitude: loc.location.longitude,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        });
      }
    } else {
      setIsPermissionDenied(true);
    }
  };

  // Use Current GPS as endpoint
  const handleUseCurrentLocation = () => {
    if (!userLocation) {
      Alert.alert('GPS Unavailable', 'Current GPS location is not available. Please ensure location services are enabled.');
      return;
    }
    if (selectionMode === 'source') {
      setSourcePoint(userLocation);
      setSourceLabel('My location');
      setSelectionMode('destination');
    } else if (selectionMode === 'destination') {
      setDestinationPoint(userLocation);
      setDestinationLabel('My location');
    } else {
      setWaypoints((current) => [...current, userLocation]);
    }
  };

  const handleSwapEndpoints = () => {
    const tempPt = sourcePoint;
    const tempLbl = sourceLabel;
    setSourcePoint(destinationPoint);
    setSourceLabel(destinationLabel);
    setDestinationPoint(tempPt);
    setDestinationLabel(tempLbl);
    setWaypoints((current) => [...current].reverse());
    setRouteResult(null); setComparisonRoute(null);
  };

  const handleResetEndpoints = () => {
    setSourcePoint(null);
    setDestinationPoint(null);
    setSourceLabel(undefined);
    setDestinationLabel(undefined);
    setWaypoints([]);
    setRouteResult(null);
    setComparisonRoute(null);
    if (onClearLoadedRoute) onClearLoadedRoute();
  };

  const handleRecenterUser = () => {
    if (userLocation) {
      mapRef.current?.animateToRegion({
        latitude: userLocation.latitude,
        longitude: userLocation.longitude,
        latitudeDelta: 0.03,
        longitudeDelta: 0.03,
      });
    }
  };

  const handleFitReserve = () => {
    mapRef.current?.animateToRegion({
      latitude: 46.5500,
      longitude: 8.4500,
      latitudeDelta: 0.08,
      longitudeDelta: 0.08,
    });
  };

  const handleFitRoute = () => {
    if (routeResult && routeResult.routeCoordinates.length > 1) {
      mapRef.current?.fitToCoordinates(
        routeFitCoordinates(routeResult, sourcePoint, destinationPoint, waypoints),
        { edgePadding: { top: 120, right: 60, bottom: 260, left: 60 }, animated: true }
      );
    }
  };

  const handleSaveCurrentRoute = async () => {
    if (!routeResult) return;
    try {
      await saveRoute(routeResult, undefined, sourcePoint || undefined, destinationPoint || undefined);
      Alert.alert('Route Saved', 'Planned trekking route persisted to local storage for offline retrieval.');
    } catch (err: any) {
      Alert.alert('Storage Error', err.message);
    }
  };

  return (
    <View style={styles.container}>
      <Header
        onOpenCoordInput={() => setIsCoordModalVisible(true)}
        onOpenInfo={onOpenDatasetInfo}
      />

      <View style={styles.mapArea}>
        {/* Top Search Bar */}
        <LocationSearchBar
          trailNodes={nodes}
          selectionMode={selectionMode}
          onSelectResult={(item, target) => {
            const pt = { latitude: item.latitude, longitude: item.longitude };
            if (target === 'source') {
              setSourcePoint(pt);
              setSourceLabel(item.name);
              setSelectionMode('destination');
            } else if (target === 'destination') {
              setDestinationPoint(pt);
              setDestinationLabel(item.name);
            } else {
              setWaypoints((current) => [...current, pt]);
            }
            mapRef.current?.animateToRegion({
              latitude: item.latitude,
              longitude: item.longitude,
              latitudeDelta: 0.03,
              longitudeDelta: 0.03,
            });
          }}
        />

        {/* Permission Request Banner */}
        {showPermissionBanner && (
          <View style={styles.bannerWrapper}>
            <LocationPermissionBanner
              isDenied={isPermissionDenied}
              onEnableLocation={handleEnableLocation}
              onDismiss={() => setShowPermissionBanner(false)}
            />
          </View>
        )}

        {/* Native Interactive Map */}
        <InteractiveMap
          mapRef={mapRef}
          nodes={nodes}
          segments={segments}
          userLocation={userLocation}
          sourcePoint={sourcePoint}
          destinationPoint={destinationPoint}
          waypoints={waypoints}
          routeResult={routeResult}
          onMapTap={handleMapTap}
          onSelectNode={handleSelectNode}
          onDragSource={handleDragSource}
          onDragDestination={handleDragDestination}
          onDragWaypoint={(index, coordinate) => {
            setWaypoints((current) => current.map((item, itemIndex) => itemIndex === index ? coordinate : item));
            setRouteResult(null); setComparisonRoute(null);
          }}
        />

        {/* Map Floating Action Controls */}
        <MapControls
          hasRoute={Boolean(routeResult && routeResult.success)}
          hasUserLocation={Boolean(userLocation)}
          onRecenterUser={handleRecenterUser}
          onFitReserve={handleFitReserve}
          onFitRoute={handleFitRoute}
        />

        {/* Bottom Route Details Sheet OR Selector Card */}
        <View style={styles.bottomCardContainer}>
          {routeResult && routeResult.success ? (
            <RouteDetailsSheet
              routeResult={routeResult}
              comparisonRoute={comparisonRoute}
              walkingSpeedKmH={walkingSpeedKmH}
              onChangeWalkingSpeed={(spd) => {
                setWalkingSpeedKmH(spd);
                handleCalculateRoute(spd);
              }}
              onClearRoute={() => setRouteResult(null)}
              onSaveRoute={handleSaveCurrentRoute}
            />
          ) : (
            <SourceDestinationSelector
              notice={routeNotice}
              coverageIssue={coverageIssue}
              onTryDemo={() => {
                setSourcePoint({ latitude: 46.5385, longitude: 8.4182 });
                setDestinationPoint({ latitude: 46.5612, longitude: 8.4215 });
                setSourceLabel('Pine Valley Trailhead');
                setDestinationLabel('Eagle Rock Viewpoint');
                setWaypoints([]);
                setSelectionMode('source');
                handleFitReserve();
              }}
              sourcePoint={sourcePoint}
              destinationPoint={destinationPoint}
              sourceLabel={sourceLabel}
              destinationLabel={destinationLabel}
              waypoints={waypoints}
              onRemoveWaypoint={(index) => setWaypoints((current) => current.filter((_, itemIndex) => itemIndex !== index))}
              onMoveWaypoint={(index, direction) => setWaypoints((current) => {
                const next = [...current];
                const target = index + direction;
                if (target < 0 || target >= next.length) return current;
                [next[index], next[target]] = [next[target], next[index]];
                return next;
              })}
              maxSnapDistanceMeters={maxSnapDistanceMeters}
              onChangeMaxSnapDistance={setMaxSnapDistanceMeters}
              selectionMode={selectionMode}
              onSetSelectionMode={setSelectionMode}
              onUseCurrentLocation={handleUseCurrentLocation}
              onSwapEndpoints={handleSwapEndpoints}
              onResetEndpoints={handleResetEndpoints}
              onCalculateRoute={() => handleCalculateRoute()}
              algorithm={algorithm}
              onToggleAlgorithm={() => setAlgorithm((a) => (a === 'A*' ? 'Dijkstra' : 'A*'))}
              isCalculating={isCalculating}
              hasCurrentLocation={Boolean(userLocation)}
            />
          )}
        </View>
      </View>

      {/* Manual Coordinate Entry Modal */}
      <CoordinateInputModal
        visible={isCoordModalVisible}
        onClose={() => setIsCoordModalVisible(false)}
        onApplyCoordinate={(pt, target) => {
          if (target === 'source') {
            setSourcePoint(pt);
            setSourceLabel(`Coord: ${pt.latitude.toFixed(4)}, ${pt.longitude.toFixed(4)}`);
          } else if (target === 'destination') {
            setDestinationPoint(pt);
            setDestinationLabel(`Coord: ${pt.latitude.toFixed(4)}, ${pt.longitude.toFixed(4)}`);
          } else {
            setWaypoints((current) => [...current, pt]);
          }
          mapRef.current?.animateToRegion({
            latitude: pt.latitude,
            longitude: pt.longitude,
            latitudeDelta: 0.04,
            longitudeDelta: 0.04,
          });
        }}
      />
    </View>
  );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.screenBg,
  },
  mapArea: {
    flex: 1,
    position: 'relative',
  },
  bannerWrapper: {
    position: 'absolute',
    top: 60,
    left: 0,
    right: 0,
    zIndex: 35,
  },
  bottomCardContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 25,
  },
});

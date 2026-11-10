import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { View, StyleSheet, Alert } from 'react-native';
import MapView, { Region } from 'react-native-maps';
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
import { TrailGraph } from '../services/graph/TrailGraph';
import { SAMPLE_TRAIL_NETWORK } from '../data/sampleTrailData';
import {
  planRouteFromCoordinates,
  planShortestRoute,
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
  GeocodingResult,
} from '../types/trail';

const routeFitCoordinates = (route: RouteResult, source: LatLngPoint | null, destination: LatLngPoint | null) => {
  const coordinates = route.routeCoordinates.map(([lat, lng]) => ({ latitude: lat, longitude: lng }));
  if (source) coordinates.push(source);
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

  const [selectionMode, setSelectionMode] = useState<'source' | 'destination'>('source');
  const [algorithm, setAlgorithm] = useState<RoutingAlgorithm>('A*');
  const [walkingSpeedKmH, setWalkingSpeedKmH] = useState<number>(defaultWalkingSpeed);
  const [routeResult, setRouteResult] = useState<RouteResult | null>(null);
  const [comparisonRoute, setComparisonRoute] = useState<RouteResult | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);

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

  // Handle externally loaded saved route
  useEffect(() => {
    if (loadedSavedRoute) {
      setRouteResult(loadedSavedRoute);
      setComparisonRoute(null);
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

  useEffect(() => setWalkingSpeedKmH(defaultWalkingSpeed), [defaultWalkingSpeed]);

  useEffect(() => {
    if (!requestedNode) return;
    const point = { latitude: requestedNode.lat, longitude: requestedNode.lng };
    setDestinationPoint(point);
    setDestinationLabel(`[${requestedNode.id}] ${requestedNode.name}`);
    setSelectionMode('destination');
    mapRef.current?.animateToRegion({ ...point, latitudeDelta: 0.03, longitudeDelta: 0.03 });
    onClearRequestedNode?.();
  }, [requestedNode, onClearRequestedNode]);

  // Online Connectivity Check for Route Planning
  const checkOnlineConnectivity = async (): Promise<boolean> => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2000);
      const res = await fetch('https://tile.openstreetmap.org/10/0/0.png', {
        method: 'HEAD',
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      return res.status < 500;
    } catch {
      return false;
    }
  };

  // Execute Route Planning (Online First with Retry)
  const handleCalculateRoute = useCallback(async (bypassNetworkCheck = false, speedOverride = walkingSpeedKmH) => {
    if (!sourcePoint || !destinationPoint) {
      Alert.alert('Incomplete Selection', 'Please select both a source point and a destination on the map.');
      return;
    }

    setIsCalculating(true);
    try {
      if (!bypassNetworkCheck) {
        const isOnline = await checkOnlineConnectivity();
        if (!isOnline) {
          Alert.alert(
            'Online Route Planning Connection Required',
            'TRAILGUARD requires an active network connection to load map tiles, search for places, and retrieve online trail conditions before a trek.\n\nPlease check your internet connection and retry.',
            [
              { text: 'Retry', onPress: () => handleCalculateRoute(false) },
              { text: 'Continue with Verified Graph', onPress: () => handleCalculateRoute(true) },
              { text: 'Cancel', style: 'cancel' },
            ]
          );
          setIsCalculating(false);
          return;
        }
      }

      const res = planRouteFromCoordinates({
        sourcePoint,
        destinationPoint,
        algorithm,
        graph,
        walkingSpeedKmH: speedOverride,
      });

      if (res.success) {
        setRouteResult(res);
        const comparison = planRouteFromCoordinates({
          sourcePoint,
          destinationPoint,
          algorithm: algorithm === 'A*' ? 'Dijkstra' : 'A*',
          graph,
          walkingSpeedKmH: speedOverride,
        });
        setComparisonRoute(comparison.success ? comparison : null);
        // Auto fit to route
        if (res.routeCoordinates.length > 1) {
          mapRef.current?.fitToCoordinates(
            routeFitCoordinates(res, sourcePoint, destinationPoint),
            { edgePadding: { top: 120, right: 60, bottom: 260, left: 60 }, animated: true }
          );
        }
      } else {
        setRouteResult(null);
        setComparisonRoute(null);
        Alert.alert('Routing Notice', res.message);
      }
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Route calculation failed.');
    } finally {
      setIsCalculating(false);
    }
  }, [sourcePoint, destinationPoint, algorithm, graph, walkingSpeedKmH]);

  // Initial Route Calculation on mount (bypass initial offline alert to render default route smoothly)
  useEffect(() => {
    handleCalculateRoute(true);
  }, [handleCalculateRoute]);

  // Marker Drag Handlers
  const handleDragSource = (coord: LatLngPoint) => {
    setSourcePoint(coord);
    setSourceLabel(`Coord: ${coord.latitude.toFixed(4)}, ${coord.longitude.toFixed(4)}`);
  };

  const handleDragDestination = (coord: LatLngPoint) => {
    setDestinationPoint(coord);
    setDestinationLabel(`Coord: ${coord.latitude.toFixed(4)}, ${coord.longitude.toFixed(4)}`);
  };

  // Map Tap Handler (Supports choosing source/dest anywhere on the map)
  const handleMapTap = (coord: LatLngPoint) => {
    if (selectionMode === 'source') {
      setSourcePoint(coord);
      setSourceLabel(undefined);
      setSelectionMode('destination'); // auto advance to destination selection
    } else {
      setDestinationPoint(coord);
      setDestinationLabel(undefined);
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
      setSourceLabel('My Current GPS Position');
      setSelectionMode('destination');
    } else {
      setDestinationPoint(userLocation);
      setDestinationLabel('My Current GPS Position');
    }
  };

  const handleSwapEndpoints = () => {
    const tempPt = sourcePoint;
    const tempLbl = sourceLabel;
    setSourcePoint(destinationPoint);
    setSourceLabel(destinationLabel);
    setDestinationPoint(tempPt);
    setDestinationLabel(tempLbl);
  };

  const handleResetEndpoints = () => {
    setSourcePoint(null);
    setDestinationPoint(null);
    setSourceLabel(undefined);
    setDestinationLabel(undefined);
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
        routeFitCoordinates(routeResult, sourcePoint, destinationPoint),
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
            } else {
              setDestinationPoint(pt);
              setDestinationLabel(item.name);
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
          routeResult={routeResult}
          onMapTap={handleMapTap}
          onSelectNode={handleSelectNode}
          onDragSource={handleDragSource}
          onDragDestination={handleDragDestination}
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
                handleCalculateRoute(false, spd);
              }}
              onClearRoute={() => setRouteResult(null)}
              onSaveRoute={handleSaveCurrentRoute}
            />
          ) : (
            <SourceDestinationSelector
              sourcePoint={sourcePoint}
              destinationPoint={destinationPoint}
              sourceLabel={sourceLabel}
              destinationLabel={destinationLabel}
              selectionMode={selectionMode}
              onSetSelectionMode={setSelectionMode}
              onUseCurrentLocation={handleUseCurrentLocation}
              onSwapEndpoints={handleSwapEndpoints}
              onResetEndpoints={handleResetEndpoints}
              onCalculateRoute={handleCalculateRoute}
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
          } else {
            setDestinationPoint(pt);
            setDestinationLabel(`Coord: ${pt.latitude.toFixed(4)}, ${pt.longitude.toFixed(4)}`);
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

/**
 * TRAILGUARD Android: Main Interactive Map & Route Planner Screen
 *
 * Implements:
 * - Real Android device GPS location detection and live tracking.
 * - Worldwide source and destination selection via map tap or global search.
 * - True route calculation via OSRM (road, walking, cycling).
 * - Google Maps-like active turn-by-turn navigation HUD.
 * - Guaranteed visible map on both location selection and navigation screens.
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  StyleSheet,
  View,
  Alert,
  StatusBar,
  Keyboard,
  Modal,
  Text,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Mountain, X, CheckCircle, Navigation } from 'lucide-react-native';
import { Header } from '../components/common/Header';
import { LocationPermissionBanner } from '../components/common/LocationPermissionBanner';
import { LocationSearchBar } from '../components/search/LocationSearchBar';
import { SourceDestinationSelector } from '../components/routing/SourceDestinationSelector';
import { InteractiveMap } from '../components/map/InteractiveMap';
import { RouteDetailsSheet } from '../components/routing/RouteDetailsSheet';
import { NavigationHUD } from '../components/navigation/NavigationHUD';
import { TerrainProfileCard } from '../components/terrain/TerrainProfileCard';
import { locationService } from '../services/location/locationService';
import { geocodingService } from '../services/geocoding/geocodingService';
import { realRoutingService } from '../services/routing/realRoutingService';
import { TerrainRoutingEngine, alpineDataset } from '../services/routing/terrainRoutingEngine';
import { OffTrailRoutingEngine } from '../services/routing/offTrailRoutingEngine';
import { navigationEngine } from '../services/navigation/navigationEngine';
import { demService as bundledDemService, BENCHMARK_LANDMARKS } from '../services/dem/demService';
import {
  LatLngPoint,
  RealRouteResult,
  TerrainTransportationMode,
  TravelMode,
  NavigationSessionState,
  GeocodingResult,
} from '../types/trail';
import { TerrainSettingsPanel } from '../components/terrain/TerrainSettingsPanel';
import { DEFAULT_TERRAIN_SETTINGS, loadTerrainSettings } from '../services/storage/terrainSettings';
import { ImportedWorkspace, loadImportedWorkspace } from '../services/import/importStorage';
import { colors } from '../theme/colors';

interface MapScreenProps {
  initialRoute?: RealRouteResult | null;
}

export const MapScreen: React.FC<MapScreenProps> = ({ initialRoute }) => {
  const [settings, setSettings] = useState(DEFAULT_TERRAIN_SETTINGS);
  const [workspace, setWorkspace] = useState<ImportedWorkspace>({});
  const [activeDataset, setActiveDataset] = useState(alpineDataset);
  const [demService, setDemService] = useState(bundledDemService);
  const terrainRoutingEngine = useMemo(() => new TerrainRoutingEngine(activeDataset,demService), [activeDataset,demService]);
  const offTrailRoutingEngine = useMemo(() => new OffTrailRoutingEngine(demService,workspace.overlays), [demService,workspace.overlays]);
  useEffect(() => {
    loadTerrainSettings().then(setSettings).catch(() => Alert.alert('Settings unavailable','Saved terrain settings could not be read. Defaults are active.'));
    loadImportedWorkspace().then(({workspace,dem,dataset}) => {setWorkspace(workspace);setDemService(dem);setActiveDataset(dataset ?? alpineDataset);})
      .catch(() => Alert.alert('Import unavailable','Saved terrain data could not be read. Bundled data is active.'));
  }, []);
  // Source (A) and Destination (B) Pin States - initialized to null
  const [pinA, setPinA] = useState<LatLngPoint | null>(initialRoute?.sourcePoint || null);
  const [pinB, setPinB] = useState<LatLngPoint | null>(initialRoute?.destinationPoint || null);
  const [pinAName, setPinAName] = useState<string>(initialRoute?.sourceName || 'Not selected');
  const [pinBName, setPinBName] = useState<string>(initialRoute?.destinationName || 'Not selected');

  // Real Route State
  const [realRoute, setRealRoute] = useState<RealRouteResult | null>(initialRoute || null);
  const [travelMode, setTravelMode] = useState<TerrainTransportationMode>(
    (initialRoute?.mode as TerrainTransportationMode) || 'trekking'
  );
  const [isCalculating, setIsCalculating] = useState(false);
  const [isPlannerCollapsed, setIsPlannerCollapsed] = useState(false);

  // Map Tap Interaction State ('pinA' | 'pinB' | null)
  const [activeSelectionMode, setActiveSelectionMode] = useState<'pinA' | 'pinB' | null>(null);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);

  // DEM Terrain Inspector Modal State
  const [isDemModalOpen, setIsDemModalOpen] = useState(false);

  // GPS State
  const [userLocation, setUserLocation] = useState<LatLngPoint | null>(null);
  const [permissionStatus, setPermissionStatus] = useState<
    'granted' | 'denied' | 'undetermined'
  >('undetermined');
  const [isLocatingGPS, setIsLocatingGPS] = useState(false);

  // Active Google Maps-Style Navigation HUD State
  const [isNavigating, setIsNavigating] = useState(false);
  const [navigationSession, setNavigationSession] = useState<NavigationSessionState | null>(null);

  const navigationRouteRef = useRef(realRoute);
  useEffect(() => { navigationRouteRef.current = realRoute; }, [realRoute]);

  // Live Location Subscription Ref during navigation
  const navLocationUnsubscribeRef = useRef<(() => void) | null>(null);

  const handleRequestPermission = async () => {
    const granted = await locationService.requestPermission();
    setPermissionStatus(granted ? 'granted' : 'denied');
    if (granted) {
      fetchPhysicalGPSLocation(true);
    } else {
      Alert.alert(
        'Location Permission Denied',
        'TRAILGUARD requires location permission to show your actual position on the map. You can still search and plan routes worldwide.'
      );
    }
  };

  const fetchPhysicalGPSLocation = async (showFeedback = true) => {
    setIsLocatingGPS(true);
    try {
      const loc = await locationService.getCurrentPosition();
      if (loc) {
        setUserLocation(loc);
        if (showFeedback) {
          showToast(`GPS acquired: ${loc.latitude.toFixed(4)}, ${loc.longitude.toFixed(4)}`);
        }
      }
    } catch (e: any) {
      if (showFeedback) {
        Alert.alert('GPS Status', e.message || 'Could not acquire device GPS coordinates.');
      }
    } finally {
      setIsLocatingGPS(false);
    }
  };

  const showToast = (message: string, durationMs = 3500) => {
    setStatusFeedback(message);
    setTimeout(() => setStatusFeedback(null), durationMs);
  };

  // Set Current Physical Location for Pin A
  const handleUseCurrentLocationForA = async () => {
    if (userLocation) {
      assignPinA(userLocation, 'My Location (GPS)');
      return;
    }
    setIsLocatingGPS(true);
    try {
      const loc = await locationService.getCurrentPosition();
      if (loc) {
        setUserLocation(loc);
        assignPinA(loc, 'My Location (GPS)');
      }
    } catch (e: any) {
      Alert.alert('Location Error', e.message || 'Could not determine device GPS coordinates.');
    } finally {
      setIsLocatingGPS(false);
    }
  };

  // Set Current Physical Location for Pin B
  const handleUseCurrentLocationForB = async () => {
    if (userLocation) {
      assignPinB(userLocation, 'My Location (GPS)');
      return;
    }
    setIsLocatingGPS(true);
    try {
      const loc = await locationService.getCurrentPosition();
      if (loc) {
        setUserLocation(loc);
        assignPinB(loc, 'My Location (GPS)');
      }
    } catch (e: any) {
      Alert.alert('Location Error', e.message || 'Could not determine device GPS coordinates.');
    } finally {
      setIsLocatingGPS(false);
    }
  };

  // Assign Pin A and reverse geocode
  const assignPinA = async (point: LatLngPoint, customName?: string) => {
    setPinA(point);
    setActiveSelectionMode(null);
    setRealRoute(null); // Reset existing route

    if (customName) {
      setPinAName(customName);
      showToast(`Source set: ${customName}`);
    } else {
      const coordsLabel = `${point.latitude.toFixed(4)}, ${point.longitude.toFixed(4)}`;
      setPinAName(`Loading address (${coordsLabel})...`);
      const address = await geocodingService.reverseGeocodePoint(point);
      setPinAName(address);
      showToast(`Source: ${address}`);
    }
  };

  // Assign Pin B and reverse geocode
  const assignPinB = async (point: LatLngPoint, customName?: string) => {
    setPinB(point);
    setActiveSelectionMode(null);
    setRealRoute(null); // Reset existing route

    if (customName) {
      setPinBName(customName);
      showToast(`Destination set: ${customName}`);
    } else {
      const coordsLabel = `${point.latitude.toFixed(4)}, ${point.longitude.toFixed(4)}`;
      setPinBName(`Loading address (${coordsLabel})...`);
      const address = await geocodingService.reverseGeocodePoint(point);
      setPinBName(address);
      showToast(`Destination: ${address}`);
    }
  };

  // Map Coordinate Tap Handler
  const handleMapCoordinateSelected = (coord: LatLngPoint) => {
    if (activeSelectionMode === 'pinA') {
      assignPinA(coord);
    } else if (activeSelectionMode === 'pinB') {
      assignPinB(coord);
    } else {
      // Default: set Pin A if empty, else Pin B
      if (!pinA) {
        assignPinA(coord);
      } else if (!pinB) {
        assignPinB(coord);
      } else {
        // Both exist: replace destination
        assignPinB(coord);
      }
    }
  };

  // Search Result Selection Handler
  const handleSearchResultSelected = (result: GeocodingResult) => {
    Keyboard.dismiss();
    const point: LatLngPoint = {
      latitude: result.latitude,
      longitude: result.longitude,
    };

    if (activeSelectionMode === 'pinA') {
      assignPinA(point, result.name);
    } else if (activeSelectionMode === 'pinB' || (pinA && !pinB)) {
      assignPinB(point, result.name);
    } else {
      assignPinA(point, result.name);
    }
  };

  // Swap Start and Destination
  const handleSwapPins = () => {
    const tempCoords = pinA;
    const tempName = pinAName;
    setPinA(pinB);
    setPinAName(pinBName);
    setPinB(tempCoords);
    setPinBName(tempName);
    setRealRoute(null);
    showToast('Swapped source and destination.');
  };

  // Clear Selection
  const handleClear = () => {
    setPinA(null);
    setPinB(null);
    setPinAName('Not selected');
    setPinBName('Not selected');
    setRealRoute(null);
    setActiveSelectionMode(null);
    setIsNavigating(false);
    setIsPlannerCollapsed(false);
    showToast('Selection cleared.');
  };

  // Core Route Calculation Function
  const executeRouteCalculation = async (modeToUse: TerrainTransportationMode = travelMode) => {
    if (!pinA || !pinB) {
      return;
    }

    setIsCalculating(true);

    if (settings.routingMode === 'offTrail') {
      showToast('Building a least-cost route across the DEM terrain grid...');
      try {
        if (!demService.isPointInCoverage(pinA) || !demService.isPointInCoverage(pinB)) {
          setRealRoute(null);
          Alert.alert('Terrain Data Required','Off-trail routing never falls back to roads. Import a WGS84 DEM that covers both endpoints and the complete area between them.');
          return;
        }
        const multiResult = offTrailRoutingEngine.calculateRoute({
          sourcePoint:pinA,destinationPoint:pinB,sourceName:pinAName,destinationName:pinBName,mode:modeToUse,
          profile:settings.profile==='auto'?'balanced':settings.profile,customWeights:settings.weights,
          maximumSlopePercent:settings.maximumOffTrailSlopePercent,
        });
        if (!multiResult.success || !multiResult.availableRoutes.length) {
          setRealRoute(null);
          Alert.alert('No Off-Trail Corridor',multiResult.message);
          showToast(multiResult.message,4500);
          return;
        }
        const primary=multiResult.availableRoutes[0];
        setRealRoute(terrainRoutingEngine.toRealRouteResult(primary,multiResult.availableRoutes,pinAName,pinBName,pinA,pinB));
        setIsPlannerCollapsed(true);
        showToast(`Off-trail corridor ready: ${primary.totalDistanceKm} km, +${primary.elevationGainMeters}m`);
      } catch (e:any) {
        setRealRoute(null);
        Alert.alert('Off-Trail Routing Error',e.message||'The terrain grid could not be searched.');
      } finally {
        setIsCalculating(false);
      }
      return;
    }

    const isInsideA = terrainRoutingEngine.isInsideCoverage(pinA);
    const isInsideB = terrainRoutingEngine.isInsideCoverage(pinB);

    if (isInsideA && isInsideB) {
      // Primary Route Planning: High-resolution Copernicus DEM + OSM Alpine Trail Network
      showToast(`Calculating terrain-aware route for ${modeToUse}...`);

      try {
        const multiResult = terrainRoutingEngine.calculateMultiChoiceRoutes({
          profile: settings.profile === 'auto' ? undefined : settings.profile, customWeights: settings.weights,
          sourcePoint: pinA,
          destinationPoint: pinB,
          sourceName: pinAName,
          destinationName: pinBName,
          mode: modeToUse,
        });

        if (!multiResult.success) {
          setRealRoute(null);
          Alert.alert('Terrain Route Notice', multiResult.message);
          showToast(multiResult.message, 4500);
          return;
        }

        const primaryChoice = multiResult.availableRoutes[0];
        const routeResult = terrainRoutingEngine.toRealRouteResult(
          primaryChoice,
          multiResult.availableRoutes,
          pinAName,
          pinBName,
          pinA,
          pinB
        );

        setRealRoute(routeResult);
        setIsPlannerCollapsed(true);
        showToast(
          `Terrain route ready: ${primaryChoice.profileLabel} (${primaryChoice.totalDistanceKm} km, +${primaryChoice.elevationGainMeters}m)`
        );
      } catch (e: any) {
        Alert.alert('Routing Error', e.message || 'An unexpected error occurred during terrain pathfinding.');
      } finally {
        setIsCalculating(false);
      }
    } else {
      // Points outside Alpine coverage: Fallback via OSRM with clear user notification
      showToast('Points outside Alpine DEM study area. Calculating road fallback...');

      let osrmMode: TravelMode = 'foot';
      if (modeToUse === 'jeep' || modeToUse === 'motorcycle') osrmMode = 'driving';
      else if (modeToUse === 'mountainBike') osrmMode = 'bike';
      else osrmMode = 'foot';

      try {
        const result = await realRoutingService.calculateRealRoute({
          sourcePoint: pinA,
          destinationPoint: pinB,
          sourceName: pinAName,
          destinationName: pinBName,
          mode: osrmMode,
        });

        if (!result.success) {
          setRealRoute(null);
          Alert.alert(
            'Outside Terrain Coverage',
            `Selected coordinates are outside the Mont Blanc Alpine terrain study area [45.876°N–45.915°N, 6.795°E–6.875°E].\n\nRoad fallback status: ${result.message}\n\nPlease select endpoints within the Alpine trail coverage or load the Mont Blanc Preset.`
          );
          showToast(result.message, 4500);
          return;
        }

        result.warnings = [
          'Outside Alpine DEM study area. Showing supplementary road routing via OSRM.',
        ];
        result.mode = modeToUse;
        setRealRoute(result);
        setIsPlannerCollapsed(true);
        showToast(
          `Road fallback calculated: ${result.totalDistanceKm.toFixed(1)} km (${result.estimatedDurationMinutes} mins)`
        );
      } catch (e: any) {
        Alert.alert('Routing Error', e.message || 'An unexpected network error occurred.');
      } finally {
        setIsCalculating(false);
      }
    }
  };

  // Real Route Calculation Button Handler
  const handleCalculateRoute = () => {
    if (!pinA || !pinB) {
      Alert.alert(
        'Endpoints Required',
        'Please select both a Start Origin (Pin A) and a Destination (Pin B).'
      );
      return;
    }
    executeRouteCalculation(travelMode);
  };

  // Immediate recalculation when switching transportation modes to prevent stale results
  const handleTravelModeChange = (newMode: TerrainTransportationMode) => {
    setTravelMode(newMode);
    if (pinA && pinB) {
      executeRouteCalculation(newMode);
    }
  };

  // Switch Active Route Alternative from RouteChoicesPanel
  const handleSelectRouteChoice = (index: number) => {
    if (!realRoute || !realRoute.alternativeRoutes || !realRoute.alternativeRoutes[index]) return;
    const selectedChoice = realRoute.alternativeRoutes[index];
    if (!pinA || !pinB) return;

    const updatedRoute = terrainRoutingEngine.toRealRouteResult(
      selectedChoice,
      realRoute.alternativeRoutes,
      pinAName,
      pinBName,
      pinA,
      pinB
    );
    setRealRoute(updatedRoute);
    showToast(
      `Switched to ${selectedChoice.profileLabel}: ${selectedChoice.totalDistanceKm} km (+${selectedChoice.elevationGainMeters}m)`
    );
  };

  // Load Mont Blanc Study Area Preset (Les Houches to Les Bossons Alpine Hub)
  const handleLoadMontBlancPreset = () => {
    const startCoord: LatLngPoint = { latitude: 45.8903, longitude: 6.7983 }; // Les Houches
    const endCoord: LatLngPoint = { latitude: 45.9030, longitude: 6.8370 }; // Les Bossons
    setPinA(startCoord);
    setPinAName('Les Houches Trailhead (Alps)');
    setPinB(endCoord);
    setPinBName('Les Bossons Alpine Hub');
    setIsDemModalOpen(false);
    setIsCalculating(true);
    showToast('Calculating Mont Blanc terrain routes via Copernicus DEM & OSM...');

    try {
      const multiResult = terrainRoutingEngine.calculateMultiChoiceRoutes({
          profile: settings.profile === 'auto' ? undefined : settings.profile, customWeights: settings.weights,
        sourcePoint: startCoord,
        destinationPoint: endCoord,
        sourceName: 'Les Houches Trailhead (Alps)',
        destinationName: 'Les Bossons Alpine Hub',
        mode: travelMode,
      });

      if (multiResult.success && multiResult.availableRoutes.length > 0) {
        const primary = multiResult.availableRoutes[0];
        const routeResult = terrainRoutingEngine.toRealRouteResult(
          primary,
          multiResult.availableRoutes,
          'Les Houches Trailhead (Alps)',
          'Les Bossons Alpine Hub',
          startCoord,
          endCoord
        );
        setRealRoute(routeResult);
        setIsPlannerCollapsed(true);
        showToast(
          `Mont Blanc routes ready: ${multiResult.availableRoutes.length} options computed!`
        );
      } else {
        showToast('Mont Blanc points selected on map.');
      }
    } catch {
      showToast('Mont Blanc points selected.');
    } finally {
      setIsCalculating(false);
    }
  };

  // Select Landmark Benchmark from DEM dataset
  const handleSelectBenchmark = (coord: LatLngPoint, name: string) => {
    const elevRes = demService.getElevationAtPoint(coord);
    const elevLabel = elevRes.elevationMeters !== null ? ` (${elevRes.elevationMeters}m)` : '';
    const fullName = `${name}${elevLabel}`;

    if (!pinA) {
      assignPinA(coord, fullName);
    } else {
      assignPinB(coord, fullName);
    }
    setIsDemModalOpen(false);
    showToast(`Selected ${fullName}`);
  };

  // Start Navigation HUD
  const handleStartNavigation = async () => {
    if (!realRoute || !realRoute.success) {
      Alert.alert('No Active Route', 'Please calculate a valid route first.');
      return;
    }

    // Initialize navigation session
    const session = navigationEngine.initializeNavigationSession(realRoute, userLocation);
    setNavigationSession(session);
    setIsNavigating(true);

    // Start live physical GPS subscription
    try {
      const unsub = await locationService.watchDeviceLocation(
        (updatedLoc, heading, speed, accuracy) => {
          setUserLocation(updatedLoc);
          setNavigationSession((prev) => {
            if (!prev || !prev.isActive || !navigationRouteRef.current) return prev;
            return navigationEngine.processLocationUpdate(
              prev,
              updatedLoc,
              navigationRouteRef.current,
              heading,
              speed,
              accuracy
            );
          });
        },
        (err) => {
          Alert.alert('GPS Tracking Notice', err.message || 'GPS signal was lost.');
        }
      );
      navLocationUnsubscribeRef.current = unsub;
    } catch {
      // Non-fatal if watch fails
    }
  };

  // End Navigation
  const handleEndNavigation = () => {
    if (navLocationUnsubscribeRef.current) {
      navLocationUnsubscribeRef.current();
      navLocationUnsubscribeRef.current = null;
    }
    setIsNavigating(false);
    setNavigationSession(null);
    showToast('Navigation ended.');
  };

  // Recalculate route when off-route during navigation
  const handleRecalculateNavRoute = async () => {
    if (!userLocation || !pinB) return;
    showToast('Recalculating route from current position...');

    if(settings.routingMode==='offTrail'){
      if(!demService.isPointInCoverage(userLocation)||!demService.isPointInCoverage(pinB)){
        showToast('Off-trail reroute stopped: current position is outside DEM coverage.',4500);return;
      }
      const multi=offTrailRoutingEngine.calculateRoute({sourcePoint:userLocation,destinationPoint:pinB,sourceName:'Current Position',destinationName:pinBName,mode:travelMode,profile:settings.profile==='auto'?'balanced':settings.profile,customWeights:settings.weights,maximumSlopePercent:settings.maximumOffTrailSlopePercent});
      if(!multi.success||!multi.availableRoutes.length){showToast(`Off-trail reroute stopped: ${multi.message}`,4500);return;}
      const rerouted=terrainRoutingEngine.toRealRouteResult(multi.availableRoutes[0],multi.availableRoutes,'Current Position',pinBName,userLocation,pinB);
      setRealRoute(rerouted);setPinA(userLocation);setPinAName('Current Position');
      setNavigationSession(navigationEngine.initializeNavigationSession(rerouted,userLocation));
      showToast('Off-trail terrain rerouting complete.');return;
    }

    if (terrainRoutingEngine.isInsideCoverage(userLocation) && terrainRoutingEngine.isInsideCoverage(pinB)) {
      const multi = terrainRoutingEngine.calculateMultiChoiceRoutes({
          profile: settings.profile === 'auto' ? undefined : settings.profile, customWeights: settings.weights,
        sourcePoint: userLocation,
        destinationPoint: pinB,
        sourceName: 'Current Position',
        destinationName: pinBName,
        mode: travelMode,
      });

      if (multi.success && multi.availableRoutes.length > 0) {
        const rerouted = terrainRoutingEngine.toRealRouteResult(
          multi.availableRoutes[0],
          multi.availableRoutes,
          'Current Position',
          pinBName,
          userLocation,
          pinB
        );
        setRealRoute(rerouted);
        setPinA(userLocation);
        setPinAName('Current Position');
        const newSession = navigationEngine.initializeNavigationSession(rerouted, userLocation);
        setNavigationSession(newSession);
        showToast('Terrain rerouting complete.');
        return;
      }
    }

    try {
      let osrmMode: TravelMode = 'foot';
      if (travelMode === 'jeep' || travelMode === 'motorcycle') osrmMode = 'driving';
      else if (travelMode === 'mountainBike') osrmMode = 'bike';

      const rerouted = await realRoutingService.calculateRealRoute({
        sourcePoint: userLocation,
        destinationPoint: pinB,
        sourceName: 'Current Position',
        destinationName: pinBName,
        mode: osrmMode,
      });

      if (rerouted.success) {
        setRealRoute(rerouted);
        setPinA(userLocation);
        setPinAName('Current Position');
        const newSession = navigationEngine.initializeNavigationSession(rerouted, userLocation);
        setNavigationSession(newSession);
        showToast('Rerouting complete.');
      } else {
        showToast('Unable to reroute: ' + rerouted.message);
      }
    } catch (e: any) {
      showToast('Reroute error: ' + (e.message || 'Connection lost'));
    }
  };

  // Subscribe to asynchronous permission/GPS results, with unmount cancellation.
  useEffect(() => {
    let active = true;
    locationService.checkPermission().then(async status => {
      if(!active)return; setPermissionStatus(status);
      if(status==='granted') { const location=await locationService.getCurrentPosition(); if(active&&location)setUserLocation(location); }
    }).catch(() => { if(active)setPermissionStatus('denied'); });
    return () => { active=false; navLocationUnsubscribeRef.current?.(); };
  }, []);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      
      {/* Hide standard header during active navigation for full-screen immersive HUD */}
      {!isNavigating && (
        <>
          <Header userLocation={userLocation} isLocating={isLocatingGPS} />
          <LocationPermissionBanner
            status={permissionStatus}
            onRequestPermission={handleRequestPermission}
            onDismiss={() => setPermissionStatus('granted')}
          />
        </>
      )}

      {/* Floating Top Selection Controls */}
      {!isNavigating && (
        <View style={styles.topControlsContainer}>
          <LocationSearchBar onSelectResult={handleSearchResultSelected} />

          <SourceDestinationSelector
            pinA={pinA}
            pinB={pinB}
            pinAName={pinAName}
            pinBName={pinBName}
            travelMode={travelMode}
            onTravelModeChange={handleTravelModeChange}
            onStartPickPinA={() => {
              setIsPlannerCollapsed(false);
              setActiveSelectionMode('pinA');
            }}
            onStartPickPinB={() => {
              setIsPlannerCollapsed(false);
              setActiveSelectionMode('pinB');
            }}
            onUseCurrentLocationForA={handleUseCurrentLocationForA}
            onUseCurrentLocationForB={handleUseCurrentLocationForB}
            onSwapPins={handleSwapPins}
            onClear={handleClear}
            onCalculateRoute={handleCalculateRoute}
            isCalculating={isCalculating}
            isLocatingGPS={isLocatingGPS}
            activeSelectionMode={activeSelectionMode}
            isCollapsed={isPlannerCollapsed}
            onToggleCollapse={() => setIsPlannerCollapsed(!isPlannerCollapsed)}
          />
        </View>
      )}

      {/* Interactive Map Viewport (Takes full space on Navigation, flex on selection) */}
      <View style={styles.mapContainer}>
        <InteractiveMap
          trailNetwork={activeDataset === alpineDataset ? undefined : activeDataset}
          realRoute={realRoute}
          pinA={pinA}
          pinB={pinB}
          pinAName={pinAName}
          pinBName={pinBName}
          userLocation={userLocation}
          activeSelectionMode={activeSelectionMode}
          onMapCoordinateSelected={handleMapCoordinateSelected}
          onPinADragEnd={(coord) => assignPinA(coord)}
          onPinBDragEnd={(coord) => assignPinB(coord)}
          onRecenterGPS={() => fetchPhysicalGPSLocation(true)}
          onClearSelection={handleClear}
          onOpenDEM={() => setIsDemModalOpen(true)}
          isLocating={isLocatingGPS}
          statusFeedback={statusFeedback}
          showControls={!isNavigating}
        />

        {/* ACTIVE NAVIGATION HUD OVERLAY (Floats cleanly over the visible map) */}
        {isNavigating && realRoute && navigationSession && (
          <NavigationHUD
            route={realRoute}
            sessionState={navigationSession}
            onEndNavigation={handleEndNavigation}
            onRecenter={() => fetchPhysicalGPSLocation(true)}
            onRecalculateRoute={handleRecalculateNavRoute}
          />
        )}
      </View>

      {/* Bottom Sheet for Calculated Route (When not actively navigating) */}
      {!isNavigating && realRoute && realRoute.success && (
        <RouteDetailsSheet
          demService={demService}
          route={realRoute}
          userLocation={userLocation}
          onStartNavigation={handleStartNavigation}
          onSelectBenchmark={handleSelectBenchmark}
          onLoadMontBlancPreset={handleLoadMontBlancPreset}
          onSelectRouteChoice={handleSelectRouteChoice}
        />
      )}

      {/* Digital Elevation Model (DEM) Explorer Modal */}
      <Modal
        visible={isDemModalOpen}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setIsDemModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.demModalCard}>
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderTitleRow}>
                <Mountain size={20} color="#15803d" />
                <Text style={styles.modalTitle}>Terrain tools</Text>
              </View>
              <TouchableOpacity testID="close-terrain-tools" accessibilityLabel="Close terrain tools" onPress={() => setIsDemModalOpen(false)} style={styles.closeBtn}>
                <X size={20} color="#64748b" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
              {isDemModalOpen && <TerrainSettingsPanel settings={settings} workspace={workspace} onSettings={(value) => {setSettings(value);setRealRoute(null);}} onImport={(value,dem,dataset) => {
                handleEndNavigation();setWorkspace(value);setDemService(dem);setActiveDataset(dataset ?? alpineDataset);setRealRoute(null);
                setPinA(null);setPinB(null);setPinAName('Not selected');setPinBName('Not selected');
              }} />}

              <View style={styles.datasetInfoBanner}>
                <Text style={styles.datasetInfoTitle}>{demService.getMetadata().dataset}</Text>
                <Text style={styles.datasetInfoText}>
                  {demService.getMetadata().source} · {demService.getMetadata().crs}. Imported data requires independent field verification.
                </Text>
              </View>

              {/* Action Preset Button */}
              <TouchableOpacity
                style={styles.montBlancPresetBtn}
                testID="load-mont-blanc-preset"
                disabled={Boolean(workspace.dem || workspace.trailText)}
                onPress={handleLoadMontBlancPreset}
                activeOpacity={0.8}
              >
                <CheckCircle size={16} color="#ffffff" />
                <Text style={styles.montBlancPresetText}>
                  {workspace.dem || workspace.trailText ? 'Restore bundled data to use the Mont Blanc preset' : 'Plan Mont Blanc Route (View DEM Profile)'}
                </Text>
              </TouchableOpacity>

              {/* Benchmark Landmarks Section */}
              <Text style={styles.sectionHeader}>Alpine Benchmark Summits (Ground-Truth)</Text>
              {BENCHMARK_LANDMARKS.map((lm) => {
                const elev = demService.getElevationAtPoint({
                  latitude: lm.latitude,
                  longitude: lm.longitude,
                });
                return (
                  <View key={lm.name} style={styles.landmarkRow}>
                    <View style={styles.landmarkInfo}>
                      <Text style={styles.landmarkTitle}>{lm.name}</Text>
                      <Text style={styles.landmarkCoords}>
                        {lm.latitude.toFixed(4)}°N, {lm.longitude.toFixed(4)}°E • True: {lm.officialElevationMeters}m
                      </Text>
                    </View>
                    <View style={styles.landmarkRight}>
                      <View style={styles.elevBadge}>
                        <Text style={styles.elevBadgeText}>DEM: {elev.elevationMeters}m</Text>
                      </View>
                      <TouchableOpacity
                        style={styles.selectPinBtn}
                        onPress={() =>
                          handleSelectBenchmark(
                            { latitude: lm.latitude, longitude: lm.longitude },
                            lm.name
                          )
                        }
                      >
                        <Text style={styles.selectPinText}>Set Pin</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  topControlsContainer: {
    backgroundColor: 'transparent',
    paddingHorizontal: 8,
    paddingTop: 4,
    paddingBottom: 2,
    zIndex: 10,
    gap: 4,
  },
  mapContainer: {
    flex: 1,
    width: '100%',
    height: '100%',
    position: 'relative',
    backgroundColor: '#f1f5f9',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  demModalCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 12,
    maxHeight: '92%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalHeaderTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0f172a',
  },
  closeBtn: {
    padding: 4,
  },
  modalScroll: {
    gap: 10,
  },
  datasetInfoBanner: {
    backgroundColor: '#f0fdf4',
    borderWidth: 1,
    borderColor: '#bbf7d0',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
  },
  datasetInfoTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#15803d',
    marginBottom: 4,
  },
  datasetInfoText: {
    fontSize: 11,
    color: '#334155',
    lineHeight: 16,
  },
  montBlancPresetBtn: {
    backgroundColor: '#15803d',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    marginBottom: 14,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 3,
  },
  montBlancPresetText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
  sectionHeader: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  landmarkRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  landmarkInfo: {
    flex: 1,
    marginRight: 8,
  },
  landmarkTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f172a',
  },
  landmarkCoords: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  landmarkRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  elevBadge: {
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  elevBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#15803d',
  },
  selectPinBtn: {
    backgroundColor: '#0f172a',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  selectPinText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#ffffff',
  },
});

export default MapScreen;

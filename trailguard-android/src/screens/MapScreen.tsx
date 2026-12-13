import { ui, bottomNavigationHeight } from '../theme/ui';
import type { ExpeditionPalette } from '../theme/expedition';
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
  Keyboard,
  Modal,
  Text,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Mountain, X, CheckCircle } from 'lucide-react-native';
import { LocationPermissionBanner } from '../components/common/LocationPermissionBanner';
import { LocationSearchBar } from '../components/search/LocationSearchBar';
import { SourceDestinationSelector } from '../components/routing/SourceDestinationSelector';
import { InteractiveMap } from '../components/map/InteractiveMap';
import { RouteDetailsSheet } from '../components/routing/RouteDetailsSheet';
import { NavigationHUD } from '../components/navigation/NavigationHUD';
import { locationService } from '../services/location/locationService';
import { geocodingService } from '../services/geocoding/geocodingService';
import { realRoutingService } from '../services/routing/realRoutingService';
import { TerrainRoutingEngine, alpineDataset } from '../services/routing/terrainRoutingEngine';
import { OffTrailRoutingEngine } from '../services/routing/offTrailRoutingEngine';
import { navigationEngine } from '../services/navigation/navigationEngine';
import { DemService, demService as bundledDemService, BENCHMARK_LANDMARKS } from '../services/dem/demService';
import { fetchRemoteDemCorridor } from '../services/dem/remoteDemService';
import {
  LatLngPoint,
  RealRouteResult,
  TerrainTransportationMode,
  TravelMode,
  NavigationSessionState,
  GeocodingResult,
  TrailSegment,
} from '../types/trail';
import { TerrainSettingsPanel } from '../components/terrain/TerrainSettingsPanel';
import { DEFAULT_TERRAIN_SETTINGS, loadTerrainSettings } from '../services/storage/terrainSettings';
import { ImportedWorkspace, loadImportedWorkspace } from '../services/import/importStorage';
import { tripSafetyMonitor } from '../services/safety/tripSafetyMonitor';
import { TripSafetySession } from '../services/safety/safetyTypes';
import { savedRoutesStorage } from '../services/storage/savedRoutesStorage';
import { useExpeditionTheme } from '../theme/ExpeditionTheme';

interface MapScreenProps {
  onNavigationChange?: (active: boolean) => void;
  initialRoute?: RealRouteResult | null;
  screenMode?: 'explore' | 'plan';
  terrainRequest?: number;
  onOpenPlan?: () => void;
  suggestedTrail?: TrailSegment | null;
}

export const MapScreen: React.FC<MapScreenProps> = ({ initialRoute, screenMode = 'plan', terrainRequest = 0, onOpenPlan, suggestedTrail, onNavigationChange }) => {
 const { palette: designPalette } = useExpeditionTheme();
 const styles = React.useMemo(() => createStyles(designPalette), [designPalette]);

  const { palette: p } = useExpeditionTheme();
  const insets = useSafeAreaInsets();
  const routeCardBottom = bottomNavigationHeight(insets.bottom) + ui.control.panelGap;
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
  const terrainSettingsRef = useRef<{ save: () => Promise<void> }>(null);
  const [routeCardHeight, setRouteCardHeight] = useState(0);
  const [realRoute, setRealRoute] = useState<RealRouteResult | null>(initialRoute || null);
  const [expandedRoute, setExpandedRoute] = useState<RealRouteResult | null>(null);
  const [expandedDetailsRoute, setExpandedDetailsRoute] = useState<RealRouteResult | null>(null);
  const detailsExpanded = !!realRoute?.success && expandedDetailsRoute === realRoute;
  const [plannerManuallyCollapsed, setPlannerManuallyCollapsed] = useState(false);
  const plannerCollapsed = realRoute?.success ? expandedRoute !== realRoute : plannerManuallyCollapsed;
  const [savedRouteId, setSavedRouteId] = useState<string | null>(null);
  const [travelMode, setTravelMode] = useState<TerrainTransportationMode>(
    (initialRoute?.mode as TerrainTransportationMode) || 'trekking'
  );
  const [isCalculating, setIsCalculating] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => {
      setSavedRouteId(null);
    }, 0);
    return () => clearTimeout(timer);
  }, [realRoute]);

  // Map Tap Interaction State ('pinA' | 'pinB' | null)
  const [activeSelectionMode, setActiveSelectionMode] = useState<'pinA' | 'pinB' | null>(null);

  // DEM Terrain Inspector Modal State
  const [isDemModalOpen, setIsDemModalOpen] = useState(false);
  useEffect(() => {
    if (terrainRequest === 0) return;
    const timer = setTimeout(() => setIsDemModalOpen(true), 0);
    return () => clearTimeout(timer);
  }, [terrainRequest]);
  useEffect(() => {
    if (!initialRoute) return;
    const timer = setTimeout(() => {
      setRealRoute(initialRoute);
      setPinA(initialRoute.sourcePoint); setPinB(initialRoute.destinationPoint);
      setPinAName(initialRoute.sourceName); setPinBName(initialRoute.destinationName);
      setTravelMode(initialRoute.mode as TerrainTransportationMode);
      setSavedRouteId(null);
    }, 0);
    return () => clearTimeout(timer);
  }, [initialRoute]);
  const handleSaveRoute = async () => {
    if (!realRoute) return;
    try {
      const saved = await savedRoutesStorage.saveRealRoute(realRoute);
      setSavedRouteId(saved.id);
      Alert.alert('Route saved', 'Your route is available in Routes. Map tiles and terrain data are only available offline if separately stored on this device.');
    } catch (error) {
      Alert.alert('Could not save route', error instanceof Error ? error.message : 'Please try again.');
    }
  };

  // GPS State
  const [userLocation, setUserLocation] = useState<LatLngPoint | null>(null);
  const [permissionStatus, setPermissionStatus] = useState<
    'granted' | 'denied' | 'undetermined'
  >('undetermined');
  const [isLocatingGPS, setIsLocatingGPS] = useState(false);
  const [focusedPlace, setFocusedPlace] = useState<LatLngPoint | null>(null);
  const suggestedTrailBounds = useMemo(() => suggestedTrail?.coordinates?.length ? [
    { latitude: suggestedTrail.coordinates[0][0], longitude: suggestedTrail.coordinates[0][1] },
    { latitude: suggestedTrail.coordinates[suggestedTrail.coordinates.length - 1][0], longitude: suggestedTrail.coordinates[suggestedTrail.coordinates.length - 1][1] },
  ] : undefined, [suggestedTrail]);
  useEffect(() => {
    if (!suggestedTrail?.coordinates?.length) return;
    const timer = setTimeout(() => {
      const first = suggestedTrail.coordinates[0];
      const last = suggestedTrail.coordinates[suggestedTrail.coordinates.length - 1];
      const source = { latitude: first[0], longitude: first[1] };
      const destination = { latitude: last[0], longitude: last[1] };
      setPinA(source);
      setPinB(destination);
      setPinAName(`${suggestedTrail.name} start`);
      setPinBName(`${suggestedTrail.name} end`);
      setTravelMode('trekking');
      setRealRoute(null);
      setActiveSelectionMode(null);
      setFocusedPlace(destination);
    }, 0);
    return () => clearTimeout(timer);
  }, [suggestedTrail]);

  // Active Google Maps-Style Navigation HUD State
  const [isNavigating, setIsNavigating] = useState(false);
  useEffect(() => { onNavigationChange?.(isNavigating); }, [isNavigating, onNavigationChange]);
  const [navigationSession, setNavigationSession] = useState<NavigationSessionState | null>(null);
  const [safetySession, setSafetySession] = useState<TripSafetySession | null>(null);

  useEffect(() => tripSafetyMonitor.subscribe(setSafetySession), []);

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
      }
    } catch (e: any) {
      if (showFeedback) {
        Alert.alert('GPS Status', e.message || 'Could not acquire device GPS coordinates.');
      }
    } finally {
      setIsLocatingGPS(false);
    }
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

    } else {
      const coordsLabel = `${point.latitude.toFixed(4)}, ${point.longitude.toFixed(4)}`;
      setPinAName(`Loading address (${coordsLabel})...`);
      const address = await geocodingService.reverseGeocodePoint(point);
      setPinAName(address);

    }
  };

  // Assign Pin B and reverse geocode
  const assignPinB = async (point: LatLngPoint, customName?: string) => {
    setPinB(point);
    setActiveSelectionMode(null);
    setRealRoute(null); // Reset existing route

    if (customName) {
      setPinBName(customName);

    } else {
      const coordsLabel = `${point.latitude.toFixed(4)}, ${point.longitude.toFixed(4)}`;
      setPinBName(`Loading address (${coordsLabel})...`);
      const address = await geocodingService.reverseGeocodePoint(point);
      setPinBName(address);

    }
  };

  // Map Coordinate Tap Handler
  const handleMapCoordinateSelected = (coord: LatLngPoint) => {
    if (screenMode === 'explore') {
      if (!pinA && userLocation) {
        setPinA(userLocation);
        setPinAName('Current location');
      }

      assignPinB(coord);
      onOpenPlan?.();
      return;
    }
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
    setFocusedPlace(point);

    if (screenMode === 'explore') {
      if (!pinA && userLocation) {
        setPinA(userLocation);
        setPinAName('Current location');
      }

      assignPinB(point, result.name);
      onOpenPlan?.();
      return;
    }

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


  };

  // Core Route Calculation Function
  const executeRouteCalculation = async (modeToUse: TerrainTransportationMode = travelMode) => {
    if (!pinA || !pinB) {
      return;
    }

    setActiveSelectionMode(null);
    setIsCalculating(true);

    if (settings.routingMode === 'offTrail') {

      try {
        let activeDem=demService,activeEngine=offTrailRoutingEngine;
        if (!activeDem.isPointInCoverage(pinA) || !activeDem.isPointInCoverage(pinB)) {

          const remoteDataset=await fetchRemoteDemCorridor(pinA,pinB);
          activeDem=new DemService(remoteDataset);activeEngine=new OffTrailRoutingEngine(activeDem);
          setDemService(activeDem);setWorkspace(current=>({...current,dem:remoteDataset,overlays:[]}));
        }
        const multiResult = activeEngine.calculateRoute({
          sourcePoint:pinA,destinationPoint:pinB,sourceName:pinAName,destinationName:pinBName,mode:modeToUse,
          profile:settings.profile==='auto'?'balanced':settings.profile,customWeights:settings.weights,
          maximumSlopePercent:settings.maximumOffTrailSlopePercent,
        });
        if (!multiResult.success || !multiResult.availableRoutes.length) {
          setRealRoute(null);
          Alert.alert('No Off-Trail Corridor',multiResult.message);

          return;
        }
        const primary=multiResult.availableRoutes[0];
        setRealRoute(terrainRoutingEngine.toRealRouteResult(primary,multiResult.availableRoutes,pinAName,pinBName,pinA,pinB));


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


      } catch (e: any) {
        Alert.alert('Routing Error', e.message || 'An unexpected error occurred during terrain pathfinding.');
      } finally {
        setIsCalculating(false);
      }
    } else {
      // Points outside Alpine coverage: Fallback via OSRM with clear user notification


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

          return;
        }

        result.warnings = [
          'Outside Alpine DEM study area. Showing supplementary road routing via OSRM.',
        ];
        result.mode = modeToUse;
        setRealRoute(result);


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
    if (expandedDetailsRoute === realRoute) setExpandedDetailsRoute(updatedRoute);
    setRealRoute(updatedRoute);

  };

  // Load Mont Blanc Study Area Preset (Les Houches to Les Bossons Alpine Hub)
  const handleLoadMontBlancPreset = () => {
    setActiveSelectionMode(null);
    const startCoord: LatLngPoint = { latitude: 45.8903, longitude: 6.7983 }; // Les Houches
    const endCoord: LatLngPoint = { latitude: 45.9030, longitude: 6.8370 }; // Les Bossons
    setPinA(startCoord);
    setPinAName('Les Houches Trailhead (Alps)');
    setPinB(endCoord);
    setPinBName('Les Bossons Alpine Hub');
    setIsDemModalOpen(false);
    setActiveSelectionMode(null);
    setIsCalculating(true);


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


      } else {

      }
    } catch {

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

  };

  // Start Navigation HUD
  const handleStartNavigation = async () => {
    if (!realRoute || !realRoute.success) {
      Alert.alert('No Active Route', 'Please calculate a valid route first.');
      return;
    }

    let navigationLocation=userLocation;
    if(!navigationLocation){
      try{navigationLocation=await locationService.getCurrentPosition();if(navigationLocation)setUserLocation(navigationLocation);}catch{/* handled below */}
    }
    if(!navigationLocation){Alert.alert('GPS Required','Turn on location access and wait for a GPS fix before starting navigation.');return;}
    const routeStart=realRoute.routeCoordinates[0];
    const startDistance=navigationEngine.calculateDistanceMeters(navigationLocation.latitude,navigationLocation.longitude,routeStart[0],routeStart[1]);
    if(startDistance>100){
      const label=startDistance>=1000?`${(startDistance/1000).toFixed(1)} km`:`${Math.round(startDistance)} m`;
      Alert.alert('Move to the Route Start',`Your phone is ${label} from Pin A. Starting here would immediately mark you off-route. Go to the selected start, or use your GPS as the new start and calculate the route again.`,[
        {text:'Cancel',style:'cancel'},
        {text:'Use GPS as Start',onPress:()=>{void assignPinA(navigationLocation!,'My Location (GPS)');}},
      ]);return;
    }

    // Initialize navigation only after the phone is close to Pin A.
    const session = navigationEngine.initializeNavigationSession(realRoute, navigationLocation);
    setNavigationSession(session);
    setIsNavigating(true);

    void tripSafetyMonitor.start({
      destination: realRoute.destinationPoint,
      destinationName: realRoute.destinationName,
      estimatedDurationMinutes: session.remainingDurationMinutes,
      initialLocation: navigationLocation,
    }).then(({ warnings }) => {
      if (warnings.length) Alert.alert('Safety Monitoring Limited', warnings.join('\n\n'));
    }).catch(error => {
      Alert.alert('Safety Monitoring Unavailable', error instanceof Error ? error.message : 'The trip monitor could not start.');
    });

    // Start live physical GPS subscription
    try {
      const unsub = await locationService.watchDeviceLocation(
        (updatedLoc, heading, speed, accuracy) => {
          setUserLocation(updatedLoc);
          void tripSafetyMonitor.processLocation({
            ...updatedLoc,
            timestamp: Date.now(),
            accuracyMeters: accuracy,
          });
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
    void tripSafetyMonitor.stop('ended');

  };

  useEffect(() => {
    if (navigationSession?.hasArrived && safetySession?.active) {
      void tripSafetyMonitor.stop('arrived');
    }
  }, [navigationSession?.hasArrived, safetySession?.active]);

  const handleAddRest = async (durationMinutes: number, label?: string) => {
    if (!userLocation) {
      Alert.alert('GPS Required', 'Wait for a reliable GPS position before adding a resting place.');
      return;
    }
    try {
      await tripSafetyMonitor.addRest({ durationMinutes, location: userLocation, label });

    } catch (error) {
      Alert.alert('Rest Not Added', error instanceof Error ? error.message : 'Unable to add this rest.');
    }
  };

  const handleEndRest = async () => {
    await tripSafetyMonitor.endRest();

  };

  // Recalculate route when off-route during navigation
  const handleRecalculateNavRoute = async () => {
    if (!userLocation || !pinB) return;


    if(settings.routingMode==='offTrail'){
      if(!demService.isPointInCoverage(userLocation)||!demService.isPointInCoverage(pinB)){
        Alert.alert('Reroute unavailable', 'Your current position is outside terrain coverage.');
        return;
      }
      const multi=offTrailRoutingEngine.calculateRoute({sourcePoint:userLocation,destinationPoint:pinB,sourceName:'Current Position',destinationName:pinBName,mode:travelMode,profile:settings.profile==='auto'?'balanced':settings.profile,customWeights:settings.weights,maximumSlopePercent:settings.maximumOffTrailSlopePercent});
      if(!multi.success||!multi.availableRoutes.length){Alert.alert('Reroute unavailable', multi.message);return;}
      const rerouted=terrainRoutingEngine.toRealRouteResult(multi.availableRoutes[0],multi.availableRoutes,'Current Position',pinBName,userLocation,pinB);
      setRealRoute(rerouted);setPinA(userLocation);setPinAName('Current Position');
      setNavigationSession(navigationEngine.initializeNavigationSession(rerouted,userLocation));
      return;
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

      } else {
        Alert.alert('Reroute unavailable', rerouted.message);
      }
    } catch (e: any) {
      Alert.alert('Reroute error', e.message || 'Connection lost');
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
    <SafeAreaView style={[styles.safeArea, { backgroundColor: p.background }]} edges={['top']}>
      <View style={styles.mapContainer}>
        <InteractiveMap
          trailNetwork={activeDataset === alpineDataset ? undefined : activeDataset}
          realRoute={realRoute}
          pinA={pinA}
          pinB={pinB}
          pinAName={pinAName}
          pinBName={pinBName}
          userLocation={userLocation}
          focusedPlace={focusedPlace}
          focusCoordinates={suggestedTrailBounds}
          activeSelectionMode={activeSelectionMode}
          onMapCoordinateSelected={handleMapCoordinateSelected}
          onPinADragEnd={(coord) => assignPinA(coord)}
          onPinBDragEnd={(coord) => assignPinB(coord)}
          onRecenterGPS={() => fetchPhysicalGPSLocation(true)}
          onClearSelection={handleClear}
          onOpenDEM={() => setIsDemModalOpen(true)}
          isLocating={isLocatingGPS}
          showControls={!isNavigating && !detailsExpanded}
          controlsBottom={!isNavigating && screenMode === 'plan' && realRoute?.success ? routeCardBottom + routeCardHeight + ui.control.panelGap : routeCardBottom}
        />

        {!isNavigating && !detailsExpanded && (
          <View style={styles.topControlsContainer} pointerEvents="box-none">
            <View style={styles.searchContainer}>
              <LocationSearchBar
                onSelectResult={handleSearchResultSelected}
                placeholder={screenMode === 'explore' ? 'Search places or trails' : 'Search start or destination'}
              />
            </View>
            {screenMode === 'plan' && (
              <View style={styles.plannerContainer}>
                <SourceDestinationSelector
                  profile={settings.profile}
                  onProfileChange={profile => { setSettings(current => ({ ...current, profile })); setRealRoute(null); if (profile === 'custom') setIsDemModalOpen(true); }}
                  pinA={pinA}
                  pinB={pinB}
                  pinAName={pinAName}
                  pinBName={pinBName}
                  travelMode={travelMode}
                  onTravelModeChange={handleTravelModeChange}
                  onStartPickPinA={() => {

                    setActiveSelectionMode('pinA');
                  }}
                  onStartPickPinB={() => {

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
                  collapsed={plannerCollapsed}
                  onToggleCollapse={() => realRoute?.success ? setExpandedRoute(plannerCollapsed ? realRoute : null) : setPlannerManuallyCollapsed(value => !value)}
                />
              </View>
            )}
            {screenMode === 'plan' && permissionStatus === 'denied' && (
              <LocationPermissionBanner
                status={permissionStatus}
                onRequestPermission={handleRequestPermission}
                onDismiss={() => setPermissionStatus('granted')}
              />
            )}
          </View>
        )}

        {/* ACTIVE NAVIGATION HUD OVERLAY (Floats cleanly over the visible map) */}
        {isNavigating && realRoute && navigationSession && (
          <NavigationHUD
            route={realRoute}
            sessionState={navigationSession}
            onEndNavigation={handleEndNavigation}
            onRecenter={() => fetchPhysicalGPSLocation(true)}
            onRecalculateRoute={handleRecalculateNavRoute}
            safetySession={safetySession}
            onAddRest={handleAddRest}
            onEndRest={handleEndRest}
          />
        )}

        {!isNavigating && screenMode === 'plan' && realRoute?.success && (
          <View style={[styles.routeSheetOverlay, { bottom: routeCardBottom }]} onLayout={event => setRouteCardHeight(event.nativeEvent.layout.height)}>
            <RouteDetailsSheet
              demService={demService}
              route={realRoute}
              userLocation={userLocation}
              onStartNavigation={handleStartNavigation}
              onSaveRoute={handleSaveRoute}
              isSaved={savedRouteId !== null}
              onSelectBenchmark={handleSelectBenchmark}
              onLoadMontBlancPreset={handleLoadMontBlancPreset}
              onSelectRouteChoice={handleSelectRouteChoice}
              onExpandedChange={expanded => setExpandedDetailsRoute(expanded ? realRoute : null)}
            />
          </View>
        )}
      </View>

      {/* Digital Elevation Model (DEM) Explorer Modal */}
      <Modal
        visible={isDemModalOpen}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setIsDemModalOpen(false)}
      >
        <SafeAreaView style={styles.modalOverlay} edges={['top', 'bottom']}>
          <View style={styles.demModalCard}>
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderTitleRow}>
                <Mountain size={20} color={designPalette.text} />
                <Text style={styles.modalTitle}>Terrain tools</Text>
              </View>
              <TouchableOpacity testID="close-terrain-tools" accessibilityRole="button" accessibilityLabel="Close terrain tools" onPress={() => setIsDemModalOpen(false)} style={styles.closeBtn}>
                <X size={20} color={designPalette.muted} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
              {isDemModalOpen && <TerrainSettingsPanel saveActionRef={terrainSettingsRef} settings={settings} workspace={workspace} trailSearchPoint={pinA??userLocation} onSettings={(value) => {setSettings(value);setRealRoute(null);setIsDemModalOpen(false);}} onImport={(value,dem,dataset) => {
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
                <CheckCircle size={16} color={designPalette.onAccent} />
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
            <TouchableOpacity testID="save-terrain-settings" accessibilityRole="button" onPress={() => void terrainSettingsRef.current?.save()} style={{ minHeight: ui.control.primary, marginTop: ui.space.md, borderRadius: ui.radius.control, backgroundColor: designPalette.accent, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: designPalette.onAccent, fontSize: ui.type.label, fontWeight: '600' }}>Save terrain settings</Text></TouchableOpacity>
          </View>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
};

const createStyles = (designPalette: ExpeditionPalette) => StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: designPalette.surface,
  },
  topControlsContainer: {
    position: 'absolute',
    top: 10,
    left: 16,
    right: 16,
    zIndex: 40,
    gap: 8,
  },
  searchContainer: { zIndex: 50 },
  plannerContainer: { zIndex: 10 },
  routeSheetOverlay: { position: 'absolute', left: 18, right: 18, bottom: 122, zIndex: 30 },
  mapContainer: {
    flex: 1,
    width: '100%',
    height: '100%',
    position: 'relative',
    backgroundColor: designPalette.raised,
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
    backgroundColor: designPalette.surface,
    borderRadius: 16,
    padding: 12,
    maxHeight: '100%',
    flexShrink: 1,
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
    fontWeight: '700',
    color: designPalette.text,
  },
  closeBtn: {
    width: ui.control.target,
    height: ui.control.target,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalScroll: {
    flexShrink: 1,
    gap: 10,
  },
  datasetInfoBanner: {
    backgroundColor: designPalette.raised,
    borderWidth: 1,
    borderColor: '#D8D8D8',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
  },
  datasetInfoTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: designPalette.text,
    marginBottom: 4,
  },
  datasetInfoText: {
    fontSize: ui.type.caption,
    color: designPalette.muted,
    lineHeight: 16,
  },
  montBlancPresetBtn: {
    backgroundColor: designPalette.accent,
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
    color: designPalette.onAccent,
    fontSize: 13,
    fontWeight: '700',
  },
  sectionHeader: {
    fontSize: 12,
    fontWeight: '700',
    color: designPalette.muted,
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
    borderBottomColor: designPalette.border,
  },
  landmarkInfo: {
    flex: 1,
    marginRight: 8,
  },
  landmarkTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: designPalette.text,
  },
  landmarkCoords: {
    fontSize: ui.type.caption,
    color: designPalette.muted,
    marginTop: 2,
  },
  landmarkRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  elevBadge: {
    backgroundColor: designPalette.raised,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: designPalette.border,
  },
  elevBadgeText: {
    fontSize: ui.type.caption,
    fontWeight: '700',
    color: designPalette.text,
  },
  selectPinBtn: {
    backgroundColor: designPalette.accent,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  selectPinText: {
    fontSize: ui.type.caption,
    fontWeight: '700',
    color: designPalette.onAccent,
  },
});

export default MapScreen;

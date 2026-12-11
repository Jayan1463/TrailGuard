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
import { Mountain, X, CheckCircle, Navigation, Compass, ChevronRight } from 'lucide-react-native';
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
import { DemService, demService as bundledDemService, BENCHMARK_LANDMARKS } from '../services/dem/demService';
import { fetchRemoteDemCorridor } from '../services/dem/remoteDemService';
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
import { tripSafetyMonitor } from '../services/safety/tripSafetyMonitor';
import { TripSafetySession } from '../services/safety/safetyTypes';
import { savedRoutesStorage } from '../services/storage/savedRoutesStorage';
import { useExpeditionTheme } from '../theme/ExpeditionTheme';

interface MapScreenProps {
  initialRoute?: RealRouteResult | null;
  screenMode?: 'explore' | 'plan';
  terrainRequest?: number;
  onOpenPlan?: () => void;
}

export const MapScreen: React.FC<MapScreenProps> = ({ initialRoute, screenMode = 'plan', terrainRequest = 0, onOpenPlan }) => {
  const { palette: p } = useExpeditionTheme();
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
  const [savedRouteId, setSavedRouteId] = useState<string | null>(null);
  const [travelMode, setTravelMode] = useState<TerrainTransportationMode>(
    (initialRoute?.mode as TerrainTransportationMode) || 'trekking'
  );
  const [isCalculating, setIsCalculating] = useState(false);
  const [isPlannerCollapsed, setIsPlannerCollapsed] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => {
      setSavedRouteId(null);
      if (realRoute?.success) setIsPlannerCollapsed(true);
    }, 0);
    return () => clearTimeout(timer);
  }, [realRoute]);

  // Map Tap Interaction State ('pinA' | 'pinB' | null)
  const [activeSelectionMode, setActiveSelectionMode] = useState<'pinA' | 'pinB' | null>(null);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);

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

  // Active Google Maps-Style Navigation HUD State
  const [isNavigating, setIsNavigating] = useState(false);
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
      showToast('Building a real elevation cost surface for this terrain...');
      try {
        let activeDem=demService,activeEngine=offTrailRoutingEngine;
        if (!activeDem.isPointInCoverage(pinA) || !activeDem.isPointInCoverage(pinB)) {
          showToast('Downloading a regional 30 m elevation grid…',12_000);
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
        {text:'Use GPS as Start',onPress:()=>{void assignPinA(navigationLocation!,'My Location (GPS)');showToast('Start changed to your GPS. Tap Calculate Route to create a route from here.',5000);}},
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
      else showToast('Trip safety monitoring and nearby BLE relay are active.', 3500);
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
    showToast('Navigation ended.');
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
      showToast(`Rest saved for ${durationMinutes} minutes. ETA and safety checks were adjusted.`, 4000);
    } catch (error) {
      Alert.alert('Rest Not Added', error instanceof Error ? error.message : 'Unable to add this rest.');
    }
  };

  const handleEndRest = async () => {
    await tripSafetyMonitor.endRest();
    showToast('Rest ended. Movement monitoring resumed.');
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
    <SafeAreaView style={[styles.safeArea, { backgroundColor: p.background }]} edges={['top']}>
      
      {/* Hide standard header during active navigation for full-screen immersive HUD */}
      {!isNavigating && screenMode === 'plan' && (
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
      {!isNavigating && screenMode === 'explore' && (
        <View style={[styles.exploreHeader, { backgroundColor: p.surface, borderColor: p.border }]}>
          <View style={{ flex: 1 }}><Text style={[styles.exploreEyebrow, { color: p.accent }]}>TRAILGUARD EXPEDITION</Text><Text style={[styles.exploreTitle, { color: p.text }]}>Explore the terrain</Text><Text style={[styles.exploreStatus, { color: p.muted }]}>{userLocation ? 'GPS position available' : permissionStatus === 'denied' ? 'Location permission needed' : 'Finding your position'}</Text></View>
          <Compass size={25} color={p.accent} />
        </View>
      )}
      {!isNavigating && screenMode === 'plan' && (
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
            safetySession={safetySession}
            onAddRest={handleAddRest}
            onEndRest={handleEndRest}
          />
        )}
        {!isNavigating && screenMode === 'explore' && <TouchableOpacity testID="open-route-planner" accessibilityRole="button" onPress={onOpenPlan} style={[styles.explorePlanButton, { backgroundColor: p.surface, borderColor: p.border }]}><Text style={[styles.explorePlanText, { color: p.text }]}>Plan a route</Text><ChevronRight color={p.accent} size={20}/></TouchableOpacity>}
      </View>

      {/* Bottom Sheet for Calculated Route (When not actively navigating) */}
      {!isNavigating && screenMode === 'plan' && realRoute && realRoute.success && (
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
                <Mountain size={20} color="#111111" />
                <Text style={styles.modalTitle}>Terrain tools</Text>
              </View>
              <TouchableOpacity testID="close-terrain-tools" accessibilityLabel="Close terrain tools" onPress={() => setIsDemModalOpen(false)} style={styles.closeBtn}>
                <X size={20} color="#6B6B6B" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
              {isDemModalOpen && <TerrainSettingsPanel settings={settings} workspace={workspace} trailSearchPoint={pinA??userLocation} onSettings={(value) => {setSettings(value);setRealRoute(null);}} onImport={(value,dem,dataset) => {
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
  exploreHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, margin: 10, marginBottom: 6, paddingHorizontal: 16, paddingVertical: 12, borderWidth: 1, borderRadius: 14 },
  exploreEyebrow: { fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
  exploreTitle: { fontSize: 21, fontWeight: '800', marginTop: 3 },
  exploreStatus: { fontSize: 12, marginTop: 3 },
  explorePlanButton: { position: 'absolute', bottom: 18, left: 16, right: 82, borderWidth: 1, borderRadius: 12, minHeight: 52, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 18, elevation: 4 },
  explorePlanText: { fontSize: 16, fontWeight: '800' },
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
    backgroundColor: '#F0F0F0',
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
    color: '#171717',
  },
  closeBtn: {
    padding: 4,
  },
  modalScroll: {
    gap: 10,
  },
  datasetInfoBanner: {
    backgroundColor: '#F4F4F4',
    borderWidth: 1,
    borderColor: '#D8D8D8',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
  },
  datasetInfoTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#111111',
    marginBottom: 4,
  },
  datasetInfoText: {
    fontSize: 11,
    color: '#404040',
    lineHeight: 16,
  },
  montBlancPresetBtn: {
    backgroundColor: '#111111',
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
    color: '#6B6B6B',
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
    borderBottomColor: '#F0F0F0',
  },
  landmarkInfo: {
    flex: 1,
    marginRight: 8,
  },
  landmarkTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#171717',
  },
  landmarkCoords: {
    fontSize: 11,
    color: '#6B6B6B',
    marginTop: 2,
  },
  landmarkRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  elevBadge: {
    backgroundColor: '#F0F0F0',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E2E2E2',
  },
  elevBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#111111',
  },
  selectPinBtn: {
    backgroundColor: '#171717',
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

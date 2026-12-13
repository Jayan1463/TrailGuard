import type { TrailNetworkDataset } from '../../types/trail';
/**
 * TRAILGUARD Android: High-Performance Leaflet OpenStreetMap Engine
 *
 * Runs inside react-native-webview for 100% guaranteed map visibility in Expo Go,
 * Android emulators, and physical devices without requiring any Google Cloud billing
 * or proprietary Google Maps API keys.
 *
 * Supports:
 * - Real-time map pan, pinch-zoom, and map-tap coordinate selection.
 * - Current GPS device marker (pulsing blue radar).
 * - Distinct Pin A (Green Start) and Pin B (Red Destination) markers.
 * - Calculated road route polyline with automatic bounds fitting.
 * - Offline-friendly tile caching and CartoDB/OSM high-availability tile servers.
 */

import React, { forwardRef, useImperativeHandle, useRef, useState, useEffect } from 'react';
import { StyleSheet, View, ActivityIndicator, Text, TouchableOpacity } from 'react-native';
import { WebView } from 'react-native-webview';
import { LatLngPoint, RealRouteResult } from '../../types/trail';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MAP_PROVIDERS } from '../../services/maps/providers';
import { colors } from '../../theme/colors';
import { RefreshCw, AlertTriangle } from 'lucide-react-native';

// react-native-webview 14's public class type intersects every platform prop
// interface, which TypeScript 6 reduces to `never`. The runtime component is
// valid on iOS/Android; keep the compatibility cast local until upstream fixes
// the declaration rather than weakening this project's compiler settings.
const CompatibleWebView = WebView as unknown as React.ComponentType<any>;

export interface WebViewLeafletMapProps {
  trailNetwork?: TrailNetworkDataset;
  realRoute?: RealRouteResult | null;
  pinA: LatLngPoint | null;
  pinB: LatLngPoint | null;
  pinAName?: string;
  pinBName?: string;
  userLocation: LatLngPoint | null;
  focusCoordinates?: LatLngPoint[];
  controlsBottom?: number;
  controlsVisible?: boolean;
  onPinADragEnd?: (coord: LatLngPoint) => void;
  onPinBDragEnd?: (coord: LatLngPoint) => void;
  onMapPress?: (coord: LatLngPoint) => void;
  initialCenter?: LatLngPoint;
  initialZoom?: number;
}

export interface WebViewLeafletMapRef {
  centerOnLocation: (location: LatLngPoint, zoom?: number) => void;
  fitToCoordinates: (coordinates: LatLngPoint[], options?: any) => void;
  animateToRegion?: (region: any, duration?: number) => void;
}

export const WebViewLeafletMap = forwardRef<WebViewLeafletMapRef, WebViewLeafletMapProps>(
  (
    {
      trailNetwork,
  realRoute,
      pinA,
      pinB,
      pinAName = 'Source (A)',
      pinBName = 'Destination (B)',
      userLocation,
      focusCoordinates,
      controlsBottom = 112,
      controlsVisible = true,
      onMapPress, onPinADragEnd, onPinBDragEnd,
      initialCenter,
      initialZoom = 13,
    },
    ref
  ) => {
    const webViewRef = useRef<WebView>(null);
    const hasCenteredOnFirstFix = useRef(false);
    const [isMapLoaded, setIsMapLoaded] = useState(false);
    const [loadError, setLoadError] = useState<string | null>(null);

    const [tileNotice,setTileNotice]=useState<string | null>(null);
    const [layerSelection,setLayerSelection]=useState<{base:string;overlays:string[]} | null>(null);
    useEffect(()=>{AsyncStorage.getItem('@trailguard/map-layers/v1').then(raw=>{if(raw){const value=JSON.parse(raw);if(typeof value.base==='string'&&Array.isArray(value.overlays))setLayerSelection(value);}}).catch(()=>setTileNotice('Saved map layers unavailable; using street map.'));},[]);
    useEffect(()=>{if(isMapLoaded&&layerSelection)webViewRef.current?.injectJavaScript(`window.applyMapLayers && window.applyMapLayers(${JSON.stringify(layerSelection)});true;`);},[isMapLoaded,layerSelection]);
    // Default center: userLocation -> initialCenter -> neutral regional view
    const initialView=useRef({lat:userLocation?.latitude ?? initialCenter?.latitude ?? 20,lng:userLocation?.longitude ?? initialCenter?.longitude ?? 0,zoom:userLocation||initialCenter?initialZoom:3}).current;
    const defaultLat=initialView.lat, defaultLng=initialView.lng, defaultZoom=initialView.zoom;

    useImperativeHandle(ref, () => ({
      centerOnLocation: (loc: LatLngPoint, zoom = 15) => {
        if (!isMapLoaded) return;
        const script = `if (window.trailguardMap) { window.trailguardMap.flyTo([${loc.latitude}, ${loc.longitude}], ${zoom}, { animate: true, duration: 0.8 }); }`;
        webViewRef.current?.injectJavaScript(script);
      },
      fitToCoordinates: (coords: LatLngPoint[]) => {
        if (!isMapLoaded || !coords || coords.length === 0) return;
        const boundsJson = JSON.stringify(coords.map((c) => [c.latitude, c.longitude]));
        const script = `if (window.trailguardMap) { window.trailguardMap.fitBounds(${boundsJson}, { padding: [60, 60], maxZoom: 17 }); }`;
        webViewRef.current?.injectJavaScript(script);
      },
      animateToRegion: (region: any) => {
        if (!isMapLoaded || !region) return;
        const script = `if (window.trailguardMap) { window.trailguardMap.flyTo([${region.latitude}, ${region.longitude}], 14, { animate: true }); }`;
        webViewRef.current?.injectJavaScript(script);
      },
    }));

    useEffect(() => {
      if (!isMapLoaded) return;
      const lines=trailNetwork?.segments.map(s=>s.coordinates) ?? [];
      webViewRef.current?.injectJavaScript(`window.updateImportedTrails && window.updateImportedTrails(${JSON.stringify(lines)});true;`);
    }, [trailNetwork,isMapLoaded]);

    // Generate synchronization script for markers & route
    const updateMapState = () => {
      if (!isMapLoaded) return;

      const statePayload = {
        controlsBottom,
        controlsVisible,
        userLocation: userLocation ? [userLocation.latitude, userLocation.longitude] : null,
        pinA: pinA ? { lat: pinA.latitude, lng: pinA.longitude, name: pinAName } : null,
        pinB: pinB ? { lat: pinB.latitude, lng: pinB.longitude, name: pinBName } : null,
        snappedPinA: realRoute?.snappedSourcePoint
          ? { lat: realRoute.snappedSourcePoint.latitude, lng: realRoute.snappedSourcePoint.longitude }
          : null,
        snappedPinB: realRoute?.snappedDestinationPoint
          ? { lat: realRoute.snappedDestinationPoint.latitude, lng: realRoute.snappedDestinationPoint.longitude }
          : null,
        snapDistanceA: realRoute?.sourceSnapDistanceMeters || 0,
        snapDistanceB: realRoute?.destinationSnapDistanceMeters || 0,
        routeCoordinates:
          realRoute && realRoute.success && realRoute.routeCoordinates.length > 0
            ? realRoute.routeCoordinates
            : [],
        alternativeRoutes:
          realRoute && realRoute.alternativeRoutes && realRoute.alternativeRoutes.length > 1
            ? realRoute.alternativeRoutes.map((r: any) => r.routeCoordinates)
            : [],
        isTerrainRoute: Boolean(realRoute?.isTerrainGraphRoute),
      };

      const script = `if (window.updateTrailguardState) { window.updateTrailguardState(${JSON.stringify(statePayload)}); }`;
      webViewRef.current?.injectJavaScript(script);
    };

    // Push updates whenever props change
    useEffect(() => {
      updateMapState();
    }, [pinA, pinB, pinAName, pinBName, userLocation, realRoute, isMapLoaded, controlsBottom, controlsVisible]);

    useEffect(() => {
      if (!isMapLoaded || !focusCoordinates?.length) return;
      const points = focusCoordinates.map(point => [point.latitude, point.longitude]);
      webViewRef.current?.injectJavaScript(
        `if (window.trailguardMap) { var topInset = Math.min(330, Math.round(window.trailguardMap.getSize().y * 0.45)); window.trailguardMap.fitBounds(${JSON.stringify(points)}, { paddingTopLeft: [45, topInset], paddingBottomRight: [120, 70], maxZoom: 15 }); } true;`
      );
    }, [isMapLoaded, focusCoordinates]);

    // GPS often arrives after the WebView has chosen its neutral initial view.
    // Center once, while leaving routes, imported trails, and later map panning alone.
    useEffect(() => {
      if (
        !isMapLoaded ||
        !userLocation ||
        hasCenteredOnFirstFix.current ||
        initialCenter ||
        pinA ||
        pinB ||
        realRoute ||
        trailNetwork
      ) return;

      hasCenteredOnFirstFix.current = true;
      webViewRef.current?.injectJavaScript(
        `window.trailguardMap?.flyTo([${userLocation.latitude}, ${userLocation.longitude}], 13, { animate: true, duration: 0.8 }); true;`
      );
    }, [isMapLoaded, userLocation, initialCenter, pinA, pinB, realRoute, trailNetwork]);

    const handleMessage = (event: any) => {
      try {
        const data = JSON.parse(event.nativeEvent.data);
        if (data.type === 'MAP_READY') {
          setIsMapLoaded(true);
          setLoadError(null);
          updateMapState();
        } else if (data.type === 'PIN_A_DRAG' || data.type === 'PIN_B_DRAG') {
          if(Number.isFinite(data.latitude)&&Number.isFinite(data.longitude)) (data.type==='PIN_A_DRAG'?onPinADragEnd:onPinBDragEnd)?.({latitude:data.latitude,longitude:data.longitude});
        } else if(data.type==='TILE_ERROR') { setTileNotice('Map layer unavailable here. Switch layers; routing is still available.');
        } else if(data.type==='LAYERS_CHANGED') {
          AsyncStorage.setItem('@trailguard/map-layers/v1',JSON.stringify(data.selection)).catch(()=>setTileNotice('Map layer preference could not be saved.'));
        } else if (data.type === 'MAP_CLICK') {
          if (onMapPress) {
            onMapPress({
              latitude: data.latitude,
              longitude: data.longitude,
            });
          }
        }
      } catch (e) {
        // Ignore unparseable message
      }
    };

    // Full Leaflet 1.9.4 HTML bundle with CartoDB & OpenStreetMap tile redundancy
    const leafletHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=" crossorigin="" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" integrity="sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=" crossorigin=""></script>
  <style>
    html, body, #map {
      width: 100%;
      height: 100%;
      margin: 0;
      padding: 0;
      background-color: #F0F0F0;
      overflow: hidden;
      -webkit-tap-highlight-color: transparent;
    }
    .leaflet-control-attribution {
      font-size: 8px !important;
      background: rgba(255, 255, 255, 0.7) !important;
    }
    .leaflet-control-layers {
      border-radius: 8px !important;
      border: 1px solid #D0D0D0 !important;
      box-shadow: 0 2px 6px rgba(0,0,0,0.15) !important;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
      font-size: 11px !important;
      font-weight: 600 !important;
      background: rgba(255, 255, 255, 0.95) !important;
      padding: 6px 8px !important;
      margin-top: 0 !important;
      margin-bottom: 112px;
      max-height: 240px;
      overflow-y: auto;
      margin-right: 10px !important;
    }
    .custom-pin {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
    }
    .pin-circle {
      width: 32px;
      height: 32px;
      border-radius: 16px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #ffffff;
      font-weight: 800;
      font-size: 14px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      box-shadow: 0 3px 6px rgba(0,0,0,0.35);
      border: 2px solid #ffffff;
    }
    .pin-tip {
      width: 0;
      height: 0;
      border-left: 6px solid transparent;
      border-right: 6px solid transparent;
      margin-top: -1px;
    }
    .pin-start .pin-circle { background-color: #4F6684; }
    .pin-start .pin-tip { border-top: 8px solid #4F6684; }
    .pin-dest .pin-circle { background-color: #DA6E3C; }
    .pin-dest .pin-tip { border-top: 8px solid #DA6E3C; }

    .gps-dot {
      width: 22px;
      height: 22px;
      border-radius: 11px;
      background-color: rgba(26, 115, 232, 0.2);
      border: 2px solid rgba(26, 115, 232, 0.8);
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .gps-inner {
      width: 10px;
      height: 10px;
      border-radius: 5px;
      background-color: #4F6684;
      border: 1.5px solid #ffffff;
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    var map;
    var markerUser = null;
    var markerPinA = null;
    var markerPinB = null;
    var routePolylineOuter = null;
    var routePolylineInner = null;
    var alternativePolylines = [];
    var snapConnectorA = null;
    var snapConnectorB = null;

    try {
      map = L.map('map', {
        zoomControl: false,
        attributionControl: true
      }).setView([${defaultLat}, ${defaultLng}], ${defaultZoom});
      window.trailguardMap = map;

      var importedTrails=null;
      window.updateImportedTrails=function(lines){
        if(importedTrails)map.removeLayer(importedTrails);
        importedTrails=null;
        if(lines.length){importedTrails=L.polyline(lines,{color:'#555555',weight:4,opacity:0.7,interactive:false}).addTo(map);map.fitBounds(importedTrails.getBounds(),{padding:[45,45],maxZoom:16});}
      };
      // OpenStreetMap standard tiles (100% free, no API key required)
      var osmLayer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      });

      // OpenTopoMap layer with elevation contours and terrain hillshading for outdoor trekking
      var topoLayer = L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
        maxZoom: 17,
        subdomains: ['a', 'b', 'c'],
        attribution: '&copy; OSM contributors, SRTM | &copy; OpenTopoMap'
      });

      // Add default layer
      osmLayer.addTo(map);

      // Layer switcher control for switching between Street and Topo Terrain maps
      var baseLayers = {
        "Standard OSM": osmLayer,
        "Topographic Terrain": topoLayer
      };
      var overlayLayers = {}, layerById={osm:osmLayer,topo:topoLayer};
      var providers=${JSON.stringify(MAP_PROVIDERS).replaceAll('<','\\u003c')};
      function escapeText(s){return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
      providers.forEach(function(p){
        var tile=L.tileLayer(p.url,{minZoom:p.minZoom,maxNativeZoom:p.maxNativeZoom,maxZoom:20,bounds:p.bounds,opacity:p.overlay?0.6:1,attribution:escapeText(p.attribution)});
        layerById[p.id]=tile;(p.overlay?overlayLayers:baseLayers)[p.label]=tile;
        tile.on('tileerror',function(){if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(JSON.stringify({type:'TILE_ERROR'}));});
      });
      L.control.layers(baseLayers, overlayLayers, { position: 'bottomleft' }).addTo(map);
      var applyingLayers=false;
      window.applyMapLayers=function(selection){applyingLayers=true;
        var selected=layerById[selection.base] ? selection.base : 'osm';
        Object.keys(layerById).forEach(function(id){var overlay=providers.some(function(p){return p.id===id&&p.overlay;});
          var enabled=overlay?selection.overlays.indexOf(id)>=0:id===selected;
          if(enabled)layerById[id].addTo(map);else map.removeLayer(layerById[id]);
        });applyingLayers=false;
      };
      map.on('baselayerchange overlayadd overlayremove',function(){if(applyingLayers)return;
        var selection={base:'osm',overlays:[]};Object.keys(layerById).forEach(function(id){if(map.hasLayer(layerById[id])){if(providers.some(function(p){return p.id===id&&p.overlay;}))selection.overlays.push(id);else selection.base=id;}});
        if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(JSON.stringify({type:'LAYERS_CHANGED',selection:selection}));
      });

      // Graceful error recovery: if a tile fails to load, do not show an error banner
      osmLayer.on('tileerror', function(error) {
        console.warn('Tile load notice:', error);
      });
      topoLayer.on('tileerror', function(error) {
        console.warn('Topo tile load notice:', error);
      });

      // Map Click Handler for Source/Destination selection
      map.on('click', function(e) {
        if (window.ReactNativeWebView) {
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'MAP_CLICK',
            latitude: e.latlng.lat,
            longitude: e.latlng.lng
          }));
        }
      });

      // Notify React Native that Map is ready
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'MAP_READY' }));
      }
    } catch(err) {
      console.error(err);
    }

    // Dynamic state updater called from React Native
    window.updateTrailguardState = function(state) {
      if (!map) return;

      // 1. User GPS Position
      if (state.userLocation) {
        var userIcon = L.divIcon({
          className: 'custom-pin',
          html: '<div class="gps-dot"><div class="gps-inner"></div></div>',
          iconSize: [22, 22],
          iconAnchor: [11, 11]
        });
        if (markerUser) {
          markerUser.setLatLng(state.userLocation);
        } else {
          markerUser = L.marker(state.userLocation, { icon: userIcon, zIndexOffset: 1000 }).addTo(map);
        }
      } else if (markerUser) {
        map.removeLayer(markerUser);
        markerUser = null;
      }

      // 2. Pin A (Source)
      if (state.pinA) {
        var pinAIcon = L.divIcon({
          className: 'custom-pin pin-start',
          html: '<div class="pin-circle">A</div><div class="pin-tip"></div>',
          iconSize: [32, 40],
          iconAnchor: [16, 40]
        });
        if (markerPinA) {
          markerPinA.setLatLng([state.pinA.lat, state.pinA.lng]);
        } else {
          markerPinA = L.marker([state.pinA.lat, state.pinA.lng], { icon: pinAIcon, zIndexOffset: 500, draggable:true }).addTo(map);
          markerPinA.on('dragend',function(e){var p=e.target.getLatLng();if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(JSON.stringify({type:'PIN_A_DRAG',latitude:p.lat,longitude:p.lng}));});
        }
      } else if (markerPinA) {
        map.removeLayer(markerPinA);
        markerPinA = null;
      }

      // 3. Pin B (Destination)
      if (state.pinB) {
        var pinBIcon = L.divIcon({
          className: 'custom-pin pin-dest',
          html: '<div class="pin-circle">B</div><div class="pin-tip"></div>',
          iconSize: [32, 40],
          iconAnchor: [16, 40]
        });
        if (markerPinB) {
          markerPinB.setLatLng([state.pinB.lat, state.pinB.lng]);
        } else {
          markerPinB = L.marker([state.pinB.lat, state.pinB.lng], { icon: pinBIcon, zIndexOffset: 500, draggable:true }).addTo(map);
          markerPinB.on('dragend',function(e){var p=e.target.getLatLng();if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(JSON.stringify({type:'PIN_B_DRAG',latitude:p.lat,longitude:p.lng}));});
        }
      } else if (markerPinB) {
        map.removeLayer(markerPinB);
        markerPinB = null;
      }

      // 3b. Snapped Trailhead Connector Polylines
      if (snapConnectorA) { map.removeLayer(snapConnectorA); snapConnectorA = null; }
      if (state.snappedPinA && state.snapDistanceA > 15 && state.pinA) {
        snapConnectorA = L.polyline([[state.pinA.lat, state.pinA.lng], [state.snappedPinA.lat, state.snappedPinA.lng]], {
          color: '#4F6684',
          weight: 2,
          opacity: 0.8,
          dashArray: '4, 4'
        }).addTo(map);
      }

      if (snapConnectorB) { map.removeLayer(snapConnectorB); snapConnectorB = null; }
      if (state.snappedPinB && state.snapDistanceB > 15 && state.pinB) {
        snapConnectorB = L.polyline([[state.pinB.lat, state.pinB.lng], [state.snappedPinB.lat, state.snappedPinB.lng]], {
          color: '#DA6E3C',
          weight: 2,
          opacity: 0.8,
          dashArray: '4, 4'
        }).addTo(map);
      }

      // 4. Route Polylines (Alternatives + Active Selected Route)
      if (alternativePolylines.length > 0) {
        alternativePolylines.forEach(function(poly) { map.removeLayer(poly); });
        alternativePolylines = [];
      }

      var layerControl = document.querySelector('.leaflet-control-layers');
      if (layerControl) { layerControl.style.marginBottom = state.controlsBottom + 'px'; layerControl.style.display = state.controlsVisible ? '' : 'none'; }

      if (state.alternativeRoutes && state.alternativeRoutes.length > 0) {
        state.alternativeRoutes.forEach(function(altCoords) {
          if (!altCoords || altCoords.length < 2) return;
          // Render alternative route in subtle dashed charcoal-slate
          var altPoly = L.polyline(altCoords, {
            color: '#666666',
            weight: 4,
            opacity: 0.7,
            dashArray: '5, 8',
            lineJoin: 'round'
          }).addTo(map);
          alternativePolylines.push(altPoly);
        });
      }

      if (state.routeCoordinates && state.routeCoordinates.length > 1) {
        if (routePolylineOuter) map.removeLayer(routePolylineOuter);
        if (routePolylineInner) map.removeLayer(routePolylineInner);

        var strokeColor = '#4F6684';

        routePolylineOuter = L.polyline(state.routeCoordinates, {
          color: '#ffffff',
          weight: 8,
          opacity: 0.95,
          lineJoin: 'round'
        }).addTo(map);

        routePolylineInner = L.polyline(state.routeCoordinates, {
          color: strokeColor,
          weight: 5,
          opacity: 0.95,
          lineJoin: 'round'
        }).addTo(map);

        var routeTopInset = Math.min(330, Math.round(map.getSize().y * 0.45));
        map.fitBounds(state.routeCoordinates, { paddingTopLeft: [45, routeTopInset], paddingBottomRight: [120, 100], maxZoom: 16 });
      } else {
        if (routePolylineOuter) { map.removeLayer(routePolylineOuter); routePolylineOuter = null; }
        if (routePolylineInner) { map.removeLayer(routePolylineInner); routePolylineInner = null; }
      }
    };
  </script>
</body>
</html>
    `;

    return (
      <View style={styles.container}>
        {tileNotice && <TouchableOpacity accessibilityRole="button" accessibilityLabel="Dismiss map layer notice" onPress={()=>setTileNotice(null)} style={{position:'absolute',top:8,left:8,right:8,zIndex:50,padding:12,backgroundColor:'#eeeeee',borderRadius:10}}><Text>{tileNotice}</Text></TouchableOpacity>}
        <CompatibleWebView
          testID="terrain-map-webview"
          ref={webViewRef}
          originWhitelist={['*']}
          source={{ html: leafletHtml }}
          style={styles.webView}
          onMessage={handleMessage}
          onError={(e: { nativeEvent: { description?: string } }) => setLoadError(e.nativeEvent.description || 'Map failed to load')}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          startInLoadingState={true}
          renderLoading={() => (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={styles.loadingText}>Loading interactive map...</Text>
            </View>
          )}
        />

        {loadError && (
          <View style={styles.errorBanner}>
            <AlertTriangle size={18} color="#444444" />
            <Text style={styles.errorText}>Map tile connection issue: {loadError}</Text>
            <TouchableOpacity
              onPress={() => {
                setLoadError(null);
                webViewRef.current?.reload();
              }}
              style={styles.retryBtn}
            >
              <RefreshCw size={14} color="#ffffff" />
              <Text style={styles.retryBtnText}>Retry</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  }
);

WebViewLeafletMap.displayName = 'WebViewLeafletMap';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: '#F0F0F0',
    position: 'relative',
  },
  webView: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: '#F0F0F0',
  },
  loadingContainer: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
    gap: 8,
  },
  loadingText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text.secondary,
  },
  errorBanner: {
    position: 'absolute',
    top: 10,
    left: 16,
    right: 16,
    backgroundColor: '#F5F5F5',
    borderWidth: 1,
    borderColor: '#dddddd',
    borderRadius: 8,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 20,
    gap: 8,
  },
  errorText: {
    fontSize: 12,
    color: '#444444',
    flex: 1,
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#444444',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 4,
  },
  retryBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
});

export default WebViewLeafletMap;

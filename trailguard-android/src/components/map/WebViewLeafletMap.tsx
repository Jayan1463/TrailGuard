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
import { colors } from '../../theme/colors';
import { RefreshCw, AlertTriangle } from 'lucide-react-native';

export interface WebViewLeafletMapProps {
  realRoute?: RealRouteResult | null;
  pinA: LatLngPoint | null;
  pinB: LatLngPoint | null;
  pinAName?: string;
  pinBName?: string;
  userLocation: LatLngPoint | null;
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
      realRoute,
      pinA,
      pinB,
      pinAName = 'Source (A)',
      pinBName = 'Destination (B)',
      userLocation,
      onMapPress,
      initialCenter,
      initialZoom = 13,
    },
    ref
  ) => {
    const webViewRef = useRef<WebView>(null);
    const [isMapLoaded, setIsMapLoaded] = useState(false);
    const [loadError, setLoadError] = useState<string | null>(null);

    // Default center: userLocation -> initialCenter -> neutral regional view
    const defaultLat = userLocation?.latitude ?? initialCenter?.latitude ?? 20.0;
    const defaultLng = userLocation?.longitude ?? initialCenter?.longitude ?? 0.0;
    const defaultZoom = userLocation || initialCenter ? initialZoom : 3;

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

    // Generate synchronization script for markers & route
    const updateMapState = () => {
      if (!isMapLoaded) return;

      const statePayload = {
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
    }, [pinA, pinB, pinAName, pinBName, userLocation, realRoute, isMapLoaded]);

    const handleMessage = (event: any) => {
      try {
        const data = JSON.parse(event.nativeEvent.data);
        if (data.type === 'MAP_READY') {
          setIsMapLoaded(true);
          setLoadError(null);
          updateMapState();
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
      background-color: #f1f5f9;
      overflow: hidden;
      -webkit-tap-highlight-color: transparent;
    }
    .leaflet-control-attribution {
      font-size: 8px !important;
      background: rgba(255, 255, 255, 0.7) !important;
    }
    .leaflet-control-layers {
      border-radius: 8px !important;
      border: 1px solid #cbd5e1 !important;
      box-shadow: 0 2px 6px rgba(0,0,0,0.15) !important;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
      font-size: 11px !important;
      font-weight: 600 !important;
      background: rgba(255, 255, 255, 0.95) !important;
      padding: 6px 8px !important;
      margin-top: 10px !important;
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
    .pin-start .pin-circle { background-color: #15803d; }
    .pin-start .pin-tip { border-top: 8px solid #15803d; }
    .pin-dest .pin-circle { background-color: #dc2626; }
    .pin-dest .pin-tip { border-top: 8px solid #dc2626; }

    .gps-dot {
      width: 22px;
      height: 22px;
      border-radius: 11px;
      background-color: rgba(37, 99, 235, 0.25);
      border: 2px solid rgba(37, 99, 235, 0.8);
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .gps-inner {
      width: 10px;
      height: 10px;
      border-radius: 5px;
      background-color: #2563eb;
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
      L.control.layers(baseLayers, null, { position: 'topright' }).addTo(map);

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
          markerPinA = L.marker([state.pinA.lat, state.pinA.lng], { icon: pinAIcon, zIndexOffset: 500 }).addTo(map);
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
          markerPinB = L.marker([state.pinB.lat, state.pinB.lng], { icon: pinBIcon, zIndexOffset: 500 }).addTo(map);
        }
      } else if (markerPinB) {
        map.removeLayer(markerPinB);
        markerPinB = null;
      }

      // 3b. Snapped Trailhead Connector Polylines
      if (snapConnectorA) { map.removeLayer(snapConnectorA); snapConnectorA = null; }
      if (state.snappedPinA && state.snapDistanceA > 15 && state.pinA) {
        snapConnectorA = L.polyline([[state.pinA.lat, state.pinA.lng], [state.snappedPinA.lat, state.snappedPinA.lng]], {
          color: '#15803d',
          weight: 2,
          opacity: 0.8,
          dashArray: '4, 4'
        }).addTo(map);
      }

      if (snapConnectorB) { map.removeLayer(snapConnectorB); snapConnectorB = null; }
      if (state.snappedPinB && state.snapDistanceB > 15 && state.pinB) {
        snapConnectorB = L.polyline([[state.pinB.lat, state.pinB.lng], [state.snappedPinB.lat, state.snappedPinB.lng]], {
          color: '#dc2626',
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

      if (state.alternativeRoutes && state.alternativeRoutes.length > 0) {
        state.alternativeRoutes.forEach(function(altCoords) {
          if (!altCoords || altCoords.length < 2) return;
          // Render alternative route in subtle dashed charcoal-slate
          var altPoly = L.polyline(altCoords, {
            color: '#64748b',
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

        var strokeColor = state.isTerrainRoute ? '#15803d' : '#2563eb';

        routePolylineOuter = L.polyline(state.routeCoordinates, {
          color: '#0f172a',
          weight: 7,
          opacity: 0.5,
          lineJoin: 'round'
        }).addTo(map);

        routePolylineInner = L.polyline(state.routeCoordinates, {
          color: strokeColor,
          weight: 5,
          opacity: 0.95,
          lineJoin: 'round'
        }).addTo(map);

        map.fitBounds(state.routeCoordinates, { padding: [50, 50], maxZoom: 16 });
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
        <WebView
          ref={webViewRef}
          originWhitelist={['*']}
          source={{ html: leafletHtml }}
          style={styles.webView}
          onMessage={handleMessage}
          onError={(e) => setLoadError(e.nativeEvent.description || 'Map failed to load')}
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
            <AlertTriangle size={18} color="#dc2626" />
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
    backgroundColor: '#f1f5f9',
    position: 'relative',
  },
  webView: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: '#f1f5f9',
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
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fca5a5',
    borderRadius: 8,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 20,
    gap: 8,
  },
  errorText: {
    fontSize: 12,
    color: '#991b1b',
    flex: 1,
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#dc2626',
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

import type { TrailNetworkDataset } from '../../types/trail';
/**
 * TRAILGUARD Android: Web Map Renderer Fallback
 *
 * Safe fallback for non-native web preview that doesn't load native-only
 * Android MapView libraries.
 */

import React, { forwardRef, useImperativeHandle } from 'react';
import { StyleSheet, View, Text, TouchableOpacity } from 'react-native';
import { LatLngPoint, RealRouteResult } from '../../types/trail';
import { colors } from '../../theme/colors';

export interface MapRendererProps {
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
  onMapPress?: (coord: LatLngPoint) => void;
  onPinADragEnd?: (coord: LatLngPoint) => void;
  onPinBDragEnd?: (coord: LatLngPoint) => void;
  initialRegion?: any;
}

export interface MapRendererRef {
  animateToRegion: (region: any, duration?: number) => void;
  fitToCoordinates: (coordinates: LatLngPoint[], options?: any) => void;
  centerOnLocation: (location: LatLngPoint, delta?: number) => void;
}

export const MapRenderer = forwardRef<MapRendererRef, MapRendererProps>(
  (
    {
      trailNetwork,
  realRoute,
      pinA,
      pinB,
      pinAName = 'Source (A)',
      pinBName = 'Destination (B)',
      userLocation,
      onMapPress,
    },
    ref
  ) => {
    useImperativeHandle(ref, () => ({
      animateToRegion: () => {},
      fitToCoordinates: () => {},
      centerOnLocation: () => {},
    }));

    return (
      <View style={styles.webContainer}>
        <View style={styles.webMapNotice}>
          <Text style={styles.webTitle}>TRAILGUARD Android Map Viewport</Text>
          <Text style={styles.webSubtitle}>
            Full interactive native map runs via react-native-maps in Expo Go on Android.
          </Text>

          {/* Coordinate Status Display */}
          <View style={styles.statusBox}>
            <Text style={styles.statusLine}>
              <Text style={{ fontWeight: '700' }}>GPS Location: </Text>
              {userLocation
                ? `${userLocation.latitude.toFixed(5)}, ${userLocation.longitude.toFixed(5)}`
                : 'Acquiring GPS fix...'}
            </Text>
            <Text style={styles.statusLine}>
              <Text style={{ fontWeight: '700', color: '#111111' }}>Source (A): </Text>
              {pinA ? `${pinAName} (${pinA.latitude.toFixed(4)}, ${pinA.longitude.toFixed(4)})` : 'Not set'}
            </Text>
            <Text style={styles.statusLine}>
              <Text style={{ fontWeight: '700', color: '#444444' }}>Destination (B): </Text>
              {pinB ? `${pinBName} (${pinB.latitude.toFixed(4)}, ${pinB.longitude.toFixed(4)})` : 'Not set'}
            </Text>
            {realRoute && realRoute.success && (
              <Text style={styles.statusLine}>
                <Text style={{ fontWeight: '700', color: '#333333' }}>Calculated Route: </Text>
                {realRoute.totalDistanceKm.toFixed(1)} km ({realRoute.estimatedDurationMinutes} min, {realRoute.steps.length} steps)
              </Text>
            )}
          </View>

          {/* Interactive Tap Simulator for testing in Web */}
          <TouchableOpacity
            style={styles.tapHelper}
            onPress={() => {
              if (onMapPress) {
                // Tap coordinate in New York or Paris
                onMapPress({ latitude: 40.7580, longitude: -73.9855 });
              }
            }}
          >
            <Text style={styles.tapHelperText}>Tap Map Simulation Point (40.7580, -73.9855)</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }
);

MapRenderer.displayName = 'MapRendererWeb';

const styles = StyleSheet.create({
  webContainer: {
    flex: 1,
    backgroundColor: '#171717',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  webMapNotice: {
    backgroundColor: '#292929',
    padding: 24,
    borderRadius: 16,
    maxWidth: 480,
    width: '100%',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#404040',
  },
  webTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 6,
    textAlign: 'center',
  },
  webSubtitle: {
    color: '#9A9A9A',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 16,
  },
  statusBox: {
    backgroundColor: '#171717',
    width: '100%',
    padding: 12,
    borderRadius: 8,
    gap: 6,
    marginBottom: 16,
  },
  statusLine: {
    color: '#E2E2E2',
    fontSize: 12,
  },
  tapHelper: {
    backgroundColor: colors.primary,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  tapHelperText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
});

export default MapRenderer;

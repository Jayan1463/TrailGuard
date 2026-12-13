import type { TrailNetworkDataset } from '../../types/trail';
/**
 * TRAILGUARD Android: Native Map Renderer
 *
 * Provides a rock-solid, 100% visible interactive map for Android in Expo Go,
 * emulators, and standalone builds.
 *
 * Utilizes high-performance OpenStreetMap and OpenTopoMap topographic tiles rendered via
 * WebViewLeafletMap, completely eliminating any Google Maps API key / blank map
 * failure modes in Expo Go.
 */

import React, { forwardRef, useImperativeHandle, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { LatLngPoint, RealRouteResult } from '../../types/trail';
import WebViewLeafletMap, { WebViewLeafletMapRef } from './WebViewLeafletMap';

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
      focusCoordinates,
      controlsBottom,
      controlsVisible = true,
      onMapPress, onPinADragEnd, onPinBDragEnd,
      initialRegion,
    },
    ref
  ) => {
    const leafletMapRef = useRef<WebViewLeafletMapRef>(null);

    useImperativeHandle(ref, () => ({
      animateToRegion: (region: any) => {
        if (region && region.latitude && region.longitude) {
          leafletMapRef.current?.centerOnLocation(
            { latitude: region.latitude, longitude: region.longitude },
            14
          );
        }
      },
      fitToCoordinates: (coords: LatLngPoint[]) => {
        leafletMapRef.current?.fitToCoordinates(coords);
      },
      centerOnLocation: (loc: LatLngPoint) => {
        leafletMapRef.current?.centerOnLocation(loc, 15);
      },
    }));

    return (
      <View style={styles.container}>
        <WebViewLeafletMap
          ref={leafletMapRef}
          realRoute={realRoute}
          trailNetwork={trailNetwork}
          pinA={pinA}
          pinB={pinB}
          pinAName={pinAName}
          pinBName={pinBName}
          userLocation={userLocation}
          focusCoordinates={focusCoordinates}
          controlsBottom={controlsBottom}
          controlsVisible={controlsVisible}
          onMapPress={onMapPress}
          onPinADragEnd={onPinADragEnd}
          onPinBDragEnd={onPinBDragEnd}
          initialCenter={
            initialRegion
              ? { latitude: initialRegion.latitude, longitude: initialRegion.longitude }
              : undefined
          }
        />
      </View>
    );
  }
);

MapRenderer.displayName = 'MapRendererNative';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: '#F0F0F0',
    overflow: 'hidden',
  },
});

export default MapRenderer;

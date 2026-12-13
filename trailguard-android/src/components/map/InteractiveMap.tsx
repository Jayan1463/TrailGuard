import type { TrailNetworkDataset } from '../../types/trail';
/**
 * TRAILGUARD Android: Interactive Map Container
 *
 * Coordinates map gestures, selection modes (Choose Source / Choose Destination),
 * pins, live GPS tracking, and route rendering.
 */

import React, { useEffect, useRef } from 'react';
import { StyleSheet, View, Text } from 'react-native';
import MapRenderer, { MapRendererRef } from './MapRenderer';
import MapControls from './MapControls';
import { RealRouteResult, LatLngPoint } from '../../types/trail';
import { colors } from '../../theme/colors';

interface InteractiveMapProps {
  trailNetwork?: TrailNetworkDataset;
  realRoute: RealRouteResult | null;
  pinA: LatLngPoint | null;
  pinB: LatLngPoint | null;
  pinAName?: string;
  pinBName?: string;
  userLocation: LatLngPoint | null;
  focusedPlace?: LatLngPoint | null;
  focusCoordinates?: LatLngPoint[];
  activeSelectionMode: 'pinA' | 'pinB' | null;
  onMapCoordinateSelected: (coord: LatLngPoint) => void;
  onPinADragEnd?: (coord: LatLngPoint) => void;
  onPinBDragEnd?: (coord: LatLngPoint) => void;
  onRecenterGPS: () => void;
  onClearSelection?: () => void;
  onOpenDEM?: () => void;
  isLocating?: boolean;
  showControls?: boolean;
  controlsBottom?: number;
}

export const InteractiveMap: React.FC<InteractiveMapProps> = ({
  trailNetwork,
  realRoute,
  pinA,
  pinB,
  pinAName,
  pinBName,
  userLocation,
  focusedPlace,
  focusCoordinates,
  activeSelectionMode,
  onMapCoordinateSelected,
  onPinADragEnd,
  onPinBDragEnd,
  onRecenterGPS,
  onClearSelection,
  onOpenDEM,
  isLocating = false,
  showControls = true,
  controlsBottom = 16,
}) => {
  const mapRef = useRef<MapRendererRef>(null);

  useEffect(() => {
    if (focusedPlace) mapRef.current?.centerOnLocation(focusedPlace);
  }, [focusedPlace]);

  const handleFitRoute = () => {
    if (realRoute && realRoute.routeCoordinates.length > 0) {
      const coords: LatLngPoint[] = realRoute.routeCoordinates.map(([lat, lng]) => ({
        latitude: lat,
        longitude: lng,
      }));
      mapRef.current?.fitToCoordinates(coords);
    }
  };

  const handleRecenter = () => {
    if (userLocation) {
      mapRef.current?.centerOnLocation(userLocation, 0.02);
    }
    onRecenterGPS();
  };

  return (
    <View style={styles.container}>
      <MapRenderer
        ref={mapRef}
        realRoute={realRoute}
        trailNetwork={trailNetwork}
        pinA={pinA}
        pinB={pinB}
        pinAName={pinAName}
        pinBName={pinBName}
        userLocation={userLocation}
        focusCoordinates={focusCoordinates}
        controlsBottom={controlsBottom}
        controlsVisible={showControls}
        onMapPress={onMapCoordinateSelected}
        onPinADragEnd={onPinADragEnd}
        onPinBDragEnd={onPinBDragEnd}
      />

      {/* Mode Indicator Banner when user is actively tapping map to place a pin */}
      {activeSelectionMode && showControls && (
        <View style={[styles.selectionBanner, { top: undefined, bottom: controlsBottom + 112 }]}>
          <View
            style={[
              styles.selectionBadge,
              {
                backgroundColor:
                  activeSelectionMode === 'pinA' ? colors.pin.start : colors.pin.destination,
              },
            ]}
          >
            <Text style={styles.selectionBadgeText}>
              {activeSelectionMode === 'pinA' ? 'Source (A)' : 'Destination (B)'}
            </Text>
          </View>
          <Text style={styles.selectionText}>
            Tap anywhere on the map to set{' '}
            {activeSelectionMode === 'pinA' ? 'start origin' : 'destination point'}
          </Text>
        </View>
      )}

      {/* Floating Map Controls (Hidden during navigation when HUD has its own controls) */}
      {showControls && (
        <MapControls
          onRecenterGPS={handleRecenter}
          onFitRoute={handleFitRoute}
          onClear={onClearSelection}
          onOpenDEM={onOpenDEM}
          hasActiveRoute={!!realRoute && realRoute.success}
          hasPins={!!pinA || !!pinB}
          isLocating={isLocating}
          bottom={controlsBottom}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    height: '100%',
    position: 'relative',
    backgroundColor: '#F4F5F7',
  },
  selectionBanner: {
    position: 'absolute',
    top: 8,
    left: 10,
    right: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DADCE0',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 5,
  },
  selectionBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
    marginRight: 8,
  },
  selectionBadgeText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
  selectionText: {
    color: '#263240',
    fontSize: 11,
    fontWeight: '600',
    flex: 1,
  },
});

export default InteractiveMap;

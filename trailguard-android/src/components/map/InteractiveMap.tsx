import type { TrailNetworkDataset } from '../../types/trail';
/**
 * TRAILGUARD Android: Interactive Map Container
 *
 * Coordinates map gestures, selection modes (Choose Source / Choose Destination),
 * pins, live GPS tracking, and route rendering.
 */

import React, { useRef } from 'react';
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
  activeSelectionMode: 'pinA' | 'pinB' | null;
  onMapCoordinateSelected: (coord: LatLngPoint) => void;
  onPinADragEnd?: (coord: LatLngPoint) => void;
  onPinBDragEnd?: (coord: LatLngPoint) => void;
  onRecenterGPS: () => void;
  onClearSelection?: () => void;
  onOpenDEM?: () => void;
  isLocating?: boolean;
  statusFeedback?: string | null;
  showControls?: boolean;
}

export const InteractiveMap: React.FC<InteractiveMapProps> = ({
  trailNetwork,
  realRoute,
  pinA,
  pinB,
  pinAName,
  pinBName,
  userLocation,
  activeSelectionMode,
  onMapCoordinateSelected,
  onPinADragEnd,
  onPinBDragEnd,
  onRecenterGPS,
  onClearSelection,
  onOpenDEM,
  isLocating = false,
  statusFeedback,
  showControls = true,
}) => {
  const mapRef = useRef<MapRendererRef>(null);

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
        onMapPress={onMapCoordinateSelected}
        onPinADragEnd={onPinADragEnd}
        onPinBDragEnd={onPinBDragEnd}
      />

      {/* Mode Indicator Banner when user is actively tapping map to place a pin */}
      {activeSelectionMode && (
        <View style={styles.selectionBanner}>
          <View
            style={[
              styles.selectionBadge,
              {
                backgroundColor:
                  activeSelectionMode === 'pinA' ? '#15803d' : '#dc2626',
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

      {/* Feedback Toast */}
      {statusFeedback && (
        <View style={styles.feedbackContainer}>
          <Text style={styles.feedbackText} numberOfLines={2}>
            {statusFeedback}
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
    backgroundColor: '#f1f5f9',
  },
  selectionBanner: {
    position: 'absolute',
    top: 8,
    left: 10,
    right: 10,
    backgroundColor: 'rgba(15, 23, 42, 0.94)',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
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
    fontWeight: '800',
  },
  selectionText: {
    color: '#f8fafc',
    fontSize: 11,
    fontWeight: '600',
    flex: 1,
  },
  feedbackContainer: {
    position: 'absolute',
    bottom: 65,
    left: 12,
    right: 60,
    backgroundColor: 'rgba(15, 23, 42, 0.94)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#10b981',
    zIndex: 22,
    elevation: 4,
  },
  feedbackText: {
    color: '#f8fafc',
    fontSize: 11,
    fontWeight: '600',
  },
});

export default InteractiveMap;

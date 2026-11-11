import React from 'react';
import { StyleSheet, View, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Locate, Route as RouteIcon, Trash2, Mountain } from 'lucide-react-native';
import { colors } from '../../theme/colors';

interface MapControlsProps {
  onRecenterGPS: () => void;
  onFitRoute?: () => void;
  onClear?: () => void;
  onOpenDEM?: () => void;
  hasActiveRoute: boolean;
  hasPins?: boolean;
  isLocating?: boolean;
}

export const MapControls: React.FC<MapControlsProps> = ({
  onRecenterGPS,
  onFitRoute,
  onClear,
  onOpenDEM,
  hasActiveRoute,
  hasPins,
  isLocating = false,
}) => {
  return (
    <View style={styles.floatingControls}>
      {onOpenDEM && (
        <TouchableOpacity
          style={[styles.button, styles.demButton]}
          testID="open-terrain-tools"
          onPress={onOpenDEM}
          activeOpacity={0.8}
          accessibilityLabel="Open DEM Terrain Analysis & Study Area"
        >
          <Mountain size={18} color="#15803d" />
        </TouchableOpacity>
      )}
      {hasActiveRoute && onFitRoute && (
        <TouchableOpacity
          style={[styles.button, styles.routeButton]}
          onPress={onFitRoute}
          activeOpacity={0.8}
          accessibilityLabel="Fit map to full route"
        >
          <RouteIcon size={18} color="#ffffff" />
        </TouchableOpacity>
      )}

      {hasPins && onClear && (
        <TouchableOpacity
          style={styles.button}
          onPress={onClear}
          activeOpacity={0.8}
          accessibilityLabel="Clear selected locations"
        >
          <Trash2 size={16} color="#dc2626" />
        </TouchableOpacity>
      )}

      <TouchableOpacity
        style={[styles.button, isLocating && styles.locatingButton]}
        onPress={onRecenterGPS}
        activeOpacity={0.8}
        accessibilityLabel="Recenter map on device GPS position"
      >
        {isLocating ? (
          <ActivityIndicator size="small" color={colors.primary} />
        ) : (
          <Locate size={18} color={colors.primary} />
        )}
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  floatingControls: {
    position: 'absolute',
    right: 12,
    bottom: 16,
    flexDirection: 'column',
    gap: 8,
    zIndex: 25,
  },
  button: {
    width: 48,
    height: 48,
    borderRadius: 20,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  routeButton: {
    backgroundColor: colors.primary,
    borderColor: colors.primaryDark,
  },
  demButton: {
    backgroundColor: '#f0fdf4',
    borderColor: '#bbf7d0',
  },
  locatingButton: {
    borderColor: colors.primary,
    backgroundColor: '#f0fdf4',
  },
});

export default MapControls;

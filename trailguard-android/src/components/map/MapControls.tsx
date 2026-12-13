import React from 'react';
import { StyleSheet, View, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Locate, Route as RouteIcon, Trash2, Mountain } from 'lucide-react-native';
import { colors } from '../../theme/colors';
import { useExpeditionTheme } from '../../theme/ExpeditionTheme';

interface MapControlsProps {
  onRecenterGPS: () => void;
  onFitRoute?: () => void;
  onClear?: () => void;
  onOpenDEM?: () => void;
  hasActiveRoute: boolean;
  hasPins?: boolean;
  isLocating?: boolean;
  bottom?: number;
}

export const MapControls: React.FC<MapControlsProps> = ({
  onRecenterGPS,
  onFitRoute,
  onClear,
  onOpenDEM,
  hasActiveRoute,
  hasPins,
  isLocating = false,
  bottom = 16,
}) => {
  const { palette: p } = useExpeditionTheme();
  return (
    <View style={[styles.floatingControls, { bottom }]}>
      {onOpenDEM && (
        <TouchableOpacity accessibilityRole="button"
          style={[styles.button, styles.demButton, { backgroundColor: p.surface, borderColor: p.border }]}
          testID="open-terrain-tools"
          onPress={onOpenDEM}
          activeOpacity={0.8}
          accessibilityLabel="Open DEM Terrain Analysis & Study Area"
        >
          <Mountain size={18} color={p.accent} />
        </TouchableOpacity>
      )}
      {hasActiveRoute && onFitRoute && (
        <TouchableOpacity accessibilityRole="button"
          style={[styles.button, styles.routeButton, { backgroundColor: p.accent, borderColor: p.accent }]}
          onPress={onFitRoute}
          activeOpacity={0.8}
          accessibilityLabel="Fit map to full route"
        >
          <RouteIcon size={18} color={p.onAccent} />
        </TouchableOpacity>
      )}

      {hasPins && onClear && (
        <TouchableOpacity accessibilityRole="button"
          style={[styles.button, { backgroundColor: p.surface, borderColor: p.border }]}
          onPress={onClear}
          activeOpacity={0.8}
          accessibilityLabel="Clear selected locations"
        >
          <Trash2 size={16} color={p.text} />
        </TouchableOpacity>
      )}

      <TouchableOpacity accessibilityRole="button"
        style={[styles.button, isLocating && styles.locatingButton, { backgroundColor: p.surface, borderColor: p.border }]}
        onPress={onRecenterGPS}
        activeOpacity={0.8}
        accessibilityLabel="Recenter map on device GPS position"
      >
        {isLocating ? (
          <ActivityIndicator size="small" color={p.accent} />
        ) : (
          <Locate size={18} color={p.accent} />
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
    flexDirection: 'row',
    flexWrap: 'wrap',
    width: 104,
    justifyContent: 'flex-end',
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
    borderColor: '#E2E2E2',
  },
  routeButton: {
    backgroundColor: colors.primary,
    borderColor: colors.primaryDark,
  },
  demButton: {
    backgroundColor: '#F4F4F4',
    borderColor: '#D8D8D8',
  },
  locatingButton: {
    borderColor: colors.primary,
    backgroundColor: '#F4F4F4',
  },
});

export default MapControls;

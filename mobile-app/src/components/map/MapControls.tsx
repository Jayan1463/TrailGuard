import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Navigation, Maximize2, Route, ZoomIn, ZoomOut } from 'lucide-react-native';
import { colors } from '../../theme/colors';

interface MapControlsProps {
  onRecenterUser: () => void;
  onFitReserve: () => void;
  onFitRoute?: () => void;
  hasRoute: boolean;
  hasUserLocation: boolean;
}

export const MapControls: React.FC<MapControlsProps> = ({
  onRecenterUser,
  onFitReserve,
  onFitRoute,
  hasRoute,
  hasUserLocation,
}) => {
  return (
    <View style={styles.container}>
      {hasRoute && onFitRoute && (
        <TouchableOpacity
          style={[styles.btn, styles.routeBtn]}
          onPress={onFitRoute}
          accessibilityLabel="Fit calculated route"
          accessibilityRole="button"
        >
          <Route size={18} color={colors.white} />
        </TouchableOpacity>
      )}

      {hasUserLocation && (
        <TouchableOpacity
          style={styles.btn}
          onPress={onRecenterUser}
          accessibilityLabel="Recenter on current GPS location"
          accessibilityRole="button"
        >
          <Navigation size={18} color={colors.infoBlue} />
        </TouchableOpacity>
      )}

      <TouchableOpacity
        style={styles.btn}
        onPress={onFitReserve}
        accessibilityLabel="Show entire reserve trail network"
        accessibilityRole="button"
      >
        <Maximize2 size={18} color={colors.navy700} />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    right: 14,
    bottom: 200,
    zIndex: 30,
    gap: 8,
  },
  btn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 4,
  },
  routeBtn: {
    backgroundColor: colors.forest800,
    borderColor: colors.forest900,
  },
});

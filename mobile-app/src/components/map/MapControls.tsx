import React, { useMemo } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { LocateFixed, Maximize2, Route } from 'lucide-react-native';
import { radii, shadows, ThemeColors } from '../../theme/colors';
import { useTheme } from '../../theme/ThemeContext';

interface Props {
  onRecenterUser: () => void;
  onFitReserve: () => void;
  onFitRoute?: () => void;
  hasRoute: boolean;
  hasUserLocation: boolean;
}

export const MapControls: React.FC<Props> = ({ onRecenterUser, onFitReserve, onFitRoute, hasRoute, hasUserLocation }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  return (
    <View style={styles.container}>
      {hasRoute && onFitRoute && (
        <TouchableOpacity style={[styles.button, styles.primaryButton]} onPress={onFitRoute} accessibilityRole="button" accessibilityLabel="Fit calculated route">
          <Route size={19} color="#ffffff" />
        </TouchableOpacity>
      )}
      {hasUserLocation && (
        <TouchableOpacity style={styles.button} onPress={onRecenterUser} accessibilityRole="button" accessibilityLabel="Recenter on current GPS location">
          <LocateFixed size={19} color={colors.infoBlue} />
        </TouchableOpacity>
      )}
      <TouchableOpacity style={styles.button} onPress={onFitReserve} accessibilityRole="button" accessibilityLabel="Show entire trail reserve">
        <Maximize2 size={19} color={colors.textPrimary} />
      </TouchableOpacity>
    </View>
  );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: { position: 'absolute', right: 12, top: 12, zIndex: 52, gap: 8 },
  button: {
    width: 46, height: 46, borderRadius: radii.lg, alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.mapControl, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border,
    shadowColor: colors.shadow, ...shadows.soft,
  },
  primaryButton: { backgroundColor: colors.forest700, borderColor: colors.forest700 },
});

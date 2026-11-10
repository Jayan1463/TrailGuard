import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Navigation, AlertTriangle, X } from 'lucide-react-native';
import { ThemeColors } from '../../theme/colors';
import { useTheme } from '../../theme/ThemeContext';

interface LocationPermissionBannerProps {
  onEnableLocation: () => void;
  onDismiss: () => void;
  isDenied?: boolean;
}

export const LocationPermissionBanner: React.FC<LocationPermissionBannerProps> = ({
  onEnableLocation,
  onDismiss,
  isDenied = false,
}) => {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  return (
    <View style={styles.container} accessibilityRole="alert">
      <View style={[styles.iconContainer, isDenied && styles.deniedIcon]}>
        {isDenied ? <AlertTriangle size={18} color={colors.warningAmber} /> : <Navigation size={18} color={colors.forest700} />}
      </View>
      <View style={styles.textContainer}>
        <Text style={styles.title}>{isDenied ? 'Location access is off' : 'Use your current location'}</Text>
        <Text style={styles.description} numberOfLines={2}>
          {isDenied
            ? 'You can still tap the map or enter coordinates to plan a route.'
            : 'Enable GPS to centre the map and use your position as a route endpoint.'}
        </Text>
      </View>
      {!isDenied && (
        <Pressable style={({ pressed }) => [styles.enableButton, pressed && styles.pressed]} onPress={onEnableLocation} accessibilityRole="button">
          <Text style={styles.enableButtonText}>Enable</Text>
        </Pressable>
      )}
      <Pressable style={({ pressed }) => [styles.dismissButton, pressed && styles.pressed]} onPress={onDismiss} accessibilityRole="button" accessibilityLabel="Dismiss location message">
        <X size={17} color={colors.textSecondary} />
      </Pressable>
    </View>
  );
};

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  container: {
    backgroundColor: colors.elevatedBg, borderWidth: 1, borderColor: colors.border,
    borderRadius: 14, marginHorizontal: 12, marginTop: 8, padding: 10,
    flexDirection: 'row', alignItems: 'center', shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.12, shadowRadius: 12,
    elevation: 4, zIndex: 20,
  },
  iconContainer: { width: 34, height: 34, borderRadius: 10, backgroundColor: colors.forest50, alignItems: 'center', justifyContent: 'center', marginRight: 9 },
  deniedIcon: { backgroundColor: colors.warningAmberLight },
  textContainer: { flex: 1, marginRight: 8 },
  title: { fontSize: 12.5, fontWeight: '700', color: colors.textPrimary },
  description: { fontSize: 10.5, color: colors.textSecondary, lineHeight: 14, marginTop: 2 },
  enableButton: { backgroundColor: colors.forest700, paddingHorizontal: 11, paddingVertical: 7, borderRadius: 9 },
  enableButtonText: { color: '#ffffff', fontSize: 11, fontWeight: '700' },
  dismissButton: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.72 },
});

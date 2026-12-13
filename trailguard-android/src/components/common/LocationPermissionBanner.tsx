import { ui } from '../../theme/ui';
import type { ExpeditionPalette } from '../../theme/expedition';
import { useExpeditionTheme } from '../../theme/ExpeditionTheme';
import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity } from 'react-native';
import { MapPinOff, AlertCircle } from 'lucide-react-native';

interface LocationPermissionBannerProps {
  status: 'granted' | 'denied' | 'undetermined';
  onRequestPermission: () => void;
  onDismiss?: () => void;
}

export const LocationPermissionBanner: React.FC<LocationPermissionBannerProps> = ({
  status,
  onRequestPermission,
  onDismiss,
}) => {
 const { palette: designPalette } = useExpeditionTheme();
 const styles = React.useMemo(() => createStyles(designPalette), [designPalette]);

  if (status === 'granted') return null;

  return (
    <View style={styles.bannerContainer}>
      <View style={styles.iconContainer}>
        <MapPinOff size={18} color={designPalette.muted} />
      </View>
      <View style={styles.textContainer}>
        <Text style={styles.bannerTitle}>Location Access Optional</Text>
        <Text style={styles.bannerDescription}>
          Enable GPS to quickly set your starting point to your current position.
        </Text>
      </View>
      <View style={styles.actionRow}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={onRequestPermission}
          activeOpacity={0.8}
        >
          <Text style={styles.actionButtonText}>Enable</Text>
        </TouchableOpacity>
        {onDismiss && (
          <TouchableOpacity
            style={styles.dismissButton}
            onPress={onDismiss}
            activeOpacity={0.7}
          >
            <Text style={styles.dismissButtonText}>Dismiss</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const createStyles = (designPalette: ExpeditionPalette) => StyleSheet.create({
  bannerContainer: {
    backgroundColor: '#F6F6F6',
    borderBottomWidth: 1,
    borderBottomColor: designPalette.border,
    paddingHorizontal: 12,
    paddingVertical: 5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconContainer: {
    padding: 6,
    borderRadius: 20,
    backgroundColor: designPalette.raised,
  },
  textContainer: {
    flex: 1,
  },
  bannerTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: designPalette.text,
  },
  bannerDescription: {
    fontSize: ui.type.caption,
    color: designPalette.muted,
    marginTop: 1,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionButton: {
    backgroundColor: '#555555',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  actionButtonText: {
    color: designPalette.onAccent,
    fontSize: ui.type.caption,
    fontWeight: '700',
  },
  dismissButton: {
    paddingHorizontal: 6,
    paddingVertical: 5,
  },
  dismissButtonText: {
    color: designPalette.text,
    fontSize: ui.type.caption,
    fontWeight: '600',
  },
});

export default LocationPermissionBanner;

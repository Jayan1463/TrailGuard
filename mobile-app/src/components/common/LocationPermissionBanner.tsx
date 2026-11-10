import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Navigation, AlertCircle, X } from 'lucide-react-native';
import { colors } from '../../theme/colors';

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
  return (
    <View style={styles.container}>
      <View style={styles.iconContainer}>
        {isDenied ? (
          <AlertCircle size={18} color={colors.warningAmber} />
        ) : (
          <Navigation size={18} color={colors.infoBlue} />
        )}
      </View>

      <View style={styles.textContainer}>
        <Text style={styles.title}>
          {isDenied ? 'Location Permission Denied' : 'Enable Device GPS Location'}
        </Text>
        <Text style={styles.description}>
          {isDenied
            ? 'GPS is disabled. You can still tap anywhere on the map to set source and destination points manually.'
            : 'Allow location access to center the map on your physical position and use your location as a route endpoint.'}
        </Text>
      </View>

      <View style={styles.actionsContainer}>
        {!isDenied && (
          <TouchableOpacity
            style={styles.enableButton}
            onPress={onEnableLocation}
            accessibilityRole="button"
          >
            <Text style={styles.enableButtonText}>Enable</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={styles.dismissButton}
          onPress={onDismiss}
          accessibilityRole="button"
        >
          <X size={16} color={colors.navy600} />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    marginHorizontal: 12,
    marginVertical: 6,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 2,
    zIndex: 20,
  },
  iconContainer: {
    marginRight: 10,
    alignSelf: 'flex-start',
    marginTop: 2,
  },
  textContainer: {
    flex: 1,
    marginRight: 8,
  },
  title: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  description: {
    fontSize: 11,
    color: colors.textSecondary,
    lineHeight: 14,
    marginTop: 2,
  },
  actionsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  enableButton: {
    backgroundColor: colors.forest800,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  enableButtonText: {
    color: colors.white,
    fontSize: 11,
    fontWeight: '700',
  },
  dismissButton: {
    padding: 4,
  },
});

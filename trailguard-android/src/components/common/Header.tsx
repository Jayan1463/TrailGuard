/**
 * TRAILGUARD Android: App Header
 *
 * Compact Android header with application branding, live GPS status indicator,
 * and location coordinates display.
 */

import React from 'react';
import { StyleSheet, View, Text } from 'react-native';
import { ShieldCheck, MapPin, Radio } from 'lucide-react-native';
import { colors } from '../../theme/colors';
import { LatLngPoint } from '../../types/trail';

interface HeaderProps {
  title?: string;
  subtitle?: string;
  userLocation?: LatLngPoint | null;
  isLocating?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  title = 'TRAILGUARD',
  subtitle = 'Location, Route Planning & Navigation',
  userLocation,
  isLocating = false,
}) => {
  return (
    <View style={styles.headerContainer}>
      <View style={styles.titleRow}>
        <View style={styles.logoIcon}>
          <ShieldCheck size={18} color="#ffffff" />
        </View>

        <View style={styles.titleTextContainer}>
          <Text style={styles.titleText}>{title}</Text>
          <Text style={styles.subtitleText} numberOfLines={1}>
            {userLocation
              ? `${userLocation.latitude.toFixed(4)}, ${userLocation.longitude.toFixed(4)}`
              : subtitle}
          </Text>
        </View>

        {/* GPS Live Pill */}
        <View
          style={[
            styles.gpsPill,
            userLocation ? styles.gpsPillActive : styles.gpsPillSearching,
          ]}
        >
          <Radio
            size={10}
            color={userLocation ? '#15803d' : '#d97706'}
          />
          <Text
            style={[
              styles.gpsPillText,
              userLocation ? styles.gpsPillTextActive : styles.gpsPillTextSearching,
            ]}
          >
            {userLocation ? 'GPS LIVE' : isLocating ? 'ACQUIRING...' : 'NO FIX'}
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  headerContainer: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoIcon: {
    width: 28,
    height: 28,
    borderRadius: 6,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  titleTextContainer: {
    flex: 1,
  },
  titleText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: 0.3,
  },
  subtitleText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#64748b',
    marginTop: 0,
  },
  gpsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 10,
    gap: 3,
    borderWidth: 1,
  },
  gpsPillActive: {
    backgroundColor: '#f0fdf4',
    borderColor: '#bbf7d0',
  },
  gpsPillSearching: {
    backgroundColor: '#fffbeb',
    borderColor: '#fde68a',
  },
  gpsPillText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  gpsPillTextActive: {
    color: '#15803d',
  },
  gpsPillTextSearching: {
    color: '#b45309',
  },
});

export default Header;

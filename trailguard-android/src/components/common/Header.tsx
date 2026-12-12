/**
 * TRAILGUARD Android: App Header
 *
 * Compact app header with application branding.
 */

import React from 'react';
import { StyleSheet, View, Text } from 'react-native';
import { ShieldCheck } from 'lucide-react-native';
import { colors } from '../../theme/colors';
import { useExpeditionTheme } from '../../theme/ExpeditionTheme';

interface HeaderProps {
  title?: string;
  subtitle?: string;
}

export const Header: React.FC<HeaderProps> = ({
  title = 'TRAILGUARD',
  subtitle = 'Location, Route Planning & Navigation',
}) => {
  const { palette: p } = useExpeditionTheme();
  return (
    <View style={[styles.headerContainer, { backgroundColor: p.surface, borderBottomColor: p.border, elevation: 0 }]}>
      <View style={styles.titleRow}>
        <View style={[styles.logoIcon, { backgroundColor: p.raised }]}>
          <ShieldCheck size={18} color={p.accent} />
        </View>

        <View style={styles.titleTextContainer}>
          <Text style={[styles.titleText, { color: p.text }]}>{title}</Text>
          <Text style={[styles.subtitleText, { color: p.muted }]} numberOfLines={1}>
            {subtitle}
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
    borderBottomColor: '#E2E2E2',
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
    color: '#171717',
    letterSpacing: 0.3,
  },
  subtitleText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#6B6B6B',
    marginTop: 0,
  },
});

export default Header;

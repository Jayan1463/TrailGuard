import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Shield, MapPin, SlidersHorizontal, Info } from 'lucide-react-native';
import { colors } from '../../theme/colors';

interface HeaderProps {
  title?: string;
  subtitle?: string;
  showLogo?: boolean;
  onOpenCoordInput?: () => void;
  onOpenInfo?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  title = 'TRAILGUARD',
  subtitle = 'Shortest Suitable Trekking Path Planning',
  showLogo = true,
  onOpenCoordInput,
  onOpenInfo,
}) => {
  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <View style={styles.leftRow}>
          {showLogo && (
            <View style={styles.logoBadge}>
              <Shield size={20} color={colors.emerald400} />
            </View>
          )}
          <View>
            <View style={styles.titleRow}>
              <Text style={styles.title}>{title}</Text>
              <View style={styles.moduleBadge}>
                <Text style={styles.moduleBadgeText}>MOD 1</Text>
              </View>
            </View>
            <Text style={styles.subtitle} numberOfLines={1}>
              {subtitle}
            </Text>
          </View>
        </View>

        <View style={styles.actionRow}>
          {onOpenCoordInput && (
            <TouchableOpacity
              onPress={onOpenCoordInput}
              style={styles.iconButton}
              accessibilityLabel="Enter coordinates manually"
              accessibilityRole="button"
            >
              <SlidersHorizontal size={18} color={colors.white} />
            </TouchableOpacity>
          )}

          {onOpenInfo && (
            <TouchableOpacity
              onPress={onOpenInfo}
              style={styles.iconButton}
              accessibilityLabel="Dataset & topology information"
              accessibilityRole="button"
            >
              <Info size={18} color={colors.white} />
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.forest900,
    borderBottomWidth: 1,
    borderBottomColor: colors.forest800,
    paddingTop: 10,
    paddingBottom: 12,
    paddingHorizontal: 16,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  leftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  logoBadge: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(52, 211, 153, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  moduleBadge: {
    backgroundColor: colors.forest800,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
    marginLeft: 6,
    borderWidth: 1,
    borderColor: colors.forest700,
  },
  moduleBadgeText: {
    color: colors.emerald400,
    fontSize: 9,
    fontWeight: '700',
    fontFamily: 'monospace',
  },
  subtitle: {
    color: colors.navy200,
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconButton: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: colors.forest800,
    borderWidth: 1,
    borderColor: colors.forest700,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

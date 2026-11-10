import React, { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ArrowLeft, Info, Shield, SlidersHorizontal } from 'lucide-react-native';
import { radii, ThemeColors } from '../../theme/colors';
import { useTheme } from '../../theme/ThemeContext';

interface HeaderProps {
  title?: string;
  subtitle?: string;
  showLogo?: boolean;
  onBack?: () => void;
  onOpenCoordInput?: () => void;
  onOpenInfo?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  title = 'TrailGuard',
  subtitle = 'Shortest suitable trekking routes',
  showLogo = true,
  onBack,
  onOpenCoordInput,
  onOpenInfo,
}) => {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  return (
    <View style={styles.container}>
      <View style={styles.leading}>
        {onBack ? (
          <TouchableOpacity onPress={onBack} style={styles.iconButton} accessibilityRole="button" accessibilityLabel="Go back">
            <ArrowLeft size={20} color={colors.textPrimary} />
          </TouchableOpacity>
        ) : showLogo ? (
          <View style={styles.logo}>
            <Shield size={19} color={colors.emerald300} strokeWidth={2} />
          </View>
        ) : null}
        <View style={styles.titleBlock}>
          <Text style={styles.title} numberOfLines={1}>{title}</Text>
          <Text style={styles.subtitle} numberOfLines={1}>{subtitle}</Text>
        </View>
      </View>
      <View style={styles.actions}>
        {onOpenCoordInput && (
          <TouchableOpacity onPress={onOpenCoordInput} style={styles.iconButton} accessibilityRole="button" accessibilityLabel="Enter coordinates manually">
            <SlidersHorizontal size={19} color={colors.textPrimary} />
          </TouchableOpacity>
        )}
        {onOpenInfo && (
          <TouchableOpacity onPress={onOpenInfo} style={styles.iconButton} accessibilityRole="button" accessibilityLabel="Open trail network information">
            <Info size={19} color={colors.textPrimary} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: {
    minHeight: 58, paddingHorizontal: 14, paddingVertical: 8, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', backgroundColor: colors.cardBg, borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border, zIndex: 60,
  },
  leading: { flex: 1, flexDirection: 'row', alignItems: 'center', minWidth: 0, gap: 10 },
  logo: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.forest900 },
  titleBlock: { flex: 1, minWidth: 0 },
  title: { fontSize: 17, lineHeight: 21, fontWeight: '700', letterSpacing: -0.35, color: colors.textPrimary },
  subtitle: { fontSize: 10.5, lineHeight: 14, color: colors.textMuted, marginTop: 1 },
  actions: { flexDirection: 'row', gap: 8, marginLeft: 10 },
  iconButton: { width: 38, height: 38, borderRadius: radii.md, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceMuted, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
});

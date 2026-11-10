import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { GitCompare, Mountain, ShieldAlert } from 'lucide-react-native';
import { colors } from '../../theme/colors';
import { FeatureStatusBadge } from '../common/FeatureStatusBadge';

export const RouteAlternativesPlannedWidget: React.FC = () => {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <GitCompare size={16} color={colors.forest800} />
          <Text style={styles.title}>Route Alternatives & Contingencies</Text>
        </View>
        <FeatureStatusBadge status="planned" label="PLANNED" />
      </View>

      <Text style={styles.description}>
        Recommends alternative low-elevation and weather-contingent detours when primary alpine ridges experience sudden storms or physical obstacles.
      </Text>

      <View style={styles.previewBox}>
        <View style={styles.previewRow}>
          <Mountain size={13} color={colors.navy600} />
          <Text style={styles.previewText}>Low-Exposure Bad-Weather Detours</Text>
        </View>
        <View style={styles.previewRow}>
          <ShieldAlert size={13} color={colors.navy600} />
          <Text style={styles.previewText}>Dynamic Safety Margin Routing Optimization</Text>
        </View>
      </View>

      <View style={styles.disabledBtn}>
        <Text style={styles.disabledBtnText}>Multi-Criteria Alternatives Planned for Future Release</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginBottom: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  title: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  description: {
    fontSize: 11,
    color: colors.textMuted,
    lineHeight: 16,
    marginBottom: 10,
  },
  previewBox: {
    backgroundColor: colors.navy50,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 10,
    gap: 8,
    marginBottom: 10,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  previewText: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  disabledBtn: {
    backgroundColor: colors.navy100,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: 'center',
  },
  disabledBtnText: {
    color: colors.navy600,
    fontSize: 11,
    fontWeight: '600',
  },
});

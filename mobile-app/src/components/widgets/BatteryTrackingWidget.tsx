import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Battery, Zap, Clock } from 'lucide-react-native';
import { colors } from '../../theme/colors';
import { FeatureStatusBadge } from '../common/FeatureStatusBadge';

export const BatteryTrackingWidget: React.FC = () => {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Battery size={16} color={colors.forest800} />
          <Text style={styles.title}>Battery-Aware Tracking</Text>
        </View>
        <FeatureStatusBadge status="planned" label="PLANNED" />
      </View>

      <Text style={styles.description}>
        Adaptive GPS update intervals (10s, 30s, 60s, 120s) will be implemented to reduce battery consumption dynamically during a long backcountry trek.
      </Text>

      <View style={styles.intervalsRow}>
        {[
          { label: '10s', name: 'High' },
          { label: '30s', name: 'Balanced' },
          { label: '60s', name: 'Eco' },
          { label: '120s', name: 'Survival' },
        ].map((item) => (
          <View key={item.label} style={styles.intervalBox}>
            <Text style={styles.intervalNum}>{item.label}</Text>
            <Text style={styles.intervalName}>{item.name}</Text>
          </View>
        ))}
      </View>

      <View style={styles.disabledBtn}>
        <Text style={styles.disabledBtnText}>Power Throttling Engine Planned for Module 2</Text>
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
  intervalsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  intervalBox: {
    flex: 1,
    backgroundColor: colors.navy50,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center',
  },
  intervalNum: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.navy800,
  },
  intervalName: {
    fontSize: 9,
    fontWeight: '600',
    color: colors.navy500,
    marginTop: 2,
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

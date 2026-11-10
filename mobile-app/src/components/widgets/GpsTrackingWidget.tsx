import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Navigation, ShieldAlert, Clock } from 'lucide-react-native';
import { colors } from '../../theme/colors';
import { FeatureStatusBadge } from '../common/FeatureStatusBadge';

export const GpsTrackingWidget: React.FC = () => {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Navigation size={16} color={colors.forest800} />
          <Text style={styles.title}>Live GPS Tracking</Text>
        </View>
        <FeatureStatusBadge status="planned" label="PLANNED" />
      </View>

      <Text style={styles.description}>
        Continuous real-time tracking will log your trail path during an active expedition and broadcast coordinates to authorized rescue personnel.
      </Text>

      <View style={styles.infoBox}>
        <Text style={styles.infoLabel}>SCHEDULED MODULE</Text>
        <Text style={styles.infoValue}>Module 2: Field Tracking & Telemetry</Text>
      </View>

      <View style={styles.actionRow}>
        <View style={styles.disabledBtn}>
          <Clock size={13} color={colors.navy500} />
          <Text style={styles.disabledBtnText}>Active Tracking Available in Module 2</Text>
        </View>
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
  infoBox: {
    backgroundColor: colors.navy50,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 10,
    marginBottom: 10,
  },
  infoLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: colors.textMuted,
    fontFamily: 'monospace',
  },
  infoValue: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: 2,
  },
  actionRow: {
    marginTop: 2,
  },
  disabledBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.navy100,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 8,
    borderRadius: 6,
  },
  disabledBtnText: {
    color: colors.navy600,
    fontSize: 11,
    fontWeight: '600',
  },
});

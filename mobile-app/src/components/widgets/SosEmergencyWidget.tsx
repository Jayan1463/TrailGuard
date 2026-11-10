import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { AlertOctagon, ShieldAlert, PhoneCall } from 'lucide-react-native';
import { colors } from '../../theme/colors';
import { FeatureStatusBadge } from '../common/FeatureStatusBadge';

export const SosEmergencyWidget: React.FC = () => {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <AlertOctagon size={16} color={colors.dangerRed} />
          <Text style={styles.title}>SOS Emergency Alert</Text>
        </View>
        <FeatureStatusBadge status="planned" label="PLANNED" />
      </View>

      <Text style={styles.description}>
        High-priority distress beacon transmitting encrypted emergency coordinates and distress type directly to mountain rescue centers.
      </Text>

      <View style={styles.noticeBox}>
        <ShieldAlert size={15} color={colors.dangerRed} />
        <Text style={styles.noticeText}>
          Real Emergency Notice: In an active life-threatening emergency, dial official emergency services (112 / 911 / 1414). This module will be implemented in Module 3.
        </Text>
      </View>

      <View style={styles.disabledBtn}>
        <Text style={styles.disabledBtnText}>Emergency Dispatch Scheduled for Module 3</Text>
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
  noticeBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: colors.dangerRedLight,
    borderWidth: 1,
    borderColor: 'rgba(220, 38, 38, 0.25)',
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
  },
  noticeText: {
    flex: 1,
    fontSize: 10,
    color: colors.dangerRed,
    lineHeight: 14,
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

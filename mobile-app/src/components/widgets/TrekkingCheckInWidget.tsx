import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Clock, CheckSquare, BellRing } from 'lucide-react-native';
import { colors } from '../../theme/colors';
import { FeatureStatusBadge } from '../common/FeatureStatusBadge';

export const TrekkingCheckInWidget: React.FC = () => {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Clock size={16} color={colors.forest800} />
          <Text style={styles.title}>Trekking Check-ins</Text>
        </View>
        <FeatureStatusBadge status="planned" label="PLANNED" />
      </View>

      <Text style={styles.description}>
        Scheduled check-ins and automated missed-check-in alerts will notify designated emergency contacts if you fail to report by your expected milestone window.
      </Text>

      <View style={styles.stepsList}>
        <View style={styles.stepItem}>
          <CheckSquare size={13} color={colors.navy600} />
          <Text style={styles.stepText}>Milestone Departure & Arrival Time Windows</Text>
        </View>
        <View style={styles.stepItem}>
          <BellRing size={13} color={colors.navy600} />
          <Text style={styles.stepText}>Overdue Warning Broadcast to Base Camp</Text>
        </View>
      </View>

      <View style={styles.disabledBtn}>
        <Text style={styles.disabledBtnText}>Automated Check-in System Planned for Module 2</Text>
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
  stepsList: {
    backgroundColor: colors.navy50,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 10,
    gap: 8,
    marginBottom: 10,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepText: {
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

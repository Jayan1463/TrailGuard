import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Server, Radio, ShieldCheck } from 'lucide-react-native';
import { colors } from '../../theme/colors';
import { FeatureStatusBadge } from '../common/FeatureStatusBadge';

export const ControlCentreWidget: React.FC = () => {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Server size={16} color={colors.navy700} />
          <Text style={styles.title}>Trekking Control Centre (TCC)</Text>
        </View>
        <FeatureStatusBadge status="planned" label="PLANNED" />
      </View>

      <Text style={styles.description}>
        An authorized monitoring dashboard will display received trekker locations, incident logs, trail conditions, and status updates directly to park rangers and rescue coordination centres.
      </Text>

      <View style={styles.roleBox}>
        <View style={styles.roleItem}>
          <Radio size={12} color={colors.navy600} />
          <Text style={styles.roleText}>Ranger Dispatch & Trailhead Monitoring</Text>
        </View>
        <View style={styles.roleItem}>
          <ShieldCheck size={12} color={colors.navy600} />
          <Text style={styles.roleText}>Active SAR (Search and Rescue) Coordination</Text>
        </View>
      </View>

      <View style={styles.disabledBtn}>
        <Text style={styles.disabledBtnText}>Control Centre Integration Planned for Module 6</Text>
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
  roleBox: {
    backgroundColor: colors.navy50,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 10,
    gap: 8,
    marginBottom: 10,
  },
  roleItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  roleText: {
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

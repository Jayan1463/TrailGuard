import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Radio, Info } from 'lucide-react-native';
import { colors } from '../../theme/colors';
import { FeatureStatusBadge } from '../common/FeatureStatusBadge';

export const BleCommunicationWidget: React.FC = () => {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Radio size={16} color={colors.navy700} />
          <Text style={styles.title}>BLE Emergency Messaging</Text>
        </View>
        <FeatureStatusBadge status="planned" label="PLANNED" />
      </View>

      <Text style={styles.description}>
        Nearby compatible mobile devices may be used for short-range emergency messaging in a future version. Bluetooth Low Energy operates strictly over local proximity and cannot provide long-distance communication.
      </Text>

      <View style={styles.specBox}>
        <View style={styles.specRow}>
          <Text style={styles.specLabel}>FREQUENCY BAND</Text>
          <Text style={styles.specVal}>2.4 GHz ISM (Bluetooth LE)</Text>
        </View>
        <View style={styles.specRow}>
          <Text style={styles.specLabel}>OPERATIONAL RANGE</Text>
          <Text style={styles.specVal}>Local Line-of-Sight (~50-100m)</Text>
        </View>
        <View style={styles.specRow}>
          <Text style={styles.specLabel}>MODULE TARGET</Text>
          <Text style={styles.specVal}>Module 5 (Short-Range Relay)</Text>
        </View>
      </View>

      <View style={styles.disabledBtn}>
        <Text style={styles.disabledBtnText}>BLE Mesh Protocol Planned for Module 5</Text>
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
  specBox: {
    backgroundColor: colors.navy50,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 10,
    gap: 6,
    marginBottom: 10,
  },
  specRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  specLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: colors.textMuted,
    fontFamily: 'monospace',
  },
  specVal: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textPrimary,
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

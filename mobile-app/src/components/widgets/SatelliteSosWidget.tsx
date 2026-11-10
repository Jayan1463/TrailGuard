import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Satellite, Info } from 'lucide-react-native';
import { colors } from '../../theme/colors';
import { FeatureStatusBadge } from '../common/FeatureStatusBadge';

export const SatelliteSosWidget: React.FC = () => {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Satellite size={16} color={colors.navy700} />
          <Text style={styles.title}>Satellite SOS Integration</Text>
        </View>
        <FeatureStatusBadge status="planned" label="PLANNED" />
      </View>

      <Text style={styles.description}>
        Future integration depends on supported devices, operating-system capabilities, satellite service availability, and regional coverage. The application cannot directly activate satellite hardware without certified NTN peripherals.
      </Text>

      <View style={styles.specBox}>
        <View style={styles.specRow}>
          <Text style={styles.specKey}>NTN PROTOCOL:</Text>
          <Text style={styles.specVal}>3GPP Rel-17 IoT-NTN</Text>
        </View>
        <View style={styles.specRow}>
          <Text style={styles.specKey}>CONSTELLATIONS:</Text>
          <Text style={styles.specVal}>LEO / GEO Emergency Band</Text>
        </View>
        <View style={styles.specRow}>
          <Text style={styles.specKey}>PREREQUISITE:</Text>
          <Text style={styles.specVal}>Supported OS & Carrier Agreement</Text>
        </View>
      </View>

      <View style={styles.disabledBtn}>
        <Text style={styles.disabledBtnText}>Satellite Telemetry Planned for Module 3</Text>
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
  },
  specKey: {
    fontSize: 9,
    fontWeight: '800',
    color: colors.textMuted,
    fontFamily: 'monospace',
  },
  specVal: {
    fontSize: 11,
    color: colors.textPrimary,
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

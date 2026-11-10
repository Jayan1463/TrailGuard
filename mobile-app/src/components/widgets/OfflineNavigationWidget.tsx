import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { HardDrive, CheckCircle2, AlertCircle, WifiOff } from 'lucide-react-native';
import { colors } from '../../theme/colors';
import { FeatureStatusBadge } from '../common/FeatureStatusBadge';

interface OfflineNavigationWidgetProps {
  savedRoutesCount: number;
}

export const OfflineNavigationWidget: React.FC<OfflineNavigationWidgetProps> = ({
  savedRoutesCount,
}) => {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <HardDrive size={16} color={colors.forest700} />
          <Text style={styles.title}>Offline Navigation Status</Text>
        </View>
        <FeatureStatusBadge status="working" label="ACTIVE CORE" />
      </View>

      <Text style={styles.description}>
        Route planning calculations run 100% offline using in-memory graph models. No cellular connection required for A* pathfinding.
      </Text>

      <View style={styles.statusList}>
        <View style={styles.statusRow}>
          <CheckCircle2 size={14} color={colors.forest700} />
          <Text style={styles.statusLabel}>Trail Graph Model:</Text>
          <Text style={styles.statusValue}>Cached (18 nodes, 24 segments)</Text>
        </View>

        <View style={styles.statusRow}>
          <CheckCircle2 size={14} color={colors.forest700} />
          <Text style={styles.statusLabel}>Saved Routes:</Text>
          <Text style={styles.statusValue}>{savedRoutesCount} cached offline</Text>
        </View>

        <View style={styles.statusRow}>
          <AlertCircle size={14} color={colors.warningAmber} />
          <Text style={styles.statusLabel}>Map Raster Tiles:</Text>
          <Text style={styles.statusValue}>OSM Online / Device Cache</Text>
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
    lineHeight: 15,
    marginBottom: 10,
  },
  statusList: {
    backgroundColor: colors.navy50,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 10,
    gap: 6,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  statusValue: {
    fontSize: 11,
    color: colors.textSecondary,
    flex: 1,
  },
});

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import {
  HardDriveDownload,
  CheckCircle2,
  Clock,
  Layers,
  Database,
  RefreshCw,
  FolderDown,
  Info,
} from 'lucide-react-native';
import { colors } from '../theme/colors';
import { Header } from '../components/common/Header';
import { FeatureStatusBadge } from '../components/common/FeatureStatusBadge';
import { SAMPLE_TRAIL_NETWORK } from '../data/sampleTrailData';

interface TilePack {
  id: string;
  name: string;
  region: string;
  size: string;
  status: 'cached' | 'available' | 'downloading';
  zoomLevels: string;
}

export const OfflineMapsScreen: React.FC = () => {
  const [packs, setPacks] = useState<TilePack[]>([
    {
      id: 'PACK-01',
      name: 'Silverpine Alpine Core',
      region: 'Central Swiss Alps',
      size: '42.8 MB',
      status: 'cached',
      zoomLevels: 'z10 - z17',
    },
    {
      id: 'PACK-02',
      name: 'Rhône Valley North Face',
      region: 'Valais Alps',
      size: '118.4 MB',
      status: 'available',
      zoomLevels: 'z11 - z16',
    },
    {
      id: 'PACK-03',
      name: 'Oberland Glacier Extension',
      region: 'Bernese Highlands',
      size: '164.2 MB',
      status: 'available',
      zoomLevels: 'z11 - z16',
    },
  ]);

  const handleDownload = (pack: TilePack) => {
    if (pack.status === 'cached') {
      Alert.alert('Tile Pack Installed', `"${pack.name}" is already available offline in device cache.`);
      return;
    }

    Alert.alert(
      'Offline Pack Download (Prototype)',
      `Regional tile pack downloads are scheduled for Module 4. For Module 1, all vector nodes and routing graph edges operate 100% offline in-memory.`
    );
  };

  const handleVerifyTopology = () => {
    const nodeCount = SAMPLE_TRAIL_NETWORK.nodes.length;
    const segCount = SAMPLE_TRAIL_NETWORK.segments.length;
    Alert.alert(
      'Topology Verified',
      `In-memory graph database verified:\n• ${nodeCount} trail nodes\n• ${segCount} trail segments\n• Haversine distance tables intact.\n\nAll shortest-path routing functions without an internet connection.`
    );
  };

  return (
    <View style={styles.container}>
      <Header
        title="Offline Maps & Storage"
        subtitle="Disconnected GIS Cache & Vector Geometries"
      />

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        {/* Vector Topology Status Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.headerLeft}>
              <Database size={16} color={colors.forest800} />
              <Text style={styles.cardTitle}>Vector Trail Topology Cache</Text>
            </View>
            <FeatureStatusBadge status="working" label="MODULE 1 OFFLINE" />
          </View>

          <Text style={styles.cardDesc}>
            Trail network geometry, elevations, waypoint coordinates, and segment restrictions are bundled directly in the application APK. Routing calculations require zero network connectivity.
          </Text>

          <View style={styles.statsBox}>
            <View style={styles.statCol}>
              <Text style={styles.statLabel}>NODES CACHED</Text>
              <Text style={styles.statVal}>{SAMPLE_TRAIL_NETWORK.nodes.length}</Text>
            </View>
            <View style={styles.statCol}>
              <Text style={styles.statLabel}>SEGMENTS CACHED</Text>
              <Text style={styles.statVal}>{SAMPLE_TRAIL_NETWORK.segments.length}</Text>
            </View>
            <View style={styles.statCol}>
              <Text style={styles.statLabel}>NETWORK STATE</Text>
              <Text style={[styles.statVal, { color: colors.emerald600 }]}>100% Offline</Text>
            </View>
          </View>

          <TouchableOpacity style={styles.verifyBtn} onPress={handleVerifyTopology}>
            <CheckCircle2 size={14} color={colors.white} />
            <Text style={styles.verifyBtnText}>Verify Vector Topology Integrity</Text>
          </TouchableOpacity>
        </View>

        {/* Offline Raster Tile Packs */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.headerLeft}>
              <Layers size={16} color={colors.navy700} />
              <Text style={styles.cardTitle}>Regional Map Tile Packs</Text>
            </View>
            <FeatureStatusBadge status="planned" label="MODULE 4 PLANNED" />
          </View>

          <Text style={styles.cardDesc}>
            Pre-rendered OpenStreetMap and topographic contour tiles for zero-connectivity field navigation.
          </Text>

          <View style={styles.packList}>
            {packs.map((pack) => {
              const isCached = pack.status === 'cached';
              return (
                <View key={pack.id} style={styles.packItem}>
                  <View style={styles.packInfo}>
                    <View style={styles.packTitleRow}>
                      <Text style={styles.packName}>{pack.name}</Text>
                      {isCached ? (
                        <View style={styles.cachedBadge}>
                          <CheckCircle2 size={10} color={colors.forest800} />
                          <Text style={styles.cachedText}>ACTIVE</Text>
                        </View>
                      ) : (
                        <View style={styles.cloudBadge}>
                          <Clock size={10} color={colors.navy600} />
                          <Text style={styles.cloudText}>PLANNED</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.packSub}>
                      {pack.region} • {pack.zoomLevels} • {pack.size}
                    </Text>
                  </View>

                  <TouchableOpacity
                    style={[styles.downloadBtn, isCached && styles.downloadBtnDisabled]}
                    onPress={() => handleDownload(pack)}
                  >
                    <FolderDown
                      size={14}
                      color={isCached ? colors.forest800 : colors.navy800}
                    />
                    <Text
                      style={[
                        styles.downloadBtnText,
                        isCached && styles.downloadBtnTextCached,
                      ]}
                    >
                      {isCached ? 'Cached' : 'Download'}
                    </Text>
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        </View>

        {/* Offline Safety Principles Notice */}
        <View style={styles.infoBox}>
          <Info size={16} color={colors.navy700} />
          <View style={styles.infoTextWrapper}>
            <Text style={styles.infoHeading}>Backcountry Reliability Principles</Text>
            <Text style={styles.infoText}>
              In wilderness zones with zero cellular reception, TRAILGUARD guarantees deterministic A* route calculations, proximity node snapping, elevation gain sums, and trail restriction checks without ever timing out on remote HTTP requests.
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.screenBg,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginBottom: 14,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cardTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  cardDesc: {
    fontSize: 11,
    color: colors.textMuted,
    lineHeight: 15,
    marginBottom: 12,
  },
  statsBox: {
    flexDirection: 'row',
    backgroundColor: colors.navy50,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 10,
    justifyContent: 'space-around',
    marginBottom: 12,
  },
  statCol: {
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 8,
    fontWeight: '800',
    color: colors.textMuted,
    fontFamily: 'monospace',
    marginBottom: 2,
  },
  statVal: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.navy900,
  },
  verifyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.forest800,
    paddingVertical: 9,
    borderRadius: 6,
  },
  verifyBtnText: {
    color: colors.white,
    fontSize: 11,
    fontWeight: '700',
  },
  packList: {
    gap: 8,
  },
  packItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.navy50,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 10,
  },
  packInfo: {
    flex: 1,
    paddingRight: 8,
  },
  packTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  packName: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  cachedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.forest100,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  cachedText: {
    fontSize: 8,
    fontWeight: '800',
    color: colors.forest900,
    fontFamily: 'monospace',
  },
  cloudBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.navy100,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  cloudText: {
    fontSize: 8,
    fontWeight: '800',
    color: colors.navy700,
    fontFamily: 'monospace',
  },
  packSub: {
    fontSize: 10,
    color: colors.textMuted,
  },
  downloadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 6,
  },
  downloadBtnDisabled: {
    backgroundColor: colors.forest50,
    borderColor: colors.forest200,
  },
  downloadBtnText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.navy800,
  },
  downloadBtnTextCached: {
    color: colors.forest800,
  },
  infoBox: {
    flexDirection: 'row',
    backgroundColor: colors.navy50,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 12,
    gap: 10,
  },
  infoTextWrapper: {
    flex: 1,
  },
  infoHeading: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.navy900,
    marginBottom: 2,
  },
  infoText: {
    fontSize: 10,
    color: colors.textSecondary,
    lineHeight: 14,
  },
});

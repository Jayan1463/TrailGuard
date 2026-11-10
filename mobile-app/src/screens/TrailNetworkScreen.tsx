import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import {
  Database,
  MapPin,
  AlertTriangle,
  Compass,
  Layers,
  CheckCircle,
  XCircle,
} from 'lucide-react-native';
import { colors } from '../theme/colors';
import { Header } from '../components/common/Header';
import { SAMPLE_TRAIL_NETWORK } from '../data/sampleTrailData';
import { TrailNode, TrailSegment } from '../types/trail';

interface TrailNetworkScreenProps {
  onSelectNodeForMap: (node: TrailNode) => void;
}

export const TrailNetworkScreen: React.FC<TrailNetworkScreenProps> = ({
  onSelectNodeForMap,
}) => {
  const [activeTab, setActiveTab] = useState<'nodes' | 'segments'>('nodes');

  const nodes = SAMPLE_TRAIL_NETWORK.nodes;
  const segments = SAMPLE_TRAIL_NETWORK.segments;

  const openCount = segments.filter((s) => s.status === 'open').length;
  const closedCount = segments.filter((s) => s.status === 'closed').length;
  const restrictedCount = segments.filter((s) => s.status === 'restricted').length;

  return (
    <View style={styles.container}>
      <Header subtitle="Silverpine Alpine Reserve Topology" />

      {/* Demonstration Data Warning */}
      <View style={styles.disclaimerBanner}>
        <AlertTriangle size={16} color={colors.warningAmber} style={{ marginTop: 1 }} />
        <View style={{ flex: 1 }}>
          <Text style={styles.disclaimerTitle}>Demonstration Trail Network</Text>
          <Text style={styles.disclaimerText}>
            {SAMPLE_TRAIL_NETWORK.disclaimer}
          </Text>
        </View>
      </View>

      {/* Network Summary Stats */}
      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={styles.statValue}>{nodes.length}</Text>
          <Text style={styles.statLabel}>Nodes</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statValue}>{segments.length}</Text>
          <Text style={styles.statLabel}>Segments</Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.forest50 }]}>
          <Text style={[styles.statValue, { color: colors.forest800 }]}>{openCount}</Text>
          <Text style={styles.statLabel}>Open Trails</Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.dangerRedLight }]}>
          <Text style={[styles.statValue, { color: colors.dangerRed }]}>
            {closedCount + restrictedCount}
          </Text>
          <Text style={styles.statLabel}>Restricted</Text>
        </View>
      </View>

      {/* Tab Switcher: Nodes vs Segments */}
      <View style={styles.tabsContainer}>
        <TouchableOpacity
          style={[styles.tabBtn, activeTab === 'nodes' && styles.tabBtnActive]}
          onPress={() => setActiveTab('nodes')}
        >
          <MapPin
            size={14}
            color={activeTab === 'nodes' ? colors.forest800 : colors.navy600}
          />
          <Text
            style={[
              styles.tabBtnText,
              activeTab === 'nodes' && styles.tabBtnTextActive,
            ]}
          >
            Trail Nodes ({nodes.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabBtn, activeTab === 'segments' && styles.tabBtnActive]}
          onPress={() => setActiveTab('segments')}
        >
          <Layers
            size={14}
            color={activeTab === 'segments' ? colors.forest800 : colors.navy600}
          />
          <Text
            style={[
              styles.tabBtnText,
              activeTab === 'segments' && styles.tabBtnTextActive,
            ]}
          >
            Trail Segments ({segments.length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* List Content */}
      <View style={styles.listContent}>
        {activeTab === 'nodes' ? (
          <FlatList
            data={nodes}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ paddingBottom: 24 }}
            renderItem={({ item }) => (
              <View style={styles.itemCard}>
                <View style={styles.itemHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemName}>
                      [{item.id}] {item.name}
                    </Text>
                    <Text style={styles.itemType}>
                      {item.type.toUpperCase()} •{' '}
                      {item.elevationMeters ? `${item.elevationMeters}m elevation` : ''}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.inspectBtn}
                    onPress={() => onSelectNodeForMap(item)}
                  >
                    <Text style={styles.inspectBtnText}>Select on Map</Text>
                  </TouchableOpacity>
                </View>

                {item.description ? (
                  <Text style={styles.itemDesc}>{item.description}</Text>
                ) : null}

                <Text style={styles.itemCoord}>
                  WGS84: {item.lat.toFixed(4)}° N, {item.lng.toFixed(4)}° E
                </Text>
              </View>
            )}
          />
        ) : (
          <FlatList
            data={segments}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ paddingBottom: 24 }}
            renderItem={({ item }) => {
              const isOpen = item.status === 'open';
              const isClosed = item.status === 'closed';

              return (
                <View style={styles.itemCard}>
                  <View style={styles.itemHeader}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemName}>
                        [{item.id}] {item.name}
                      </Text>
                      <Text style={styles.itemType}>
                        {item.startNodeId} ↔ {item.endNodeId} • {item.distanceMeters}m •{' '}
                        {item.difficulty.toUpperCase()}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.statusBadge,
                        isOpen
                          ? styles.statusOpen
                          : isClosed
                          ? styles.statusClosed
                          : styles.statusRestricted,
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusBadgeText,
                          isOpen
                            ? styles.statusTextOpen
                            : isClosed
                            ? styles.statusTextClosed
                            : styles.statusTextRestricted,
                        ]}
                      >
                        {item.status.toUpperCase()}
                      </Text>
                    </View>
                  </View>

                  {item.statusReason ? (
                    <Text style={styles.closureNotice}>
                      ⚠️ {item.statusReason}
                    </Text>
                  ) : null}
                </View>
              );
            }}
          />
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.screenBg,
  },
  disclaimerBanner: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: colors.warningAmberLight,
    padding: 10,
    marginHorizontal: 12,
    marginTop: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(217, 119, 6, 0.3)',
  },
  disclaimerTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.warningAmber,
  },
  disclaimerText: {
    fontSize: 10,
    color: colors.warningAmber,
    lineHeight: 14,
    marginTop: 2,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 12,
    marginTop: 10,
  },
  statBox: {
    flex: 1,
    backgroundColor: colors.white,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
    fontFamily: 'monospace',
  },
  statLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: colors.textMuted,
    marginTop: 1,
  },
  tabsContainer: {
    flexDirection: 'row',
    marginHorizontal: 12,
    marginVertical: 10,
    gap: 8,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    backgroundColor: colors.white,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 6,
  },
  tabBtnActive: {
    backgroundColor: colors.forest50,
    borderColor: colors.forest700,
  },
  tabBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  tabBtnTextActive: {
    color: colors.forest800,
    fontWeight: '800',
  },
  listContent: {
    flex: 1,
    paddingHorizontal: 12,
  },
  itemCard: {
    backgroundColor: colors.white,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  itemName: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  itemType: {
    fontSize: 10,
    color: colors.textSecondary,
    marginTop: 2,
    fontWeight: '600',
  },
  itemDesc: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 6,
    lineHeight: 15,
  },
  itemCoord: {
    fontSize: 9,
    color: colors.navy400,
    fontFamily: 'monospace',
    marginTop: 4,
  },
  inspectBtn: {
    backgroundColor: colors.navy100,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.border,
  },
  inspectBtnText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.navy800,
  },
  statusBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  statusOpen: {
    backgroundColor: colors.forest50,
  },
  statusClosed: {
    backgroundColor: colors.dangerRedLight,
  },
  statusRestricted: {
    backgroundColor: colors.warningAmberLight,
  },
  statusBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    fontFamily: 'monospace',
  },
  statusTextOpen: {
    color: colors.forest800,
  },
  statusTextClosed: {
    color: colors.dangerRed,
  },
  statusTextRestricted: {
    color: colors.warningAmber,
  },
  closureNotice: {
    fontSize: 10,
    color: colors.dangerRed,
    marginTop: 6,
    lineHeight: 14,
    fontWeight: '500',
  },
});

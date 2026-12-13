import { ui } from '../theme/ui';
import type { ExpeditionPalette } from '../theme/expedition';
import { useExpeditionTheme } from '../theme/ExpeditionTheme';
import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
} from 'react-native';
import {
  Mountain,
  Search,
  AlertTriangle,
  CheckCircle,
  Clock,
  Layers,
  MapPin,
  ShieldAlert,
} from 'lucide-react-native';
import { sampleTrailData } from '../data/sampleTrailData';
import { TrailNode, TrailSegment } from '../types/trail';
import { colors } from '../theme/colors';

export const TrailNetworkScreen: React.FC = () => {
 const { palette: designPalette } = useExpeditionTheme();
 const styles = React.useMemo(() => createStyles(designPalette), [designPalette]);

  const [tab, setTab] = useState<'segments' | 'nodes'>('segments');
  const [search, setSearch] = useState('');

  const filteredSegments = sampleTrailData.segments.filter(
    (seg) =>
      seg.name.toLowerCase().includes(search.toLowerCase()) ||
      seg.id.toLowerCase().includes(search.toLowerCase()) ||
      seg.status.toLowerCase().includes(search.toLowerCase())
  );

  const filteredNodes = sampleTrailData.nodes.filter(
    (node) =>
      node.name.toLowerCase().includes(search.toLowerCase()) ||
      node.id.toLowerCase().includes(search.toLowerCase()) ||
      node.type.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{sampleTrailData.areaName}</Text>
        <Text style={styles.headerSubtitle}>
          {sampleTrailData.region} • {sampleTrailData.nodes.length} Nodes • {sampleTrailData.segments.length} Trail Segments
        </Text>
      </View>

      {/* Tabs */}
      <View style={styles.tabsRow}>
        <TouchableOpacity
          style={[styles.tabBtn, tab === 'segments' && styles.tabBtnActive]}
          onPress={() => setTab('segments')}
        >
          <Layers size={14} color={tab === 'segments' ? designPalette.accent : designPalette.muted} />
          <Text style={[styles.tabText, tab === 'segments' && styles.tabTextActive]}>
            Trail Segments ({sampleTrailData.segments.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabBtn, tab === 'nodes' && styles.tabBtnActive]}
          onPress={() => setTab('nodes')}
        >
          <Mountain size={14} color={tab === 'nodes' ? designPalette.accent : designPalette.muted} />
          <Text style={[styles.tabText, tab === 'nodes' && styles.tabTextActive]}>
            Trail Nodes ({sampleTrailData.nodes.length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Search Filter */}
      <View style={styles.searchWrap}>
        <Search size={16} color={designPalette.muted} />
        <TextInput
          style={styles.searchInput}
          placeholder={`Filter ${tab}...`}
          placeholderTextColor={designPalette.muted}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      {/* List */}
      {tab === 'segments' ? (
        <FlatList
          data={filteredSegments}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => {
            const isClosed = item.status === 'closed';
            const isRestricted = item.status === 'restricted';

            return (
              <View style={styles.card}>
                <View style={styles.cardTopRow}>
                  <Text style={styles.cardName}>{item.name}</Text>
                  <View
                    style={[
                      styles.statusPill,
                      isClosed
                        ? styles.statusClosed
                        : isRestricted
                        ? styles.statusRestricted
                        : styles.statusOpen,
                    ]}
                  >
                    {isClosed ? (
                      <ShieldAlert size={12} color={designPalette.muted} />
                    ) : isRestricted ? (
                      <AlertTriangle size={12} color={designPalette.muted} />
                    ) : (
                      <CheckCircle size={12} color={designPalette.text} />
                    )}
                    <Text
                      style={[
                        styles.statusText,
                        isClosed
                          ? styles.statusTextClosed
                          : isRestricted
                          ? styles.statusTextRestricted
                          : styles.statusTextOpen,
                      ]}
                    >
                      {item.status.toUpperCase()}
                    </Text>
                  </View>
                </View>

                {item.statusReason && (
                  <View style={styles.hazardNotice}>
                    <Text style={styles.hazardText}>
                      ⚠️ Hazard Notice: {item.statusReason}
                    </Text>
                  </View>
                )}

                <View style={styles.detailsRow}>
                  <Text style={styles.detailItem}>ID: {item.id}</Text>
                  <Text style={styles.detailDot}>•</Text>
                  <Text style={styles.detailItem}>
                    {(item.distanceMeters / 1000).toFixed(2)} km
                  </Text>
                  <Text style={styles.detailDot}>•</Text>
                  <Text style={styles.detailItem}>
                    {item.difficulty.toUpperCase()}
                  </Text>
                  <Text style={styles.detailDot}>•</Text>
                  <Text style={styles.detailItem}>
                    {item.bidirectional ? 'Two-way' : 'One-way'}
                  </Text>
                </View>
              </View>
            );
          }}
        />
      ) : (
        <FlatList
          data={filteredNodes}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardTopRow}>
                <Text style={styles.cardName}>{item.name}</Text>
                <View style={styles.nodeTypePill}>
                  <Text style={styles.nodeTypeText}>{item.type.toUpperCase()}</Text>
                </View>
              </View>
              <View style={styles.detailsRow}>
                <Text style={styles.detailItem}>ID: {item.id}</Text>
                <Text style={styles.detailDot}>•</Text>
                <Text style={styles.detailItem}>
                  {item.elevationMeters ? `${item.elevationMeters}m elev.` : '1,800m'}
                </Text>
                <Text style={styles.detailDot}>•</Text>
                <Text style={styles.detailItem}>
                  {item.lat.toFixed(4)}, {item.lng.toFixed(4)}
                </Text>
              </View>
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
};

const createStyles = (designPalette: ExpeditionPalette) => StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: designPalette.surface,
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: designPalette.border,
    backgroundColor: colors.surface,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: designPalette.text,
  },
  headerSubtitle: {
    fontSize: 12,
    color: designPalette.muted,
    marginTop: 2,
  },
  tabsRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: designPalette.border,
    backgroundColor: colors.surfaceSubtle,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 6,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabBtnActive: {
    borderBottomColor: designPalette.accent,
    backgroundColor: designPalette.surface,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '600',
    color: designPalette.muted,
  },
  tabTextActive: {
    color: designPalette.accent,
    fontWeight: '700',
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceSubtle,
    marginHorizontal: 14,
    marginTop: 10,
    marginBottom: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: designPalette.border,
    height: 38,
  },
  searchInput: {
    flex: 1,
    marginLeft: 6,
    fontSize: 13,
    color: designPalette.text,
    paddingVertical: 0,
  },
  listContent: {
    padding: 14,
    gap: 10,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: designPalette.border,
    padding: 12,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardName: {
    fontSize: 14,
    fontWeight: '700',
    color: designPalette.text,
    flex: 1,
    marginRight: 8,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusOpen: {
    backgroundColor: designPalette.raised,
  },
  statusClosed: {
    backgroundColor: '#E9E9E9',
  },
  statusRestricted: {
    backgroundColor: designPalette.raised,
  },
  statusText: {
    fontSize: ui.type.caption,
    fontWeight: '700',
  },
  statusTextOpen: {
    color: designPalette.text,
  },
  statusTextClosed: {
    color: designPalette.muted,
  },
  statusTextRestricted: {
    color: designPalette.muted,
  },
  hazardNotice: {
    backgroundColor: designPalette.raised,
    borderLeftWidth: 3,
    borderLeftColor: designPalette.border,
    padding: 6,
    borderRadius: 4,
    marginTop: 6,
  },
  hazardText: {
    fontSize: ui.type.caption,
    color: designPalette.muted,
    fontWeight: '500',
  },
  nodeTypePill: {
    backgroundColor: designPalette.raised,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  nodeTypeText: {
    fontSize: ui.type.caption,
    fontWeight: '700',
    color: designPalette.muted,
  },
  detailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  detailItem: {
    fontSize: ui.type.caption,
    color: designPalette.muted,
    fontWeight: '500',
  },
  detailDot: {
    fontSize: ui.type.caption,
    color: designPalette.muted,
  },
});

export default TrailNetworkScreen;

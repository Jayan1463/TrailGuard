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
          <Layers size={14} color={tab === 'segments' ? colors.primary : colors.text.secondary} />
          <Text style={[styles.tabText, tab === 'segments' && styles.tabTextActive]}>
            Trail Segments ({sampleTrailData.segments.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabBtn, tab === 'nodes' && styles.tabBtnActive]}
          onPress={() => setTab('nodes')}
        >
          <Mountain size={14} color={tab === 'nodes' ? colors.primary : colors.text.secondary} />
          <Text style={[styles.tabText, tab === 'nodes' && styles.tabTextActive]}>
            Trail Nodes ({sampleTrailData.nodes.length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Search Filter */}
      <View style={styles.searchWrap}>
        <Search size={16} color={colors.text.secondary} />
        <TextInput
          style={styles.searchInput}
          placeholder={`Filter ${tab}...`}
          placeholderTextColor="#94a3b8"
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
                      <ShieldAlert size={12} color="#dc2626" />
                    ) : isRestricted ? (
                      <AlertTriangle size={12} color="#d97706" />
                    ) : (
                      <CheckCircle size={12} color="#16a34a" />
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

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text.primary,
  },
  headerSubtitle: {
    fontSize: 12,
    color: colors.text.secondary,
    marginTop: 2,
  },
  tabsRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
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
    borderBottomColor: colors.primary,
    backgroundColor: '#ffffff',
  },
  tabText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text.secondary,
  },
  tabTextActive: {
    color: colors.primary,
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
    borderColor: colors.border,
    height: 38,
  },
  searchInput: {
    flex: 1,
    marginLeft: 6,
    fontSize: 13,
    color: colors.text.primary,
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
    borderColor: colors.border,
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
    color: colors.text.primary,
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
    backgroundColor: '#dcfce7',
  },
  statusClosed: {
    backgroundColor: '#fee2e2',
  },
  statusRestricted: {
    backgroundColor: '#fef3c7',
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
  },
  statusTextOpen: {
    color: '#15803d',
  },
  statusTextClosed: {
    color: '#dc2626',
  },
  statusTextRestricted: {
    color: '#b45309',
  },
  hazardNotice: {
    backgroundColor: '#fef2f2',
    borderLeftWidth: 3,
    borderLeftColor: '#dc2626',
    padding: 6,
    borderRadius: 4,
    marginTop: 6,
  },
  hazardText: {
    fontSize: 11,
    color: '#991b1b',
    fontWeight: '500',
  },
  nodeTypePill: {
    backgroundColor: '#e0f2fe',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  nodeTypeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#0369a1',
  },
  detailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  detailItem: {
    fontSize: 11,
    color: colors.text.secondary,
    fontWeight: '500',
  },
  detailDot: {
    fontSize: 11,
    color: colors.text.muted,
  },
});

export default TrailNetworkScreen;

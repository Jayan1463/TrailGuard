import { ui } from '../theme/ui';
import type { ExpeditionPalette } from '../theme/expedition';
import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Alert,
  Share,
  Modal,
  ScrollView,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Bookmark,
  Trash2,
  Share2,
  Navigation,
  Clock,
  TrendingUp,
  FileCode,
  FileText,
  Calendar,
  Search,
} from 'lucide-react-native';
import { savedRoutesStorage } from '../services/storage/savedRoutesStorage';
import { exportToGeoJSON, exportToGPX } from '../services/export/routeExport';
import { SavedRoute } from '../types/trail';
import { colors } from '../theme/colors';
import { useExpeditionTheme } from '../theme/ExpeditionTheme';

interface SavedRoutesScreenProps {
  onLoadRouteInPlanner?: (route: SavedRoute) => void;
}

export const SavedRoutesScreen: React.FC<SavedRoutesScreenProps> = ({
  onLoadRouteInPlanner,
}) => {
 const { palette: designPalette } = useExpeditionTheme();
 const styles = React.useMemo(() => createStyles(designPalette), [designPalette]);

  const { palette: p } = useExpeditionTheme();
  const [routes, setRoutes] = useState<SavedRoute[]>([]);
  const [query, setQuery] = useState('');
  const [sortNewest, setSortNewest] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [exportModalContent, setExportModalContent] = useState<{
    type: 'GeoJSON' | 'GPX';
    content: string;
  } | null>(null);

  const loadSavedRoutes = async () => {
    setIsLoading(true);
    try {
      const data = await savedRoutesStorage.getAll();
      setRoutes(data);
    } catch (e) {
      console.warn('Error loading saved routes', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    savedRoutesStorage.getAll().then(data => { if(active)setRoutes(data); }).catch(error => console.warn('Saved routes unavailable',error)).finally(() => { if(active)setIsLoading(false); });
    return () => { active=false; };
  }, []);

  const handleDelete = (route: SavedRoute) => {
    Alert.alert(
      'Delete Saved Route',
      `Are you sure you want to delete "${route.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await savedRoutesStorage.delete(route.id);
            loadSavedRoutes();
          },
        },
      ]
    );
  };

  const handleExportGeoJSON = (route: SavedRoute) => {
    const geoJson = exportToGeoJSON(route);
    setExportModalContent({ type: 'GeoJSON', content: geoJson });
  };

  const handleExportGPX = (route: SavedRoute) => {
    const gpx = exportToGPX(route);
    setExportModalContent({ type: 'GPX', content: gpx });
  };

  const handleShare = async () => {
    if (!exportModalContent) return;
    try {
      await Share.share({
        message: exportModalContent.content,
        title: `TRAILGUARD Route (${exportModalContent.type})`,
      });
    } catch (e) {
      // ignore
    }
  };

  const formatDate = (dateString: string) => {
    try {
      const d = new Date(dateString);
      return d.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return dateString;
    }
  };
  const visibleRoutes = routes.filter(route => `${route.name} ${route.startNodeName} ${route.destinationNodeName} ${route.mode ?? ''}`.toLowerCase().includes(query.trim().toLowerCase())).sort((a, b) => sortNewest ? b.createdAt.localeCompare(a.createdAt) : a.createdAt.localeCompare(b.createdAt));

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: p.background }]} edges={['top']}>
      <View style={[styles.header, { backgroundColor: p.background, borderBottomColor: p.border }]}>
        <View>
          <Text style={[styles.headerTitle, { color: p.text, fontSize: 24 }]}>Your routes</Text>
          <Text style={[styles.headerSubtitle, { color: p.muted, fontSize: 13 }]}>
            {routes.length} route{routes.length === 1 ? '' : 's'} stored on this device · route geometry available offline
          </Text>
        </View>
      </View>
      {routes.length > 0 && <View style={styles.tools}><View style={[styles.searchBox, { backgroundColor: p.surface, borderColor: p.border }]}><Search color={p.muted} size={18}/><TextInput testID="route-search" value={query} onChangeText={setQuery} placeholder="Search routes" placeholderTextColor={p.muted} style={[styles.searchInput, { color: p.text }]} /></View><TouchableOpacity accessibilityRole="button" onPress={() => setSortNewest(value => !value)} style={[styles.sortButton, { borderColor: p.border }]}><Text style={{ color: p.accent, fontWeight: '700', fontSize: 12 }}>{sortNewest ? 'Newest' : 'Oldest'}</Text></TouchableOpacity></View>}

      {visibleRoutes.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={[styles.emptyIconCircle, { backgroundColor: p.raised }]}>
            <Bookmark size={36} color={p.accent} />
          </View>
          <Text style={[styles.emptyTitle, { color: p.text }]}>{routes.length === 0 ? 'No saved routes yet' : 'No matching routes'}</Text>
          <Text style={[styles.emptySubtitle, { color: p.muted }]}>
            {routes.length === 0 ? 'Plan a route, then choose Save Route to keep its geometry on this device.' : 'Try another name or destination.'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={visibleRoutes}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <View style={[styles.routeCard, { backgroundColor: p.surface, borderColor: p.border }]}>
              <View style={styles.cardHeader}>
                <View style={styles.cardTitleWrap}>
                  <Text style={[styles.cardTitle, { color: p.text }]}>{item.name}</Text>
                  <Text style={[styles.cardNodes, { color: p.muted }]}>
                    {item.startNodeName} → {item.destinationNodeName}
                  </Text>
                </View>
                <View style={[styles.algoPill, { backgroundColor: p.raised }]}>
                  <Text style={[styles.algoPillText, { color: p.accent }]}>{item.mode ?? item.algorithm}</Text>
                </View>
              </View>

              {/* Metrics */}
              <View style={[styles.metricsRow, { borderTopColor: p.border }]}>
                <View style={styles.metricItem}>
                  <TrendingUp size={14} color={p.accent} />
                  <Text style={[styles.metricText, { color: p.text }]}>
                    {item.totalDistanceKm.toFixed(2)} km
                  </Text>
                </View>
                <View style={styles.metricItem}>
                  <Clock size={14} color={p.accent} />
                  <Text style={[styles.metricText, { color: p.text }]}>
                    {item.estimatedDurationMinutes} mins
                  </Text>
                </View>
                <View style={styles.metricItem}>
                  <Calendar size={14} color={p.muted} />
                  <Text style={[styles.metricText, { color: p.text }]}>
                    {formatDate(item.createdAt)}
                  </Text>
                </View>
              </View>

              {/* Action Buttons */}
              <View style={styles.cardActions}>
                {onLoadRouteInPlanner && (
                  <TouchableOpacity
                    style={[styles.loadBtn, { backgroundColor: p.accent, minHeight: 44 }]}
                    onPress={() => onLoadRouteInPlanner(item)}
                    activeOpacity={0.8}
                  >
                    <Navigation size={14} color={p.onAccent} />
                    <Text style={[styles.loadBtnText, { color: p.onAccent }]}>View on Map</Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  style={[styles.actionIconBtn, { backgroundColor: p.raised, borderColor: p.border, width: 44, height: 44 }]}
                  onPress={() => handleExportGeoJSON(item)}
                  accessibilityLabel="Export GeoJSON"
                >
                  <FileCode size={18} color={p.text} />
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.actionIconBtn, { backgroundColor: p.raised, borderColor: p.border, width: 44, height: 44 }]}
                  onPress={() => handleExportGPX(item)}
                  accessibilityLabel="Export GPX"
                >
                  <FileText size={18} color={p.text} />
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.actionIconBtn, styles.deleteIconBtn, { width: 44, height: 44 }]}
                  onPress={() => handleDelete(item)}
                  accessibilityLabel="Delete route"
                >
                  <Trash2 size={16} color={designPalette.muted} />
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      )}

      {/* Export Viewer Modal */}
      <Modal
        visible={exportModalContent !== null}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setExportModalContent(null)}
      >
        <View style={styles.modalOverlay}>
            <View style={[styles.exportModal, { backgroundColor: p.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: p.text }]}>
                {exportModalContent?.type} Route Export
              </Text>
              <TouchableOpacity accessibilityRole="button" accessibilityLabel="Close route export" style={{ minHeight: 44, minWidth: 44, justifyContent: 'center' }} onPress={() => setExportModalContent(null)}>
                <Text style={[styles.modalCloseText, { color: p.accent }]}>Done</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.exportScroll}>
              <Text style={styles.codeText} selectable={true}>
                {exportModalContent?.content}
              </Text>
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.shareBtn}
                onPress={handleShare}
                activeOpacity={0.8}
              >
                <Share2 size={16} color={designPalette.onAccent} />
                <Text style={styles.shareBtnText}>Share / Copy</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const createStyles = (designPalette: ExpeditionPalette) => StyleSheet.create({
  tools: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingTop: 12 },
  searchBox: { flex: 1, minHeight: 44, borderWidth: 1, borderRadius: 10, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12 },
  searchInput: { flex: 1, paddingVertical: 8, fontSize: 14 },
  sortButton: { minHeight: 44, minWidth: 72, borderWidth: 1, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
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
    fontSize: 24,
    fontWeight: '700',
    color: designPalette.text,
  },
  headerSubtitle: {
    fontSize: 12,
    color: designPalette.muted,
    marginTop: 2,
  },
  listContent: {
    padding: 14,
    paddingBottom: 120,
    gap: 12,
  },
  routeCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: designPalette.border,
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  cardTitleWrap: {
    flex: 1,
    marginRight: 8,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: designPalette.text,
  },
  cardNodes: {
    fontSize: 12,
    color: designPalette.muted,
    marginTop: 2,
  },
  algoPill: {
    backgroundColor: designPalette.raised,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  algoPillText: {
    fontSize: ui.type.caption,
    fontWeight: '700',
    color: designPalette.muted,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 10,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceSubtle,
  },
  metricItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metricText: {
    fontSize: 12,
    fontWeight: '600',
    color: designPalette.text,
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  loadBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: designPalette.accent,
    paddingVertical: 8,
    borderRadius: 6,
  },
  loadBtnText: {
    color: designPalette.onAccent,
    fontSize: 12,
    fontWeight: '700',
  },
  actionIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 6,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: designPalette.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteIconBtn: {
    backgroundColor: designPalette.raised,
    borderColor: '#D5D5D5',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.surfaceSubtle,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: designPalette.text,
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 13,
    color: designPalette.muted,
    textAlign: 'center',
    lineHeight: 18,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    padding: 16,
  },
  exportModal: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    maxHeight: '80%',
    padding: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: designPalette.text,
  },
  modalCloseText: {
    fontSize: 14,
    fontWeight: '700',
    color: designPalette.accent,
  },
  exportScroll: {
    backgroundColor: designPalette.accent,
    borderRadius: 8,
    padding: 12,
    maxHeight: 350,
  },
  codeText: {
    fontSize: ui.type.caption,
    color: designPalette.muted,
    lineHeight: 16,
  },
  modalActions: {
    marginTop: 12,
  },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: designPalette.accent,
    paddingVertical: 12,
    borderRadius: 8,
  },
  shareBtnText: {
    color: designPalette.onAccent,
    fontSize: 13,
    fontWeight: '700',
  },
});

export default SavedRoutesScreen;

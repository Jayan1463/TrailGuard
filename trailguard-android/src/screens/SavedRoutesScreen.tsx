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
} from 'lucide-react-native';
import { savedRoutesStorage } from '../services/storage/savedRoutesStorage';
import { exportToGeoJSON, exportToGPX } from '../services/export/routeExport';
import { SavedRoute } from '../types/trail';
import { colors } from '../theme/colors';

interface SavedRoutesScreenProps {
  onLoadRouteInPlanner?: (route: SavedRoute) => void;
}

export const SavedRoutesScreen: React.FC<SavedRoutesScreenProps> = ({
  onLoadRouteInPlanner,
}) => {
  const [routes, setRoutes] = useState<SavedRoute[]>([]);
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

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Offline Saved Routes</Text>
          <Text style={styles.headerSubtitle}>
            {routes.length} route{routes.length === 1 ? '' : 's'} stored on this device
          </Text>
        </View>
      </View>

      {routes.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconCircle}>
            <Bookmark size={36} color={colors.text.muted} />
          </View>
          <Text style={styles.emptyTitle}>No Saved Routes Yet</Text>
          <Text style={styles.emptySubtitle}>
            Plan a trekking route on the map, then tap “Save Route” to keep it accessible offline anytime during your trek.
          </Text>
        </View>
      ) : (
        <FlatList
          data={routes}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <View style={styles.routeCard}>
              <View style={styles.cardHeader}>
                <View style={styles.cardTitleWrap}>
                  <Text style={styles.cardTitle}>{item.name}</Text>
                  <Text style={styles.cardNodes}>
                    {item.startNodeName} → {item.destinationNodeName}
                  </Text>
                </View>
                <View style={styles.algoPill}>
                  <Text style={styles.algoPillText}>{item.algorithm}</Text>
                </View>
              </View>

              {/* Metrics */}
              <View style={styles.metricsRow}>
                <View style={styles.metricItem}>
                  <TrendingUp size={14} color={colors.primary} />
                  <Text style={styles.metricText}>
                    {item.totalDistanceKm.toFixed(2)} km
                  </Text>
                </View>
                <View style={styles.metricItem}>
                  <Clock size={14} color={colors.secondary} />
                  <Text style={styles.metricText}>
                    {item.estimatedDurationMinutes} mins
                  </Text>
                </View>
                <View style={styles.metricItem}>
                  <Calendar size={14} color="#64748b" />
                  <Text style={styles.metricText}>
                    {formatDate(item.createdAt)}
                  </Text>
                </View>
              </View>

              {/* Action Buttons */}
              <View style={styles.cardActions}>
                {onLoadRouteInPlanner && (
                  <TouchableOpacity
                    style={styles.loadBtn}
                    onPress={() => onLoadRouteInPlanner(item)}
                    activeOpacity={0.8}
                  >
                    <Navigation size={14} color="#ffffff" />
                    <Text style={styles.loadBtnText}>View on Map</Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  style={styles.actionIconBtn}
                  onPress={() => handleExportGeoJSON(item)}
                  accessibilityLabel="Export GeoJSON"
                >
                  <FileCode size={16} color={colors.text.primary} />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.actionIconBtn}
                  onPress={() => handleExportGPX(item)}
                  accessibilityLabel="Export GPX"
                >
                  <FileText size={16} color={colors.text.primary} />
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.actionIconBtn, styles.deleteIconBtn]}
                  onPress={() => handleDelete(item)}
                  accessibilityLabel="Delete route"
                >
                  <Trash2 size={16} color="#dc2626" />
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
          <View style={styles.exportModal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {exportModalContent?.type} Route Export
              </Text>
              <TouchableOpacity onPress={() => setExportModalContent(null)}>
                <Text style={styles.modalCloseText}>Done</Text>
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
                <Share2 size={16} color="#ffffff" />
                <Text style={styles.shareBtnText}>Share / Copy</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  listContent: {
    padding: 14,
    gap: 12,
  },
  routeCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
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
    color: colors.text.primary,
  },
  cardNodes: {
    fontSize: 12,
    color: colors.text.secondary,
    marginTop: 2,
  },
  algoPill: {
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  algoPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#475569',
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
    color: colors.text.primary,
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
    backgroundColor: colors.primary,
    paddingVertical: 8,
    borderRadius: 6,
  },
  loadBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  actionIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 6,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteIconBtn: {
    backgroundColor: '#fef2f2',
    borderColor: '#fecaca',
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
    color: colors.text.primary,
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 13,
    color: colors.text.secondary,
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
    color: colors.text.primary,
  },
  modalCloseText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
  },
  exportScroll: {
    backgroundColor: '#0f172a',
    borderRadius: 8,
    padding: 12,
    maxHeight: 350,
  },
  codeText: {
    fontFamily: 'monospace',
    fontSize: 11,
    color: '#94a3b8',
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
    backgroundColor: colors.primary,
    paddingVertical: 12,
    borderRadius: 8,
  },
  shareBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
});

export default SavedRoutesScreen;

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  Share,
} from 'react-native';
import {
  BookmarkCheck,
  Compass,
  Clock,
  Navigation,
  Share2,
  Trash2,
  Calendar,
  Layers,
} from 'lucide-react-native';
import { colors } from '../theme/colors';
import { Header } from '../components/common/Header';
import {
  getSavedRoutes,
  deleteSavedRoute,
  clearAllSavedRoutes,
} from '../services/storage/savedRoutesStorage';
import { SavedRoute, RouteResult } from '../types/trail';
import { SAMPLE_TRAIL_NETWORK } from '../data/sampleTrailData';

interface SavedRoutesScreenProps {
  onLoadRouteToMap: (route: RouteResult) => void;
}

export const SavedRoutesScreen: React.FC<SavedRoutesScreenProps> = ({
  onLoadRouteToMap,
}) => {
  const [savedRoutes, setSavedRoutes] = useState<SavedRoute[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadRoutes = async () => {
    setIsLoading(true);
    const routes = await getSavedRoutes();
    setSavedRoutes(routes);
    setIsLoading(false);
  };

  useEffect(() => {
    loadRoutes();
  }, []);

  const handleDelete = (id: string, name: string) => {
    Alert.alert('Delete Route', `Are you sure you want to delete "${name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteSavedRoute(id);
          loadRoutes();
        },
      },
    ]);
  };

  const handleClearAll = () => {
    Alert.alert(
      'Clear All Saved Routes',
      'Are you sure you want to delete all offline saved routes?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: async () => {
            await clearAllSavedRoutes();
            loadRoutes();
          },
        },
      ]
    );
  };

  const handleExportGeoJSON = async (route: SavedRoute) => {
    const geoJson = {
      type: 'FeatureCollection',
      metadata: {
        generator: 'TRAILGUARD Mobile',
        exportedAt: new Date().toISOString(),
      },
      features: [
        {
          type: 'Feature',
          geometry: {
            type: 'LineString',
            coordinates: route.routeCoordinates.map(([lat, lng]) => [lng, lat]),
          },
          properties: {
            name: route.name,
            totalDistanceKm: route.totalDistanceKm,
            totalDistanceMeters: route.totalDistanceMeters,
            algorithm: route.algorithm,
            createdAt: route.createdAt,
          },
        },
      ],
    };

    try {
      await Share.share({
        title: route.name,
        message: JSON.stringify(geoJson, null, 2),
      });
    } catch (err: any) {
      Alert.alert('Export Error', err.message);
    }
  };

  const handleInspectOnMap = (saved: SavedRoute) => {
    const nodeMap = new Map(SAMPLE_TRAIL_NETWORK.nodes.map((n) => [n.id, n]));
    const pathNodes = saved.pathNodeIds.map((id) => nodeMap.get(id)!).filter(Boolean);

    const reconstructedResult: RouteResult = {
      success: true,
      status: 'success',
      message: `Loaded saved route: ${saved.name}`,
      algorithm: saved.algorithm,
      pathNodeIds: saved.pathNodeIds,
      pathNodes,
      pathSegments: [],
      steps: [],
      totalDistanceMeters: saved.totalDistanceMeters,
      totalDistanceKm: saved.totalDistanceKm,
      estimatedDurationMinutes: saved.estimatedDurationMinutes,
      walkingSpeedKmH: 4.0,
      routeCoordinates: saved.routeCoordinates,
      statistics: { executionTimeMs: 0, nodesEvaluated: 0, queueOperations: 0 },
    };

    onLoadRouteToMap(reconstructedResult);
  };

  return (
    <View style={styles.container}>
      <Header subtitle="Offline Saved Trekking Routes" />

      <View style={styles.content}>
        {savedRoutes.length === 0 ? (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconCircle}>
              <BookmarkCheck size={36} color={colors.navy400} />
            </View>
            <Text style={styles.emptyTitle}>No Saved Routes</Text>
            <Text style={styles.emptySubtitle}>
              When you plan a trekking route on the Map screen, tap "Save Route" to persist it locally for offline retrieval.
            </Text>
          </View>
        ) : (
          <>
            <View style={styles.listHeader}>
              <Text style={styles.listCountText}>
                {savedRoutes.length} Saved {savedRoutes.length === 1 ? 'Route' : 'Routes'}
              </Text>
              <TouchableOpacity onPress={handleClearAll}>
                <Text style={styles.clearAllText}>Clear All</Text>
              </TouchableOpacity>
            </View>

            <FlatList
              data={savedRoutes}
              keyExtractor={(item) => item.id}
              contentContainerStyle={{ paddingBottom: 24 }}
              renderItem={({ item }) => {
                const dateStr = new Date(item.createdAt).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                });

                return (
                  <View style={styles.routeCard}>
                    <View style={styles.cardHeader}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.routeName} numberOfLines={1}>
                          {item.name}
                        </Text>
                        <Text style={styles.routeNodes} numberOfLines={1}>
                          {item.startNodeName} → {item.destinationNodeName}
                        </Text>
                      </View>
                      <View style={styles.algoBadge}>
                        <Text style={styles.algoBadgeText}>{item.algorithm}</Text>
                      </View>
                    </View>

                    <View style={styles.metricsRow}>
                      <View style={styles.metricItem}>
                        <Compass size={13} color={colors.forest700} />
                        <Text style={styles.metricText}>
                          {item.totalDistanceKm} km ({item.totalDistanceMeters}m)
                        </Text>
                      </View>
                      <View style={styles.metricItem}>
                        <Clock size={13} color={colors.navy600} />
                        <Text style={styles.metricText}>{item.estimatedDurationMinutes} mins</Text>
                      </View>
                      <View style={styles.metricItem}>
                        <Calendar size={13} color={colors.navy500} />
                        <Text style={styles.metricText}>{dateStr}</Text>
                      </View>
                    </View>

                    <View style={styles.cardFooter}>
                      <TouchableOpacity
                        style={styles.loadBtn}
                        onPress={() => handleInspectOnMap(item)}
                      >
                        <Navigation size={13} color={colors.white} />
                        <Text style={styles.loadBtnText}>Inspect on Map</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.exportBtn}
                        onPress={() => handleExportGeoJSON(item)}
                      >
                        <Share2 size={13} color={colors.navy700} />
                        <Text style={styles.exportBtnText}>Export</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.deleteBtn}
                        onPress={() => handleDelete(item.id, item.name)}
                      >
                        <Trash2 size={14} color={colors.dangerRed} />
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              }}
            />
          </>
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
  content: {
    flex: 1,
    padding: 14,
  },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  listCountText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.textSecondary,
    textTransform: 'uppercase',
  },
  clearAllText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.dangerRed,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
  },
  emptyIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.navy100,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  emptySubtitle: {
    fontSize: 12,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 18,
    marginTop: 6,
  },
  routeCard: {
    backgroundColor: colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  routeName: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  routeNodes: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  algoBadge: {
    backgroundColor: colors.forest50,
    borderWidth: 1,
    borderColor: colors.forest700,
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  algoBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: colors.forest800,
    fontFamily: 'monospace',
  },
  metricsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginVertical: 10,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.navy100,
  },
  metricItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metricText: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  loadBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.forest800,
    paddingVertical: 7,
    borderRadius: 6,
    gap: 6,
  },
  loadBtnText: {
    color: colors.white,
    fontSize: 11,
    fontWeight: '700',
  },
  exportBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.navy100,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 7,
    borderRadius: 6,
    gap: 4,
  },
  exportBtnText: {
    color: colors.navy800,
    fontSize: 11,
    fontWeight: '600',
  },
  deleteBtn: {
    padding: 7,
  },
});

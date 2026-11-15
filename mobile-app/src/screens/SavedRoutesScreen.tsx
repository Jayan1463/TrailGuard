import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Bookmark, CalendarDays, ChevronRight, Clock3, MapPinned, MoreHorizontal, Route, Share2, Trash2 } from 'lucide-react-native';
import { Header } from '../components/common/Header';
import { clearAllSavedRoutes, deleteSavedRoute, getSavedRoutes } from '../services/storage/savedRoutesStorage';
import { RouteResult, SavedRoute, TrailNode } from '../types/trail';
import { SAMPLE_TRAIL_NETWORK } from '../data/sampleTrailData';
import { generateGeoJSON, generateGPX } from '../services/export/routeExport';
import { radii, shadows, ThemeColors } from '../theme/colors';
import { useTheme } from '../theme/ThemeContext';

interface Props { onExplore?: () => void; onLoadRouteToMap: (route: RouteResult) => void; }

export const SavedRoutesScreen: React.FC<Props> = ({ onLoadRouteToMap, onExplore }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [routes, setRoutes] = useState<SavedRoute[]>([]);
  const [loading, setLoading] = useState(true);

  const loadRoutes = useCallback(async () => {
    setLoading(true);
    setRoutes(await getSavedRoutes());
    setLoading(false);
  }, []);
  useEffect(() => { loadRoutes(); }, [loadRoutes]);

  const reconstruct = (saved: SavedRoute): RouteResult => {
    const nodeMap = new Map(SAMPLE_TRAIL_NETWORK.nodes.map((node) => [node.id, node]));
    const firstCoordinate = saved.routeCoordinates[0] ?? [saved.sourceCoordinates?.latitude ?? 0, saved.sourceCoordinates?.longitude ?? 0];
    const lastCoordinate = saved.routeCoordinates[saved.routeCoordinates.length - 1] ?? [saved.destinationCoordinates?.latitude ?? 0, saved.destinationCoordinates?.longitude ?? 0];
    const startNode: TrailNode = nodeMap.get(saved.startNodeId) ?? {
      id: saved.startNodeId,
      name: saved.startNodeName,
      lat: saved.sourceCoordinates?.latitude ?? firstCoordinate[0],
      lng: saved.sourceCoordinates?.longitude ?? firstCoordinate[1],
      type: 'trailhead',
    };
    const destinationNode: TrailNode = nodeMap.get(saved.destinationNodeId) ?? {
      id: saved.destinationNodeId,
      name: saved.destinationNodeName,
      lat: saved.destinationCoordinates?.latitude ?? lastCoordinate[0],
      lng: saved.destinationCoordinates?.longitude ?? lastCoordinate[1],
      type: 'destination',
    };
    const intermediateNodes = saved.pathNodeIds.slice(1, -1).map((id) => nodeMap.get(id)).filter((node): node is TrailNode => Boolean(node));
    return {
      success: true,
      status: 'success',
      message: `Loaded saved route: ${saved.name}`,
      algorithm: saved.algorithm,
      pathNodeIds: saved.pathNodeIds,
      pathNodes: [startNode, ...intermediateNodes, destinationNode],
      pathSegments: [],
      steps: [],
      totalDistanceMeters: saved.totalDistanceMeters,
      totalDistanceKm: saved.totalDistanceKm,
      totalOptimizationCost: saved.totalOptimizationCost ?? saved.totalDistanceMeters,
      optimizationCostUnit: saved.optimizationCostUnit ?? 'meters',
      estimatedDurationMinutes: saved.estimatedDurationMinutes,
      walkingSpeedKmH: 4,
      routeCoordinates: saved.routeCoordinates,
      waypoints: saved.waypoints ?? [],
      maxSnapDistanceMeters: saved.maxSnapDistanceMeters ?? 1000,
      datasetId: saved.datasetId ?? SAMPLE_TRAIL_NETWORK.areaName,
      datasetVersion: saved.datasetVersion ?? 'legacy',
      statistics: { executionTimeMs: 0, nodesEvaluated: 0, queueOperations: 0 },
    };
  };

  const exportRoute = async (saved: SavedRoute) => {
    const result = reconstruct(saved);
    Alert.alert('Export route', 'Choose a file format', [
      { text: 'GeoJSON', onPress: async () => Share.share({ title: saved.name, message: generateGeoJSON(result) }) },
      { text: 'GPX', onPress: async () => Share.share({ title: saved.name, message: generateGPX(result) }) },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const remove = (route: SavedRoute) => Alert.alert('Delete saved route?', `“${route.name}” will be removed from this device.`, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: async () => { await deleteSavedRoute(route.id); loadRoutes(); } },
  ]);

  const clearAll = () => Alert.alert('Delete all saved routes?', 'This removes every route stored on this device.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete all', style: 'destructive', onPress: async () => { await clearAllSavedRoutes(); loadRoutes(); } },
  ]);

  return (
    <View style={styles.container}>
      <Header title="Saved routes" subtitle="Your offline trekking library" />
      {loading ? (
        <View style={styles.centerState}><ActivityIndicator color={colors.forest600} /><Text style={styles.stateText}>Loading saved routes…</Text></View>
      ) : routes.length === 0 ? (
        <View style={styles.centerState}>
          <View style={styles.emptyIcon}><Bookmark size={30} color={colors.forest600} /></View>
          <Text style={styles.emptyTitle}>Your routes will live here</Text>
          <Text style={styles.emptyText}>Plan a route on the map, then choose Save route to keep it available offline.</Text>
          <TouchableOpacity style={[styles.primaryAction, { flex: 0, marginTop: 20, paddingHorizontal: 24, minHeight: 48 }]} onPress={onExplore} accessibilityRole="button"><Text style={styles.primaryActionText}>Explore trails</Text></TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={routes}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshing={loading}
          onRefresh={loadRoutes}
          ListHeaderComponent={
            <View style={styles.libraryHeader}>
              <View><Text style={styles.libraryCount}>{routes.length} {routes.length === 1 ? 'route' : 'routes'}</Text><Text style={styles.libraryHint}>Stored locally on this device</Text></View>
              <TouchableOpacity onPress={clearAll} style={styles.clearButton}><Text style={styles.clearText}>Clear all</Text></TouchableOpacity>
            </View>
          }
          renderItem={({ item }) => {
            const date = new Date(item.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
            return (
              <View style={styles.card}>
                <TouchableOpacity style={styles.cardMain} onPress={() => onLoadRouteToMap(reconstruct(item))} activeOpacity={0.78} accessibilityRole="button" accessibilityLabel={`Open ${item.name} on map`}>
                  <View style={styles.routeGlyph}><Route size={20} color={colors.emerald300} /></View>
                  <View style={styles.titleCopy}>
                    <Text style={styles.routeName} numberOfLines={1}>{item.name}</Text>
                    <Text style={styles.routeEndpoints} numberOfLines={1}>{item.startNodeName} → {item.destinationNodeName}</Text>
                  </View>
                  <ChevronRight size={20} color={colors.textLight} />
                </TouchableOpacity>

                <View style={styles.metrics}>
                  <Metric icon={<MapPinned size={14} color={colors.forest600} />} value={`${item.totalDistanceKm} km`} styles={styles} />
                  <Metric icon={<Clock3 size={14} color={colors.infoBlue} />} value={`${item.estimatedDurationMinutes} min`} styles={styles} />
                  <Metric icon={<CalendarDays size={14} color={colors.textMuted} />} value={date} styles={styles} />
                  <View style={styles.algorithmBadge}><Text style={styles.algorithmText}>{item.algorithm}</Text></View>
                </View>

                <View style={styles.cardActions}>
                  <TouchableOpacity style={styles.primaryAction} onPress={() => onLoadRouteToMap(reconstruct(item))}><MapPinned size={16} color="#ffffff" /><Text style={styles.primaryActionText}>View on map</Text></TouchableOpacity>
                  <TouchableOpacity style={styles.secondaryAction} onPress={() => exportRoute(item)} accessibilityLabel="Export saved route"><Share2 size={16} color={colors.textPrimary} /></TouchableOpacity>
                  <TouchableOpacity style={styles.secondaryAction} onPress={() => remove(item)} accessibilityLabel="Delete saved route"><Trash2 size={16} color={colors.dangerRed} /></TouchableOpacity>
                </View>
              </View>
            );
          }}
        />
      )}
    </View>
  );
};

const Metric = ({ icon, value, styles }: { icon: React.ReactNode; value: string; styles: ReturnType<typeof createStyles> }) => <View style={styles.metric}>{icon}<Text style={styles.metricText}>{value}</Text></View>;

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.screenBg },
  centerState: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 38, gap: 10 },
  stateText: { color: colors.textMuted, fontSize: 13 },
  emptyIcon: { width: 68, height: 68, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.forest50, marginBottom: 5 },
  emptyTitle: { color: colors.textPrimary, fontSize: 19, fontWeight: '700', textAlign: 'center' },
  emptyText: { color: colors.textMuted, fontSize: 13, lineHeight: 19, textAlign: 'center' },
  listContent: { padding: 14, paddingBottom: 30 },
  libraryHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, paddingHorizontal: 2 },
  libraryCount: { color: colors.textPrimary, fontSize: 17, fontWeight: '700' },
  libraryHint: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  clearButton: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: radii.pill, backgroundColor: colors.crimson50 },
  clearText: { color: colors.crimson600, fontSize: 12, fontWeight: '700' },
  card: { borderRadius: 20, backgroundColor: colors.cardBg, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border, padding: 13, marginBottom: 12, shadowColor: colors.shadow, ...shadows.soft },
  cardMain: { flexDirection: 'row', alignItems: 'center' },
  routeGlyph: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.forest900, alignItems: 'center', justifyContent: 'center', marginRight: 11 },
  titleCopy: { flex: 1, minWidth: 0 },
  routeName: { color: colors.textPrimary, fontSize: 14.5, fontWeight: '700' },
  routeEndpoints: { color: colors.textMuted, fontSize: 12, marginTop: 3 },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, marginTop: 13, paddingVertical: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  metric: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  metricText: { color: colors.textSecondary, fontSize: 12, fontWeight: '600' },
  algorithmBadge: { marginLeft: 'auto', paddingHorizontal: 8, paddingVertical: 4, borderRadius: radii.pill, backgroundColor: colors.forest50 },
  algorithmText: { color: colors.forest600, fontSize: 12, fontWeight: '800' },
  cardActions: { flexDirection: 'row', gap: 8 },
  primaryAction: { flex: 1, height: 44, borderRadius: radii.md, backgroundColor: colors.forest700, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
  primaryActionText: { color: '#ffffff', fontSize: 12, fontWeight: '800' },
  secondaryAction: { width: 44, height: 44, borderRadius: radii.md, backgroundColor: colors.surfaceMuted, alignItems: 'center', justifyContent: 'center' },
});

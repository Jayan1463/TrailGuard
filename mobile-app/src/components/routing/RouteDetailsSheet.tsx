import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Alert,
  Animated,
  PanResponder,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  BookmarkPlus,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock3,
  Footprints,
  Info,
  Layers3,
  Share2,
  Sparkles,
  X,
} from 'lucide-react-native';
import { RouteResult } from '../../types/trail';
import { generateGeoJSON, generateGPX } from '../../services/export/routeExport';
import { radii, shadows, ThemeColors } from '../../theme/colors';
import { useTheme } from '../../theme/ThemeContext';
import { RouteAlternativesWidget } from '../widgets/RouteAlternativesWidget';

interface Props {
  routeResult: RouteResult;
  comparisonRoute?: RouteResult | null;
  onClearRoute: () => void;
  onSaveRoute: () => void;
  walkingSpeedKmH: number;
  onChangeWalkingSpeed: (speed: number) => void;
}

type SheetLevel = 'collapsed' | 'partial' | 'full';

export const RouteDetailsSheet: React.FC<Props> = ({ routeResult, comparisonRoute, onClearRoute, onSaveRoute, walkingSpeedKmH, onChangeWalkingSpeed }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { height: windowHeight } = useWindowDimensions();
  const heights = useMemo(() => ({ collapsed: 178, partial: Math.min(360, windowHeight * 0.45), full: Math.min(650, windowHeight * 0.76) }), [windowHeight]);
  const [level, setLevel] = useState<SheetLevel>('collapsed');
  const [waypointsExpanded, setWaypointsExpanded] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const animatedHeight = useRef(new Animated.Value(heights.collapsed)).current;
  const startNode = routeResult.pathNodes[0];
  const destinationNode = routeResult.pathNodes[routeResult.pathNodes.length - 1];

  useEffect(() => { AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion); }, []);
  useEffect(() => { animatedHeight.setValue(heights[level]); }, [heights, level, animatedHeight]);

  const snapTo = (next: SheetLevel) => {
    setLevel(next);
    Animated.timing(animatedHeight, { toValue: heights[next], duration: reduceMotion ? 0 : 220, useNativeDriver: false }).start();
  };

  const panResponder = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dy) > 7,
    onPanResponderRelease: (_, gesture) => {
      if (gesture.dy < -45) snapTo(level === 'collapsed' ? 'partial' : 'full');
      else if (gesture.dy > 45) snapTo(level === 'full' ? 'partial' : 'collapsed');
    },
  }), [level, heights, reduceMotion]);

  const share = async (type: 'geojson' | 'gpx') => {
    try {
      const message = type === 'geojson' ? generateGeoJSON(routeResult) : generateGPX(routeResult);
      await Share.share({ title: `TrailGuard: ${startNode?.name} to ${destinationNode?.name}`, message });
    } catch (error: any) { Alert.alert('Export error', error.message); }
  };

  const durationHours = Math.floor(routeResult.estimatedDurationMinutes / 60);
  const durationMinutes = routeResult.estimatedDurationMinutes % 60;
  const distanceLabel = routeResult.totalDistanceMeters < 1000
    ? `${routeResult.totalDistanceMeters} m`
    : `${routeResult.totalDistanceKm} km`;

  return (
    <Animated.View style={[styles.sheet, { height: animatedHeight }]}>
      <View style={styles.dragRegion} {...panResponder.panHandlers}>
        <TouchableOpacity style={styles.dragTouch} onPress={() => snapTo(level === 'collapsed' ? 'partial' : level === 'partial' ? 'full' : 'collapsed')} accessibilityRole="button" accessibilityLabel={`Route details ${level}. Tap to change sheet size`}>
          <View style={styles.handle} />
        </TouchableOpacity>
        <View style={styles.headerRow}>
          <View style={styles.headerCopy}>
            <View style={styles.successRow}>
              <CheckCircle2 size={14} color={colors.forest600} />
              <Text style={styles.successText}>OPTIMAL ROUTE READY</Text>
            </View>
            <Text style={styles.routeTitle} numberOfLines={1}>{startNode?.name} → {destinationNode?.name}</Text>
          </View>
          <TouchableOpacity onPress={onClearRoute} style={styles.closeButton} accessibilityRole="button" accessibilityLabel="Clear route">
            <X size={19} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.summaryRow}>
        <SummaryMetric icon={<Footprints size={16} color={colors.forest600} />} value={distanceLabel} label="TRAIL COST" styles={styles} />
        <View style={styles.summaryDivider} />
        <SummaryMetric icon={<Clock3 size={16} color={colors.infoBlue} />} value={`${durationHours ? `${durationHours}h ` : ''}${durationMinutes}m`} label="ESTIMATED" styles={styles} />
        <View style={styles.summaryDivider} />
        <SummaryMetric icon={<Sparkles size={16} color={colors.warningAmber} />} value={routeResult.algorithm} label="PLANNER" styles={styles} />
      </View>

      {level !== 'collapsed' && (
        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} nestedScrollEnabled>
          {(routeResult.sourceSnap || routeResult.destinationSnap) && (
            <View style={styles.infoBanner}>
              <Info size={16} color={colors.infoBlue} />
              <View style={styles.infoCopy}>
                {routeResult.sourceSnap && <Text style={styles.infoText}>Start: {routeResult.sourceSnap.message}</Text>}
                {routeResult.destinationSnap && <Text style={styles.infoText}>Destination: {routeResult.destinationSnap.message}</Text>}
              </View>
            </View>
          )}

          <Text style={styles.sectionLabel}>WALKING PACE</Text>
          <View style={styles.segmentedControl}>
            {[{ speed: 3, label: 'Leisure' }, { speed: 4, label: 'Moderate' }, { speed: 5, label: 'Brisk' }].map((item) => {
              const active = walkingSpeedKmH === item.speed;
              return (
                <TouchableOpacity key={item.speed} style={[styles.segment, active && styles.segmentActive]} onPress={() => onChangeWalkingSpeed(item.speed)} accessibilityState={{ selected: active }}>
                  <Text style={[styles.segmentValue, active && styles.segmentValueActive]}>{item.speed}.0</Text>
                  <Text style={[styles.segmentLabel, active && styles.segmentValueActive]}>{item.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.detailGrid}>
            <DetailCard label="NETWORK COST" value={`${routeResult.totalDistanceMeters} m`} caption={`${routeResult.pathSegments.length} segments · ${routeResult.pathNodes.length} points`} styles={styles} />
            <DetailCard label="COMPUTATION" value={`${routeResult.statistics.executionTimeMs} ms`} caption={`${routeResult.statistics.nodesEvaluated} nodes evaluated`} styles={styles} />
          </View>

          <View style={styles.accordion}>
            <TouchableOpacity style={styles.accordionHeader} onPress={() => setWaypointsExpanded(!waypointsExpanded)} accessibilityRole="button" accessibilityState={{ expanded: waypointsExpanded }}>
              <View style={styles.accordionTitleRow}>
                <Layers3 size={16} color={colors.textSecondary} />
                <Text style={styles.accordionTitle}>Trail steps ({routeResult.steps.length})</Text>
              </View>
              {waypointsExpanded ? <ChevronUp size={18} color={colors.textMuted} /> : <ChevronDown size={18} color={colors.textMuted} />}
            </TouchableOpacity>
            {waypointsExpanded && routeResult.steps.map((step, index) => (
              <View key={`${step.segmentId}-${index}`} style={styles.stepRow}>
                <View style={styles.stepIndex}><Text style={styles.stepIndexText}>{index + 1}</Text></View>
                <View style={styles.stepCopy}>
                  <Text style={styles.stepName}>{step.segmentName}</Text>
                  <Text style={styles.stepMeta}>{step.fromNode.name} → {step.toNode.name}</Text>
                  <Text style={styles.stepMeta}>{step.distanceMeters} m · {step.difficulty} · {step.status}</Text>
                </View>
              </View>
            ))}
          </View>

          {level === 'full' && (
            <RouteAlternativesWidget
              primaryRoute={routeResult.algorithm === 'A*' ? routeResult : comparisonRoute}
              dijkstraRoute={routeResult.algorithm === 'Dijkstra' ? routeResult : comparisonRoute}
            />
          )}

          <View style={styles.warningCard}>
            <Text style={styles.warningTitle}>Demonstration trail data</Text>
            <Text style={styles.warningText}>Verify conditions with the local land authority before physical wilderness navigation.</Text>
          </View>
        </ScrollView>
      )}

      <View style={styles.actions}>
        <TouchableOpacity style={styles.saveButton} onPress={onSaveRoute} accessibilityRole="button">
          <BookmarkPlus size={17} color="#ffffff" /><Text style={styles.saveText}>Save route</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.exportButton} onPress={() => share('geojson')} accessibilityLabel="Export GeoJSON">
          <Share2 size={16} color={colors.textPrimary} /><Text style={styles.exportText}>GeoJSON</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.exportButton} onPress={() => share('gpx')} accessibilityLabel="Export GPX">
          <Share2 size={16} color={colors.textPrimary} /><Text style={styles.exportText}>GPX</Text>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
};

const SummaryMetric = ({ icon, value, label, styles }: { icon: React.ReactNode; value: string; label: string; styles: ReturnType<typeof createStyles> }) => (
  <View style={styles.summaryMetric}>{icon}<Text style={styles.summaryValue}>{value}</Text><Text style={styles.summaryLabel}>{label}</Text></View>
);

const DetailCard = ({ label, value, caption, styles }: { label: string; value: string; caption: string; styles: ReturnType<typeof createStyles> }) => (
  <View style={styles.detailCard}><Text style={styles.detailLabel}>{label}</Text><Text style={styles.detailValue}>{value}</Text><Text style={styles.detailCaption}>{caption}</Text></View>
);

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  sheet: { marginHorizontal: 8, marginBottom: 6, borderRadius: 24, overflow: 'hidden', backgroundColor: colors.elevatedBg, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border, shadowColor: colors.shadow, ...shadows.raised },
  dragRegion: { paddingHorizontal: 14 },
  dragTouch: { height: 18, alignItems: 'center', justifyContent: 'center' },
  handle: { width: 40, height: 4, borderRadius: 2, backgroundColor: colors.borderDark },
  headerRow: { minHeight: 48, flexDirection: 'row', alignItems: 'center' },
  headerCopy: { flex: 1, minWidth: 0 },
  successRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  successText: { color: colors.forest600, fontSize: 9, letterSpacing: 0.8, fontWeight: '800' },
  routeTitle: { color: colors.textPrimary, fontSize: 15, fontWeight: '700', marginTop: 2 },
  closeButton: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceMuted },
  summaryRow: { height: 62, flexDirection: 'row', alignItems: 'center', marginHorizontal: 12, paddingHorizontal: 6, borderRadius: radii.lg, backgroundColor: colors.surfaceMuted },
  summaryMetric: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  summaryDivider: { width: StyleSheet.hairlineWidth, height: 32, backgroundColor: colors.borderDark },
  summaryValue: { color: colors.textPrimary, fontSize: 13, fontWeight: '800', marginTop: 2 },
  summaryLabel: { color: colors.textMuted, fontSize: 8, fontWeight: '800', letterSpacing: 0.6, marginTop: 1 },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 14, paddingTop: 12, paddingBottom: 14 },
  infoBanner: { flexDirection: 'row', gap: 8, padding: 11, borderRadius: radii.md, backgroundColor: colors.infoBlueLight, marginBottom: 14 },
  infoCopy: { flex: 1, gap: 3 },
  infoText: { color: colors.textSecondary, fontSize: 11.5, lineHeight: 16 },
  sectionLabel: { color: colors.textMuted, fontSize: 9, fontWeight: '800', letterSpacing: 0.9, marginBottom: 7 },
  segmentedControl: { flexDirection: 'row', gap: 5, padding: 4, borderRadius: radii.md, backgroundColor: colors.surfaceMuted, marginBottom: 12 },
  segment: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 10 },
  segmentActive: { backgroundColor: colors.forest700 },
  segmentValue: { color: colors.textPrimary, fontSize: 12, fontWeight: '800' },
  segmentLabel: { color: colors.textMuted, fontSize: 9, marginTop: 1 },
  segmentValueActive: { color: '#ffffff' },
  detailGrid: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  detailCard: { flex: 1, borderRadius: radii.md, padding: 11, backgroundColor: colors.surfaceMuted },
  detailLabel: { color: colors.textMuted, fontSize: 8.5, fontWeight: '800', letterSpacing: 0.6 },
  detailValue: { color: colors.textPrimary, fontSize: 16, fontWeight: '800', marginTop: 4 },
  detailCaption: { color: colors.textMuted, fontSize: 9.5, marginTop: 2 },
  accordion: { borderRadius: radii.md, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border, overflow: 'hidden', marginBottom: 12 },
  accordionHeader: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, backgroundColor: colors.surfaceMuted },
  accordionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  accordionTitle: { color: colors.textPrimary, fontSize: 12.5, fontWeight: '700' },
  stepRow: { flexDirection: 'row', padding: 11, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  stepIndex: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.forest50, marginRight: 9 },
  stepIndexText: { color: colors.forest700, fontSize: 10, fontWeight: '800' },
  stepCopy: { flex: 1 },
  stepName: { color: colors.textPrimary, fontSize: 12, fontWeight: '700' },
  stepMeta: { color: colors.textMuted, fontSize: 10, marginTop: 2, textTransform: 'capitalize' },
  warningCard: { padding: 11, borderRadius: radii.md, backgroundColor: colors.warningAmberLight },
  warningTitle: { color: colors.warningAmber, fontSize: 11, fontWeight: '800' },
  warningText: { color: colors.textSecondary, fontSize: 10.5, lineHeight: 15, marginTop: 2 },
  actions: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 12, paddingVertical: 8, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, backgroundColor: colors.cardBg },
  saveButton: { flex: 1.5, height: 42, borderRadius: radii.md, backgroundColor: colors.forest700, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
  saveText: { color: '#ffffff', fontSize: 12, fontWeight: '800' },
  exportButton: { flex: 1, height: 42, borderRadius: radii.md, backgroundColor: colors.surfaceMuted, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 },
  exportText: { color: colors.textPrimary, fontSize: 10.5, fontWeight: '700' },
});

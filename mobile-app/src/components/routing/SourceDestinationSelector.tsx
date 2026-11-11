import React, { useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, useWindowDimensions, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ChevronDown, ChevronUp, ArrowDown, ArrowUp, ArrowUpDown, LocateFixed, Plus, RotateCcw, Route, X } from 'lucide-react-native';
import { LatLngPoint, RouteSelectionTarget, RoutingAlgorithm } from '../../types/trail';
import { formatCoordinates } from '../../services/geocoding/geocodingService';
import { radii, shadows, ThemeColors } from '../../theme/colors';
import { useTheme } from '../../theme/ThemeContext';

interface Props {
  notice?: string;
  coverageIssue?: string;
  onTryDemo?: () => void;
  sourcePoint: LatLngPoint | null;
  destinationPoint: LatLngPoint | null;
  sourceLabel?: string;
  destinationLabel?: string;
  selectionMode: RouteSelectionTarget;
  onSetSelectionMode: (mode: RouteSelectionTarget) => void;
  waypoints: LatLngPoint[];
  onRemoveWaypoint: (index: number) => void;
  onMoveWaypoint: (index: number, direction: -1 | 1) => void;
  maxSnapDistanceMeters: number;
  onChangeMaxSnapDistance: (meters: number) => void;
  onUseCurrentLocation: () => void;
  onSwapEndpoints: () => void;
  onResetEndpoints: () => void;
  onCalculateRoute: () => void;
  algorithm: RoutingAlgorithm;
  onToggleAlgorithm: () => void;
  isCalculating: boolean;
  hasCurrentLocation: boolean;
}

export const SourceDestinationSelector: React.FC<Props> = (props) => {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [minimized, setMinimized] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const { height } = useWindowDimensions();
  const canCalculate = Boolean(props.sourcePoint && props.destinationPoint && !props.isCalculating && !props.coverageIssue);
  const endpointText = (point: LatLngPoint | null, label: string | undefined, empty: string) =>
    point ? label || formatCoordinates(point.latitude, point.longitude) : empty;

  if (minimized) return <View style={styles.card}>
    <TouchableOpacity accessibilityRole="button" style={styles.optionsToggle} onPress={() => setMinimized(false)} accessibilityLabel="Expand route planner">
      <Text style={styles.heading}>Plan your walk</Text><ChevronUp size={20} color={colors.textSecondary} />
    </TouchableOpacity>
  </View>;

  return (
    <View style={styles.card}>
      <ScrollView style={{ maxHeight: height * 0.48 }} nestedScrollEnabled keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 4 }}>
      <View style={styles.headingRow}>
        <TouchableOpacity accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center', flex: 1 }} onPress={() => setMinimized(true)} accessibilityLabel="Collapse route planner">
          <Text style={styles.eyebrow}>SILVERPINE · DEMO NETWORK</Text>
          <Text style={styles.heading}>Plan your walk ⌄</Text>
        </TouchableOpacity>
        <TouchableOpacity accessibilityRole="button" style={styles.algorithmChip} onPress={props.onTryDemo} accessibilityLabel="Try demo route">
          <Text style={styles.algorithmText}>Try demo</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.guidance}>Routes use sample trails only. Search or tap the map to change a point.</Text>
      {(props.coverageIssue || props.notice) && <View style={styles.notice} accessibilityRole="alert" accessibilityLiveRegion="polite">
        <Text style={styles.noticeTitle}>{props.coverageIssue ? 'Outside demo coverage' : 'Route unavailable'}</Text>
        <Text style={styles.noticeText}>{props.coverageIssue || props.notice}</Text>
        <Text style={styles.noticeText}>Choose points on the Silverpine trails, or tap Try demo above.</Text>
      </View>}
      <View style={styles.endpointBox}>
        <TouchableOpacity accessibilityRole="button"
          style={[styles.endpointRow, props.selectionMode === 'source' && styles.endpointActive]}
          onPress={() => props.onSetSelectionMode('source')}

          accessibilityState={{ selected: props.selectionMode === 'source' }}
        >
          <View style={[styles.marker, styles.startMarker]}><Text style={styles.markerText}>A</Text></View>
          <View style={styles.endpointCopy}>
            <Text style={styles.endpointLabel}>START</Text>
            <Text style={styles.endpointValue} numberOfLines={1}>{endpointText(props.sourcePoint, props.sourceLabel, 'Tap map or use your location')}</Text>
          </View>
          {props.hasCurrentLocation && props.selectionMode === 'source' && (
            <TouchableOpacity accessibilityRole="button" style={styles.inlineAction} onPress={props.onUseCurrentLocation} accessibilityLabel="Use current location as start">
              <LocateFixed size={18} color={colors.infoBlue} />
            </TouchableOpacity>
          )}
        </TouchableOpacity>

        <View style={styles.connector} />

        <TouchableOpacity accessibilityRole="button"
          style={[styles.endpointRow, props.selectionMode === 'destination' && styles.endpointActive]}
          onPress={() => props.onSetSelectionMode('destination')}

          accessibilityState={{ selected: props.selectionMode === 'destination' }}
        >
          <View style={[styles.marker, styles.destinationMarker]}><Text style={styles.markerText}>B</Text></View>
          <View style={styles.endpointCopy}>
            <Text style={styles.endpointLabel}>DESTINATION</Text>
            <Text style={styles.endpointValue} numberOfLines={1}>{endpointText(props.destinationPoint, props.destinationLabel, 'Tap map to choose destination')}</Text>
          </View>
          {props.hasCurrentLocation && props.selectionMode === 'destination' && (
            <TouchableOpacity accessibilityRole="button" style={styles.inlineAction} onPress={props.onUseCurrentLocation} accessibilityLabel="Use current location as destination">
              <LocateFixed size={18} color={colors.infoBlue} />
            </TouchableOpacity>
          )}
        </TouchableOpacity>
      </View>

      <TouchableOpacity accessibilityRole="button" style={styles.optionsToggle} onPress={() => setExpanded(!expanded)} accessibilityState={{ expanded }} accessibilityLabel="Stops and route options">
        <Text style={styles.optionsText}>Stops & options{props.waypoints.length ? ` · ${props.waypoints.length} stops` : ''}</Text>
        {expanded ? <ChevronUp size={18} color={colors.textSecondary} /> : <ChevronDown size={18} color={colors.textSecondary} />}
      </TouchableOpacity>
      {expanded && <View>
      <View style={styles.waypointHeader}>
        <Text style={styles.waypointTitle}>WAYPOINTS ({props.waypoints.length})</Text>
        <TouchableOpacity accessibilityRole="button" style={[styles.addWaypoint, props.selectionMode === 'waypoint' && styles.addWaypointActive]} onPress={() => props.onSetSelectionMode('waypoint')} accessibilityLabel="Add waypoint on map">
          <Plus size={14} color={props.selectionMode === 'waypoint' ? '#ffffff' : colors.forest700} />
          <Text style={[styles.addWaypointText, props.selectionMode === 'waypoint' && styles.addWaypointTextActive]}>{props.selectionMode === 'waypoint' ? 'Tap map' : 'Add'}</Text>
        </TouchableOpacity>
      </View>
      {props.waypoints.map((point, index) => (
        <View key={`${point.latitude}-${point.longitude}-${index}`} style={styles.waypointRow}>
          <View style={styles.waypointMarker}><Text style={styles.waypointMarkerText}>{index + 1}</Text></View>
          <Text style={styles.waypointCoordinate} numberOfLines={1}>{formatCoordinates(point.latitude, point.longitude)}</Text>
          <TouchableOpacity accessibilityRole="button" disabled={index === 0} style={styles.smallAction} onPress={() => props.onMoveWaypoint(index, -1)} accessibilityLabel={`Move waypoint ${index + 1} earlier`}><ArrowUp size={16} color={index === 0 ? colors.textLight : colors.textSecondary} /></TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" disabled={index === props.waypoints.length - 1} style={styles.smallAction} onPress={() => props.onMoveWaypoint(index, 1)} accessibilityLabel={`Move waypoint ${index + 1} later`}><ArrowDown size={16} color={index === props.waypoints.length - 1 ? colors.textLight : colors.textSecondary} /></TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" style={styles.smallAction} onPress={() => props.onRemoveWaypoint(index)} accessibilityLabel={`Remove waypoint ${index + 1}`}><X size={16} color={colors.dangerRed} /></TouchableOpacity>
        </View>
      ))}

      <View style={styles.snapPolicyRow}>
        <View><Text style={styles.waypointTitle}>TRAIL ACCESS LIMIT</Text><Text style={styles.snapHint}>Maximum distance to a trail</Text></View>
        <View style={styles.snapChoices}>
          {[250, 500, 1000].map((meters) => (
            <TouchableOpacity accessibilityRole="button" key={meters} style={[styles.snapChoice, props.maxSnapDistanceMeters === meters && styles.snapChoiceActive]} onPress={() => props.onChangeMaxSnapDistance(meters)}>
              <Text style={[styles.snapChoiceText, props.maxSnapDistanceMeters === meters && styles.snapChoiceTextActive]}>{meters < 1000 ? `${meters}m` : '1km'}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <TouchableOpacity accessibilityRole="button" style={styles.optionsToggle} onPress={props.onToggleAlgorithm} accessibilityLabel={`Routing algorithm ${props.algorithm}`}>
        <Text style={styles.optionsText}>Routing method</Text><Text style={styles.algorithmText}>{props.algorithm}</Text>
      </TouchableOpacity>
      </View>}
      </ScrollView>
      <View style={styles.actionRow}>
        <TouchableOpacity accessibilityRole="button" style={styles.utilityButton} onPress={props.onSwapEndpoints} disabled={!props.sourcePoint || !props.destinationPoint} accessibilityLabel="Swap route endpoints">
          <ArrowUpDown size={17} color={colors.textSecondary} />
          <Text style={styles.utilityText}>Swap</Text>
        </TouchableOpacity>
        <TouchableOpacity accessibilityRole="button" style={styles.utilityButton} onPress={props.onResetEndpoints} accessibilityLabel="Reset route endpoints">
          <RotateCcw size={17} color={colors.textSecondary} />
          <Text style={styles.utilityText}>Reset</Text>
        </TouchableOpacity>
        <TouchableOpacity accessibilityRole="button" style={[styles.routeButton, !canCalculate && styles.routeButtonDisabled]} onPress={() => props.onCalculateRoute()} disabled={!canCalculate}>
          {props.isCalculating ? <ActivityIndicator size="small" color="#ffffff" /> : <Route size={18} color="#ffffff" />}
          <Text style={styles.routeButtonText}>{props.isCalculating ? 'Planning…' : 'Plan route'}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  guidance: { color: colors.textSecondary, fontSize: 12, lineHeight: 17, marginBottom: 10 },
  optionsToggle: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  optionsText: { color: colors.textSecondary, fontSize: 13, fontWeight: '600' },
  smallAction: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  notice: { padding: 12, backgroundColor: colors.warningAmberLight, borderRadius: 12, marginBottom: 10, gap: 4 },
  noticeTitle: { color: colors.textPrimary, fontSize: 14, fontWeight: '700' },
  noticeText: { color: colors.textSecondary, fontSize: 12, lineHeight: 18 },
  card: {
    marginHorizontal: 10, marginBottom: 8, paddingHorizontal: 14, paddingTop: 14, paddingBottom: 14,
    borderRadius: 22, backgroundColor: colors.elevatedBg, borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border, shadowColor: colors.shadow, ...shadows.raised,
  },
  handle: { width: 38, height: 4, borderRadius: 2, backgroundColor: colors.borderDark, alignSelf: 'center', marginBottom: 8 },
  headingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  eyebrow: { color: colors.forest600, fontSize: 11, letterSpacing: 1.1, fontWeight: '800' },
  heading: { color: colors.textPrimary, fontSize: 16, fontWeight: '700', marginTop: 1 },
  algorithmChip: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 7, borderRadius: radii.pill, backgroundColor: colors.forest50, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.forest200 },
  algorithmText: { color: colors.forest600, fontSize: 11, fontWeight: '800' },
  endpointBox: { borderRadius: radii.lg, backgroundColor: colors.surfaceMuted, padding: 5, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  endpointRow: { minHeight: 48, flexDirection: 'row', alignItems: 'center', borderRadius: 13, paddingHorizontal: 8 },
  endpointActive: { backgroundColor: colors.cardBg },
  marker: { width: 28, height: 28, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  startMarker: { backgroundColor: colors.forest700 },
  destinationMarker: { backgroundColor: colors.crimson600 },
  markerText: { color: '#ffffff', fontSize: 12, fontWeight: '800' },
  endpointCopy: { flex: 1, minWidth: 0 },
  endpointLabel: { color: colors.textMuted, fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  endpointValue: { color: colors.textPrimary, fontSize: 14, fontWeight: '600', marginTop: 2 },
  connector: { width: 2, height: 7, backgroundColor: colors.borderDark, marginLeft: 21 },
  waypointHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 9 },
  waypointTitle: { color: colors.textMuted, fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  addWaypoint: { minHeight: 44, paddingHorizontal: 9, borderRadius: radii.pill, backgroundColor: colors.forest50, flexDirection: 'row', alignItems: 'center', gap: 4 },
  addWaypointActive: { backgroundColor: colors.forest700 },
  addWaypointText: { color: colors.forest600, fontSize: 10, fontWeight: '800' },
  addWaypointTextActive: { color: '#ffffff' },
  waypointRow: { minHeight: 36, marginTop: 5, paddingHorizontal: 8, borderRadius: 10, backgroundColor: colors.surfaceMuted, flexDirection: 'row', alignItems: 'center', gap: 2 },
  waypointMarker: { width: 22, height: 22, borderRadius: 8, backgroundColor: colors.warningAmber, alignItems: 'center', justifyContent: 'center' },
  waypointMarkerText: { color: '#ffffff', fontSize: 10, fontWeight: '800' },
  waypointCoordinate: { flex: 1, minWidth: 0, color: colors.textSecondary, fontSize: 12, fontWeight: '600' },
  snapPolicyRow: { flexDirection: 'column', gap: 8, alignItems: 'center', justifyContent: 'space-between', marginTop: 9 },
  snapHint: { color: colors.textLight, fontSize: 11, marginTop: 2 },
  snapChoices: { flexDirection: 'row', gap: 4, padding: 3, borderRadius: radii.pill, backgroundColor: colors.surfaceMuted },
  snapChoice: { minWidth: 44, minHeight: 44, borderRadius: radii.pill, alignItems: 'center', justifyContent: 'center' },
  snapChoiceActive: { backgroundColor: colors.forest700 },
  snapChoiceText: { color: colors.textSecondary, fontSize: 11, fontWeight: '800' },
  snapChoiceTextActive: { color: '#ffffff' },
  inlineAction: { width: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 11 },
  utilityButton: { minHeight: 44, paddingHorizontal: 11, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, borderRadius: radii.md, backgroundColor: colors.surfaceMuted },
  utilityText: { color: colors.textSecondary, fontSize: 11, fontWeight: '700' },
  routeButton: { flex: 1, minHeight: 44, borderRadius: radii.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: colors.forest700 },
  routeButtonDisabled: { backgroundColor: colors.navy400 },
  routeButtonText: { color: '#ffffff', fontSize: 13, fontWeight: '800' },
});

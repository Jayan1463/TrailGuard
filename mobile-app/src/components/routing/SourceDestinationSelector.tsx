import React, { useMemo } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ArrowDown, ArrowUp, ArrowUpDown, LocateFixed, Plus, RotateCcw, Route, X } from 'lucide-react-native';
import { LatLngPoint, RouteSelectionTarget, RoutingAlgorithm } from '../../types/trail';
import { formatCoordinates } from '../../services/geocoding/geocodingService';
import { radii, shadows, ThemeColors } from '../../theme/colors';
import { useTheme } from '../../theme/ThemeContext';

interface Props {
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
  const canCalculate = Boolean(props.sourcePoint && props.destinationPoint && !props.isCalculating);
  const endpointText = (point: LatLngPoint | null, label: string | undefined, empty: string) =>
    point ? label || formatCoordinates(point.latitude, point.longitude) : empty;

  return (
    <View style={styles.card}>
      <View style={styles.handle} />
      <View style={styles.headingRow}>
        <View>
          <Text style={styles.eyebrow}>ROUTE PLANNER</Text>
          <Text style={styles.heading}>Choose two points</Text>
        </View>
        <TouchableOpacity style={styles.algorithmChip} onPress={props.onToggleAlgorithm} accessibilityRole="button" accessibilityLabel={`Routing algorithm ${props.algorithm}`}>
          <Text style={styles.algorithmText}>{props.algorithm}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.endpointBox}>
        <TouchableOpacity
          style={[styles.endpointRow, props.selectionMode === 'source' && styles.endpointActive]}
          onPress={() => props.onSetSelectionMode('source')}
          accessibilityRole="button"
          accessibilityState={{ selected: props.selectionMode === 'source' }}
        >
          <View style={[styles.marker, styles.startMarker]}><Text style={styles.markerText}>A</Text></View>
          <View style={styles.endpointCopy}>
            <Text style={styles.endpointLabel}>START</Text>
            <Text style={styles.endpointValue} numberOfLines={1}>{endpointText(props.sourcePoint, props.sourceLabel, 'Tap map or use your location')}</Text>
          </View>
          {props.hasCurrentLocation && props.selectionMode === 'source' && (
            <TouchableOpacity style={styles.inlineAction} onPress={props.onUseCurrentLocation} accessibilityLabel="Use current location as start">
              <LocateFixed size={18} color={colors.infoBlue} />
            </TouchableOpacity>
          )}
        </TouchableOpacity>

        <View style={styles.connector} />

        <TouchableOpacity
          style={[styles.endpointRow, props.selectionMode === 'destination' && styles.endpointActive]}
          onPress={() => props.onSetSelectionMode('destination')}
          accessibilityRole="button"
          accessibilityState={{ selected: props.selectionMode === 'destination' }}
        >
          <View style={[styles.marker, styles.destinationMarker]}><Text style={styles.markerText}>B</Text></View>
          <View style={styles.endpointCopy}>
            <Text style={styles.endpointLabel}>DESTINATION</Text>
            <Text style={styles.endpointValue} numberOfLines={1}>{endpointText(props.destinationPoint, props.destinationLabel, 'Tap map to choose destination')}</Text>
          </View>
          {props.hasCurrentLocation && props.selectionMode === 'destination' && (
            <TouchableOpacity style={styles.inlineAction} onPress={props.onUseCurrentLocation} accessibilityLabel="Use current location as destination">
              <LocateFixed size={18} color={colors.infoBlue} />
            </TouchableOpacity>
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.waypointHeader}>
        <Text style={styles.waypointTitle}>WAYPOINTS ({props.waypoints.length})</Text>
        <TouchableOpacity style={[styles.addWaypoint, props.selectionMode === 'waypoint' && styles.addWaypointActive]} onPress={() => props.onSetSelectionMode('waypoint')} accessibilityLabel="Add waypoint on map">
          <Plus size={14} color={props.selectionMode === 'waypoint' ? '#ffffff' : colors.forest700} />
          <Text style={[styles.addWaypointText, props.selectionMode === 'waypoint' && styles.addWaypointTextActive]}>{props.selectionMode === 'waypoint' ? 'Tap map' : 'Add'}</Text>
        </TouchableOpacity>
      </View>
      {props.waypoints.map((point, index) => (
        <View key={`${point.latitude}-${point.longitude}-${index}`} style={styles.waypointRow}>
          <View style={styles.waypointMarker}><Text style={styles.waypointMarkerText}>{index + 1}</Text></View>
          <Text style={styles.waypointCoordinate} numberOfLines={1}>{formatCoordinates(point.latitude, point.longitude)}</Text>
          <TouchableOpacity disabled={index === 0} onPress={() => props.onMoveWaypoint(index, -1)} accessibilityLabel={`Move waypoint ${index + 1} earlier`}><ArrowUp size={16} color={index === 0 ? colors.textLight : colors.textSecondary} /></TouchableOpacity>
          <TouchableOpacity disabled={index === props.waypoints.length - 1} onPress={() => props.onMoveWaypoint(index, 1)} accessibilityLabel={`Move waypoint ${index + 1} later`}><ArrowDown size={16} color={index === props.waypoints.length - 1 ? colors.textLight : colors.textSecondary} /></TouchableOpacity>
          <TouchableOpacity onPress={() => props.onRemoveWaypoint(index)} accessibilityLabel={`Remove waypoint ${index + 1}`}><X size={16} color={colors.dangerRed} /></TouchableOpacity>
        </View>
      ))}

      <View style={styles.snapPolicyRow}>
        <View><Text style={styles.waypointTitle}>MAX TRAIL ACCESS</Text><Text style={styles.snapHint}>Strict verified-trail snapping</Text></View>
        <View style={styles.snapChoices}>
          {[250, 500, 1000].map((meters) => (
            <TouchableOpacity key={meters} style={[styles.snapChoice, props.maxSnapDistanceMeters === meters && styles.snapChoiceActive]} onPress={() => props.onChangeMaxSnapDistance(meters)}>
              <Text style={[styles.snapChoiceText, props.maxSnapDistanceMeters === meters && styles.snapChoiceTextActive]}>{meters < 1000 ? `${meters}m` : '1km'}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.actionRow}>
        <TouchableOpacity style={styles.utilityButton} onPress={props.onSwapEndpoints} disabled={!props.sourcePoint || !props.destinationPoint} accessibilityLabel="Swap route endpoints">
          <ArrowUpDown size={17} color={colors.textSecondary} />
          <Text style={styles.utilityText}>Swap</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.utilityButton} onPress={props.onResetEndpoints} accessibilityLabel="Reset route endpoints">
          <RotateCcw size={17} color={colors.textSecondary} />
          <Text style={styles.utilityText}>Reset</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.routeButton, !canCalculate && styles.routeButtonDisabled]} onPress={props.onCalculateRoute} disabled={!canCalculate} accessibilityRole="button">
          {props.isCalculating ? <ActivityIndicator size="small" color="#ffffff" /> : <Route size={18} color="#ffffff" />}
          <Text style={styles.routeButtonText}>{props.isCalculating ? 'Planning…' : 'Plan route'}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  card: {
    marginHorizontal: 10, marginBottom: 8, paddingHorizontal: 14, paddingTop: 8, paddingBottom: 14,
    borderRadius: 22, backgroundColor: colors.elevatedBg, borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border, shadowColor: colors.shadow, ...shadows.raised,
  },
  handle: { width: 38, height: 4, borderRadius: 2, backgroundColor: colors.borderDark, alignSelf: 'center', marginBottom: 8 },
  headingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  eyebrow: { color: colors.forest700, fontSize: 9, letterSpacing: 1.1, fontWeight: '800' },
  heading: { color: colors.textPrimary, fontSize: 16, fontWeight: '700', marginTop: 1 },
  algorithmChip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: radii.pill, backgroundColor: colors.forest50, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.forest200 },
  algorithmText: { color: colors.forest700, fontSize: 11, fontWeight: '800' },
  endpointBox: { borderRadius: radii.lg, backgroundColor: colors.surfaceMuted, padding: 5, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  endpointRow: { minHeight: 48, flexDirection: 'row', alignItems: 'center', borderRadius: 13, paddingHorizontal: 8 },
  endpointActive: { backgroundColor: colors.cardBg },
  marker: { width: 28, height: 28, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  startMarker: { backgroundColor: colors.forest700 },
  destinationMarker: { backgroundColor: colors.crimson600 },
  markerText: { color: '#ffffff', fontSize: 12, fontWeight: '800' },
  endpointCopy: { flex: 1, minWidth: 0 },
  endpointLabel: { color: colors.textMuted, fontSize: 9, fontWeight: '800', letterSpacing: 0.6 },
  endpointValue: { color: colors.textPrimary, fontSize: 12.5, fontWeight: '600', marginTop: 2 },
  connector: { width: 2, height: 7, backgroundColor: colors.borderDark, marginLeft: 21 },
  waypointHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 9 },
  waypointTitle: { color: colors.textMuted, fontSize: 9, fontWeight: '800', letterSpacing: 0.6 },
  addWaypoint: { minHeight: 30, paddingHorizontal: 9, borderRadius: radii.pill, backgroundColor: colors.forest50, flexDirection: 'row', alignItems: 'center', gap: 4 },
  addWaypointActive: { backgroundColor: colors.forest700 },
  addWaypointText: { color: colors.forest700, fontSize: 10, fontWeight: '800' },
  addWaypointTextActive: { color: '#ffffff' },
  waypointRow: { minHeight: 36, marginTop: 5, paddingHorizontal: 8, borderRadius: 10, backgroundColor: colors.surfaceMuted, flexDirection: 'row', alignItems: 'center', gap: 9 },
  waypointMarker: { width: 22, height: 22, borderRadius: 8, backgroundColor: colors.warningAmber, alignItems: 'center', justifyContent: 'center' },
  waypointMarkerText: { color: '#ffffff', fontSize: 10, fontWeight: '800' },
  waypointCoordinate: { flex: 1, minWidth: 0, color: colors.textSecondary, fontSize: 10.5, fontWeight: '600' },
  snapPolicyRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 9 },
  snapHint: { color: colors.textLight, fontSize: 9.5, marginTop: 2 },
  snapChoices: { flexDirection: 'row', gap: 4, padding: 3, borderRadius: radii.pill, backgroundColor: colors.surfaceMuted },
  snapChoice: { minWidth: 38, minHeight: 28, borderRadius: radii.pill, alignItems: 'center', justifyContent: 'center' },
  snapChoiceActive: { backgroundColor: colors.forest700 },
  snapChoiceText: { color: colors.textSecondary, fontSize: 9.5, fontWeight: '800' },
  snapChoiceTextActive: { color: '#ffffff' },
  inlineAction: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 11 },
  utilityButton: { height: 44, paddingHorizontal: 11, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, borderRadius: radii.md, backgroundColor: colors.surfaceMuted },
  utilityText: { color: colors.textSecondary, fontSize: 11, fontWeight: '700' },
  routeButton: { flex: 1, height: 44, borderRadius: radii.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: colors.forest700 },
  routeButtonDisabled: { backgroundColor: colors.navy400 },
  routeButtonText: { color: '#ffffff', fontSize: 13, fontWeight: '800' },
});

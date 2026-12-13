import { ui } from '../../theme/ui';
import type { ExpeditionPalette } from '../../theme/expedition';
import { useExpeditionTheme } from '../../theme/ExpeditionTheme';
import type { DemService } from '../../services/dem/demService';
/**
 * TRAILGUARD Android: Route Details Bottom Sheet
 *
 * Displays calculated route summary (distance, time, travel mode),
 * expandable turn-by-turn instruction list with maneuver icons,
 * and the prominent "Start Navigation" button.
 */

import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import {
  Clock,
  MapPin,
  ChevronUp,
  ChevronDown,
  Navigation,
  CheckCircle,
  Car,
  Footprints,
  Bike,
  CornerUpLeft,
  CornerUpRight,
  ArrowUp,
  RotateCcw,
  Flag,
  Shield,
  Compass,
  Bookmark,
  Mountain,
} from 'lucide-react-native';
import { RealRouteResult, RealRouteStep, LatLngPoint } from '../../types/trail';
import { formatDistance, formatDuration } from '../../services/routing/realRoutingService';
import { TerrainProfileCard } from '../terrain/TerrainProfileCard';
import { RouteChoicesPanel } from './RouteChoicesPanel';
import { TerrainIntelligenceCard } from './TerrainIntelligenceCard';

interface RouteDetailsSheetProps {
  demService?: DemService;
  route: RealRouteResult;
  userLocation?: LatLngPoint | null;
  onStartNavigation: () => void;
  onSaveRoute?: () => void;
  isSaved?: boolean;
  onClose?: () => void;
  onSelectBenchmark?: (coord: LatLngPoint, name: string) => void;
  onLoadMontBlancPreset?: () => void;
  onSelectRouteChoice?: (index: number) => void;
  onExpandedChange?: (expanded: boolean) => void;
}

export const RouteDetailsSheet: React.FC<RouteDetailsSheetProps> = ({
  demService,
  route,
  userLocation,
  onStartNavigation,
  onSaveRoute,
  isSaved = false,
  onSelectBenchmark,
  onLoadMontBlancPreset,
  onSelectRouteChoice,
  onExpandedChange,
}) => {
 const { palette: designPalette } = useExpeditionTheme();
 const styles = React.useMemo(() => createStyles(designPalette), [designPalette]);

  const [isExpanded, setIsExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState<'steps' | 'terrain'>('steps');
  const statusLabel = route.routeSource === 'offTrail' ? 'TERRAIN ROUTE' : 'ROUTE READY';

  const renderStepIcon = (step: RealRouteStep) => {
    const type = step.maneuverType.toLowerCase();
    const modifier = (step.maneuverModifier || '').toLowerCase();

    if (type === 'arrive') return <Flag size={16} color={designPalette.text} />;
    if (modifier.includes('uturn')) return <RotateCcw size={16} color={designPalette.muted} />;
    if (modifier.includes('left')) return <CornerUpLeft size={16} color={designPalette.muted} />;
    if (modifier.includes('right')) return <CornerUpRight size={16} color={designPalette.muted} />;
    return <ArrowUp size={16} color={designPalette.muted} />;
  };

  const renderModeIcon = () => {
    if (route.mode === 'trekking' || route.mode === 'foot') {
      return <Footprints size={16} color={designPalette.text} />;
    }
    if (route.mode === 'mountainBike' || route.mode === 'bike') {
      return <Bike size={16} color={designPalette.text} />;
    }
    if (route.mode === 'jeep') {
      return <Shield size={16} color={designPalette.text} />;
    }
    if (route.mode === 'motorcycle') {
      return <Compass size={16} color={designPalette.text} />;
    }
    return <Car size={16} color={designPalette.text} />;
  };

  return (
    <View style={styles.sheetContainer}>
      <View style={styles.sheetHandle} />
      {/* Top Header Row with Expand Toggle */}
      <TouchableOpacity
        testID="toggle-route-details" accessibilityRole="button" accessibilityState={{ expanded: isExpanded }} accessibilityLabel={isExpanded ? 'Hide route details' : 'Show route details'} style={styles.sheetHeader}
        onPress={() => { const next = !isExpanded; setIsExpanded(next); onExpandedChange?.(next); }}
        activeOpacity={0.8}
      >
        <View style={styles.headerLeft}>
          <View style={styles.statusBadge}>
            <CheckCircle size={14} color={designPalette.text} />
            <Text style={styles.statusBadgeText}>{statusLabel}</Text>
          </View>
          <View style={styles.modeBadge}>
            {renderModeIcon()}
            <Text style={styles.modeBadgeText}>
              {route.mode.toUpperCase()}
            </Text>
          </View>
        </View>

        <View style={styles.expandToggle}>
          <Text style={styles.expandToggleText}>
            {isExpanded ? 'Hide details' : `Details · ${route.steps.length} turns`}
          </Text>
          {isExpanded ? (
            <ChevronDown size={18} color={designPalette.muted} />
          ) : (
            <ChevronUp size={18} color={designPalette.muted} />
          )}
        </View>
      </TouchableOpacity>

      {/* Route summary */}
      <View style={styles.metricRow}>
        <View style={styles.metricStats}>
          <View style={styles.metricCol}>
            <Text style={styles.timeValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.72}>
              {formatDuration(route.estimatedDurationMinutes * 60)}
            </Text>
            <View style={styles.subMetricRow}>
              <Clock size={12} color={designPalette.muted} />
              <Text style={styles.metricLabel} numberOfLines={1}>Est. travel time</Text>
            </View>
          </View>

          <View style={styles.metricDivider} />

          <View style={styles.metricCol}>
            <Text style={styles.distValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78}>
              {route.totalDistanceKm.toFixed(1)}
              <Text style={styles.unitText}> km</Text>
            </Text>
            <View style={styles.subMetricRow}>
              <MapPin size={12} color={designPalette.muted} />
              <Text style={styles.metricLabel} numberOfLines={1}>
                {formatDistance(route.totalDistanceMeters)}
              </Text>
            </View>
          </View>
        </View>

      </View>
      <View style={styles.actionsRow}>
        <TouchableOpacity style={styles.startNavBtn} onPress={onStartNavigation} activeOpacity={0.85} accessibilityRole="button">
          <Navigation size={18} color={designPalette.onAccent} />
          <Text style={styles.startNavText}>Start navigation</Text>
        </TouchableOpacity>
        {onSaveRoute && <TouchableOpacity testID="save-route" accessibilityRole="button" accessibilityLabel={isSaved ? 'Saved to Routes' : 'Save route'} disabled={isSaved} style={[styles.saveRouteBtn, isSaved && styles.savedRouteBtn]} onPress={onSaveRoute}><Bookmark size={18} color={designPalette.text} /><Text style={styles.saveRouteText}>{isSaved ? 'Saved' : 'Save'}</Text></TouchableOpacity>}
      </View>

      {!isExpanded && route.alternativeRoutes && route.alternativeRoutes.length > 1 && <ScrollView style={{ flexShrink: 0 }} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 10 }}>
        {route.alternativeRoutes.map((choice, index) => <TouchableOpacity key={choice.id} accessibilityRole="button" accessibilityState={{ selected: index === (route.activeRouteIndex ?? 0) }} onPress={() => onSelectRouteChoice?.(index)} style={{ padding: 12, borderRadius: 12, borderWidth: 2, borderColor: index === (route.activeRouteIndex ?? 0) ? designPalette.accent : designPalette.border, backgroundColor: designPalette.raised }}>
          <Text style={{ color: designPalette.text, fontWeight: '700' }}>{choice.profileLabel}</Text>
          <Text style={{ color: designPalette.muted, marginTop: 4 }}>{choice.estimatedDurationMinutes} min · {choice.totalDistanceKm} km</Text>
        </TouchableOpacity>)}
      </ScrollView>}

      {/* EXPANDABLE SECTION (Turn-by-turn Steps or DEM Terrain Profile) */}
      {isExpanded && (
        <ScrollView style={styles.expandedWrap} contentContainerStyle={{ paddingBottom: 16 }} showsVerticalScrollIndicator>
          {route.alternativeRoutes && route.alternativeRoutes.length > 0 && <RouteChoicesPanel choices={route.alternativeRoutes} activeChoiceIndex={route.activeRouteIndex ?? 0} onSelectChoice={idx => onSelectRouteChoice?.(idx)} />}
          {/* Tab Selector: Steps vs Terrain Profile */}
          <View style={styles.tabBar}>
            <TouchableOpacity
              style={[styles.tabBtn, activeTab === 'steps' && styles.tabBtnActive]}
              testID="route-directions-tab" accessibilityRole="tab" accessibilityState={{ selected: activeTab === 'steps' }} onPress={() => setActiveTab('steps')}
            >
              <Text style={[styles.tabBtnText, activeTab === 'steps' && styles.tabBtnTextActive]}>
                Directions ({route.steps.length})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tabBtn, activeTab === 'terrain' && styles.tabBtnActive]}
              testID="route-terrain-tab" accessibilityRole="tab" accessibilityState={{ selected: activeTab === 'terrain' }} onPress={() => setActiveTab('terrain')}
            >
              <View style={styles.tabBtnRow}>
                <Mountain size={13} color={activeTab === 'terrain' ? designPalette.accent : designPalette.muted} />
                <Text style={[styles.tabBtnText, activeTab === 'terrain' && styles.tabBtnTextActive]}>
                  Terrain
                </Text>
              </View>
            </TouchableOpacity>
          </View>

          {activeTab === 'steps' ? (
            <View style={[styles.stepsScroll, styles.stepsContent]}>
              <Text style={styles.stepsSectionTitle}>TURN BY TURN</Text>
              {route.steps.map((step, idx) => (
                <View key={`step-${idx}`} style={styles.stepItem}>
                  <View style={styles.stepIconCircle}>
                    {renderStepIcon(step)}
                  </View>

                  <View style={styles.stepInfo}>
                    <Text style={styles.stepInstruction}>{step.instruction}</Text>
                    {step.name ? (
                      <Text style={styles.stepRoadName}>{step.name}</Text>
                    ) : null}
                  </View>

                  <Text style={styles.stepDistance}>
                    {formatDistance(step.distanceMeters)}
                  </Text>
                </View>
              ))}
            </View>
          ) : (
            <View style={[styles.stepsScroll, styles.stepsContent]}>
              {/* Detailed Terrain & Surface Intelligence */}
              <TerrainIntelligenceCard
                route={route}
                selectedMode={route.mode as any}
              />

              {/* Continuous Elevation Profile Graph */}
              <TerrainProfileCard
                demService={demService}
                route={route}
                userLocation={userLocation}
                onSelectBenchmark={onSelectBenchmark}
                onLoadMontBlancPreset={onLoadMontBlancPreset}
              />
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
};

const createStyles = (designPalette: ExpeditionPalette) => StyleSheet.create({
  sheetHandle: { width: 34, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 8, backgroundColor: designPalette.border },
  saveRouteBtn: { width: 90, minHeight: 48, borderWidth: 1, borderColor: designPalette.border, backgroundColor: designPalette.raised, borderRadius: 14, flexDirection: 'row', gap: 5, alignItems: 'center', justifyContent: 'center' },
  savedRouteBtn: { opacity: 0.55 },
  saveRouteText: { fontSize: 12, fontWeight: '700', color: designPalette.text },
  sheetContainer: {
    backgroundColor: designPalette.surface,
    borderRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 14,
    elevation: 8,
    borderWidth: 1,
    borderColor: designPalette.border,
    paddingHorizontal: 18,
    paddingTop: 11,
    paddingBottom: 16,
    maxHeight: 520,
  },
  sheetHeader: {
    flexWrap: 'wrap',
    gap: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: designPalette.raised,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D8D8D8',
    gap: 3,
  },
  statusBadgeText: {
    fontSize: ui.type.caption,
    fontWeight: '700',
    color: designPalette.text,
    letterSpacing: 0.3,
  },
  modeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: designPalette.raised,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    gap: 3,
  },
  modeBadgeText: {
    fontSize: ui.type.caption,
    fontWeight: '700',
    color: designPalette.muted,
  },
  expandToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  expandToggleText: {
    fontSize: 12,
    fontWeight: '600',
    color: designPalette.muted,
  },
  metricRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  metricStats: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  metricCol: {
    flex: 1,
    minWidth: 0,
    alignItems: 'flex-start',
  },
  timeValue: {
    width: '100%',
    fontSize: 22,
    fontWeight: '700',
    color: designPalette.text,
  },
  distValue: {
    width: '100%',
    fontSize: 20,
    fontWeight: '700',
    color: designPalette.text,
  },
  unitText: {
    fontSize: ui.type.caption,
    fontWeight: '700',
  },
  subMetricRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 1,
  },
  metricLabel: {
    flexShrink: 1,
    fontSize: ui.type.caption,
    color: designPalette.muted,
    fontWeight: '500',
  },
  metricDivider: {
    width: 1,
    height: 26,
    backgroundColor: designPalette.border,
  },
  actionsRow: { flexDirection: 'row', gap: 8, marginTop: 14 },
  startNavBtn: {
    flex: 1,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: designPalette.accent,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 14,
    gap: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 3,
  },
  startNavText: {
    color: designPalette.onAccent,
    fontSize: 15,
    fontWeight: '700',
  },
  stepsScroll: {
    marginTop: 14,

    flexShrink: 1,
    borderTopWidth: 1,
    borderTopColor: designPalette.border,
    paddingTop: 8,
  },
  stepsContent: {
    paddingBottom: 16,
    gap: 8,
  },
  stepsSectionTitle: {
    fontSize: ui.type.caption,
    fontWeight: '700',
    color: designPalette.muted,
    textTransform: 'uppercase',
    marginBottom: 4,
    letterSpacing: 0.5,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: designPalette.border,
    gap: 10,
  },
  stepIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: designPalette.raised,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepInfo: {
    flex: 1,
  },
  stepInstruction: {
    fontSize: 14,
    fontWeight: '600',
    color: designPalette.text,
  },
  stepRoadName: {
    fontSize: 12,
    color: designPalette.muted,
    marginTop: 1,
  },
  stepDistance: {
    fontSize: 12,
    fontWeight: '700',
    color: designPalette.muted,
  },
  expandedWrap: {
    marginTop: 10,
    gap: 8,
    flexShrink: 1,
    minHeight: 0,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: designPalette.raised,
    borderRadius: 12,
    padding: 3,
    marginBottom: 6,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 9,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9,
  },
  tabBtnActive: {
    backgroundColor: designPalette.surface,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 2,
  },
  tabBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  tabBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: designPalette.muted,
  },
  tabBtnTextActive: {
    color: designPalette.text,
    fontWeight: '700',
  },
});

export default RouteDetailsSheet;

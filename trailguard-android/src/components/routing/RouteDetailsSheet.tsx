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
import { colors } from '../../theme/colors';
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
  const [isExpanded, setIsExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState<'steps' | 'terrain'>('steps');
  const statusLabel = route.routeSource === 'offTrail' ? 'TERRAIN ROUTE' : 'ROUTE READY';

  const renderStepIcon = (step: RealRouteStep) => {
    const type = step.maneuverType.toLowerCase();
    const modifier = (step.maneuverModifier || '').toLowerCase();

    if (type === 'arrive') return <Flag size={16} color="#171717" />;
    if (modifier.includes('uturn')) return <RotateCcw size={16} color="#5A5A5A" />;
    if (modifier.includes('left')) return <CornerUpLeft size={16} color="#5A5A5A" />;
    if (modifier.includes('right')) return <CornerUpRight size={16} color="#5A5A5A" />;
    return <ArrowUp size={16} color="#5A5A5A" />;
  };

  const renderModeIcon = () => {
    if (route.mode === 'trekking' || route.mode === 'foot') {
      return <Footprints size={16} color="#171717" />;
    }
    if (route.mode === 'mountainBike' || route.mode === 'bike') {
      return <Bike size={16} color="#171717" />;
    }
    if (route.mode === 'jeep') {
      return <Shield size={16} color="#171717" />;
    }
    if (route.mode === 'motorcycle') {
      return <Compass size={16} color="#171717" />;
    }
    return <Car size={16} color="#171717" />;
  };

  return (
    <View style={styles.sheetContainer}>
      <View style={styles.sheetHandle} />
      {/* Top Header Row with Expand Toggle */}
      <TouchableOpacity
        style={styles.sheetHeader}
        onPress={() => { const next = !isExpanded; setIsExpanded(next); onExpandedChange?.(next); }}
        activeOpacity={0.8}
      >
        <View style={styles.headerLeft}>
          <View style={styles.statusBadge}>
            <CheckCircle size={14} color="#171717" />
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
            <ChevronDown size={18} color={colors.text.secondary} />
          ) : (
            <ChevronUp size={18} color={colors.text.secondary} />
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
              <Clock size={12} color={colors.text.secondary} />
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
              <MapPin size={12} color={colors.text.secondary} />
              <Text style={styles.metricLabel} numberOfLines={1}>
                {formatDistance(route.totalDistanceMeters)}
              </Text>
            </View>
          </View>
        </View>

      </View>
      <View style={styles.actionsRow}>
        <TouchableOpacity style={styles.startNavBtn} onPress={onStartNavigation} activeOpacity={0.85} accessibilityRole="button">
          <Navigation size={18} color="#FFFFFF" />
          <Text style={styles.startNavText}>Start navigation</Text>
        </TouchableOpacity>
        {onSaveRoute && <TouchableOpacity testID="save-route" accessibilityRole="button" accessibilityLabel={isSaved ? 'Saved to Routes' : 'Save route'} disabled={isSaved} style={[styles.saveRouteBtn, isSaved && styles.savedRouteBtn]} onPress={onSaveRoute}><Bookmark size={18} color="#171717" /><Text style={styles.saveRouteText}>{isSaved ? 'Saved' : 'Save'}</Text></TouchableOpacity>}
      </View>

      {route.alternativeRoutes && route.alternativeRoutes.length > 1 && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 10 }}>
        {route.alternativeRoutes.map((choice, index) => <TouchableOpacity key={choice.id} accessibilityRole="button" accessibilityState={{ selected: index === (route.activeRouteIndex ?? 0) }} onPress={() => onSelectRouteChoice?.(index)} style={{ padding: 12, borderRadius: 12, borderWidth: 2, borderColor: index === (route.activeRouteIndex ?? 0) ? '#171717' : '#E2E2E2', backgroundColor: '#F7F7F7' }}>
          <Text style={{ color: '#171717', fontWeight: '700' }}>{choice.profileLabel}</Text>
          <Text style={{ color: '#656565', marginTop: 4 }}>{choice.estimatedDurationMinutes} min · {choice.totalDistanceKm} km</Text>
        </TouchableOpacity>)}
      </ScrollView>}

      {/* EXPANDABLE SECTION (Turn-by-turn Steps or DEM Terrain Profile) */}
      {isExpanded && (
        <View style={styles.expandedWrap}>
          {route.alternativeRoutes && route.alternativeRoutes.length > 0 && <RouteChoicesPanel choices={route.alternativeRoutes} activeChoiceIndex={route.activeRouteIndex ?? 0} onSelectChoice={idx => onSelectRouteChoice?.(idx)} />}
          {/* Tab Selector: Steps vs Terrain Profile */}
          <View style={styles.tabBar}>
            <TouchableOpacity
              style={[styles.tabBtn, activeTab === 'steps' && styles.tabBtnActive]}
              onPress={() => setActiveTab('steps')}
            >
              <Text style={[styles.tabBtnText, activeTab === 'steps' && styles.tabBtnTextActive]}>
                Directions ({route.steps.length})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tabBtn, activeTab === 'terrain' && styles.tabBtnActive]}
              onPress={() => setActiveTab('terrain')}
            >
              <View style={styles.tabBtnRow}>
                <Mountain size={13} color={activeTab === 'terrain' ? '#111111' : '#6B6B6B'} />
                <Text style={[styles.tabBtnText, activeTab === 'terrain' && styles.tabBtnTextActive]}>
                  Terrain
                </Text>
              </View>
            </TouchableOpacity>
          </View>

          {activeTab === 'steps' ? (
            <ScrollView
              style={styles.stepsScroll}
              contentContainerStyle={styles.stepsContent}
              showsVerticalScrollIndicator={true}
            >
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
            </ScrollView>
          ) : (
            <ScrollView
              style={styles.stepsScroll}
              contentContainerStyle={styles.stepsContent}
              showsVerticalScrollIndicator={true}
            >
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
            </ScrollView>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  sheetHandle: { width: 34, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 8, backgroundColor: '#DEDFDC' },
  saveRouteBtn: { width: 90, minHeight: 48, borderWidth: 1, borderColor: '#DEDFDC', backgroundColor: '#F5F5F3', borderRadius: 14, flexDirection: 'row', gap: 5, alignItems: 'center', justifyContent: 'center' },
  savedRouteBtn: { opacity: 0.55 },
  saveRouteText: { fontSize: 12, fontWeight: '700', color: '#171717' },
  sheetContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 14,
    elevation: 8,
    borderWidth: 1,
    borderColor: '#E2E2E2',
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
    backgroundColor: '#F4F4F4',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D8D8D8',
    gap: 3,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#111111',
    letterSpacing: 0.3,
  },
  modeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F0F0',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    gap: 3,
  },
  modeBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#404040',
  },
  expandToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  expandToggleText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text.secondary,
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
    color: '#111111',
  },
  distValue: {
    width: '100%',
    fontSize: 20,
    fontWeight: '700',
    color: '#171717',
  },
  unitText: {
    fontSize: 11,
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
    fontSize: 11,
    color: colors.text.secondary,
    fontWeight: '500',
  },
  metricDivider: {
    width: 1,
    height: 26,
    backgroundColor: '#E2E2E2',
  },
  actionsRow: { flexDirection: 'row', gap: 8, marginTop: 14 },
  startNavBtn: {
    flex: 1,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#171717',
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
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  stepsScroll: {
    marginTop: 14,
    maxHeight: 300,
    flexShrink: 1,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
    paddingTop: 8,
  },
  stepsContent: {
    paddingBottom: 16,
    gap: 8,
  },
  stepsSectionTitle: {
    fontSize: 10,
    fontWeight: '700',
    color: '#6B6B6B',
    textTransform: 'uppercase',
    marginBottom: 4,
    letterSpacing: 0.5,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F7F7F7',
    gap: 10,
  },
  stepIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F0F0F0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepInfo: {
    flex: 1,
  },
  stepInstruction: {
    fontSize: 14,
    fontWeight: '600',
    color: '#171717',
  },
  stepRoadName: {
    fontSize: 12,
    color: '#6B6B6B',
    marginTop: 1,
  },
  stepDistance: {
    fontSize: 12,
    fontWeight: '700',
    color: '#404040',
  },
  expandedWrap: {
    marginTop: 10,
    gap: 8,
    flexShrink: 1,
    minHeight: 0,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#F0F0F0',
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
    backgroundColor: '#ffffff',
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
    color: '#6B6B6B',
  },
  tabBtnTextActive: {
    color: '#171717',
    fontWeight: '700',
  },
});

export default RouteDetailsSheet;

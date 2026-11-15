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
} from 'lucide-react-native';
import { RealRouteResult, RealRouteStep, LatLngPoint } from '../../types/trail';
import { colors } from '../../theme/colors';
import { formatDistance, formatDuration } from '../../services/routing/realRoutingService';
import { TerrainProfileCard } from '../terrain/TerrainProfileCard';
import { RouteChoicesPanel } from './RouteChoicesPanel';
import { TerrainIntelligenceCard } from './TerrainIntelligenceCard';
import { Mountain } from 'lucide-react-native';

interface RouteDetailsSheetProps {
  demService?: DemService;
  route: RealRouteResult;
  userLocation?: LatLngPoint | null;
  onStartNavigation: () => void;
  onClose?: () => void;
  onSelectBenchmark?: (coord: LatLngPoint, name: string) => void;
  onLoadMontBlancPreset?: () => void;
  onSelectRouteChoice?: (index: number) => void;
}

export const RouteDetailsSheet: React.FC<RouteDetailsSheetProps> = ({
  demService,
  route,
  userLocation,
  onStartNavigation,
  onSelectBenchmark,
  onLoadMontBlancPreset,
  onSelectRouteChoice,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState<'steps' | 'terrain'>('steps');
  const statusLabel = route.routeSource === 'offTrail' ? 'TERRAIN ROUTE READY' : 'REAL ROUTE READY';

  const renderStepIcon = (step: RealRouteStep) => {
    const type = step.maneuverType.toLowerCase();
    const modifier = (step.maneuverModifier || '').toLowerCase();

    if (type === 'arrive') return <Flag size={16} color="#15803d" />;
    if (modifier.includes('uturn')) return <RotateCcw size={16} color="#475569" />;
    if (modifier.includes('left')) return <CornerUpLeft size={16} color="#475569" />;
    if (modifier.includes('right')) return <CornerUpRight size={16} color="#475569" />;
    return <ArrowUp size={16} color="#475569" />;
  };

  const renderModeIcon = () => {
    if (route.mode === 'trekking' || route.mode === 'foot') {
      return <Footprints size={16} color="#15803d" />;
    }
    if (route.mode === 'mountainBike' || route.mode === 'bike') {
      return <Bike size={16} color="#15803d" />;
    }
    if (route.mode === 'jeep') {
      return <Shield size={16} color="#15803d" />;
    }
    if (route.mode === 'motorcycle') {
      return <Compass size={16} color="#15803d" />;
    }
    return <Car size={16} color="#15803d" />;
  };

  return (
    <View style={styles.sheetContainer}>
      {/* Top Header Row with Expand Toggle */}
      <TouchableOpacity
        style={styles.sheetHeader}
        onPress={() => setIsExpanded(!isExpanded)}
        activeOpacity={0.8}
      >
        <View style={styles.headerLeft}>
          <View style={styles.statusBadge}>
            <CheckCircle size={14} color="#15803d" />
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
            {isExpanded ? 'Hide Steps' : `${route.steps.length} Steps`}
          </Text>
          {isExpanded ? (
            <ChevronDown size={18} color={colors.text.secondary} />
          ) : (
            <ChevronUp size={18} color={colors.text.secondary} />
          )}
        </View>
      </TouchableOpacity>

      {/* MULTI-CHOICE ALTERNATIVE ROUTES PANEL */}
      {route.alternativeRoutes && route.alternativeRoutes.length > 0 && (
        <RouteChoicesPanel
          choices={route.alternativeRoutes}
          activeChoiceIndex={route.activeRouteIndex ?? 0}
          onSelectChoice={(idx) => {
            if (onSelectRouteChoice) {
              onSelectRouteChoice(idx);
            }
          }}
        />
      )}

      {/* Main Metric Banner */}
      <View style={styles.metricRow}>
        <View style={styles.metricStats}>
          <View style={styles.metricCol}>
            <Text style={styles.timeValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.72}>
              {formatDuration(route.estimatedDurationMinutes * 60)}
            </Text>
            <View style={styles.subMetricRow}>
              <Clock size={12} color={colors.text.secondary} />
              <Text style={styles.metricLabel} numberOfLines={1}>Est. Travel Time</Text>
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

        {/* PROMINENT START NAVIGATION BUTTON */}
        <TouchableOpacity
          style={styles.startNavBtn}
          onPress={onStartNavigation}
          activeOpacity={0.85}
        >
          <Navigation size={18} color="#ffffff" />
          <Text style={styles.startNavText}>Start Navigation</Text>
        </TouchableOpacity>
      </View>

      {/* EXPANDABLE SECTION (Turn-by-turn Steps or DEM Terrain Profile) */}
      {isExpanded && (
        <View style={styles.expandedWrap}>
          {/* Tab Selector: Steps vs Terrain Profile */}
          <View style={styles.tabBar}>
            <TouchableOpacity
              style={[styles.tabBtn, activeTab === 'steps' && styles.tabBtnActive]}
              onPress={() => setActiveTab('steps')}
            >
              <Text style={[styles.tabBtnText, activeTab === 'steps' && styles.tabBtnTextActive]}>
                Steps ({route.steps.length})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tabBtn, activeTab === 'terrain' && styles.tabBtnActive]}
              onPress={() => setActiveTab('terrain')}
            >
              <View style={styles.tabBtnRow}>
                <Mountain size={13} color={activeTab === 'terrain' ? '#15803d' : '#64748b'} />
                <Text style={[styles.tabBtnText, activeTab === 'terrain' && styles.tabBtnTextActive]}>
                  Terrain & DEM Profile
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
              <Text style={styles.stepsSectionTitle}>Turn-by-Turn Navigation Steps</Text>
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
  sheetContainer: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 8,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 10,
    maxHeight: 520,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0fdf4',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: '#bbf7d0',
    gap: 3,
  },
  statusBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#15803d',
    letterSpacing: 0.3,
  },
  modeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
    gap: 3,
  },
  modeBadgeText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#334155',
  },
  expandToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  expandToggleText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.text.secondary,
  },
  metricRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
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
    fontSize: 17,
    fontWeight: '900',
    color: '#15803d',
  },
  distValue: {
    width: '100%',
    fontSize: 15,
    fontWeight: '800',
    color: '#0f172a',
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
    fontSize: 9,
    color: colors.text.secondary,
    fontWeight: '500',
  },
  metricDivider: {
    width: 1,
    height: 26,
    backgroundColor: '#e2e8f0',
  },
  startNavBtn: {
    width: '47%',
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 8,
    gap: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 3,
  },
  startNavText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
  stepsScroll: {
    marginTop: 14,
    maxHeight: 240,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    paddingTop: 8,
  },
  stepsContent: {
    paddingBottom: 16,
    gap: 8,
  },
  stepsSectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748b',
    textTransform: 'uppercase',
    marginBottom: 4,
    letterSpacing: 0.5,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f8fafc',
    gap: 10,
  },
  stepIconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepInfo: {
    flex: 1,
  },
  stepInstruction: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0f172a',
  },
  stepRoadName: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 1,
  },
  stepDistance: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },
  expandedWrap: {
    marginTop: 10,
    gap: 8,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#f1f5f9',
    borderRadius: 8,
    padding: 3,
    marginBottom: 6,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 6,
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
    fontSize: 11,
    fontWeight: '600',
    color: '#64748b',
  },
  tabBtnTextActive: {
    color: '#0f172a',
    fontWeight: '700',
  },
});

export default RouteDetailsSheet;

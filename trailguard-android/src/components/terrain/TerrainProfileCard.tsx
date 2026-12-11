/**
 * TRAILGUARD Android: Real DEM Terrain & Elevation Profile Component
 *
 * Visualizes genuine Copernicus DEM GLO-30 elevation data:
 * - Continuous SVG elevation profile chart (elevation vs. distance)
 * - Key terrain metrics (min/max elevation, cumulative climb/descent, steepness grades)
 * - Coverage boundary indicator with quick-load presets for the Mont Blanc study area
 * - Real-time point elevation inspector for known alpine landmarks
 */

import React, { useMemo, useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import Svg, { Path, Defs, LinearGradient, Stop, Circle, Text as SvgText } from 'react-native-svg';
import {
  Mountain,
  TrendingUp,
  TrendingDown,
  Activity,
  AlertCircle,
  Compass,
  CheckCircle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react-native';
import { LatLngPoint, RealRouteResult } from '../../types/trail';
import { demService as defaultDemService, DemService, BENCHMARK_LANDMARKS } from '../../services/dem/demService';
import { TerrainSummary } from '../../types/dem';
import { colors } from '../../theme/colors';

interface TerrainProfileCardProps {
  demService?: DemService;
  route?: RealRouteResult | null;
  userLocation?: LatLngPoint | null;
  onSelectBenchmark?: (coord: LatLngPoint, name: string) => void;
  onLoadMontBlancPreset?: () => void;
}

export const TerrainProfileCard: React.FC<TerrainProfileCardProps> = ({
  demService = defaultDemService,
  route,
  userLocation,
  onSelectBenchmark,
  onLoadMontBlancPreset,
}) => {
  const [showBenchmarks, setShowBenchmarks] = useState(false);

  // Compute terrain summary from genuine DEM
  const terrainSummary: TerrainSummary = useMemo(() => {
    if (!route || !route.routeCoordinates || route.routeCoordinates.length < 2) {
      return demService.generateRouteProfile([]);
    }
    return demService.generateRouteProfile(route.routeCoordinates);
  }, [route, demService]);

  // Current user elevation lookup if inside study area
  const userElevation = useMemo(() => {
    if (!userLocation) return null;
    return demService.getElevationAtPoint(userLocation);
  }, [userLocation, demService]);

  // Build SVG path for elevation profile
  const { svgPath, fillPath, chartWidth, chartHeight, minE, maxE } = useMemo(() => {
    const width = 320;
    const height = 110;
    const points = terrainSummary.profilePoints;

    if (!points || points.length < 2) {
      return { svgPath: '', fillPath: '', chartWidth: width, chartHeight: height, minE: 0, maxE: 0 };
    }

    const minElev = terrainSummary.minElevationMeters;
    const maxElev = terrainSummary.maxElevationMeters;
    const elevRange = Math.max(20, maxElev - minElev);
    const maxDist = points[points.length - 1].distanceMeters;

    const coords: [number, number][] = points.map((p) => {
      const x = maxDist > 0 ? (p.distanceMeters / maxDist) * (width - 24) + 12 : 12;
      const y = height - 16 - ((p.elevationMeters - minElev) / elevRange) * (height - 32);
      return [x, y];
    });

    let pathD = `M ${coords[0][0].toFixed(1)} ${coords[0][1].toFixed(1)}`;
    for (let i = 1; i < coords.length; i++) {
      pathD += ` L ${coords[i][0].toFixed(1)} ${coords[i][1].toFixed(1)}`;
    }

    const fillD = `${pathD} L ${coords[coords.length - 1][0].toFixed(1)} ${height - 6} L ${coords[0][0].toFixed(1)} ${height - 6} Z`;

    return {
      svgPath: pathD,
      fillPath: fillD,
      chartWidth: width,
      chartHeight: height,
      minE: minElev,
      maxE: maxElev,
    };
  }, [terrainSummary]);

  return (
    <View style={styles.cardContainer}>
      {/* Header Row */}
      <View style={styles.headerRow}>
        <View style={styles.headerTitleRow}>
          <Mountain size={18} color={colors.primary} />
          <Text style={styles.headerTitle}>Real DEM Terrain Profile</Text>
        </View>
        <View style={styles.demBadge}>
          <Text style={styles.demBadgeText}>COPERNICUS DEM 30m</Text>
        </View>
      </View>

      {/* User Elevation Banner if inside study area */}
      {userElevation && userElevation.isInsideCoverage && userElevation.elevationMeters !== null && (
        <View style={styles.userElevBanner}>
          <Compass size={14} color="#111111" />
          <Text style={styles.userElevText}>
            Current GPS Altitude: <Text style={styles.bold}>{userElevation.elevationMeters} m</Text>
            {userElevation.landmarkName ? ` (near ${userElevation.landmarkName})` : ''}
          </Text>
        </View>
      )}

      {/* CASE A: Active route has DEM coverage */}
      {terrainSummary.hasCoverage ? (
        <View style={styles.contentWrap}>
          {/* SVG Elevation Chart */}
          <View style={styles.chartWrapper}>
            <Svg width="100%" height={chartHeight} viewBox={`0 0 ${chartWidth} ${chartHeight}`}>
              <Defs>
                <LinearGradient id="elevGrad" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0%" stopColor="#111111" stopOpacity="0.45" />
                  <Stop offset="100%" stopColor="#111111" stopOpacity="0.05" />
                </LinearGradient>
              </Defs>

              {/* Area Fill */}
              {fillPath ? <Path d={fillPath} fill="url(#elevGrad)" /> : null}

              {/* Profile Outline Stroke */}
              {svgPath ? (
                <Path
                  d={svgPath}
                  stroke="#111111"
                  strokeWidth="2.5"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ) : null}

              {/* Min and Max Altitude Text Markers */}
              <SvgText x="14" y="16" fill="#111111" fontSize="10" fontWeight="bold">
                Max: {maxE}m
              </SvgText>
              <SvgText x="14" y={chartHeight - 8} fill="#6B6B6B" fontSize="10" fontWeight="bold">
                Min: {minE}m
              </SvgText>
            </Svg>
          </View>

          {/* Terrain Metrics Grid */}
          <View style={styles.metricsGrid}>
            <View style={styles.metricCell}>
              <View style={styles.metricLabelRow}>
                <TrendingUp size={12} color="#111111" />
                <Text style={styles.metricLabel}>Gain (+)</Text>
              </View>
              <Text style={styles.metricVal}>+{terrainSummary.elevationGainMeters} m</Text>
            </View>

            <View style={styles.metricCell}>
              <View style={styles.metricLabelRow}>
                <TrendingDown size={12} color="#444444" />
                <Text style={styles.metricLabel}>Loss (-)</Text>
              </View>
              <Text style={styles.metricVal}>-{terrainSummary.elevationLossMeters} m</Text>
            </View>

            <View style={styles.metricCell}>
              <View style={styles.metricLabelRow}>
                <Activity size={12} color="#444444" />
                <Text style={styles.metricLabel}>Avg Slope</Text>
              </View>
              <Text style={styles.metricVal}>{terrainSummary.averageSlopePercent}%</Text>
            </View>

            <View style={styles.metricCell}>
              <View style={styles.metricLabelRow}>
                <Mountain size={12} color="#555555" />
                <Text style={styles.metricLabel}>Peak Grade</Text>
              </View>
              <Text style={styles.metricVal}>{terrainSummary.maxSlopePercent}%</Text>
            </View>
          </View>
        </View>
      ) : (
        /* CASE B: Outside coverage boundary */
        <View style={styles.boundaryNoticeCard}>
          <View style={styles.boundaryHeader}>
            <AlertCircle size={16} color="#444444" />
            <Text style={styles.boundaryTitle}>DEM Study Area Boundary Notice</Text>
          </View>
          <Text style={styles.boundaryDesc}>
            The active 30m DEM raster dataset covers the{' '}
            <Text style={styles.bold}>Mont Blanc & Chamonix Massif</Text> [45.75°N–46.00°N, 6.70°E–7.05°E].
            Standard road navigation remains available worldwide.
          </Text>

          {onLoadMontBlancPreset && (
            <TouchableOpacity
              style={styles.presetButton}
              onPress={onLoadMontBlancPreset}
              activeOpacity={0.8}
            >
              <CheckCircle size={14} color="#ffffff" />
              <Text style={styles.presetButtonText}>
                Plan Route in Mont Blanc Study Area
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Collapsible Benchmark Landmarks Inspector */}
      <TouchableOpacity
        style={styles.benchmarkToggle}
        onPress={() => setShowBenchmarks(!showBenchmarks)}
        activeOpacity={0.7}
      >
        <Text style={styles.benchmarkToggleText}>
          {showBenchmarks ? 'Hide Study Area Benchmarks' : 'Inspect Benchmark Alpine Summits'}
        </Text>
        {showBenchmarks ? (
          <ChevronUp size={16} color={colors.text.secondary} />
        ) : (
          <ChevronDown size={16} color={colors.text.secondary} />
        )}
      </TouchableOpacity>

      {showBenchmarks && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.benchmarkList}>
          {BENCHMARK_LANDMARKS.map((lm) => {
            const elevRes = demService.getElevationAtPoint({
              latitude: lm.latitude,
              longitude: lm.longitude,
            });
            return (
              <TouchableOpacity
                key={lm.name}
                style={styles.landmarkChip}
                onPress={() =>
                  onSelectBenchmark?.(
                    { latitude: lm.latitude, longitude: lm.longitude },
                    lm.name
                  )
                }
                activeOpacity={0.75}
              >
                <Text style={styles.landmarkName}>{lm.name}</Text>
                <Text style={styles.landmarkElev}>
                  DEM: <Text style={styles.bold}>{elevRes.elevationMeters}m</Text> (True: {lm.officialElevationMeters}m)
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E2E2',
    padding: 12,
    marginTop: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headerTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#171717',
  },
  demBadge: {
    backgroundColor: '#F4F4F4',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#D8D8D8',
  },
  demBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#111111',
    letterSpacing: 0.3,
  },
  userElevBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F7F7F7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginBottom: 8,
    gap: 6,
  },
  userElevText: {
    fontSize: 11,
    color: '#404040',
  },
  contentWrap: {
    gap: 8,
  },
  chartWrapper: {
    backgroundColor: '#F7F7F7',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#F0F0F0',
    overflow: 'hidden',
    paddingTop: 4,
  },
  metricsGrid: {
    flexDirection: 'row',
    gap: 6,
    justifyContent: 'space-between',
  },
  metricCell: {
    flex: 1,
    backgroundColor: '#F7F7F7',
    padding: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#F0F0F0',
    alignItems: 'center',
  },
  metricLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginBottom: 2,
  },
  metricLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#6B6B6B',
  },
  metricVal: {
    fontSize: 12,
    fontWeight: '800',
    color: '#171717',
  },
  boundaryNoticeCard: {
    backgroundColor: '#f4f4f4',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#dddddd',
    padding: 10,
    gap: 6,
  },
  boundaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  boundaryTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#444444',
  },
  boundaryDesc: {
    fontSize: 11,
    color: '#404040',
    lineHeight: 15,
  },
  presetButton: {
    backgroundColor: '#444444',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 6,
    marginTop: 4,
    gap: 6,
  },
  presetButtonText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
  benchmarkToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    marginTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  benchmarkToggleText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.text.secondary,
  },
  benchmarkList: {
    flexDirection: 'row',
    marginTop: 6,
  },
  landmarkChip: {
    backgroundColor: '#F0F0F0',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 5,
    marginRight: 6,
    borderWidth: 1,
    borderColor: '#E2E2E2',
  },
  landmarkName: {
    fontSize: 11,
    fontWeight: '700',
    color: '#171717',
  },
  landmarkElev: {
    fontSize: 10,
    color: '#6B6B6B',
    marginTop: 1,
  },
  bold: {
    fontWeight: '700',
    color: '#171717',
  },
});

export default TerrainProfileCard;

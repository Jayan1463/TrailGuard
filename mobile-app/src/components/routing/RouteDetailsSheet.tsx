import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Share,
  Alert,
} from 'react-native';
import {
  Compass,
  Footprints,
  Clock,
  Layers,
  Zap,
  BookmarkPlus,
  Share2,
  X,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  Info,
  CheckCircle2,
} from 'lucide-react-native';
import { colors } from '../../theme/colors';
import { RouteResult } from '../../types/trail';
import { generateGeoJSON, generateGPX } from '../../services/export/routeExport';
import { RouteAlternativesWidget } from '../widgets/RouteAlternativesWidget';

interface RouteDetailsSheetProps {
  routeResult: RouteResult;
  onClearRoute: () => void;
  onSaveRoute: () => void;
  walkingSpeedKmH: number;
  onChangeWalkingSpeed: (speed: number) => void;
}

export const RouteDetailsSheet: React.FC<RouteDetailsSheetProps> = ({
  routeResult,
  onClearRoute,
  onSaveRoute,
  walkingSpeedKmH,
  onChangeWalkingSpeed,
}) => {
  const [isWaypointsExpanded, setIsWaypointsExpanded] = useState(false);

  const startNode = routeResult.pathNodes[0];
  const destNode = routeResult.pathNodes[routeResult.pathNodes.length - 1];

  const handleShareGeoJSON = async () => {
    try {
      const geoJson = generateGeoJSON(routeResult);
      await Share.share({
        title: `TRAILGUARD Route: ${startNode?.name} to ${destNode?.name}`,
        message: geoJson,
      });
    } catch (err: any) {
      Alert.alert('Export Error', err.message);
    }
  };

  const handleShareGPX = async () => {
    try {
      const gpx = generateGPX(routeResult);
      await Share.share({
        title: `TRAILGUARD Route: ${startNode?.name} to ${destNode?.name}`,
        message: gpx,
      });
    } catch (err: any) {
      Alert.alert('Export Error', err.message);
    }
  };

  return (
    <View style={styles.sheetContainer}>
      {/* Sheet Drag Handle / Header */}
      <View style={styles.headerRow}>
        <View style={styles.titleGroup}>
          <View style={styles.statusBadge}>
            <CheckCircle2 size={14} color={colors.forest700} />
            <Text style={styles.statusBadgeText}>Shortest Suitable Route</Text>
          </View>
          <Text style={styles.routeTitle} numberOfLines={1}>
            {startNode?.name} → {destNode?.name}
          </Text>
        </View>

        <TouchableOpacity onPress={onClearRoute} style={styles.closeBtn}>
          <X size={18} color={colors.navy600} />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollBody} showsVerticalScrollIndicator={false}>
        {/* Snapping Explanation Alert */}
        {(routeResult.sourceSnap || routeResult.destinationSnap) && (
          <View style={styles.snapBanner}>
            <Info size={14} color={colors.infoBlue} style={{ marginTop: 2 }} />
            <View style={{ flex: 1 }}>
              {routeResult.sourceSnap && (
                <Text style={styles.snapText}>
                  • Start: {routeResult.sourceSnap.message}
                </Text>
              )}
              {routeResult.destinationSnap && (
                <Text style={styles.snapText}>
                  • Dest: {routeResult.destinationSnap.message}
                </Text>
              )}
            </View>
          </View>
        )}

        {/* Primary Metrics Grid */}
        <View style={styles.metricsGrid}>
          {/* Distance */}
          <View style={styles.metricCard}>
            <View style={styles.metricLabelRow}>
              <Compass size={14} color={colors.forest700} />
              <Text style={styles.metricLabel}>Distance</Text>
            </View>
            <Text style={styles.metricValue}>
              {routeResult.totalDistanceKm} <Text style={styles.metricUnit}>km</Text>
            </Text>
            <Text style={styles.metricSub}>({routeResult.totalDistanceMeters}m on trail)</Text>
          </View>

          {/* Duration */}
          <View style={styles.metricCard}>
            <View style={styles.metricLabelRow}>
              <Footprints size={14} color={colors.forest700} />
              <Text style={styles.metricLabel}>Est. Time</Text>
            </View>
            <Text style={styles.metricValue}>
              {Math.floor(routeResult.estimatedDurationMinutes / 60) > 0 &&
                `${Math.floor(routeResult.estimatedDurationMinutes / 60)}h `}
              {routeResult.estimatedDurationMinutes % 60}m
            </Text>
            <Text style={styles.metricSub}>At {walkingSpeedKmH} km/h pace</Text>
          </View>

          {/* Segments */}
          <View style={styles.metricCard}>
            <View style={styles.metricLabelRow}>
              <Layers size={14} color={colors.navy600} />
              <Text style={styles.metricLabel}>Segments</Text>
            </View>
            <Text style={styles.metricValue}>{routeResult.pathSegments.length}</Text>
            <Text style={styles.metricSub}>{routeResult.pathNodes.length} waypoints</Text>
          </View>

          {/* Algorithm & Runtime */}
          <View style={styles.metricCard}>
            <View style={styles.metricLabelRow}>
              <Zap size={14} color={colors.warningAmber} />
              <Text style={styles.metricLabel}>Algorithm</Text>
            </View>
            <Text style={styles.metricValue}>{routeResult.algorithm}</Text>
            <Text style={styles.metricSub}>Calculated in {routeResult.statistics.executionTimeMs}ms</Text>
          </View>
        </View>

        {/* Walking Pace Selector */}
        <View style={styles.paceContainer}>
          <Text style={styles.paceLabel}>Configurable Walking Pace:</Text>
          <View style={styles.paceBtnGroup}>
            {[3.0, 4.0, 5.0].map((speed) => (
              <TouchableOpacity
                key={speed}
                style={[
                  styles.paceBtn,
                  walkingSpeedKmH === speed && styles.paceBtnActive,
                ]}
                onPress={() => onChangeWalkingSpeed(speed)}
              >
                <Text
                  style={[
                    styles.paceBtnText,
                    walkingSpeedKmH === speed && styles.paceBtnTextActive,
                  ]}
                >
                  {speed === 3.0 ? '3.0 (Leisure)' : speed === 4.0 ? '4.0 (Moderate)' : '5.0 (Brisk)'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Waypoints Accordion */}
        <View style={styles.accordionContainer}>
          <TouchableOpacity
            style={styles.accordionHeader}
            onPress={() => setIsWaypointsExpanded(!isWaypointsExpanded)}
          >
            <Text style={styles.accordionTitle}>
              Route Trail Steps ({routeResult.steps.length})
            </Text>
            {isWaypointsExpanded ? (
              <ChevronUp size={16} color={colors.navy600} />
            ) : (
              <ChevronDown size={16} color={colors.navy600} />
            )}
          </TouchableOpacity>

          {isWaypointsExpanded && (
            <View style={styles.waypointsList}>
              {routeResult.steps.map((step, idx) => (
                <View key={step.segmentId + idx} style={styles.waypointItem}>
                  <View style={styles.waypointIndex}>
                    <Text style={styles.waypointIndexText}>{idx + 1}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.waypointName}>{step.segmentName}</Text>
                    <Text style={styles.waypointDetail}>
                      {step.fromNode.name} → {step.toNode.name}
                    </Text>
                    <Text style={styles.waypointMeta}>
                      {step.distanceMeters}m • {step.difficulty.toUpperCase()} • {step.status.toUpperCase()}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Algorithm Comparison & Alternatives */}
        <RouteAlternativesWidget primaryRoute={routeResult} />

        {/* Demonstration Data Warning */}
        <View style={styles.disclaimerCard}>
          <AlertTriangle size={14} color={colors.warningAmber} style={{ marginTop: 1 }} />
          <Text style={styles.disclaimerText}>
            Demonstration topology data for Silverpine Alpine Reserve. Not intended for physical wilderness navigation without verified topographic authority survey.
          </Text>
        </View>
      </ScrollView>

      {/* Action Buttons Bar */}
      <View style={styles.actionsBar}>
        <TouchableOpacity style={styles.saveActionBtn} onPress={onSaveRoute}>
          <BookmarkPlus size={16} color={colors.white} />
          <Text style={styles.saveActionBtnText}>Save Route</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.exportActionBtn} onPress={handleShareGeoJSON}>
          <Share2 size={14} color={colors.navy700} />
          <Text style={styles.exportActionBtnText}>GeoJSON</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.exportActionBtn} onPress={handleShareGPX}>
          <Share2 size={14} color={colors.navy700} />
          <Text style={styles.exportActionBtnText}>GPX</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  sheetContainer: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    maxHeight: '52%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  titleGroup: {
    flex: 1,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.forest700,
    textTransform: 'uppercase',
  },
  routeTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.textPrimary,
    marginTop: 2,
  },
  closeBtn: {
    padding: 6,
  },
  scrollBody: {
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  snapBanner: {
    backgroundColor: colors.infoBlueLight,
    padding: 8,
    borderRadius: 8,
    marginBottom: 10,
    flexDirection: 'row',
    gap: 6,
  },
  snapText: {
    fontSize: 11,
    color: colors.infoBlue,
    lineHeight: 14,
    fontWeight: '500',
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  metricCard: {
    flex: 1,
    minWidth: '46%',
    backgroundColor: colors.navy50,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 8,
  },
  metricLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 3,
  },
  metricLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textMuted,
    textTransform: 'uppercase',
  },
  metricValue: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.textPrimary,
    fontFamily: 'monospace',
  },
  metricUnit: {
    fontSize: 11,
    fontWeight: '500',
  },
  metricSub: {
    fontSize: 9,
    color: colors.textMuted,
    marginTop: 2,
  },
  paceContainer: {
    marginBottom: 10,
  },
  paceLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
    marginBottom: 4,
  },
  paceBtnGroup: {
    flexDirection: 'row',
    gap: 6,
  },
  paceBtn: {
    flex: 1,
    paddingVertical: 6,
    alignItems: 'center',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.navy50,
  },
  paceBtnActive: {
    backgroundColor: colors.forest800,
    borderColor: colors.forest900,
  },
  paceBtnText: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  paceBtnTextActive: {
    color: colors.white,
    fontWeight: '700',
  },
  accordionContainer: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    overflow: 'hidden',
    marginBottom: 10,
  },
  accordionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    backgroundColor: colors.navy50,
  },
  accordionTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  waypointsList: {
    padding: 8,
    backgroundColor: colors.white,
    gap: 8,
  },
  waypointItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  waypointIndex: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.navy200,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  waypointIndexText: {
    fontSize: 9,
    fontWeight: '700',
    color: colors.navy800,
  },
  waypointName: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  waypointDetail: {
    fontSize: 10,
    color: colors.textSecondary,
    marginTop: 1,
  },
  waypointMeta: {
    fontSize: 9,
    color: colors.textMuted,
    fontFamily: 'monospace',
    marginTop: 2,
  },
  disclaimerCard: {
    flexDirection: 'row',
    gap: 6,
    backgroundColor: colors.warningAmberLight,
    padding: 8,
    borderRadius: 8,
    marginBottom: 10,
  },
  disclaimerText: {
    flex: 1,
    fontSize: 10,
    color: colors.warningAmber,
    lineHeight: 13,
  },
  actionsBar: {
    flexDirection: 'row',
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.white,
    gap: 8,
  },
  saveActionBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.forest800,
    paddingVertical: 10,
    borderRadius: 8,
    gap: 6,
  },
  saveActionBtnText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '700',
  },
  exportActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.navy100,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 10,
    borderRadius: 8,
    gap: 4,
  },
  exportActionBtnText: {
    color: colors.navy800,
    fontSize: 11,
    fontWeight: '700',
  },
});

/**
 * TRAILGUARD Android: Route Choices Panel
 *
 * Displays multi-choice route alternatives:
 * - Shortest Route
 * - Easiest Terrain
 * - Balanced Route
 * - Vehicle-Suitable Track
 *
 * Allows user to toggle and select the active route displayed on the map.
 */

import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { TrendingUp, Clock, MapPin, CheckCircle } from 'lucide-react-native';
import { TerrainRouteChoice } from '../../types/trail';
import { colors } from '../../theme/colors';
import { formatDuration } from '../../services/routing/realRoutingService';

interface RouteChoicesPanelProps {
  choices: TerrainRouteChoice[];
  activeChoiceIndex: number;
  onSelectChoice: (index: number) => void;
}

export const RouteChoicesPanel: React.FC<RouteChoicesPanelProps> = ({
  choices,
  activeChoiceIndex,
  onSelectChoice,
}) => {
  if (!choices || choices.length === 0) return null;

  const renderDifficultyBadge = (diff: TerrainRouteChoice['difficultyClassification']) => {
    let bg = '#f0fdf4';
    let text = '#15803d';
    let border = '#bbf7d0';

    if (diff === 'Moderate') {
      bg = '#eff6ff';
      text = '#1d4ed8';
      border = '#bfdbfe';
    } else if (diff === 'Strenuous') {
      bg = '#fffbeb';
      text = '#b45309';
      border = '#fde68a';
    } else if (diff === 'Alpine Technical') {
      bg = '#faf5ff';
      text = '#7e22ce';
      border = '#e9d5ff';
    }

    return (
      <View style={[styles.diffBadge, { backgroundColor: bg, borderColor: border }]}>
        <Text style={[styles.diffBadgeText, { color: text }]}>{diff.toUpperCase()}</Text>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.sectionTitle}>
          {choices.length > 1 ? `Alternative Routes (${choices.length})` : 'Calculated Route'}
        </Text>
        {choices.length === 1 && (
          <Text style={styles.singleRouteNotice} numberOfLines={1}>One calculated terrain corridor</Text>
        )}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[styles.cardsRow,choices.length===1&&styles.singleCardsRow]}
      >
        {choices.map((choice, index) => {
          const isActive = activeChoiceIndex === index;

          return (
            <TouchableOpacity
              key={choice.id + index}
              style={[styles.routeCard,choices.length===1&&styles.singleRouteCard,isActive&&styles.routeCardActive]}
              onPress={() => onSelectChoice(index)}
              activeOpacity={0.8}
            >
              {/* Card Header */}
              <View style={styles.cardHeader}>
                <View style={styles.titleCol}>
                  <Text style={[styles.profileLabel, isActive && styles.profileLabelActive]}>
                    {choice.profileLabel}
                  </Text>
                  <Text style={styles.profileDesc} numberOfLines={2}>
                    {choice.profileDescription}
                  </Text>
                </View>
                {isActive && (
                  <View style={styles.activeCheck}>
                    <CheckCircle size={14} color="#15803d" />
                  </View>
                )}
              </View>

              {/* Metrics Row */}
              <View style={styles.metricsRow}>
                <View style={styles.metricItem}>
                  <MapPin size={11} color={colors.text.secondary} />
                  <Text style={styles.metricValue} numberOfLines={1}>{choice.totalDistanceKm} km</Text>
                </View>

                <View style={styles.metricItem}>
                  <Clock size={11} color={colors.text.secondary} />
                  <Text style={styles.metricValue} numberOfLines={1}>
                    {formatDuration(choice.estimatedDurationMinutes * 60)}
                  </Text>
                </View>

                <View style={styles.metricItem}>
                  <TrendingUp size={11} color="#15803d" />
                  <Text style={styles.metricValue} numberOfLines={1}>+{choice.elevationGainMeters}m</Text>
                </View>
              </View>

              {/* Footer: Difficulty Badge & Slope */}
              <View style={styles.cardFooter}>
                {renderDifficultyBadge(choice.difficultyClassification)}
                <Text style={styles.slopeText}>Max slope: {choice.maxSlopePercent}%</Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 6,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#334155',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  singleRouteNotice: {
    flexShrink: 1,
    marginLeft: 12,
    fontSize: 9,
    color: '#64748b',
    fontStyle: 'italic',
    textAlign: 'right',
  },
  cardsRow: {
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 1,
  },
  singleCardsRow: {
    flexGrow: 1,
  },
  routeCard: {
    width: 175,
    backgroundColor: '#ffffff',
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    padding: 7,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  singleRouteCard: {
    width: '100%',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  routeCardActive: {
    borderColor: '#15803d',
    backgroundColor: '#fcfdfc',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  titleCol: {
    flex: 1,
    marginRight: 4,
  },
  profileLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0f172a',
  },
  profileLabelActive: {
    color: '#15803d',
  },
  profileDesc: {
    fontSize: 10,
    lineHeight: 14,
    color: '#64748b',
    marginTop: 0,
  },
  activeCheck: {
    marginLeft: 3,
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#f1f5f9',
    marginVertical: 2,
  },
  metricItem: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  metricValue: {
    flexShrink: 1,
    fontSize: 11,
    fontWeight: '700',
    color: '#0f172a',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 7,
  },
  diffBadge: {
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
  },
  diffBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  slopeText: {
    fontSize: 10,
    color: '#64748b',
    fontWeight: '600',
  },
});

export default RouteChoicesPanel;

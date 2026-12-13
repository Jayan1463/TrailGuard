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
import { useExpeditionTheme } from '../../theme/ExpeditionTheme';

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
  const { palette: p } = useExpeditionTheme();
  if (!choices || choices.length === 0) return null;

  const renderDifficultyBadge = (diff: TerrainRouteChoice['difficultyClassification']) => {
    return (
      <View style={[styles.diffBadge, { backgroundColor: p.surface, borderColor: p.border }]}>
        <Text style={[styles.diffBadgeText, { color: p.text }]}>{diff.toUpperCase()}</Text>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={[styles.sectionTitle, { color: p.muted }]}>
          {choices.length > 1 ? `Alternative Routes (${choices.length})` : 'Calculated Route'}
        </Text>
        {choices.length === 1 && (
          <Text style={[styles.singleRouteNotice, { color: p.muted }]} numberOfLines={1}>One calculated terrain corridor</Text>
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
              accessibilityRole="button" accessibilityLabel={`Select ${choice.profileLabel}`} accessibilityState={{ selected: isActive }} key={choice.id + index}
              style={[styles.routeCard,choices.length===1&&styles.singleRouteCard,isActive&&styles.routeCardActive,{ backgroundColor: p.raised, borderColor: isActive ? p.accent : p.border }]}
              onPress={() => onSelectChoice(index)}
              activeOpacity={0.8}
            >
              {/* Card Header */}
              <View style={styles.cardHeader}>
                <View style={styles.titleCol}>
                  <Text style={[styles.profileLabel, isActive && styles.profileLabelActive, { color: isActive ? p.accent : p.text }]}>
                    {choice.profileLabel}
                  </Text>
                  <Text style={[styles.profileDesc, { color: p.muted }]} numberOfLines={2}>
                    {choice.profileDescription}
                  </Text>
                </View>
                {isActive && (
                  <View style={styles.activeCheck}>
                    <CheckCircle size={14} color={p.accent} />
                  </View>
                )}
              </View>

              {/* Metrics Row */}
              <View style={[styles.metricsRow, { borderColor: p.border }]}>
                <View style={styles.metricItem}>
                  <MapPin size={11} color={colors.text.secondary} />
                  <Text style={[styles.metricValue, { color: p.text }]} numberOfLines={1}>{choice.totalDistanceKm} km</Text>
                </View>

                <View style={styles.metricItem}>
                  <Clock size={11} color={colors.text.secondary} />
                  <Text style={[styles.metricValue, { color: p.text }]} numberOfLines={1}>
                    {formatDuration(choice.estimatedDurationMinutes * 60)}
                  </Text>
                </View>

                <View style={styles.metricItem}>
                  <TrendingUp size={11} color={p.text} />
                  <Text style={[styles.metricValue, { color: p.text }]} numberOfLines={1}>+{choice.elevationGainMeters}m</Text>
                </View>
              </View>

              {/* Footer: Difficulty Badge & Slope */}
              <View style={styles.cardFooter}>
                {renderDifficultyBadge(choice.difficultyClassification)}
                <Text style={[styles.slopeText, { color: p.muted }]}>Max slope: {choice.maxSlopePercent}%</Text>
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
    fontWeight: '700',
    color: '#404040',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  singleRouteNotice: {
    flexShrink: 1,
    marginLeft: 12,
    fontSize: 9,
    color: '#6B6B6B',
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
    width: 244,
    backgroundColor: '#ffffff',
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#E2E2E2',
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
    borderColor: '#111111',
    backgroundColor: '#ffffff',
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
    fontWeight: '700',
    color: '#171717',
  },
  profileLabelActive: {
    color: '#111111',
  },
  profileDesc: {
    fontSize: 10,
    lineHeight: 14,
    color: '#6B6B6B',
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
    borderColor: '#F0F0F0',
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
    color: '#171717',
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
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  slopeText: {
    fontSize: 10,
    color: '#6B6B6B',
    fontWeight: '600',
  },
});

export default RouteChoicesPanel;

import React from 'react';
import { StyleSheet, View, Text } from 'react-native';
import { CheckCircle2, Cpu, Zap, Activity } from 'lucide-react-native';
import { RouteResult } from '../../types/trail';
import { colors } from '../../theme/colors';

interface AlgorithmComparisonCardProps {
  astarResult: RouteResult | null;
  dijkstraResult: RouteResult | null;
}

export const AlgorithmComparisonCard: React.FC<AlgorithmComparisonCardProps> = ({
  astarResult,
  dijkstraResult,
}) => {
  if (!astarResult || !dijkstraResult) return null;

  const costMatch =
    Math.abs(astarResult.totalDistanceMeters - dijkstraResult.totalDistanceMeters) < 0.1;

  const nodeSavings =
    dijkstraResult.statistics.nodesEvaluated > 0
      ? Math.max(
          0,
          Math.round(
            ((dijkstraResult.statistics.nodesEvaluated - astarResult.statistics.nodesEvaluated) /
              dijkstraResult.statistics.nodesEvaluated) *
              100
          )
        )
      : 0;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Cpu size={18} color={colors.primary} />
        <Text style={styles.title}>Algorithm Performance & Verification</Text>
      </View>

      <Text style={styles.subtitle}>
        Side-by-side benchmark comparing A* heuristic search vs Dijkstra uniform-cost baseline:
      </Text>

      {/* Comparison Table */}
      <View style={styles.table}>
        {/* Table Header */}
        <View style={styles.tableHeaderRow}>
          <Text style={[styles.colHeader, styles.colMetric]}>METRIC</Text>
          <Text style={[styles.colHeader, styles.colVal]}>A* (HEURISTIC)</Text>
          <Text style={[styles.colHeader, styles.colVal]}>DIJKSTRA</Text>
        </View>

        {/* Distance Row */}
        <View style={styles.tableRow}>
          <Text style={[styles.cellMetric, styles.colMetric]}>Shortest Distance</Text>
          <Text style={[styles.cellVal, styles.colVal, styles.highlightVal]}>
            {astarResult.totalDistanceKm.toFixed(2)} km
          </Text>
          <Text style={[styles.cellVal, styles.colVal]}>
            {dijkstraResult.totalDistanceKm.toFixed(2)} km
          </Text>
        </View>

        {/* Nodes Evaluated Row */}
        <View style={styles.tableRow}>
          <Text style={[styles.cellMetric, styles.colMetric]}>Nodes Evaluated</Text>
          <Text style={[styles.cellVal, styles.colVal, styles.highlightVal]}>
            {astarResult.statistics.nodesEvaluated}
          </Text>
          <Text style={[styles.cellVal, styles.colVal]}>
            {dijkstraResult.statistics.nodesEvaluated}
          </Text>
        </View>

        {/* Queue Operations Row */}
        <View style={styles.tableRow}>
          <Text style={[styles.cellMetric, styles.colMetric]}>Queue Operations</Text>
          <Text style={[styles.cellVal, styles.colVal]}>
            {astarResult.statistics.queueOperations}
          </Text>
          <Text style={[styles.cellVal, styles.colVal]}>
            {dijkstraResult.statistics.queueOperations}
          </Text>
        </View>

        {/* Execution Time Row */}
        <View style={[styles.tableRow, styles.lastRow]}>
          <Text style={[styles.cellMetric, styles.colMetric]}>Execution Time</Text>
          <Text style={[styles.cellVal, styles.colVal]}>
            {astarResult.statistics.executionTimeMs.toFixed(2)} ms
          </Text>
          <Text style={[styles.cellVal, styles.colVal]}>
            {dijkstraResult.statistics.executionTimeMs.toFixed(2)} ms
          </Text>
        </View>
      </View>

      {/* Verification Badges */}
      <View style={styles.verificationBox}>
        <View style={styles.verificationRow}>
          <CheckCircle2 size={16} color={costMatch ? '#333333' : '#444444'} />
          <Text style={styles.verificationText}>
            {costMatch
              ? 'Cost Equivalence Verified: Both algorithms arrived at the exact identical shortest path cost.'
              : 'Discrepancy detected in algorithm path costs.'}
          </Text>
        </View>

        <View style={styles.infoRow}>
          <Zap size={15} color="#555555" />
          <Text style={styles.infoText}>
            A* pruned search space using the admissible Haversine heuristic (
            {nodeSavings}% fewer nodes expanded in this topology).
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 14,
    marginVertical: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text.primary,
  },
  subtitle: {
    fontSize: 11,
    color: colors.text.secondary,
    marginBottom: 10,
    lineHeight: 15,
  },
  table: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    backgroundColor: '#ffffff',
  },
  tableHeaderRow: {
    flexDirection: 'row',
    backgroundColor: '#F0F0F0',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  colHeader: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.text.secondary,
    letterSpacing: 0.5,
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
    alignItems: 'center',
  },
  lastRow: {
    borderBottomWidth: 0,
  },
  colMetric: {
    flex: 1.4,
  },
  colVal: {
    flex: 1,
    textAlign: 'right',
  },
  cellMetric: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text.primary,
  },
  cellVal: {
    fontSize: 12,
    color: colors.text.secondary,
  },
  highlightVal: {
    fontWeight: '700',
    color: colors.primary,
  },
  verificationBox: {
    marginTop: 10,
    backgroundColor: '#F7F7F7',
    borderRadius: 8,
    padding: 10,
    gap: 8,
  },
  verificationRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  verificationText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#292929',
    flex: 1,
    lineHeight: 15,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  infoText: {
    fontSize: 11,
    color: '#5A5A5A',
    flex: 1,
    lineHeight: 15,
  },
});

export default AlgorithmComparisonCard;

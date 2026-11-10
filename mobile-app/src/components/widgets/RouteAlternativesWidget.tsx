import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CheckCircle2, Cpu, GitCompare } from 'lucide-react-native';
import { RouteResult } from '../../types/trail';
import { radii, ThemeColors } from '../../theme/colors';
import { useTheme } from '../../theme/ThemeContext';

interface Props { primaryRoute?: RouteResult | null; dijkstraRoute?: RouteResult | null; }

export const RouteAlternativesWidget: React.FC<Props> = ({ primaryRoute, dijkstraRoute }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const bothAvailable = Boolean(primaryRoute && dijkstraRoute);
  const distanceMatches = bothAvailable && primaryRoute!.totalDistanceMeters === dijkstraRoute!.totalDistanceMeters;
  return (
    <View style={styles.card}>
      <View style={styles.header}><View style={styles.titleRow}><GitCompare size={18} color={colors.forest600} /><Text style={styles.title}>Algorithm verification</Text></View><View style={styles.badge}><Text style={styles.badgeText}>LIVE RESULTS</Text></View></View>
      <Text style={styles.description}>A* uses a Haversine heuristic while Dijkstra explores uniformly. The values below come from the current route calculation.</Text>
      <View style={styles.grid}>
        <AlgorithmColumn name="A* Search" role="PRIMARY PLANNER" route={primaryRoute} styles={styles} colors={colors} />
        <View style={styles.divider} />
        <AlgorithmColumn name="Dijkstra" role="REFERENCE" route={dijkstraRoute} styles={styles} colors={colors} />
      </View>
      <View style={[styles.verification, !distanceMatches && styles.verificationPending]}>
        <CheckCircle2 size={15} color={distanceMatches ? colors.forest600 : colors.warningAmber} />
        <Text style={styles.verificationText}>{distanceMatches ? 'Both algorithms returned the same optimal trail distance.' : 'Comparison result is unavailable for this loaded route.'}</Text>
      </View>
    </View>
  );
};

const AlgorithmColumn = ({ name, role, route, styles, colors }: { name: string; role: string; route?: RouteResult | null; styles: ReturnType<typeof createStyles>; colors: ThemeColors }) => (
  <View style={styles.column}>
    <View style={styles.algoTitle}><Cpu size={14} color={colors.forest600} /><Text style={styles.algoName}>{name}</Text></View>
    <Text style={styles.role}>{role}</Text>
    <Metric label="DISTANCE" value={route ? `${route.totalDistanceKm.toFixed(2)} km` : '—'} styles={styles} />
    <Metric label="NODES" value={route ? `${route.statistics.nodesEvaluated}` : '—'} styles={styles} />
    <Metric label="TIME" value={route ? `${route.statistics.executionTimeMs.toFixed(1)} ms` : '—'} styles={styles} />
  </View>
);
const Metric = ({ label, value, styles }: { label: string; value: string; styles: ReturnType<typeof createStyles> }) => <View style={styles.metric}><Text style={styles.metricLabel}>{label}</Text><Text style={styles.metricValue}>{value}</Text></View>;

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  card: { padding: 13, borderRadius: radii.lg, backgroundColor: colors.cardBg, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border, marginBottom: 12 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  title: { color: colors.textPrimary, fontSize: 13, fontWeight: '700' },
  badge: { paddingHorizontal: 7, paddingVertical: 4, borderRadius: radii.pill, backgroundColor: colors.forest50 },
  badgeText: { color: colors.forest700, fontSize: 8, fontWeight: '800' },
  description: { color: colors.textMuted, fontSize: 10.5, lineHeight: 15, marginTop: 8 },
  grid: { flexDirection: 'row', padding: 11, borderRadius: radii.md, backgroundColor: colors.surfaceMuted, marginTop: 10 },
  column: { flex: 1 },
  divider: { width: StyleSheet.hairlineWidth, backgroundColor: colors.borderDark, marginHorizontal: 12 },
  algoTitle: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  algoName: { color: colors.textPrimary, fontSize: 12, fontWeight: '800' },
  role: { color: colors.textLight, fontSize: 8, fontWeight: '800', letterSpacing: 0.5, marginTop: 2, marginBottom: 8 },
  metric: { marginBottom: 7 },
  metricLabel: { color: colors.textLight, fontSize: 8, fontWeight: '800' },
  metricValue: { color: colors.textPrimary, fontSize: 12, fontWeight: '700', marginTop: 1 },
  verification: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 9, padding: 9, borderRadius: radii.md, backgroundColor: colors.forest50 },
  verificationPending: { backgroundColor: colors.amber50 },
  verificationText: { flex: 1, color: colors.textSecondary, fontSize: 10.5, lineHeight: 14 },
});

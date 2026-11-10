import React, { useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { AlertTriangle, ChevronRight, Layers3, MapPin, Mountain } from 'lucide-react-native';
import { Header } from '../components/common/Header';
import { SAMPLE_TRAIL_NETWORK } from '../data/sampleTrailData';
import { TrailNode } from '../types/trail';
import { radii, ThemeColors } from '../theme/colors';
import { useTheme } from '../theme/ThemeContext';

interface Props { onSelectNodeForMap: (node: TrailNode) => void; onBack?: () => void; }

export const TrailNetworkScreen: React.FC<Props> = ({ onSelectNodeForMap, onBack }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [tab, setTab] = useState<'nodes' | 'segments'>('nodes');
  const { nodes, segments } = SAMPLE_TRAIL_NETWORK;
  const openCount = segments.filter((segment) => segment.status === 'open').length;
  const hazardCount = segments.length - openCount;

  return (
    <View style={styles.container}>
      <Header title="Trail network" subtitle="Silverpine Alpine Reserve topology" onBack={onBack} />
      <View style={styles.summaryWrap}>
        <View style={styles.disclaimer}><AlertTriangle size={17} color={colors.warningAmber} /><Text style={styles.disclaimerText} numberOfLines={2}>{SAMPLE_TRAIL_NETWORK.disclaimer}</Text></View>
        <View style={styles.statsRow}>
          <Stat value={nodes.length} label="Nodes" styles={styles} />
          <Stat value={segments.length} label="Segments" styles={styles} />
          <Stat value={openCount} label="Open" styles={styles} accent={colors.forest600} />
          <Stat value={hazardCount} label="Hazards" styles={styles} accent={colors.crimson600} />
        </View>
        <View style={styles.tabs}>
          <TabButton active={tab === 'nodes'} label={`Waypoints ${nodes.length}`} icon={<MapPin size={16} color={tab === 'nodes' ? colors.forest700 : colors.textMuted} />} onPress={() => setTab('nodes')} styles={styles} />
          <TabButton active={tab === 'segments'} label={`Trails ${segments.length}`} icon={<Layers3 size={16} color={tab === 'segments' ? colors.forest700 : colors.textMuted} />} onPress={() => setTab('segments')} styles={styles} />
        </View>
      </View>

      {tab === 'nodes' ? (
        <FlatList
          data={nodes}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.card} onPress={() => onSelectNodeForMap(item)} accessibilityRole="button" accessibilityLabel={`Select ${item.name} on map`}>
              <View style={styles.iconBox}><Mountain size={18} color={colors.forest600} /></View>
              <View style={styles.cardCopy}>
                <Text style={styles.cardEyebrow}>{item.id} · {item.type.toUpperCase()}</Text>
                <Text style={styles.cardTitle}>{item.name}</Text>
                <Text style={styles.cardMeta}>{item.elevationMeters ? `${item.elevationMeters} m elevation · ` : ''}{item.lat.toFixed(4)}°, {item.lng.toFixed(4)}°</Text>
                {item.description ? <Text style={styles.cardDescription} numberOfLines={2}>{item.description}</Text> : null}
              </View>
              <ChevronRight size={19} color={colors.textLight} />
            </TouchableOpacity>
          )}
        />
      ) : (
        <FlatList
          data={segments}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => {
            const accent = item.status === 'open' ? colors.forest600 : item.status === 'closed' ? colors.crimson600 : colors.warningAmber;
            const tint = item.status === 'open' ? colors.forest50 : item.status === 'closed' ? colors.crimson50 : colors.amber50;
            return (
              <View style={styles.card}>
                <View style={[styles.iconBox, { backgroundColor: tint }]}><Layers3 size={18} color={accent} /></View>
                <View style={styles.cardCopy}>
                  <View style={styles.segmentTitleRow}><Text style={styles.cardTitle} numberOfLines={1}>{item.name}</Text><View style={[styles.statusBadge, { backgroundColor: tint }]}><Text style={[styles.statusText, { color: accent }]}>{item.status.toUpperCase()}</Text></View></View>
                  <Text style={styles.cardMeta}>{item.id} · {item.startNodeId} ↔ {item.endNodeId} · {item.distanceMeters} m · {item.difficulty}</Text>
                  {item.statusReason ? <Text style={[styles.cardDescription, { color: accent }]}>{item.statusReason}</Text> : null}
                </View>
              </View>
            );
          }}
        />
      )}
    </View>
  );
};

const Stat = ({ value, label, accent, styles }: { value: number; label: string; accent?: string; styles: ReturnType<typeof createStyles> }) => <View style={styles.stat}><Text style={[styles.statValue, accent ? { color: accent } : null]}>{value}</Text><Text style={styles.statLabel}>{label}</Text></View>;
const TabButton = ({ active, label, icon, onPress, styles }: { active: boolean; label: string; icon: React.ReactNode; onPress: () => void; styles: ReturnType<typeof createStyles> }) => <TouchableOpacity style={[styles.tabButton, active && styles.tabButtonActive]} onPress={onPress} accessibilityRole="tab" accessibilityState={{ selected: active }}>{icon}<Text style={[styles.tabText, active && styles.tabTextActive]}>{label}</Text></TouchableOpacity>;

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.screenBg },
  summaryWrap: { paddingHorizontal: 12, paddingTop: 10 },
  disclaimer: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', padding: 10, borderRadius: radii.md, backgroundColor: colors.amber50 },
  disclaimerText: { flex: 1, color: colors.textSecondary, fontSize: 10.5, lineHeight: 15 },
  statsRow: { flexDirection: 'row', gap: 7, marginTop: 9 },
  stat: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 57, borderRadius: radii.md, backgroundColor: colors.cardBg, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  statValue: { color: colors.textPrimary, fontSize: 17, fontWeight: '800' },
  statLabel: { color: colors.textMuted, fontSize: 9.5, marginTop: 2 },
  tabs: { flexDirection: 'row', gap: 7, padding: 4, borderRadius: radii.lg, backgroundColor: colors.surfaceMuted, marginVertical: 10 },
  tabButton: { flex: 1, minHeight: 42, borderRadius: radii.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
  tabButtonActive: { backgroundColor: colors.cardBg },
  tabText: { color: colors.textMuted, fontSize: 11.5, fontWeight: '700' },
  tabTextActive: { color: colors.forest700 },
  list: { paddingHorizontal: 12, paddingBottom: 28 },
  card: { minHeight: 82, flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 18, backgroundColor: colors.cardBg, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border, marginBottom: 8 },
  iconBox: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.forest50, marginRight: 10 },
  cardCopy: { flex: 1, minWidth: 0 },
  cardEyebrow: { color: colors.forest600, fontSize: 8.5, fontWeight: '800', letterSpacing: 0.6 },
  cardTitle: { color: colors.textPrimary, fontSize: 13.5, fontWeight: '700', flexShrink: 1 },
  cardMeta: { color: colors.textMuted, fontSize: 10, marginTop: 3, textTransform: 'capitalize' },
  cardDescription: { color: colors.textSecondary, fontSize: 10.5, lineHeight: 14, marginTop: 5 },
  segmentTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  statusBadge: { marginLeft: 'auto', paddingHorizontal: 7, paddingVertical: 3, borderRadius: radii.pill },
  statusText: { fontSize: 8, fontWeight: '800' },
});

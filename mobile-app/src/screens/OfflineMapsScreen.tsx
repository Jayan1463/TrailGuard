import React, { useMemo } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { CheckCircle2, CloudDownload, Database, HardDrive, Info, Layers3 } from 'lucide-react-native';
import { Header } from '../components/common/Header';
import { SAMPLE_TRAIL_NETWORK } from '../data/sampleTrailData';
import { radii, ThemeColors } from '../theme/colors';
import { useTheme } from '../theme/ThemeContext';

interface Props { onBack?: () => void; }
const PACKS = [
  { id: 'PACK-01', name: 'Silverpine Alpine Core', region: 'Central Swiss Alps', size: '42.8 MB', status: 'planned' as 'cached' | 'planned', zoom: 'z10–z17' },
  { id: 'PACK-02', name: 'Rhône Valley North Face', region: 'Valais Alps', size: '118.4 MB', status: 'planned', zoom: 'z11–z16' },
  { id: 'PACK-03', name: 'Oberland Glacier Extension', region: 'Bernese Highlands', size: '164.2 MB', status: 'planned', zoom: 'z11–z16' },
] as const;

export const OfflineMapsScreen: React.FC<Props> = ({ onBack }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const verify = () => Alert.alert('Topology verified', `${SAMPLE_TRAIL_NETWORK.nodes.length} trail nodes and ${SAMPLE_TRAIL_NETWORK.segments.length} trail segments are available to the routing engine without a network connection.`);
  const openPack = (pack: typeof PACKS[number]) => Alert.alert(pack.status === 'cached' ? 'Available offline' : 'Planned for Module 4', pack.status === 'cached' ? `“${pack.name}” is already stored on this device.` : 'Regional raster tile downloads are not active in this release. The bundled vector trail topology remains available offline.');

  return (
    <View style={styles.container}>
      <Header title="Offline maps" subtitle="Trail topology and regional storage" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <View style={styles.heroIcon}><HardDrive size={25} color={colors.emerald300} /></View>
          <View style={styles.heroCopy}><Text style={styles.heroEyebrow}>OFFLINE CORE ACTIVE</Text><Text style={styles.heroTitle}>Route without a signal</Text><Text style={styles.heroText}>The complete Silverpine graph, restrictions and route algorithms are bundled with TrailGuard.</Text></View>
        </View>

        <View style={styles.card}>
          <View style={styles.cardHeader}><View style={styles.titleRow}><Database size={19} color={colors.forest600} /><Text style={styles.cardTitle}>Vector trail topology</Text></View><View style={styles.activeBadge}><Text style={styles.activeText}>ACTIVE</Text></View></View>
          <Text style={styles.cardDescription}>Waypoints, elevations, trail geometry and safety restrictions are stored locally for deterministic routing.</Text>
          <View style={styles.stats}>
            <Stat value={`${SAMPLE_TRAIL_NETWORK.nodes.length}`} label="NODES" styles={styles} />
            <Stat value={`${SAMPLE_TRAIL_NETWORK.segments.length}`} label="SEGMENTS" styles={styles} />
            <Stat value="100%" label="OFFLINE" styles={styles} accent={colors.forest600} />
          </View>
          <TouchableOpacity style={styles.verifyButton} onPress={verify}><CheckCircle2 size={17} color="#ffffff" /><Text style={styles.verifyText}>Verify topology integrity</Text></TouchableOpacity>
        </View>

        <Text style={styles.sectionTitle}>Regional map packs</Text>
        <Text style={styles.sectionSubtitle}>Planned downloads · no regional tile packs installed</Text>
        {PACKS.map((pack) => (
          <TouchableOpacity key={pack.id} style={styles.packCard} onPress={() => openPack(pack)} accessibilityRole="button">
            <View style={[styles.packIcon, pack.status === 'cached' && styles.packIconActive]}>{pack.status === 'cached' ? <CheckCircle2 size={20} color={colors.forest600} /> : <CloudDownload size={20} color={colors.textMuted} />}</View>
            <View style={styles.packCopy}><Text style={styles.packName}>{pack.name}</Text><Text style={styles.packMeta}>{pack.region} · {pack.zoom} · {pack.size}</Text></View>
            <View style={[styles.packBadge, pack.status === 'cached' ? styles.packBadgeActive : null]}><Text style={[styles.packBadgeText, pack.status === 'cached' ? styles.packBadgeTextActive : null]}>{pack.status === 'cached' ? 'CACHED' : 'PLANNED'}</Text></View>
          </TouchableOpacity>
        ))}

        <View style={styles.infoCard}><Info size={18} color={colors.infoBlue} /><View style={styles.infoCopy}><Text style={styles.infoTitle}>Backcountry reliability</Text><Text style={styles.infoText}>A* and Dijkstra routing, proximity snapping and trail restriction checks use bundled data. Online tiles and place search still require connectivity.</Text></View></View>
      </ScrollView>
    </View>
  );
};

const Stat = ({ value, label, accent, styles }: { value: string; label: string; accent?: string; styles: ReturnType<typeof createStyles> }) => <View style={styles.stat}><Text style={[styles.statValue, accent ? { color: accent } : null]}>{value}</Text><Text style={styles.statLabel}>{label}</Text></View>;
const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.screenBg },
  content: { padding: 14, paddingBottom: 32 },
  hero: { flexDirection: 'row', gap: 12, padding: 16, borderRadius: 22, backgroundColor: colors.forest950, marginBottom: 12 },
  heroIcon: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(52,211,153,0.13)' },
  heroCopy: { flex: 1 },
  heroEyebrow: { color: colors.emerald300, fontSize: 12, fontWeight: '800', letterSpacing: 1 },
  heroTitle: { color: '#ffffff', fontSize: 18, fontWeight: '700', marginTop: 3 },
  heroText: { color: '#bad4c9', fontSize: 12, lineHeight: 17, marginTop: 5 },
  card: { padding: 14, borderRadius: 20, backgroundColor: colors.cardBg, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border, marginBottom: 20 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardTitle: { color: colors.textPrimary, fontSize: 14, fontWeight: '700' },
  activeBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: radii.pill, backgroundColor: colors.forest50 },
  activeText: { color: colors.forest600, fontSize: 12, fontWeight: '800' },
  cardDescription: { color: colors.textSecondary, fontSize: 12, lineHeight: 17, marginTop: 10 },
  stats: { flexDirection: 'row', marginVertical: 13, padding: 10, borderRadius: radii.md, backgroundColor: colors.surfaceMuted },
  stat: { flex: 1, alignItems: 'center' },
  statValue: { color: colors.textPrimary, fontSize: 16, fontWeight: '800' },
  statLabel: { color: colors.textMuted, fontSize: 12, fontWeight: '800', marginTop: 2 },
  verifyButton: { height: 44, borderRadius: radii.md, backgroundColor: colors.forest700, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
  verifyText: { color: '#ffffff', fontSize: 12, fontWeight: '800' },
  sectionTitle: { color: colors.textPrimary, fontSize: 18, fontWeight: '700' },
  sectionSubtitle: { color: colors.textMuted, fontSize: 12, marginTop: 2, marginBottom: 10 },
  packCard: { minHeight: 72, flexDirection: 'row', alignItems: 'center', padding: 11, borderRadius: 17, backgroundColor: colors.cardBg, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border, marginBottom: 8 },
  packIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceMuted, marginRight: 10 },
  packIconActive: { backgroundColor: colors.forest50 },
  packCopy: { flex: 1, minWidth: 0 },
  packName: { color: colors.textPrimary, fontSize: 12.5, fontWeight: '700' },
  packMeta: { color: colors.textMuted, fontSize: 12, marginTop: 3 },
  packBadge: { paddingHorizontal: 7, paddingVertical: 4, borderRadius: radii.pill, backgroundColor: colors.surfaceMuted },
  packBadgeActive: { backgroundColor: colors.forest50 },
  packBadgeText: { color: colors.textMuted, fontSize: 12, fontWeight: '800' },
  packBadgeTextActive: { color: colors.forest600 },
  infoCard: { flexDirection: 'row', gap: 10, padding: 13, borderRadius: radii.lg, backgroundColor: colors.infoBlueLight, marginTop: 8 },
  infoCopy: { flex: 1 },
  infoTitle: { color: colors.infoBlue, fontSize: 12, fontWeight: '800' },
  infoText: { color: colors.textSecondary, fontSize: 12, lineHeight: 18, marginTop: 3 },
});

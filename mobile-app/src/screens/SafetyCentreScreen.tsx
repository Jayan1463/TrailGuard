import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  AlertOctagon,
  Battery,
  BellRing,
  GitCompare,
  Navigation,
  Radio,
  Satellite,
  Server,
  ShieldCheck,
  Users,
} from 'lucide-react-native';
import { Header } from '../components/common/Header';
import { radii, shadows, ThemeColors } from '../theme/colors';
import { useTheme } from '../theme/ThemeContext';

const FEATURES = [
  { title: 'Live GPS Tracking', module: 'Module 2', icon: Navigation, tone: 'green', description: 'Continuous trail recording and authorized rescue telemetry during an active expedition.', detail: 'Field tracking · coordinate history · rescue visibility' },
  { title: 'SOS Emergency Alert', module: 'Module 3', icon: AlertOctagon, tone: 'red', description: 'Encrypted high-priority distress coordinates and incident details for mountain rescue.', detail: 'For a real emergency, call 112 / 911 / 1414.' },
  { title: 'BLE Emergency Messaging', module: 'Module 5', icon: Radio, tone: 'blue', description: 'Short-range relay between compatible nearby devices when normal connectivity is unavailable.', detail: 'Bluetooth LE · 2.4 GHz · approximately 50–100 m line of sight' },
  { title: 'Satellite SOS Integration', module: 'Module 3', icon: Satellite, tone: 'blue', description: 'Future certified NTN device and carrier integration for supported regions and hardware.', detail: '3GPP Rel-17 IoT-NTN · LEO / GEO coverage dependent' },
  { title: 'Battery-Aware Tracking', module: 'Module 2', icon: Battery, tone: 'green', description: 'Adaptive GPS intervals designed to preserve power during long backcountry trips.', detail: '10 s High · 30 s Balanced · 60 s Eco · 120 s Survival' },
  { title: 'Trekking Check-ins', module: 'Module 2', icon: BellRing, tone: 'amber', description: 'Scheduled milestone check-ins and alerts when a trekker misses an expected window.', detail: 'Departure · arrival · overdue base-camp notification' },
  { title: 'Trekking Control Centre', module: 'Module 6', icon: Server, tone: 'blue', description: 'Authorized ranger dashboard for incidents, trail conditions and SAR coordination.', detail: 'Ranger dispatch · trailhead monitoring · incident logs' },
  { title: 'Emergency Contacts', module: 'Module 2', icon: Users, tone: 'green', description: 'Designated ICE contacts and incident notification cascades linked to trekking sessions.', detail: 'Primary contact · SMS · satellite notification workflow' },
  { title: 'Route Alternatives', module: 'Future', icon: GitCompare, tone: 'amber', description: 'Low-exposure and weather-contingent alternatives when the primary route becomes unsafe.', detail: 'Weather detours · dynamic safety-margin optimization' },
] as const;

export const SafetyCentreScreen: React.FC = () => {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  return (
    <View style={styles.container}>
      <Header title="Safety centre" subtitle="Preparedness, alerts and future field systems" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <View style={styles.heroIcon}><ShieldCheck size={26} color={colors.emerald300} /></View>
          <View style={styles.heroCopy}>
            <Text style={styles.heroEyebrow}>FIELD READINESS</Text>
            <Text style={styles.heroTitle}>Know what is active before you leave</Text>
            <Text style={styles.heroText}>Route planning is operational. Safety modules below are transparently marked as planned and do not simulate live emergency services.</Text>
          </View>
        </View>

        <View style={styles.emergencyNotice}>
          <AlertOctagon size={20} color={colors.crimson600} />
          <View style={styles.noticeCopy}>
            <Text style={styles.noticeTitle}>Immediate danger?</Text>
            <Text style={styles.noticeText}>Contact official emergency services directly: 112, 911, or your regional mountain rescue number.</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Safety roadmap</Text>
        <Text style={styles.sectionSubtitle}>Planned capabilities, specifications and delivery modules</Text>

        {FEATURES.map((feature) => {
          const Icon = feature.icon;
          const accent = feature.tone === 'red' ? colors.crimson600 : feature.tone === 'amber' ? colors.warningAmber : feature.tone === 'blue' ? colors.infoBlue : colors.forest600;
          const tint = feature.tone === 'red' ? colors.crimson50 : feature.tone === 'amber' ? colors.amber50 : feature.tone === 'blue' ? colors.infoBlueLight : colors.forest50;
          return (
            <View key={feature.title} style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={[styles.cardIcon, { backgroundColor: tint }]}><Icon size={20} color={accent} /></View>
                <View style={styles.cardTitleCopy}>
                  <Text style={styles.cardTitle}>{feature.title}</Text>
                  <Text style={styles.cardModule}>{feature.module}</Text>
                </View>
                <View style={styles.plannedBadge}><Text style={styles.plannedText}>PLANNED</Text></View>
              </View>
              <Text style={styles.cardDescription}>{feature.description}</Text>
              <View style={styles.detailPill}><Text style={styles.detailText}>{feature.detail}</Text></View>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.screenBg },
  content: { padding: 14, paddingBottom: 34 },
  hero: { flexDirection: 'row', gap: 13, padding: 16, borderRadius: 22, backgroundColor: colors.forest950, marginBottom: 12, shadowColor: colors.shadow, ...shadows.soft },
  heroIcon: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(52,211,153,0.13)' },
  heroCopy: { flex: 1 },
  heroEyebrow: { color: colors.emerald300, fontSize: 9, fontWeight: '800', letterSpacing: 1 },
  heroTitle: { color: '#ffffff', fontSize: 17, fontWeight: '700', lineHeight: 21, marginTop: 3 },
  heroText: { color: '#b7d3c7', fontSize: 11.5, lineHeight: 17, marginTop: 5 },
  emergencyNotice: { flexDirection: 'row', gap: 10, padding: 13, borderRadius: radii.lg, backgroundColor: colors.crimson50, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.crimson100, marginBottom: 20 },
  noticeCopy: { flex: 1 },
  noticeTitle: { color: colors.crimson600, fontSize: 13, fontWeight: '800' },
  noticeText: { color: colors.textSecondary, fontSize: 11, lineHeight: 16, marginTop: 2 },
  sectionTitle: { color: colors.textPrimary, fontSize: 19, fontWeight: '700' },
  sectionSubtitle: { color: colors.textMuted, fontSize: 11.5, marginTop: 2, marginBottom: 12 },
  card: { padding: 14, borderRadius: 19, backgroundColor: colors.cardBg, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border, marginBottom: 10 },
  cardHeader: { flexDirection: 'row', alignItems: 'center' },
  cardIcon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  cardTitleCopy: { flex: 1 },
  cardTitle: { color: colors.textPrimary, fontSize: 14, fontWeight: '700' },
  cardModule: { color: colors.textMuted, fontSize: 10.5, marginTop: 2 },
  plannedBadge: { paddingHorizontal: 8, paddingVertical: 5, borderRadius: radii.pill, backgroundColor: colors.surfaceMuted },
  plannedText: { color: colors.textMuted, fontSize: 8.5, fontWeight: '800', letterSpacing: 0.5 },
  cardDescription: { color: colors.textSecondary, fontSize: 11.5, lineHeight: 17, marginTop: 11 },
  detailPill: { marginTop: 10, paddingHorizontal: 10, paddingVertical: 8, borderRadius: radii.md, backgroundColor: colors.surfaceMuted },
  detailText: { color: colors.textMuted, fontSize: 10.5, lineHeight: 15 },
});

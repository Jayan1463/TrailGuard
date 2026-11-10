import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Platform, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import {
  BatteryMedium,
  ChevronRight,
  Database,
  Gauge,
  HardDriveDownload,
  Info,
  LocateFixed,
  Moon,
  Route,
  ShieldCheck,
  Smartphone,
  Sun,
} from 'lucide-react-native';
import { Header } from '../components/common/Header';
import { checkLocationPermission, requestLocationPermission } from '../services/location/locationService';
import { radii, ThemeColors } from '../theme/colors';
import { ThemeMode, useTheme } from '../theme/ThemeContext';

interface Props {
  onSpeedChange?: (speed: number) => void;
  defaultSpeed?: number;
  onOpenOfflineMaps?: () => void;
  onOpenTrailNetwork?: () => void;
}

export const SettingsScreen: React.FC<Props> = ({ onSpeedChange, defaultSpeed = 4, onOpenOfflineMaps, onOpenTrailNetwork }) => {
  const { colors, mode, setMode } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [speed, setSpeed] = useState(defaultSpeed);
  const [avoidRestricted, setAvoidRestricted] = useState(true);
  const [showNodeMarkers, setShowNodeMarkers] = useState(true);
  const [elevationPenalty, setElevationPenalty] = useState(true);
  const [locationGranted, setLocationGranted] = useState<boolean | null>(null);

  useEffect(() => { checkLocationPermission().then((result) => setLocationGranted(result.granted)); }, []);

  const chooseSpeed = (value: number) => { setSpeed(value); onSpeedChange?.(value); };
  const requestPermission = async () => {
    const result = await requestLocationPermission();
    setLocationGranted(result.granted);
    Alert.alert(result.granted ? 'Location enabled' : 'Location unavailable', result.granted ? 'TrailGuard can now show your device position and use it as a route endpoint.' : 'You can continue choosing points manually on the map.');
  };

  return (
    <View style={styles.container}>
      <Header title="Settings" subtitle="Navigation, appearance and device access" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <SectionLabel title="Appearance" styles={styles} />
        <View style={styles.card}>
          <View style={styles.appearanceRow}>
            {([
              { value: 'light', label: 'Light', icon: Sun },
              { value: 'dark', label: 'Dark', icon: Moon },
              { value: 'system', label: 'System', icon: Smartphone },
            ] as Array<{ value: ThemeMode; label: string; icon: typeof Sun }>).map((item) => {
              const Icon = item.icon;
              const selected = mode === item.value;
              return (
                <TouchableOpacity key={item.value} style={[styles.appearanceButton, selected && styles.appearanceButtonActive]} onPress={() => setMode(item.value)} accessibilityState={{ selected }}>
                  <Icon size={18} color={selected ? colors.forest700 : colors.textMuted} />
                  <Text style={[styles.appearanceText, selected && styles.appearanceTextActive]}>{item.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <SectionLabel title="Walking profile" styles={styles} />
        <View style={styles.card}>
          <View style={styles.cardTitleRow}><Gauge size={19} color={colors.forest600} /><View><Text style={styles.cardTitle}>Estimated pace</Text><Text style={styles.cardDescription}>Used for route duration estimates</Text></View></View>
          <View style={styles.speedRow}>
            {[{ value: 3, label: 'Heavy pack' }, { value: 4, label: 'Standard' }, { value: 5, label: 'Fast trekker' }].map((item) => {
              const selected = speed === item.value;
              return <TouchableOpacity key={item.value} style={[styles.speedButton, selected && styles.speedButtonActive]} onPress={() => chooseSpeed(item.value)} accessibilityState={{ selected }}><Text style={[styles.speedValue, selected && styles.speedValueActive]}>{item.value}.0</Text><Text style={[styles.speedLabel, selected && styles.speedValueActive]}>{item.label}</Text></TouchableOpacity>;
            })}
          </View>
        </View>

        <SectionLabel title="Routing and map" styles={styles} />
        <View style={styles.card}>
          <SettingToggle icon={<ShieldCheck size={18} color={colors.forest600} />} title="Avoid trail hazards" description="Exclude closed and restricted segments" value={avoidRestricted} onChange={setAvoidRestricted} styles={styles} colors={colors} />
          <SettingToggle icon={<Route size={18} color={colors.infoBlue} />} title="Elevation-aware pacing" description="Account for steep gradients in time estimates" value={elevationPenalty} onChange={setElevationPenalty} styles={styles} colors={colors} />
          <SettingToggle icon={<Database size={18} color={colors.warningAmber} />} title="Show trail nodes" description="Display junctions, campsites and viewpoints" value={showNodeMarkers} onChange={setShowNodeMarkers} styles={styles} colors={colors} last />
        </View>

        <SectionLabel title="Location and offline data" styles={styles} />
        <View style={styles.card}>
          <TouchableOpacity style={styles.navigationRow} onPress={requestPermission}>
            <View style={[styles.rowIcon, { backgroundColor: locationGranted ? colors.forest50 : colors.amber50 }]}><LocateFixed size={19} color={locationGranted ? colors.forest600 : colors.warningAmber} /></View>
            <View style={styles.rowCopy}><Text style={styles.rowTitle}>Location access</Text><Text style={styles.rowDescription}>{locationGranted ? 'Authorized for current-position routing' : 'Tap to request device location'}</Text></View>
            <View style={[styles.statusDot, { backgroundColor: locationGranted ? colors.emerald500 : colors.amber500 }]} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.navigationRow} onPress={onOpenOfflineMaps}>
            <View style={styles.rowIcon}><HardDriveDownload size={19} color={colors.infoBlue} /></View><View style={styles.rowCopy}><Text style={styles.rowTitle}>Offline maps and storage</Text><Text style={styles.rowDescription}>Vector topology and regional tile packs</Text></View><ChevronRight size={19} color={colors.textLight} />
          </TouchableOpacity>
          <TouchableOpacity style={[styles.navigationRow, styles.lastRow]} onPress={onOpenTrailNetwork}>
            <View style={styles.rowIcon}><Database size={19} color={colors.forest600} /></View><View style={styles.rowCopy}><Text style={styles.rowTitle}>Trail network dataset</Text><Text style={styles.rowDescription}>Inspect 18 nodes and 24 trail segments</Text></View><ChevronRight size={19} color={colors.textLight} />
          </TouchableOpacity>
        </View>

        <SectionLabel title="Power and system" styles={styles} />
        <View style={styles.card}>
          <View style={styles.infoHero}><BatteryMedium size={20} color={colors.forest600} /><View style={styles.rowCopy}><Text style={styles.rowTitle}>Battery-aware tracking</Text><Text style={styles.rowDescription}>Adaptive GPS intervals planned for Module 2</Text></View><View style={styles.plannedBadge}><Text style={styles.plannedText}>PLANNED</Text></View></View>
          <View style={styles.systemGrid}>
            <InfoPair label="PLATFORM" value={Platform.OS === 'ios' ? 'TrailGuard for iOS' : 'TrailGuard for Android'} styles={styles} />
            <InfoPair label="ROUTING" value="A* + Dijkstra" styles={styles} />
            <InfoPair label="MAP DATA" value="OpenStreetMap" styles={styles} />
            <InfoPair label="BUILD" value="Expo SDK 58" styles={styles} />
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const SectionLabel = ({ title, styles }: { title: string; styles: ReturnType<typeof createStyles> }) => <Text style={styles.sectionLabel}>{title}</Text>;
const InfoPair = ({ label, value, styles }: { label: string; value: string; styles: ReturnType<typeof createStyles> }) => <View style={styles.infoPair}><Text style={styles.infoLabel}>{label}</Text><Text style={styles.infoValue}>{value}</Text></View>;
const SettingToggle = ({ icon, title, description, value, onChange, styles, colors, last = false }: { icon: React.ReactNode; title: string; description: string; value: boolean; onChange: (value: boolean) => void; styles: ReturnType<typeof createStyles>; colors: ThemeColors; last?: boolean }) => (
  <View style={[styles.toggleRow, last && styles.lastRow]}>{icon}<View style={styles.rowCopy}><Text style={styles.rowTitle}>{title}</Text><Text style={styles.rowDescription}>{description}</Text></View><Switch value={value} onValueChange={onChange} trackColor={{ false: colors.navy300, true: colors.emerald500 }} thumbColor="#ffffff" ios_backgroundColor={colors.navy300} /></View>
);

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.screenBg },
  content: { padding: 14, paddingBottom: 34 },
  sectionLabel: { color: colors.textMuted, fontSize: 10, fontWeight: '800', letterSpacing: 0.8, textTransform: 'uppercase', marginLeft: 4, marginBottom: 7, marginTop: 10 },
  card: { borderRadius: 20, backgroundColor: colors.cardBg, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border, padding: 12, marginBottom: 8 },
  appearanceRow: { flexDirection: 'row', gap: 7 },
  appearanceButton: { flex: 1, minHeight: 62, borderRadius: radii.md, alignItems: 'center', justifyContent: 'center', gap: 5, backgroundColor: colors.surfaceMuted, borderWidth: 1, borderColor: 'transparent' },
  appearanceButtonActive: { backgroundColor: colors.forest50, borderColor: colors.forest200 },
  appearanceText: { color: colors.textMuted, fontSize: 11, fontWeight: '700' },
  appearanceTextActive: { color: colors.forest700 },
  cardTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  cardTitle: { color: colors.textPrimary, fontSize: 14, fontWeight: '700' },
  cardDescription: { color: colors.textMuted, fontSize: 10.5, marginTop: 2 },
  speedRow: { flexDirection: 'row', gap: 6 },
  speedButton: { flex: 1, minHeight: 58, borderRadius: radii.md, backgroundColor: colors.surfaceMuted, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'transparent' },
  speedButtonActive: { backgroundColor: colors.forest700, borderColor: colors.forest700 },
  speedValue: { color: colors.textPrimary, fontSize: 14, fontWeight: '800' },
  speedLabel: { color: colors.textMuted, fontSize: 9, marginTop: 2 },
  speedValueActive: { color: '#ffffff' },
  toggleRow: { minHeight: 66, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  navigationRow: { minHeight: 66, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  lastRow: { borderBottomWidth: 0 },
  rowIcon: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceMuted },
  rowCopy: { flex: 1, minWidth: 0 },
  rowTitle: { color: colors.textPrimary, fontSize: 12.5, fontWeight: '700' },
  rowDescription: { color: colors.textMuted, fontSize: 10.5, lineHeight: 14, marginTop: 2 },
  statusDot: { width: 10, height: 10, borderRadius: 5, marginRight: 6 },
  infoHero: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 10, paddingBottom: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  plannedBadge: { paddingHorizontal: 8, paddingVertical: 5, borderRadius: radii.pill, backgroundColor: colors.surfaceMuted },
  plannedText: { color: colors.textMuted, fontSize: 8, fontWeight: '800' },
  systemGrid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 10 },
  infoPair: { width: '50%', paddingVertical: 8 },
  infoLabel: { color: colors.textLight, fontSize: 8.5, fontWeight: '800', letterSpacing: 0.6 },
  infoValue: { color: colors.textPrimary, fontSize: 11.5, fontWeight: '700', marginTop: 3 },
});

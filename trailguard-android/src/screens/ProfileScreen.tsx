import React from 'react';
import { Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronRight, Compass, MapPinned, ShieldCheck } from 'lucide-react-native';
import { Appearance, useExpeditionTheme } from '../theme/ExpeditionTheme';
import { expedition } from '../theme/expedition';

export function ProfileScreen({ onOpenTerrain, onOpenSafety }: { onOpenTerrain: () => void; onOpenSafety: () => void }) {
  const { palette: p, appearance, setAppearance } = useExpeditionTheme();
  const rows: { label: string; detail: string; action: () => void; icon: React.ReactNode }[] = [
    { label: 'Safety centre', detail: 'Trip check-ins and nearby alert tools', action: onOpenSafety, icon: <ShieldCheck color={p.accent} size={20} /> },
    { label: 'Terrain & routing', detail: 'Objective, slope limit, imported datasets', action: onOpenTerrain, icon: <MapPinned color={p.accent} size={20} /> },
    { label: 'Device permissions', detail: 'Manage location and Bluetooth in system settings', action: () => Linking.openSettings(), icon: <ShieldCheck color={p.accent} size={20} /> },
  ];
  return <SafeAreaView style={[styles.root, { backgroundColor: p.background }]} edges={['top']}>
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={[styles.eyebrow, { color: p.accent }]}>TRAILGUARD EXPEDITION</Text>
      <Text style={[styles.title, { color: p.text }]}>Profile & settings</Text>
      <Text style={[styles.intro, { color: p.muted }]}>Set up your map and route planning tools before you head out.</Text>

      <Text style={[styles.section, { color: p.muted }]}>APPEARANCE</Text>
      <View style={[styles.card, { backgroundColor: p.surface, borderColor: p.border }]}>
        <Text style={[styles.rowTitle, { color: p.text }]}>Theme</Text>
        <View style={styles.options}>
          {(['dark', 'light', 'system'] as Appearance[]).map(value =>
            <TouchableOpacity key={value} accessibilityRole="button" accessibilityState={{ selected: appearance === value }} onPress={() => setAppearance(value)} style={[styles.option, { borderColor: appearance === value ? p.accent : p.border, backgroundColor: appearance === value ? p.raised : p.surface }]}>
              <Text style={{ color: appearance === value ? p.accent : p.muted, fontSize: 14, fontWeight: '700', textTransform: 'capitalize' }}>{value}</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <Text style={[styles.section, { color: p.muted }]}>PREFERENCES</Text>
      <View style={[styles.card, { backgroundColor: p.surface, borderColor: p.border, paddingVertical: 0 }]}>
        {rows.map((row, index) => <TouchableOpacity key={row.label} onPress={row.action} accessibilityRole="button" style={[styles.row, index > 0 && { borderTopWidth: 1, borderTopColor: p.border }]}>
          {row.icon}<View style={styles.rowBody}><Text style={[styles.rowTitle, { color: p.text }]}>{row.label}</Text><Text style={[styles.rowDetail, { color: p.muted }]}>{row.detail}</Text></View><ChevronRight color={p.muted} size={20}/>
        </TouchableOpacity>)}
      </View>

      <Text style={[styles.section, { color: p.muted }]}>ABOUT</Text>
      <View style={[styles.card, styles.about, { backgroundColor: p.surface, borderColor: p.border }]}>
        <Compass color={p.accent} size={24}/>
        <View style={styles.rowBody}><Text style={[styles.rowTitle, { color: p.text }]}>TrailGuard</Text><Text style={[styles.rowDetail, { color: p.muted }]}>Routes and terrain data require field verification. Nearby BLE alerts and check-ins are best effort.</Text></View>
      </View>
      <Text style={[styles.footer, { color: p.muted }]}>Distance is shown in kilometres. Route information can be incomplete in areas without mapped trails or terrain coverage.</Text>
    </ScrollView>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  root: { flex: 1 }, content: { padding: expedition.space.lg, paddingBottom: 120 },
  eyebrow: { fontSize: 11, fontWeight: '800', letterSpacing: 1.4, marginBottom: 8 },
  title: { fontFamily: 'Georgia', fontSize: 28, fontWeight: '700', letterSpacing: -0.7 },
  intro: { fontSize: 15, lineHeight: 22, marginTop: 8, marginBottom: 20 },
  section: { fontSize: 11, fontWeight: '800', letterSpacing: 1.1, marginTop: 20, marginBottom: 10 },
  card: { borderWidth: 1, borderRadius: expedition.radius.lg, padding: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 68 },
  rowBody: { flex: 1 }, rowTitle: { fontSize: 16, fontWeight: '700' },
  rowDetail: { fontSize: 12, lineHeight: 17, marginTop: 3 },
  options: { flexDirection: 'row', gap: 8, marginTop: 14 },
  option: { flex: 1, minHeight: expedition.target, borderWidth: 1, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  about: { flexDirection: 'row', gap: 14, alignItems: 'flex-start' },
  footer: { fontSize: 12, lineHeight: 18, marginTop: 18 },
});

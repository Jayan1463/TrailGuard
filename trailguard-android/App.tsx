import React, { useEffect, useState } from 'react';
import { BackHandler, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Bookmark, Compass, Map, Shield, UserRound } from 'lucide-react-native';
import MapScreen from './src/screens/MapScreen';
import SavedRoutesScreen from './src/screens/SavedRoutesScreen';
import SafetyFeaturesScreen from './src/screens/SafetyFeaturesScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { RealRouteResult, SavedRoute } from './src/types/trail';
import { ExpeditionThemeProvider, useExpeditionTheme } from './src/theme/ExpeditionTheme';
import { initializeNotificationResponseHandling } from './src/services/safety/notificationService';
import { initializeTripSafetyServices } from './src/services/safety/tripSafetyMonitor';
import { installCeraph } from '@ceraph/react-native-mcp/shim';

type Tab = 'explore' | 'plan' | 'routes' | 'safety' | 'profile';

function TrailGuardApp() {
  const { palette: p, isDark } = useExpeditionTheme();
  const [activeTab, setActiveTab] = useState<Tab>('explore');
  const [loadedRoute, setLoadedRoute] = useState<RealRouteResult | null>(null);
  const [terrainRequest, setTerrainRequest] = useState(0);
  useEffect(() => { installCeraph({ readTestidConfig: () => { if (__DEV__) { try { const _r = require('./.ceraph/testid-config.json'); if (_r && typeof _r === 'object') return _r; } catch {} } return null; }, applyHookRegistry: () => { if (__DEV__) { try { const _r = require('./.ceraph/hooks/_registry'); if (_r && typeof _r === 'object' && 'applyHookRegistry' in _r) { const _f = _r.applyHookRegistry; if (typeof _f === 'function') _f(); } } catch {} } }, applyCeraphMediaRegistries: () => { if (__DEV__) { try { const _r = require('./.ceraph/_media-registries'); if (_r && typeof _r === 'object' && 'applyCeraphMediaRegistries' in _r) { const _f = _r.applyCeraphMediaRegistries; if (typeof _f === 'function') _f(); } } catch {} } } }); }, []);
  useEffect(() => { const a = initializeNotificationResponseHandling(); const b = initializeTripSafetyServices(); return () => { a(); b(); }; }, []);
  useEffect(() => { const listener = BackHandler.addEventListener('hardwareBackPress', () => { if (activeTab === 'explore') return false; setActiveTab('explore'); return true; }); return () => listener.remove(); }, [activeTab]);

  const openSavedRoute = (saved: SavedRoute) => {
    const first = saved.routeCoordinates[0], last = saved.routeCoordinates[saved.routeCoordinates.length - 1];
    const sourcePoint = saved.sourceCoordinates ?? { latitude: first?.[0] ?? 0, longitude: first?.[1] ?? 0 };
    const destinationPoint = saved.destinationCoordinates ?? { latitude: last?.[0] ?? 0, longitude: last?.[1] ?? 0 };
    setLoadedRoute({ success: true, status: 'success', message: `Loaded saved route: ${saved.name}`, totalDistanceMeters: saved.totalDistanceMeters, totalDistanceKm: saved.totalDistanceKm, estimatedDurationMinutes: saved.estimatedDurationMinutes, mode: saved.mode ?? 'trekking', routeCoordinates: saved.routeCoordinates, steps: saved.navigationSteps ?? [], summary: saved.name, sourcePoint, destinationPoint, sourceName: saved.startNodeName || 'Saved origin', destinationName: saved.destinationNodeName || 'Saved destination' });
    setActiveTab('plan');
  };
  const tabs = [
    { key: 'explore' as const, label: 'Explore', Icon: Compass },
    { key: 'plan' as const, label: 'Plan', Icon: Map },
    { key: 'routes' as const, label: 'Routes', Icon: Bookmark },
    { key: 'safety' as const, label: 'Safety', Icon: Shield },
    { key: 'profile' as const, label: 'Profile', Icon: UserRound },
  ];
  return <View style={[styles.root, { backgroundColor: p.background }]}>
    <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
    <View style={styles.content}>
      <View style={[styles.screen, { display: activeTab === 'explore' || activeTab === 'plan' ? 'flex' : 'none' }]}>
        <MapScreen initialRoute={loadedRoute} screenMode={activeTab === 'explore' ? 'explore' : 'plan'} terrainRequest={terrainRequest} onOpenPlan={() => setActiveTab('plan')} />
      </View>
      {activeTab === 'routes' && <SavedRoutesScreen onLoadRouteInPlanner={openSavedRoute} />}
      {activeTab === 'safety' && <SafetyFeaturesScreen />}
      {activeTab === 'profile' && <ProfileScreen onOpenTerrain={() => { setTerrainRequest(value => value + 1); setActiveTab('plan'); }} />}
    </View>
    <SafeAreaView edges={['bottom']} style={[styles.navWrap, { backgroundColor: p.surface, borderTopColor: p.border }]}>
      <View style={styles.nav}>{tabs.map(({ key, label, Icon }) => { const selected = activeTab === key; return <TouchableOpacity key={key} testID={`tab-${key}`} accessibilityRole="tab" accessibilityState={{ selected }} accessibilityLabel={label} onPress={() => setActiveTab(key)} style={styles.tab} activeOpacity={0.75}><Icon size={21} strokeWidth={selected ? 2.4 : 2} color={selected ? p.accent : p.muted}/><Text style={[styles.label, { color: selected ? p.accent : p.muted, fontWeight: selected ? '800' : '600' }]} numberOfLines={1}>{label}</Text></TouchableOpacity>; })}</View>
    </SafeAreaView>
  </View>;
}
export default function App() { return <SafeAreaProvider><ExpeditionThemeProvider><TrailGuardApp /></ExpeditionThemeProvider></SafeAreaProvider>; }
const styles = StyleSheet.create({ root: { flex: 1 }, content: { flex: 1 }, screen: { flex: 1 }, navWrap: { borderTopWidth: 1 }, nav: { height: 58, flexDirection: 'row', alignItems: 'center' }, tab: { flex: 1, minHeight: 54, alignItems: 'center', justifyContent: 'center', gap: 3 }, label: { fontSize: 10 } });

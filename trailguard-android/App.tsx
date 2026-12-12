import React, { useEffect, useState } from 'react';
import { BackHandler, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Bookmark, Compass, Map, UserRound } from 'lucide-react-native';
import MapScreen from './src/screens/MapScreen';
import { ExploreScreen } from './src/screens/ExploreScreen';
import SavedRoutesScreen from './src/screens/SavedRoutesScreen';
import SafetyFeaturesScreen from './src/screens/SafetyFeaturesScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { RealRouteResult, SavedRoute, TrailSegment } from './src/types/trail';
import { ExpeditionThemeProvider, useExpeditionTheme } from './src/theme/ExpeditionTheme';
import { initializeNotificationResponseHandling } from './src/services/safety/notificationService';
import { initializeTripSafetyServices } from './src/services/safety/tripSafetyMonitor';
import { installCeraph } from '@ceraph/react-native-mcp/shim';

type Tab = 'explore' | 'plan' | 'routes' | 'safety' | 'profile';

function TrailGuardApp() {
  const { palette: p, isDark } = useExpeditionTheme();
  const [activeTab, setActiveTab] = useState<Tab>('explore');
  const [loadedRoute, setLoadedRoute] = useState<RealRouteResult | null>(null);
  const [selectedTrail, setSelectedTrail] = useState<TrailSegment | null>(null);
  const [terrainRequest, setTerrainRequest] = useState(0);
  const [isNavigating, setIsNavigating] = useState(false);
  useEffect(() => { installCeraph({ readTestidConfig: () => { if (__DEV__) { try { const _r = require('./.ceraph/testid-config.json'); if (_r && typeof _r === 'object') return _r; } catch {} } return null; }, applyHookRegistry: () => { if (__DEV__) { try { const _r = require('./.ceraph/hooks/_registry'); if (_r && typeof _r === 'object' && 'applyHookRegistry' in _r) { const _f = _r.applyHookRegistry; if (typeof _f === 'function') _f(); } } catch {} } }, applyCeraphMediaRegistries: () => { if (__DEV__) { try { const _r = require('./.ceraph/_media-registries'); if (_r && typeof _r === 'object' && 'applyCeraphMediaRegistries' in _r) { const _f = _r.applyCeraphMediaRegistries; if (typeof _f === 'function') _f(); } } catch {} } } }); }, []);
  useEffect(() => { const a = initializeNotificationResponseHandling(); const b = initializeTripSafetyServices(); return () => { a(); b(); }; }, []);
  useEffect(() => { const listener = BackHandler.addEventListener('hardwareBackPress', () => { if (activeTab === 'explore') return false; setActiveTab(activeTab === 'safety' ? 'profile' : 'explore'); return true; }); return () => listener.remove(); }, [activeTab]);

  const openSavedRoute = (saved: SavedRoute) => {
    setSelectedTrail(null);
    const first = saved.routeCoordinates[0], last = saved.routeCoordinates[saved.routeCoordinates.length - 1];
    const sourcePoint = saved.sourceCoordinates ?? { latitude: first?.[0] ?? 0, longitude: first?.[1] ?? 0 };
    const destinationPoint = saved.destinationCoordinates ?? { latitude: last?.[0] ?? 0, longitude: last?.[1] ?? 0 };
    setLoadedRoute({ success: true, status: 'success', message: `Loaded saved route: ${saved.name}`, totalDistanceMeters: saved.totalDistanceMeters, totalDistanceKm: saved.totalDistanceKm, estimatedDurationMinutes: saved.estimatedDurationMinutes, mode: saved.mode ?? 'trekking', routeCoordinates: saved.routeCoordinates, steps: saved.navigationSteps ?? [], summary: saved.name, sourcePoint, destinationPoint, sourceName: saved.startNodeName || 'Saved origin', destinationName: saved.destinationNodeName || 'Saved destination' });
    setActiveTab('plan');
  };
  const openExploreTrail = (segment: TrailSegment) => {
    setLoadedRoute(null);
    setSelectedTrail({ ...segment });
    setActiveTab('plan');
  };
  const tabs = [
    { key: 'explore' as const, label: 'Explore', Icon: Compass },
    { key: 'plan' as const, label: 'Plan', Icon: Map },
    { key: 'routes' as const, label: 'Routes', Icon: Bookmark },
    { key: 'profile' as const, label: 'Profile', Icon: UserRound },
  ];
  return <View style={[styles.root, { backgroundColor: p.background }]}>
    <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
    <View style={styles.content}>
      {activeTab === 'explore' && <ExploreScreen onOpenTrail={openExploreTrail} />}
      <View style={[styles.screen, { display: activeTab === 'plan' ? 'flex' : 'none' }]}>
        <MapScreen initialRoute={loadedRoute} suggestedTrail={selectedTrail} screenMode="plan" terrainRequest={terrainRequest} onNavigationChange={setIsNavigating} />
      </View>
      {activeTab === 'routes' && <SavedRoutesScreen onLoadRouteInPlanner={openSavedRoute} />}
      {activeTab === 'safety' && <SafetyFeaturesScreen onBack={() => setActiveTab('profile')} />}
      {activeTab === 'profile' && <ProfileScreen onOpenSafety={() => setActiveTab('safety')} onOpenTerrain={() => { setTerrainRequest(value => value + 1); setActiveTab('plan'); }} />}
    </View>
    {!(activeTab === 'plan' && isNavigating) && <SafeAreaView edges={['bottom']} pointerEvents="box-none" style={styles.navWrap}>
      <View style={[styles.nav, { backgroundColor: p.surface, borderColor: p.border }]}>{tabs.map(({ key, label, Icon }) => { const selected = activeTab === key || (activeTab === 'safety' && key === 'profile'); return <TouchableOpacity key={key} testID={`tab-${key}`} accessibilityRole="tab" accessibilityState={{ selected }} accessibilityLabel={label} onPress={() => setActiveTab(key)} style={styles.tab} activeOpacity={0.75}><View style={[styles.tabIcon, selected && { backgroundColor: isDark ? '#FFFFFF' : '#171717' }]}><Icon size={20} strokeWidth={selected ? 2.3 : 1.9} color={selected ? (isDark ? '#171717' : '#FFFFFF') : p.muted}/></View><Text style={[styles.label, { color: selected ? p.text : p.muted, fontWeight: selected ? '800' : '600' }]} numberOfLines={1}>{label}</Text></TouchableOpacity>; })}</View>
    </SafeAreaView>}
  </View>;
}
export default function App() {
  useEffect(() => { installCeraph({ readTestidConfig: () => { if (__DEV__) { try { const _r = require("./.ceraph/testid-config.json"); if (_r && typeof _r === "object") return _r; } catch {} } return null; }, applyHookRegistry: () => { if (__DEV__) { try { const _r = require("./.ceraph/hooks/_registry"); if (_r && typeof _r === "object" && "applyHookRegistry" in _r) { const _f = _r.applyHookRegistry; if (typeof _f === "function") _f(); } } catch {} } }, applyCeraphMediaRegistries: () => { if (__DEV__) { try { const _r = require("./.ceraph/_media-registries"); if (_r && typeof _r === "object" && "applyCeraphMediaRegistries" in _r) { const _f = _r.applyCeraphMediaRegistries; if (typeof _f === "function") _f(); } } catch {} } } }); }, []); return <SafeAreaProvider><ExpeditionThemeProvider><TrailGuardApp /></ExpeditionThemeProvider></SafeAreaProvider>; }
const styles = StyleSheet.create({ root: { flex: 1 }, content: { flex: 1 }, screen: { flex: 1 }, navWrap: { position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 100, paddingHorizontal: 18, paddingBottom: 8 }, nav: { height: 68, flexDirection: 'row', alignItems: 'center', borderRadius: 24, borderWidth: 1, paddingHorizontal: 7, shadowColor: '#000000', shadowOpacity: 0.13, shadowRadius: 18, shadowOffset: { width: 0, height: 7 }, elevation: 12 }, tab: { flex: 1, minHeight: 58, alignItems: 'center', justifyContent: 'center', gap: 3 }, tabIcon: { width: 31, height: 31, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }, label: { fontSize: 10 } });

import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Bookmark, Compass, Settings, Shield, ShieldCheck } from 'lucide-react-native';
import { MapScreen } from './src/screens/MapScreen';
import { SavedRoutesScreen } from './src/screens/SavedRoutesScreen';
import { SafetyCentreScreen } from './src/screens/SafetyCentreScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { TrailNetworkScreen } from './src/screens/TrailNetworkScreen';
import { OfflineMapsScreen } from './src/screens/OfflineMapsScreen';
import { RouteResult, TrailNode } from './src/types/trail';
import { radii, shadows, ThemeColors } from './src/theme/colors';
import { ThemeProvider, useTheme } from './src/theme/ThemeContext';

export type AppTab = 'home' | 'saved' | 'safety' | 'settings' | 'network' | 'offline';

const MAIN_TABS: Array<{
  id: Extract<AppTab, 'home' | 'saved' | 'safety' | 'settings'>;
  label: string;
  icon: typeof Compass;
}> = [
  { id: 'home', label: 'Explore', icon: Compass },
  { id: 'saved', label: 'Saved', icon: Bookmark },
  { id: 'safety', label: 'Safety', icon: ShieldCheck },
  { id: 'settings', label: 'Settings', icon: Settings },
];

function TrailGuardApp() {
  const { colors, resolvedMode } = useTheme();
  const insets = useSafeAreaInsets();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [currentTab, setCurrentTab] = useState<AppTab>('home');
  const [previousTab, setPreviousTab] = useState<AppTab>('home');
  const [showSplash, setShowSplash] = useState(true);
  const [loadedSavedRoute, setLoadedSavedRoute] = useState<RouteResult | null>(null);
  const [requestedNode, setRequestedNode] = useState<TrailNode | null>(null);
  const [walkingSpeed, setWalkingSpeed] = useState(4);

  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 850);
    return () => clearTimeout(timer);
  }, []);

  const navigateTo = (tab: AppTab) => {
    setPreviousTab(currentTab);
    setCurrentTab(tab);
  };

  const returnFromSubScreen = () => {
    setCurrentTab(
      previousTab === 'network' || previousTab === 'offline' ? 'settings' : previousTab
    );
  };

  if (showSplash) {
    return (
      <View style={styles.splash}>
        <StatusBar style="light" />
        <View style={styles.splashMark}>
          <Shield size={38} color={colors.emerald300} strokeWidth={1.8} />
        </View>
        <Text style={styles.splashTitle}>TrailGuard</Text>
        <Text style={styles.splashSubtitle}>Plan confidently. Trek responsibly.</Text>
        <View style={styles.splashLine} />
      </View>
    );
  }

  const isMainTab = MAIN_TABS.some((tab) => tab.id === currentTab);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar style={resolvedMode === 'dark' ? 'light' : 'dark'} />

      <View style={styles.content}>
        <View style={{ flex: 1, display: currentTab === 'home' ? 'flex' : 'none' }} accessibilityElementsHidden={currentTab !== 'home'} importantForAccessibility={currentTab === 'home' ? 'auto' : 'no-hide-descendants'}>
          <MapScreen
            loadedSavedRoute={loadedSavedRoute}
            requestedNode={requestedNode}
            defaultWalkingSpeed={walkingSpeed}
            onClearLoadedRoute={() => setLoadedSavedRoute(null)}
            onClearRequestedNode={() => setRequestedNode(null)}
            onOpenDatasetInfo={() => navigateTo('network')}
          />
        </View>
        {currentTab === 'saved' && (
          <SavedRoutesScreen
            onExplore={() => navigateTo('home')}
            onLoadRouteToMap={(route) => {
              setLoadedSavedRoute(route);
              navigateTo('home');
            }}
          />
        )}
        {currentTab === 'safety' && <SafetyCentreScreen />}
        {currentTab === 'settings' && (
          <SettingsScreen
            defaultSpeed={walkingSpeed}
            onSpeedChange={setWalkingSpeed}
            onOpenOfflineMaps={() => navigateTo('offline')}
            onOpenTrailNetwork={() => navigateTo('network')}
          />
        )}
        {currentTab === 'network' && (
          <TrailNetworkScreen
            onBack={returnFromSubScreen}
            onSelectNodeForMap={(node) => {
              setRequestedNode(node);
              navigateTo('home');
            }}
          />
        )}
        {currentTab === 'offline' && <OfflineMapsScreen onBack={returnFromSubScreen} />}
      </View>

      {isMainTab && (
        <View style={[styles.tabBar, { paddingBottom: Math.max(insets.bottom, 6) }]}>
          {MAIN_TABS.map((tab) => {
            const active = currentTab === tab.id;
            const Icon = tab.icon;
            const activeColor = tab.id === 'safety' ? colors.crimson600 : colors.forest600;
            return (
              <TouchableOpacity
                key={tab.id}
                style={styles.tab}
                onPress={() => navigateTo(tab.id)}
                activeOpacity={0.72}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`${tab.label} tab`}
              >
                <View style={[styles.tabIconWrap, active && styles.tabIconWrapActive]}>
                  <Icon size={20} color={active ? activeColor : colors.textLight} strokeWidth={active ? 2.4 : 2} />
                </View>
                <Text style={[styles.tabLabel, active && { color: activeColor, fontWeight: '700' }]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <TrailGuardApp />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.screenBg },
  content: { flex: 1, backgroundColor: colors.screenBg },
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.forest950,
    paddingHorizontal: 32,
  },
  splashMark: {
    width: 76,
    height: 76,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(52, 211, 153, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(110, 231, 183, 0.28)',
    marginBottom: 20,
  },
  splashTitle: { color: '#ffffff', fontSize: 31, fontWeight: '700', letterSpacing: -0.8 },
  splashSubtitle: { color: '#a7f3d0', fontSize: 14, marginTop: 7 },
  splashLine: { width: 44, height: 3, borderRadius: 2, backgroundColor: colors.emerald400, marginTop: 28 },
  tabBar: {
    flexDirection: 'row',
    paddingTop: 7,
    paddingHorizontal: 8,
    backgroundColor: colors.tabBar,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 12,
  },
  tab: { flex: 1, minHeight: 50, alignItems: 'center', justifyContent: 'center', gap: 2 },
  tabIconWrap: { width: 42, height: 26, alignItems: 'center', justifyContent: 'center', borderRadius: radii.pill },
  tabIconWrapActive: { backgroundColor: colors.forest50 },
  tabLabel: { color: colors.textLight, fontSize: 12, fontWeight: '600' },
});

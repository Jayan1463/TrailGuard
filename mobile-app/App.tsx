import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
} from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import {
  Compass,
  BookmarkCheck,
  ShieldAlert,
  Settings,
  Shield,
  ArrowLeft,
} from 'lucide-react-native';
import { colors } from './src/theme/colors';
import { MapScreen } from './src/screens/MapScreen';
import { SavedRoutesScreen } from './src/screens/SavedRoutesScreen';
import { SafetyCentreScreen } from './src/screens/SafetyCentreScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { TrailNetworkScreen } from './src/screens/TrailNetworkScreen';
import { RouteResult, TrailNode, LatLngPoint } from './src/types/trail';
import { getCurrentDeviceLocation } from './src/services/location/locationService';

export type AppTab = 'home' | 'saved' | 'safety' | 'settings' | 'network';

export default function App() {
  const [currentTab, setCurrentTab] = useState<AppTab>('home');
  const [previousTab, setPreviousTab] = useState<AppTab>('home');
  const [isSplashScreen, setIsSplashScreen] = useState(true);
  const [loadedSavedRoute, setLoadedSavedRoute] = useState<RouteResult | null>(null);
  const [deviceLocation, setDeviceLocation] = useState<LatLngPoint | null>(null);
  const [walkingSpeed, setWalkingSpeed] = useState<number>(4.0);

  // Splash Screen timer (clean branded entrance)
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsSplashScreen(false);
    }, 1200);
    return () => clearTimeout(timer);
  }, []);

  // Fetch initial device GPS coordinates
  useEffect(() => {
    getCurrentDeviceLocation().then((res) => {
      if (res.location) {
        setDeviceLocation(res.location);
      }
    });
  }, []);

  const navigateTo = (tab: AppTab) => {
    setPreviousTab(currentTab);
    setCurrentTab(tab);
  };

  const handleLoadRouteToMap = (route: RouteResult) => {
    setLoadedSavedRoute(route);
    navigateTo('home');
  };

  const handleSelectNodeForMap = (node: TrailNode) => {
    navigateTo('home');
  };

  if (isSplashScreen) {
    return (
      <View style={styles.splashContainer}>
        <ExpoStatusBar style="light" />
        <View style={styles.splashContent}>
          <View style={styles.splashLogoCircle}>
            <Shield size={48} color={colors.emerald400} />
          </View>
          <Text style={styles.splashTitle}>TRAILGUARD</Text>
          <Text style={styles.splashSubtitle}>
            Intelligent Backcountry Route Planning & Trekking Safety System
          </Text>
          <View style={styles.splashBadge}>
            <Text style={styles.splashBadgeText}>Module 1: Online Path Planning</Text>
          </View>
        </View>
      </View>
    );
  }

  const isSubScreen = currentTab === 'network';

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safeArea}>
        <ExpoStatusBar style="light" />

        {/* Sub-screen Back Header */}
        {isSubScreen && (
          <View style={styles.subHeader}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => setCurrentTab('home')}
              accessibilityRole="button"
              accessibilityLabel="Back to Map"
            >
              <ArrowLeft size={16} color={colors.emerald400} />
              <Text style={styles.backButtonText}>Back to Interactive Map</Text>
            </TouchableOpacity>
            <View style={styles.subHeaderBadge}>
              <Text style={styles.subHeaderBadgeText}>TRAIL TOPOLOGY</Text>
            </View>
          </View>
        )}

        {/* Screen Content based on active Tab */}
        <View style={styles.mainContent}>
          {/* Section 1: Home (Main Map & Shortest Path Planning) */}
          {currentTab === 'home' && (
            <MapScreen
              loadedSavedRoute={loadedSavedRoute}
              onClearLoadedRoute={() => setLoadedSavedRoute(null)}
              onOpenDatasetInfo={() => navigateTo('network')}
            />
          )}

          {/* Section 2: Saved Routes */}
          {currentTab === 'saved' && (
            <SavedRoutesScreen onLoadRouteToMap={handleLoadRouteToMap} />
          )}

          {/* Section 3: Safety Centre (9 Planned Future Modules) */}
          {currentTab === 'safety' && <SafetyCentreScreen />}

          {/* Section 4: Settings (Preferences & Pacing) */}
          {currentTab === 'settings' && (
            <SettingsScreen
              defaultSpeed={walkingSpeed}
              onSpeedChange={setWalkingSpeed}
            />
          )}

          {/* Sub-screen: Trail Network Dataset Explorer */}
          {currentTab === 'network' && (
            <TrailNetworkScreen onSelectNodeForMap={handleSelectNodeForMap} />
          )}
        </View>

        {/* 4-Tab Bottom Mobile Navigation Bar (Section 9 Requirement) */}
        <View style={styles.bottomTabBar}>
          <TouchableOpacity
            style={[styles.tabButton, currentTab === 'home' && styles.tabButtonActive]}
            onPress={() => navigateTo('home')}
            accessibilityRole="tab"
            accessibilityLabel="Home — Main Map & Route Planning"
          >
            <Compass
              size={20}
              color={currentTab === 'home' ? colors.forest800 : colors.navy400}
            />
            <Text
              style={[
                styles.tabButtonText,
                currentTab === 'home' && styles.tabButtonTextActive,
              ]}
            >
              Home
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabButton, currentTab === 'saved' && styles.tabButtonActive]}
            onPress={() => navigateTo('saved')}
            accessibilityRole="tab"
            accessibilityLabel="Saved Routes"
          >
            <BookmarkCheck
              size={20}
              color={currentTab === 'saved' ? colors.forest800 : colors.navy400}
            />
            <Text
              style={[
                styles.tabButtonText,
                currentTab === 'saved' && styles.tabButtonTextActive,
              ]}
            >
              Saved
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabButton, currentTab === 'safety' && styles.tabButtonActive]}
            onPress={() => navigateTo('safety')}
            accessibilityRole="tab"
            accessibilityLabel="Safety Centre"
          >
            <ShieldAlert
              size={20}
              color={currentTab === 'safety' ? colors.dangerRed : colors.navy400}
            />
            <Text
              style={[
                styles.tabButtonText,
                currentTab === 'safety' && styles.tabButtonTextSafetyActive,
              ]}
            >
              Safety
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabButton, currentTab === 'settings' && styles.tabButtonActive]}
            onPress={() => navigateTo('settings')}
            accessibilityRole="tab"
            accessibilityLabel="Settings"
          >
            <Settings
              size={20}
              color={currentTab === 'settings' ? colors.forest800 : colors.navy400}
            />
            <Text
              style={[
                styles.tabButtonText,
                currentTab === 'settings' && styles.tabButtonTextActive,
              ]}
            >
              Settings
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.forest950,
  },
  mainContent: {
    flex: 1,
    backgroundColor: colors.screenBg,
  },
  subHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.forest950,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.forest800,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  backButtonText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '700',
  },
  subHeaderBadge: {
    backgroundColor: colors.forest800,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  subHeaderBadgeText: {
    color: colors.emerald400,
    fontSize: 9,
    fontWeight: '800',
    fontFamily: 'monospace',
  },
  bottomTabBar: {
    flexDirection: 'row',
    height: 58,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
  },
  tabButtonActive: {
    borderTopWidth: 2,
    borderTopColor: colors.forest800,
  },
  tabButtonText: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.navy500,
    marginTop: 3,
  },
  tabButtonTextActive: {
    color: colors.forest800,
    fontWeight: '800',
  },
  tabButtonTextSafetyActive: {
    color: colors.dangerRed,
    fontWeight: '800',
  },
  splashContainer: {
    flex: 1,
    backgroundColor: colors.forest950,
    alignItems: 'center',
    justifyContent: 'center',
  },
  splashContent: {
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  splashLogoCircle: {
    width: 80,
    height: 80,
    borderRadius: 20,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderWidth: 2,
    borderColor: 'rgba(52, 211, 153, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  splashTitle: {
    color: colors.white,
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: 2,
  },
  splashSubtitle: {
    color: colors.emerald100,
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
    marginTop: 6,
    maxWidth: 240,
    lineHeight: 18,
  },
  splashBadge: {
    marginTop: 18,
    backgroundColor: colors.forest800,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.forest700,
  },
  splashBadgeText: {
    color: colors.emerald400,
    fontSize: 10,
    fontWeight: '700',
    fontFamily: 'monospace',
    textTransform: 'uppercase',
  },
});

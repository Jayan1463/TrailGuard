/**
 * TRAILGUARD Android: Main Application Entry Point
 *
 * Implements bottom navigation between:
 * 1. Route Planner (Interactive map, worldwide selection, real OSRM routing, live Google Maps-like navigation)
 * 2. Saved Routes (Offline route bookmarks, GPX/GeoJSON exports)
 * 3. More Safety Features (10 upcoming safety roadmap features with label "Will be implemented later")
 */

import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  StatusBar,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Map, Bookmark, Shield } from 'lucide-react-native';
import MapScreen from './src/screens/MapScreen';
import SavedRoutesScreen from './src/screens/SavedRoutesScreen';
import SafetyFeaturesScreen from './src/screens/SafetyFeaturesScreen';
import { RealRouteResult, SavedRoute } from './src/types/trail';
import { colors } from './src/theme/colors';
import { initializeNotificationResponseHandling } from './src/services/safety/notificationService';
import { initializeTripSafetyServices } from './src/services/safety/tripSafetyMonitor';

type Tab = 'planner' | 'saved' | 'safety';

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('planner');
  const [loadedRoute, setLoadedRoute] = useState<RealRouteResult | null>(null);

  useEffect(() => {
    const removeNotifications = initializeNotificationResponseHandling();
    const removeSafetyServices = initializeTripSafetyServices();
    return () => {
      removeNotifications();
      removeSafetyServices();
    };
  }, []);

  const handleLoadRouteInPlanner = (savedRoute: SavedRoute) => {
    // Reconstruct RealRouteResult for planner visualization
    const sourceCoord = savedRoute.sourceCoordinates || {
      latitude: savedRoute.routeCoordinates[0]?.[0] || 0,
      longitude: savedRoute.routeCoordinates[0]?.[1] || 0,
    };
    const destCoord = savedRoute.destinationCoordinates || {
      latitude: savedRoute.routeCoordinates[savedRoute.routeCoordinates.length - 1]?.[0] || 0,
      longitude: savedRoute.routeCoordinates[savedRoute.routeCoordinates.length - 1]?.[1] || 0,
    };

    const reconstitutedRoute: RealRouteResult = {
      success: true,
      status: 'success',
      message: `Loaded saved route: ${savedRoute.name}`,
      totalDistanceMeters: savedRoute.totalDistanceMeters,
      totalDistanceKm: savedRoute.totalDistanceKm,
      estimatedDurationMinutes: savedRoute.estimatedDurationMinutes,
      mode: 'driving',
      routeCoordinates: savedRoute.routeCoordinates,
      steps: [],
      summary: savedRoute.name,
      sourcePoint: sourceCoord,
      destinationPoint: destCoord,
      sourceName: savedRoute.startNodeName || 'Saved Origin',
      destinationName: savedRoute.destinationNodeName || 'Saved Destination',
    };

    setLoadedRoute(reconstitutedRoute);
    setActiveTab('planner');
  };

  return (
    <SafeAreaProvider>
      <View style={styles.appRoot}>
        <StatusBar barStyle="dark-content" />

        {/* Tab Viewport */}
        <View style={styles.content}>
          {activeTab === 'planner' && (
            <MapScreen initialRoute={loadedRoute} />
          )}
          {activeTab === 'saved' && (
            <SavedRoutesScreen onLoadRouteInPlanner={handleLoadRouteInPlanner} />
          )}
          {activeTab === 'safety' && <SafetyFeaturesScreen />}
        </View>

        {/* Bottom Tab Navigation Bar */}
        <SafeAreaView style={styles.bottomNavContainer} edges={['bottom']}>
          <View style={styles.bottomNav}>
            <TouchableOpacity
              style={[styles.navTab, activeTab === 'planner' && styles.navTabActive]}
              onPress={() => setActiveTab('planner')}
              activeOpacity={0.8}
            >
              <Map
                size={20}
                color={activeTab === 'planner' ? colors.primary : colors.text.secondary}
              />
              <Text
                style={[
                  styles.navText,
                  activeTab === 'planner' && styles.navTextActive,
                ]}
              >
                Route Planner
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.navTab, activeTab === 'saved' && styles.navTabActive]}
              onPress={() => setActiveTab('saved')}
              activeOpacity={0.8}
            >
              <Bookmark
                size={20}
                color={activeTab === 'saved' ? colors.primary : colors.text.secondary}
              />
              <Text
                style={[
                  styles.navText,
                  activeTab === 'saved' && styles.navTextActive,
                ]}
              >
                Saved Routes
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.navTab, activeTab === 'safety' && styles.navTabActive]}
              onPress={() => setActiveTab('safety')}
              activeOpacity={0.8}
            >
              <Shield
                size={20}
                color={activeTab === 'safety' ? colors.primary : colors.text.secondary}
              />
              <Text
                style={[
                  styles.navText,
                  activeTab === 'safety' && styles.navTextActive,
                ]}
              >
                Safety Features
              </Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  appRoot: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  content: {
    flex: 1,
  },
  bottomNavContainer: {
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 8,
  },
  bottomNav: {
    flexDirection: 'row',
    height: 50,
  },
  navTab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  navTabActive: {
    borderTopWidth: 2,
    borderTopColor: colors.primary,
  },
  navText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.text.secondary,
  },
  navTextActive: {
    color: colors.primary,
    fontWeight: '700',
  },
});

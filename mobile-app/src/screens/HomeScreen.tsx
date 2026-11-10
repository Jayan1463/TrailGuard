import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import {
  Shield,
  Compass,
  BookmarkCheck,
  ShieldAlert,
  HardDriveDownload,
  Database,
  Settings,
  Navigation,
  ArrowRight,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  Activity,
  Layers,
} from 'lucide-react-native';
import { colors } from '../theme/colors';
import { Header } from '../components/common/Header';
import { FeatureStatusBadge } from '../components/common/FeatureStatusBadge';
import { SAMPLE_TRAIL_NETWORK } from '../data/sampleTrailData';
import {
  checkLocationPermission,
  getCurrentDeviceLocation,
} from '../services/location/locationService';
import { formatCoordinates } from '../services/geocoding/geocodingService';
import { LatLngPoint, RouteResult } from '../types/trail';
import { getSavedRoutes } from '../services/storage/savedRoutesStorage';

interface HomeScreenProps {
  onNavigate: (tab: string, params?: any) => void;
  onQuickPlanRoute?: (sourceId: string, destId: string) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onNavigate,
  onQuickPlanRoute,
}) => {
  const [deviceLocation, setDeviceLocation] = useState<LatLngPoint | null>(null);
  const [hasLocationPermission, setHasLocationPermission] = useState<boolean | null>(null);
  const [savedCount, setSavedCount] = useState<number>(0);
  const [refreshing, setRefreshing] = useState(false);

  const fetchStatus = async () => {
    try {
      const perm = await checkLocationPermission();
      setHasLocationPermission(perm.granted);
      if (perm.granted) {
        const loc = await getCurrentDeviceLocation();
        if (loc.location) {
          setDeviceLocation(loc.location);
        }
      }
      const saved = await getSavedRoutes();
      setSavedCount(saved.length);
    } catch {
      // Graceful fallback
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchStatus();
    setRefreshing(false);
  };

  const totalTrailKm = (
    SAMPLE_TRAIL_NETWORK.segments.reduce((acc, s) => acc + s.distanceMeters, 0) / 1000
  ).toFixed(1);

  return (
    <View style={styles.container}>
      <Header
        title="TRAILGUARD"
        subtitle="Intelligent Backcountry Route Intelligence"
        showLogo
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Park / Mission Banner */}
        <View style={styles.bannerCard}>
          <View style={styles.bannerHeader}>
            <View style={styles.bannerTitleRow}>
              <View style={styles.bannerDot} />
              <Text style={styles.bannerAreaTitle}>SILVERPINE ALPINE RESERVE</Text>
            </View>
            <FeatureStatusBadge status="working" label="TOPOLOGY LOADED" />
          </View>
          <Text style={styles.bannerSubtitle}>
            Offline-first trekking safety & graph navigation engine active.
          </Text>

          {/* Quick Metrics */}
          <View style={styles.bannerStatsRow}>
            <View style={styles.bannerStat}>
              <Text style={styles.bannerStatVal}>{SAMPLE_TRAIL_NETWORK.nodes.length}</Text>
              <Text style={styles.bannerStatLabel}>TRAIL NODES</Text>
            </View>
            <View style={styles.bannerStat}>
              <Text style={styles.bannerStatVal}>{SAMPLE_TRAIL_NETWORK.segments.length}</Text>
              <Text style={styles.bannerStatLabel}>SEGMENTS</Text>
            </View>
            <View style={styles.bannerStat}>
              <Text style={styles.bannerStatVal}>{totalTrailKm} km</Text>
              <Text style={styles.bannerStatLabel}>SURVEYED TRAILS</Text>
            </View>
            <View style={styles.bannerStat}>
              <Text style={[styles.bannerStatVal, { color: colors.amber400 }]}>2</Text>
              <Text style={styles.bannerStatLabel}>HAZARDS</Text>
            </View>
          </View>
        </View>

        {/* GPS Live Telemetry Status Card */}
        <View style={styles.gpsCard}>
          <View style={styles.gpsHeader}>
            <View style={styles.gpsTitleRow}>
              <Navigation size={15} color={colors.forest800} />
              <Text style={styles.gpsTitle}>Device GPS Status</Text>
            </View>
            <View style={styles.gpsBadge}>
              <View
                style={[
                  styles.statusDot,
                  {
                    backgroundColor: deviceLocation
                      ? colors.emerald500
                      : hasLocationPermission === false
                      ? colors.crimson500
                      : colors.amber500,
                  },
                ]}
              />
              <Text style={styles.gpsBadgeText}>
                {deviceLocation
                  ? 'ACQUIRED'
                  : hasLocationPermission === false
                  ? 'NO PERMISSION'
                  : 'LOCATING...'}
              </Text>
            </View>
          </View>

          <Text style={styles.gpsCoordinates}>
            {deviceLocation
              ? formatCoordinates(deviceLocation.latitude, deviceLocation.longitude)
              : hasLocationPermission === false
              ? 'GPS permission denied. Enable in Settings or App Permissions.'
              : 'Acquiring high-accuracy fix via Expo Location...'}
          </Text>

          {deviceLocation && (
            <Text style={styles.gpsHint}>
              Ready for real-time proximity snapping and field trailhead navigation.
            </Text>
          )}
        </View>

        {/* Main Quick Action Grid */}
        <Text style={styles.sectionHeader}>PRIMARY NAVIGATION MODULES</Text>
        <View style={styles.actionGrid}>
          {/* Action 1: Route Planner */}
          <TouchableOpacity
            style={[styles.actionCard, styles.primaryActionCard]}
            onPress={() => onNavigate('map')}
            activeOpacity={0.8}
          >
            <View style={styles.actionIconWrapper}>
              <Compass size={22} color={colors.white} />
            </View>
            <View style={styles.actionInfo}>
              <Text style={styles.primaryActionTitle}>Shortest Path Planner</Text>
              <Text style={styles.primaryActionDesc}>
                A* graph search, Haversine snapping & hazard avoidance
              </Text>
            </View>
            <ArrowRight size={18} color={colors.emerald400} />
          </TouchableOpacity>

          {/* 2x2 Grid */}
          <View style={styles.row}>
            <TouchableOpacity
              style={styles.gridCard}
              onPress={() => onNavigate('saved')}
              activeOpacity={0.7}
            >
              <View style={[styles.gridIconCircle, { backgroundColor: colors.forest50 }]}>
                <BookmarkCheck size={20} color={colors.forest800} />
              </View>
              <Text style={styles.gridCardTitle}>Saved Routes</Text>
              <Text style={styles.gridCardSub}>{savedCount} saved offline</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.gridCard}
              onPress={() => onNavigate('safety')}
              activeOpacity={0.7}
            >
              <View style={[styles.gridIconCircle, { backgroundColor: colors.crimson50 }]}>
                <ShieldAlert size={20} color={colors.crimson600} />
              </View>
              <Text style={styles.gridCardTitle}>Safety Centre</Text>
              <Text style={styles.gridCardSub}>SOS & Check-in</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.row}>
            <TouchableOpacity
              style={styles.gridCard}
              onPress={() => onNavigate('offline')}
              activeOpacity={0.7}
            >
              <View style={[styles.gridIconCircle, { backgroundColor: colors.navy50 }]}>
                <HardDriveDownload size={20} color={colors.navy700} />
              </View>
              <Text style={styles.gridCardTitle}>Offline Maps</Text>
              <Text style={styles.gridCardSub}>Topographic packs</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.gridCard}
              onPress={() => onNavigate('network')}
              activeOpacity={0.7}
            >
              <View style={[styles.gridIconCircle, { backgroundColor: colors.forest50 }]}>
                <Database size={20} color={colors.forest800} />
              </View>
              <Text style={styles.gridCardTitle}>Trail Network</Text>
              <Text style={styles.gridCardSub}>18 nodes, 24 trails</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Quick Trek Launch Section */}
        <Text style={styles.sectionHeader}>CURATED TREKKING CIRCUITS</Text>
        <View style={styles.presetList}>
          <TouchableOpacity
            style={styles.presetItem}
            onPress={() => {
              if (onQuickPlanRoute) {
                onQuickPlanRoute('N-01', 'N-05');
              } else {
                onNavigate('map');
              }
            }}
          >
            <View style={styles.presetIcon}>
              <MapPin size={16} color={colors.forest800} />
            </View>
            <View style={styles.presetDetails}>
              <Text style={styles.presetTitle}>Pine Valley → Eagle Rock Peak</Text>
              <Text style={styles.presetSub}>5.10 km • 1 hr 16 min • Moderate</Text>
            </View>
            <View style={styles.presetTag}>
              <Text style={styles.presetTagText}>POPULAR</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.presetItem}
            onPress={() => {
              if (onQuickPlanRoute) {
                onQuickPlanRoute('N-02', 'N-04');
              } else {
                onNavigate('map');
              }
            }}
          >
            <View style={styles.presetIcon}>
              <MapPin size={16} color={colors.forest800} />
            </View>
            <View style={styles.presetDetails}>
              <Text style={styles.presetTitle}>Whispering Pines → Serenity Lake</Text>
              <Text style={styles.presetSub}>3.85 km • 57 min • Easy</Text>
            </View>
            <View style={styles.presetTag}>
              <Text style={styles.presetTagText}>EASY</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.presetItem}
            onPress={() => {
              if (onQuickPlanRoute) {
                onQuickPlanRoute('N-06', 'N-15');
              } else {
                onNavigate('map');
              }
            }}
          >
            <View style={styles.presetIcon}>
              <MapPin size={16} color={colors.forest800} />
            </View>
            <View style={styles.presetDetails}>
              <Text style={styles.presetTitle}>Alpine Vista → Glacier Ridge</Text>
              <Text style={styles.presetSub}>6.40 km • 1 hr 36 min • Strenuous</Text>
            </View>
            <View style={[styles.presetTag, { backgroundColor: colors.amber100 }]}>
              <Text style={[styles.presetTagText, { color: colors.amber900 }]}>ALPINE</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Trail Hazard Advisory Warning */}
        <View style={styles.hazardAdvisory}>
          <AlertTriangle size={16} color={colors.amber700} />
          <View style={styles.hazardTextContainer}>
            <Text style={styles.hazardHeading}>Active Safety Restrictions</Text>
            <Text style={styles.hazardBody}>
              Segment S-07 is CLOSED (Rockfall). Segment S-14 is RESTRICTED (Seasonal Flood).
              The A* routing engine automatically diverts paths around hazardous segments.
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.screenBg,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  bannerCard: {
    backgroundColor: colors.forest950,
    borderRadius: 14,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.forest800,
  },
  bannerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  bannerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bannerDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.emerald400,
  },
  bannerAreaTitle: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
  },
  bannerSubtitle: {
    color: colors.forest200,
    fontSize: 12,
    marginBottom: 14,
  },
  bannerStatsRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    justifyContent: 'space-between',
  },
  bannerStat: {
    alignItems: 'center',
  },
  bannerStatVal: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '800',
    fontFamily: 'monospace',
  },
  bannerStatLabel: {
    color: colors.emerald300,
    fontSize: 8,
    fontWeight: '700',
    marginTop: 2,
  },
  gpsCard: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 16,
  },
  gpsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  gpsTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  gpsTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  gpsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.navy50,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  gpsBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: colors.navy700,
    fontFamily: 'monospace',
  },
  gpsCoordinates: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.navy900,
    fontFamily: 'monospace',
    marginBottom: 4,
  },
  gpsHint: {
    fontSize: 10,
    color: colors.textMuted,
    lineHeight: 14,
  },
  sectionHeader: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.textMuted,
    letterSpacing: 1,
    fontFamily: 'monospace',
    marginBottom: 10,
    marginTop: 4,
  },
  actionGrid: {
    gap: 10,
    marginBottom: 16,
  },
  primaryActionCard: {
    backgroundColor: colors.forest900,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.forest700,
  },
  actionCard: {},
  actionIconWrapper: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  actionInfo: {
    flex: 1,
  },
  primaryActionTitle: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 2,
  },
  primaryActionDesc: {
    color: colors.emerald200,
    fontSize: 11,
    lineHeight: 15,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  gridCard: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  gridIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  gridCardTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 2,
  },
  gridCardSub: {
    fontSize: 10,
    color: colors.textMuted,
  },
  presetList: {
    backgroundColor: colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    marginBottom: 16,
  },
  presetItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  presetIcon: {
    width: 32,
    height: 32,
    borderRadius: 6,
    backgroundColor: colors.forest50,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  presetDetails: {
    flex: 1,
  },
  presetTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  presetSub: {
    fontSize: 10,
    color: colors.textMuted,
    marginTop: 2,
  },
  presetTag: {
    backgroundColor: colors.forest100,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  presetTagText: {
    fontSize: 9,
    fontWeight: '800',
    color: colors.forest900,
    fontFamily: 'monospace',
  },
  hazardAdvisory: {
    flexDirection: 'row',
    backgroundColor: colors.amber50,
    borderWidth: 1,
    borderColor: colors.amber200,
    borderRadius: 10,
    padding: 12,
    gap: 10,
  },
  hazardTextContainer: {
    flex: 1,
  },
  hazardHeading: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.amber900,
    marginBottom: 2,
  },
  hazardBody: {
    fontSize: 10,
    color: colors.amber800,
    lineHeight: 14,
  },
});

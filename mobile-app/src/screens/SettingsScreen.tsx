import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
} from 'react-native';
import {
  Settings as SettingsIcon,
  MapPin,
  Compass,
  Layers,
  Shield,
  Info,
  CheckCircle2,
  Navigation,
} from 'lucide-react-native';
import { colors } from '../theme/colors';
import { Header } from '../components/common/Header';
import { BatteryTrackingWidget } from '../components/widgets/BatteryTrackingWidget';
import {
  checkLocationPermission,
  requestLocationPermission,
} from '../services/location/locationService';

interface SettingsScreenProps {
  onSpeedChange?: (speed: number) => void;
  defaultSpeed?: number;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  onSpeedChange,
  defaultSpeed = 4.0,
}) => {
  const [selectedSpeed, setSelectedSpeed] = useState<number>(defaultSpeed);
  const [avoidRestricted, setAvoidRestricted] = useState(true);
  const [showNodeMarkers, setShowNodeMarkers] = useState(true);
  const [elevationPenalty, setElevationPenalty] = useState(true);
  const [locationPermGranted, setLocationPermGranted] = useState<boolean | null>(null);

  useEffect(() => {
    checkLocationPermission().then((res) => {
      setLocationPermGranted(res.granted);
    });
  }, []);

  const handleSelectSpeed = (speed: number) => {
    setSelectedSpeed(speed);
    onSpeedChange?.(speed);
  };

  const handleRequestPermission = async () => {
    const res = await requestLocationPermission();
    setLocationPermGranted(res.granted);
    if (res.granted) {
      Alert.alert('Permission Granted', 'TRAILGUARD can now access GPS coordinates for trail proximity snapping.');
    } else {
      Alert.alert('Permission Denied', 'GPS permission is required to detect your location on the map.');
    }
  };

  return (
    <View style={styles.container}>
      <Header
        title="Settings & System Configuration"
        subtitle="Field routing parameters, GPS & hardware throttle"
      />

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        {/* 1. Walking Pace & Estimation */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Compass size={15} color={colors.forest800} />
            <Text style={styles.cardTitle}>Walking Pace & Time Estimates</Text>
          </View>
          <Text style={styles.cardDesc}>
            Calculates estimated duration along the route accounting for distance and terrain incline.
          </Text>

          <View style={styles.speedRow}>
            {[
              { val: 3.0, label: '3.0 km/h', desc: 'Heavy Pack' },
              { val: 4.0, label: '4.0 km/h', desc: 'Standard' },
              { val: 5.0, label: '5.0 km/h', desc: 'Fast Trekker' },
            ].map((item) => {
              const isSelected = selectedSpeed === item.val;
              return (
                <TouchableOpacity
                  key={item.val}
                  style={[styles.speedBtn, isSelected && styles.speedBtnActive]}
                  onPress={() => handleSelectSpeed(item.val)}
                >
                  <Text style={[styles.speedVal, isSelected && styles.speedValActive]}>
                    {item.label}
                  </Text>
                  <Text style={[styles.speedDesc, isSelected && styles.speedDescActive]}>
                    {item.desc}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* 2. Routing Safety Rules */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Shield size={15} color={colors.forest800} />
            <Text style={styles.cardTitle}>Routing Safety Rules</Text>
          </View>

          <View style={styles.toggleRow}>
            <View style={styles.toggleTextCol}>
              <Text style={styles.toggleTitle}>Auto-divert Around Trail Hazards</Text>
              <Text style={styles.toggleDesc}>
                Prevents routing through CLOSED (S-07) or RESTRICTED (S-14) trails
              </Text>
            </View>
            <Switch
              value={avoidRestricted}
              onValueChange={setAvoidRestricted}
              trackColor={{ false: colors.navy200, true: colors.emerald500 }}
              thumbColor={colors.white}
            />
          </View>

          <View style={[styles.toggleRow, { borderBottomWidth: 0 }]}>
            <View style={styles.toggleTextCol}>
              <Text style={styles.toggleTitle}>Elevation Incline Pacing</Text>
              <Text style={styles.toggleDesc}>
                Applies Naismith-style climb time adjustment for steep gradients
              </Text>
            </View>
            <Switch
              value={elevationPenalty}
              onValueChange={setElevationPenalty}
              trackColor={{ false: colors.navy200, true: colors.emerald500 }}
              thumbColor={colors.white}
            />
          </View>
        </View>

        {/* 3. Location Permission Manager */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Navigation size={15} color={colors.navy700} />
            <Text style={styles.cardTitle}>GPS Location Permissions</Text>
          </View>

          <View style={styles.permRow}>
            <View style={styles.permStatusCol}>
              <Text style={styles.permLabel}>SYSTEM STATUS</Text>
              <Text style={styles.permValue}>
                {locationPermGranted ? 'Access Authorized (High Accuracy)' : 'Access Required'}
              </Text>
            </View>
            <TouchableOpacity
              style={[
                styles.permActionBtn,
                locationPermGranted ? styles.permGrantedBtn : styles.permRequestBtn,
              ]}
              onPress={handleRequestPermission}
            >
              <Text style={styles.permActionBtnText}>
                {locationPermGranted ? 'Re-check' : 'Authorize'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 4. Battery & Power Conservation Widget */}
        <BatteryTrackingWidget />

        {/* 5. System & Architecture Information */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Info size={15} color={colors.navy700} />
            <Text style={styles.cardTitle}>System Architecture & Build</Text>
          </View>

          <View style={styles.infoGrid}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>SYSTEM</Text>
              <Text style={styles.infoVal}>TRAILGUARD Native Android</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>RELEASE MODULE</Text>
              <Text style={styles.infoVal}>Module 1: Path Planning</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>ALGORITHM ENGINE</Text>
              <Text style={styles.infoVal}>A* (Directed Heuristic) + Dijkstra</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>GRAPH TOPOLOGY</Text>
              <Text style={styles.infoVal}>18 Nodes / 24 Segments (Silverpine)</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>MAP PROVIDER</Text>
              <Text style={styles.infoVal}>OpenStreetMap Native Raster Tiles</Text>
            </View>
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
    paddingBottom: 36,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginBottom: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  cardTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  cardDesc: {
    fontSize: 11,
    color: colors.textMuted,
    lineHeight: 15,
    marginBottom: 12,
  },
  speedRow: {
    flexDirection: 'row',
    gap: 8,
  },
  speedBtn: {
    flex: 1,
    backgroundColor: colors.navy50,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center',
  },
  speedBtnActive: {
    backgroundColor: colors.forest50,
    borderColor: colors.forest700,
    borderWidth: 1.5,
  },
  speedVal: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.navy800,
  },
  speedValActive: {
    color: colors.forest800,
  },
  speedDesc: {
    fontSize: 9,
    fontWeight: '600',
    color: colors.navy500,
    marginTop: 2,
  },
  speedDescActive: {
    color: colors.forest800,
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  toggleTextCol: {
    flex: 1,
    paddingRight: 10,
  },
  toggleTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  toggleDesc: {
    fontSize: 10,
    color: colors.textMuted,
    marginTop: 2,
  },
  permRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.navy50,
    borderRadius: 8,
    padding: 10,
  },
  permStatusCol: {
    flex: 1,
  },
  permLabel: {
    fontSize: 8,
    fontWeight: '800',
    color: colors.textMuted,
    fontFamily: 'monospace',
  },
  permValue: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.navy900,
    marginTop: 2,
  },
  permActionBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  permGrantedBtn: {
    backgroundColor: colors.forest800,
  },
  permRequestBtn: {
    backgroundColor: colors.emerald600,
  },
  permActionBtnText: {
    color: colors.white,
    fontSize: 11,
    fontWeight: '700',
  },
  infoGrid: {
    backgroundColor: colors.navy50,
    borderRadius: 8,
    padding: 10,
    gap: 8,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  infoLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: colors.textMuted,
    fontFamily: 'monospace',
  },
  infoVal: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.navy900,
  },
});

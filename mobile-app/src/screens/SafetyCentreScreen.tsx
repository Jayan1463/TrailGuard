import React from 'react';
import { View, StyleSheet, ScrollView, Text } from 'react-native';
import { ShieldAlert, Info } from 'lucide-react-native';
import { colors } from '../theme/colors';
import { Header } from '../components/common/Header';
import { GpsTrackingWidget } from '../components/widgets/GpsTrackingWidget';
import { SosEmergencyWidget } from '../components/widgets/SosEmergencyWidget';
import { BleCommunicationWidget } from '../components/widgets/BleCommunicationWidget';
import { SatelliteSosWidget } from '../components/widgets/SatelliteSosWidget';
import { BatteryTrackingWidget } from '../components/widgets/BatteryTrackingWidget';
import { TrekkingCheckInWidget } from '../components/widgets/TrekkingCheckInWidget';
import { ControlCentreWidget } from '../components/widgets/ControlCentreWidget';
import { EmergencyContactsWidget } from '../components/widgets/EmergencyContactsWidget';
import { RouteAlternativesPlannedWidget } from '../components/widgets/RouteAlternativesPlannedWidget';

export const SafetyCentreScreen: React.FC = () => {
  return (
    <View style={styles.container}>
      <Header
        title="Trekking Safety Centre"
        subtitle="Future Safety Modules & Telemetry Protocols"
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Module Scope Banner */}
        <View style={styles.scopeBanner}>
          <Info size={16} color={colors.infoBlue} style={{ marginTop: 2 }} />
          <View style={styles.scopeTextCol}>
            <Text style={styles.scopeTitle}>Future Functional Roadmap</Text>
            <Text style={styles.scopeBody}>
              Online shortest suitable path planning is the core working functionality in this version. The safety protocols below are documented as professional UI placeholders for upcoming development phases.
            </Text>
          </View>
        </View>

        {/* A. Live GPS Tracking */}
        <GpsTrackingWidget />

        {/* B. SOS Emergency Alert */}
        <SosEmergencyWidget />

        {/* C. BLE Emergency Messaging */}
        <BleCommunicationWidget />

        {/* D. Satellite SOS Integration */}
        <SatelliteSosWidget />

        {/* E. Battery-Aware Tracking */}
        <BatteryTrackingWidget />

        {/* F. Trekking Check-ins */}
        <TrekkingCheckInWidget />

        {/* G. Trekking Control Centre (TCC) */}
        <ControlCentreWidget />

        {/* H. Emergency Contacts */}
        <EmergencyContactsWidget />

        {/* I. Route Alternatives */}
        <RouteAlternativesPlannedWidget />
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
  scopeBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: colors.infoBlueLight,
    borderWidth: 1,
    borderColor: 'rgba(2, 132, 199, 0.25)',
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
  },
  scopeTextCol: {
    flex: 1,
  },
  scopeTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.infoBlue,
    marginBottom: 2,
  },
  scopeBody: {
    fontSize: 10,
    color: colors.navy800,
    lineHeight: 14,
  },
});

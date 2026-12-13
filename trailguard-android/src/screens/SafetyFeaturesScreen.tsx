import { ui } from '../theme/ui';
import type { ExpeditionPalette } from '../theme/expedition';
/**
 * TRAILGUARD Android: More Safety Features Screen
 *
 * Safety capability screen with honest active/planned status labels.
 */

import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Modal,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  HardDrive,
  Compass,
  Footprints,
  ShieldAlert,
  Users,
  Radio,
  Satellite,
  BatteryCharging,
  Clock,
  Sliders,
  Info,
  X,
  ChevronRight,
  Shield,
} from 'lucide-react-native';
import { colors } from '../theme/colors';
import { FutureFeatureItem } from '../types/trail';
import { SAFETY_FEATURES } from '../data/safetyFeaturesData';
import { tripSafetyMonitor } from '../services/safety/tripSafetyMonitor';
import { TripSafetySession } from '../services/safety/safetyTypes';
import { useExpeditionTheme } from '../theme/ExpeditionTheme';

export const SafetyFeaturesScreen: React.FC<{ onBack?: () => void }> = ({ onBack }) => {
 const { palette: designPalette } = useExpeditionTheme();
 const styles = React.useMemo(() => createStyles(designPalette), [designPalette]);

  const { palette: p } = useExpeditionTheme();
  const [selectedFeature, setSelectedFeature] = useState<FutureFeatureItem | null>(null);
  const [session, setSession] = useState<TripSafetySession | null>(null);
  useEffect(() => tripSafetyMonitor.subscribe(setSession), []);
  const available = SAFETY_FEATURES.filter(item => item.statusLabel === 'Active');
  const planned = SAFETY_FEATURES.filter(item => item.statusLabel !== 'Active');

  const renderIcon = (name: string, size = 22, color = designPalette.accent) => {
    switch (name) {
      case 'HardDrive':
        return <HardDrive size={size} color={color} />;
      case 'Compass':
        return <Compass size={size} color={color} />;
      case 'Footprints':
        return <Footprints size={size} color={color} />;
      case 'ShieldAlert':
        return <ShieldAlert size={size} color={designPalette.text} />;
      case 'Users':
        return <Users size={size} color={color} />;
      case 'Radio':
        return <Radio size={size} color={color} />;
      case 'Satellite':
        return <Satellite size={size} color={color} />;
      case 'BatteryCharging':
        return <BatteryCharging size={size} color={color} />;
      case 'Clock':
        return <Clock size={size} color={color} />;
      case 'Sliders':
        return <Sliders size={size} color={color} />;
      default:
        return <Shield size={size} color={color} />;
    }
  };

  return (
    <SafeAreaView style={[styles.screenContainer, { backgroundColor: p.background }]} edges={['top']}>

      {/* Screen Title Banner */}
      <View style={[styles.header, { backgroundColor: p.background, borderBottomColor: p.border }]}>
        {onBack && <TouchableOpacity accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }} accessibilityLabel="Back to Profile" onPress={onBack}><Text style={{ color: p.accent, fontSize: 14, fontWeight: '700', marginBottom: 8 }}>‹ Profile</Text></TouchableOpacity>}
        <View style={styles.headerRow}>
          <Shield size={24} color={p.accent} />
          <Text style={[styles.headerTitle, { color: p.text }]}>Safety centre</Text>
        </View>
        <Text style={[styles.headerSubtitle, { color: p.muted }]}>
          Check-in and nearby alert tools for active trips.
        </Text>
      </View>

      {/* Notice Banner */}
      <View style={[styles.noticeCard, { backgroundColor: p.surface, borderColor: p.border }]}>
        <Info size={18} color={p.accent} style={styles.noticeIcon} />
        <View style={styles.noticeContent}>
          <Text style={[styles.noticeTitle, { color: p.text }]}>{session?.active ? 'Trip monitoring active' : 'No active trip'}</Text>
          <Text style={[styles.noticeText, { color: p.muted }]}>
            {session?.active ? `Check-ins are monitoring your trip to ${session.destinationName}. BLE nearby alerts are best effort.` : 'Start navigation to activate trip check-ins. BLE nearby alerts are best effort in supported builds.'}
          </Text>
        </View>
      </View>

      {/* List of 10 Cards */}
      <ScrollView
        style={styles.scrollArea}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.sectionTitle, { color: p.muted }]}>AVAILABLE CAPABILITIES</Text>
        {available.map((item) => (
          <TouchableOpacity
            key={item.id}
            style={[styles.card, { backgroundColor: p.surface, borderColor: p.border }]}
            activeOpacity={0.7}
            onPress={() => setSelectedFeature(item)}
          >
            <View style={styles.cardTopRow}>
              <View style={[styles.iconCircle, { backgroundColor: p.raised, borderColor: p.border }]}>
                {renderIcon(item.iconName, 20, p.accent)}
              </View>

              <View style={styles.titleColumn}>
                <View style={styles.categoryRow}>
                  <Text style={[styles.categoryText, { color: p.accent }]}>{item.category}</Text>
                </View>
                <Text style={[styles.cardTitle, { color: p.text }]}>{item.title}</Text>
              </View>

              <ChevronRight size={18} color={p.muted} />
            </View>

            <Text style={[styles.cardDescription, { color: p.muted }]} numberOfLines={2}>
              {item.description}
            </Text>

            {/* Strict Label Badge */}
            <View style={styles.badgeRow}>
              <View style={[styles.statusBadge, { backgroundColor: p.raised, borderColor: p.border }]}>
                <View style={[styles.statusDot, { backgroundColor: p.accent }]} />
                <Text style={[styles.statusBadgeText, { color: p.accent }]}>{session?.active ? 'Monitoring' : 'Available during navigation'}</Text>
              </View>
            </View>
          </TouchableOpacity>
        ))}
        <Text style={[styles.sectionTitle, { color: p.muted }]}>PLANNED · NOT AVAILABLE YET</Text>
        {planned.map(item => <TouchableOpacity key={item.id} style={[styles.plannedRow, { backgroundColor: p.surface, borderColor: p.border }]} onPress={() => setSelectedFeature(item)} accessibilityRole="button"><View style={{ flex: 1 }}><Text style={[styles.cardTitle, { color: p.text }]}>{item.title}</Text><Text style={[styles.noticeText, { color: p.muted }]}>{item.category} · {item.statusLabel}</Text></View><ChevronRight color={p.muted} size={18}/></TouchableOpacity>)}

        <View style={styles.footerSpacing} />
      </ScrollView>

      {/* Informative Modal */}
      {selectedFeature && (
        <Modal
          visible={true}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setSelectedFeature(null)}
        >
          <View style={styles.modalBackdrop}>
            <View style={[styles.modalCard, { backgroundColor: p.surface }]}>
              <View style={styles.modalHeader}>
                <View style={styles.modalHeaderTitleRow}>
                  <View style={[styles.modalIconWrapper, { backgroundColor: p.raised }]}>
                    {renderIcon(selectedFeature.iconName, 24, p.accent)}
                  </View>
                  <View style={styles.modalTitleTextWrapper}>
                    <Text style={[styles.modalCategory, { color: p.accent }]}>{selectedFeature.category}</Text>
                    <Text style={[styles.modalTitle, { color: p.text }]}>{selectedFeature.title}</Text>
                  </View>
                </View>
                <TouchableOpacity
                  onPress={() => setSelectedFeature(null)}
                  style={styles.closeBtn}
                >
                  <X size={20} color={p.muted} />
                </TouchableOpacity>
              </View>

              <View style={styles.modalBody}>
                <View style={[styles.modalStatusBadge, selectedFeature.statusLabel === 'Active' && styles.activeStatusBadge, { backgroundColor: p.raised, borderColor: p.border }]}>
                  <View style={[styles.modalStatusDot, selectedFeature.statusLabel === 'Active' && styles.activeStatusDot]} />
                  <Text style={[styles.modalStatusText, { color: selectedFeature.statusLabel === 'Active' ? p.accent : p.warning }]}>{selectedFeature.statusLabel}</Text>
                </View>

                <Text style={[styles.modalDescription, { color: p.text }]}>{selectedFeature.description}</Text>

                <View style={[styles.modalInfoBox, { backgroundColor: p.raised, borderColor: p.border }]}>
                  <Info size={16} color={p.accent} style={{ marginTop: 2 }} />
                  <Text style={[styles.modalInfoText, { color: p.text }]}>
                    {selectedFeature.statusLabel === 'Active'
                      ? 'This capability runs during active navigation in a custom development or production build. BLE remains a best-effort nearby relay, not guaranteed rescue communication.'
                      : 'This feature is scheduled for a future release. No mock alerts or simulations are executed.'}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={[styles.modalDismissBtn, { backgroundColor: p.accent }]}
                onPress={() => setSelectedFeature(null)}
                activeOpacity={0.8}
              >
                <Text style={[styles.modalDismissText, { color: p.onAccent }]}>Understood</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}
    </SafeAreaView>
  );
};

const createStyles = (designPalette: ExpeditionPalette) => StyleSheet.create({
  sectionTitle: { fontSize: ui.type.caption, fontWeight: '700', letterSpacing: 0.3, marginTop: 12, marginBottom: 2 },
  plannedRow: { minHeight: 58, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10 },
  screenContainer: {
    flex: 1,
    backgroundColor: designPalette.raised,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
    backgroundColor: designPalette.surface,
    borderBottomWidth: 1,
    borderBottomColor: designPalette.border,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: designPalette.accent,
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: 12,
    color: designPalette.muted,
    marginTop: 4,
    lineHeight: 16,
  },
  noticeCard: {
    flexDirection: 'row',
    backgroundColor: designPalette.raised,
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 4,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D8D8D8',
    gap: 10,
  },
  noticeIcon: {
    marginTop: 2,
    color: designPalette.accent,
  },
  noticeContent: {
    flex: 1,
  },
  noticeTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: designPalette.accent,
    marginBottom: 2,
  },
  noticeText: {
    fontSize: ui.type.caption,
    color: designPalette.muted,
    lineHeight: 15,
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 120,
    gap: 10,
  },
  card: {
    backgroundColor: designPalette.surface,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: designPalette.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 2,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: designPalette.raised,
    borderWidth: 1,
    borderColor: '#D8D8D8',
    justifyContent: 'center',
    alignItems: 'center',
  },
  titleColumn: {
    flex: 1,
  },
  categoryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  categoryText: {
    fontSize: ui.type.caption,
    fontWeight: '700',
    color: designPalette.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  indexText: {
    fontSize: ui.type.caption,
    fontWeight: '700',
    color: designPalette.muted,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  cardDescription: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 17,
    marginTop: 8,
    marginBottom: 10,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: designPalette.raised,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CFCFCF',
    gap: 6,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#555555',
  },
  statusBadgeText: {
    fontSize: ui.type.caption,
    fontWeight: '700',
    color: designPalette.muted,
  },
  activeStatusBadge: { backgroundColor: designPalette.raised, borderColor: '#dddddd' },
  activeStatusDot: { backgroundColor: designPalette.accent },
  activeStatusText: { color: designPalette.text },
  footerSpacing: {
    height: 40,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: designPalette.surface,
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  modalHeaderTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  modalIconWrapper: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: designPalette.raised,
    borderWidth: 1,
    borderColor: '#D8D8D8',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalTitleTextWrapper: {
    flex: 1,
  },
  modalCategory: {
    fontSize: ui.type.caption,
    fontWeight: '700',
    color: designPalette.muted,
    textTransform: 'uppercase',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  closeBtn: {
    padding: 4,
  },
  modalBody: {
    gap: 12,
    marginBottom: 20,
  },
  modalStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: designPalette.raised,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CFCFCF',
    gap: 6,
  },
  modalStatusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#555555',
  },
  modalStatusText: {
    fontSize: 12,
    fontWeight: '700',
    color: designPalette.muted,
  },
  modalDescription: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 19,
  },
  modalInfoBox: {
    flexDirection: 'row',
    backgroundColor: designPalette.raised,
    padding: 10,
    borderRadius: 8,
    gap: 8,
  },
  modalInfoText: {
    fontSize: ui.type.caption,
    color: colors.textSecondary,
    flex: 1,
    lineHeight: 16,
  },
  modalDismissBtn: {
    backgroundColor: designPalette.accent,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  modalDismissText: {
    color: designPalette.onAccent,
    fontSize: 14,
    fontWeight: '700',
  },
});

export default SafetyFeaturesScreen;

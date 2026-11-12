/**
 * TRAILGUARD Android: More Safety Features Screen
 *
 * Safety capability screen with honest active/planned status labels.
 */

import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Modal,
  StatusBar,
} from 'react-native';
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

export const SafetyFeaturesScreen: React.FC = () => {
  const [selectedFeature, setSelectedFeature] = useState<FutureFeatureItem | null>(null);

  const renderIcon = (name: string, size = 22, color = colors.primary) => {
    switch (name) {
      case 'HardDrive':
        return <HardDrive size={size} color={color} />;
      case 'Compass':
        return <Compass size={size} color={color} />;
      case 'Footprints':
        return <Footprints size={size} color={color} />;
      case 'ShieldAlert':
        return <ShieldAlert size={size} color="#b91c1c" />;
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
    <View style={styles.screenContainer}>
      <StatusBar barStyle="dark-content" />

      {/* Screen Title Banner */}
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <Shield size={24} color={colors.primary} />
          <Text style={styles.headerTitle}>More Safety Features</Text>
        </View>
        <Text style={styles.headerSubtitle}>
          Active trip protection and planned backcountry safety capabilities.
        </Text>
      </View>

      {/* Notice Banner */}
      <View style={styles.noticeCard}>
        <Info size={18} color="#0284c7" style={styles.noticeIcon} />
        <View style={styles.noticeContent}>
          <Text style={styles.noticeTitle}>Safety capability status</Text>
          <Text style={styles.noticeText}>
            BLE nearby alerts and five-attempt safety check-ins are active in development builds.
            Planned features remain clearly marked.
          </Text>
        </View>
      </View>

      {/* List of 10 Cards */}
      <ScrollView
        style={styles.scrollArea}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {SAFETY_FEATURES.map((item, index) => (
          <TouchableOpacity
            key={item.id}
            style={styles.card}
            activeOpacity={0.7}
            onPress={() => setSelectedFeature(item)}
          >
            <View style={styles.cardTopRow}>
              <View style={styles.iconCircle}>
                {renderIcon(item.iconName, 20, colors.primary)}
              </View>

              <View style={styles.titleColumn}>
                <View style={styles.categoryRow}>
                  <Text style={styles.categoryText}>{item.category}</Text>
                  <Text style={styles.indexText}>#{index + 1}</Text>
                </View>
                <Text style={styles.cardTitle}>{item.title}</Text>
              </View>

              <ChevronRight size={18} color={colors.text.secondary} />
            </View>

            <Text style={styles.cardDescription} numberOfLines={2}>
              {item.description}
            </Text>

            {/* Strict Label Badge */}
            <View style={styles.badgeRow}>
              <View style={[styles.statusBadge, item.statusLabel === 'Active' && styles.activeStatusBadge]}>
                <View style={[styles.statusDot, item.statusLabel === 'Active' && styles.activeStatusDot]} />
                <Text style={[styles.statusBadgeText, item.statusLabel === 'Active' && styles.activeStatusText]}>{item.statusLabel}</Text>
              </View>
            </View>
          </TouchableOpacity>
        ))}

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
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <View style={styles.modalHeaderTitleRow}>
                  <View style={styles.modalIconWrapper}>
                    {renderIcon(selectedFeature.iconName, 24, colors.primary)}
                  </View>
                  <View style={styles.modalTitleTextWrapper}>
                    <Text style={styles.modalCategory}>{selectedFeature.category}</Text>
                    <Text style={styles.modalTitle}>{selectedFeature.title}</Text>
                  </View>
                </View>
                <TouchableOpacity
                  onPress={() => setSelectedFeature(null)}
                  style={styles.closeBtn}
                >
                  <X size={20} color={colors.text.secondary} />
                </TouchableOpacity>
              </View>

              <View style={styles.modalBody}>
                <View style={[styles.modalStatusBadge, selectedFeature.statusLabel === 'Active' && styles.activeStatusBadge]}>
                  <View style={[styles.modalStatusDot, selectedFeature.statusLabel === 'Active' && styles.activeStatusDot]} />
                  <Text style={[styles.modalStatusText, selectedFeature.statusLabel === 'Active' && styles.activeStatusText]}>{selectedFeature.statusLabel}</Text>
                </View>

                <Text style={styles.modalDescription}>{selectedFeature.description}</Text>

                <View style={styles.modalInfoBox}>
                  <Info size={16} color="#0f172a" style={{ marginTop: 2 }} />
                  <Text style={styles.modalInfoText}>
                    {selectedFeature.statusLabel === 'Active'
                      ? 'This capability runs during active navigation in a custom development or production build. BLE remains a best-effort nearby relay, not guaranteed rescue communication.'
                      : 'This feature is scheduled for a future release. No mock alerts or simulations are executed.'}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.modalDismissBtn}
                onPress={() => setSelectedFeature(null)}
                activeOpacity={0.8}
              >
                <Text style={styles.modalDismissText}>Understood</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.primaryDark,
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: 12,
    color: colors.text.secondary,
    marginTop: 4,
    lineHeight: 16,
  },
  noticeCard: {
    flexDirection: 'row',
    backgroundColor: '#f0fdf4',
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 4,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#bbf7d0',
    gap: 10,
  },
  noticeIcon: {
    marginTop: 2,
    color: colors.primary,
  },
  noticeContent: {
    flex: 1,
  },
  noticeTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primaryDark,
    marginBottom: 2,
  },
  noticeText: {
    fontSize: 11,
    color: colors.text.secondary,
    lineHeight: 15,
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 24,
    gap: 10,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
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
    backgroundColor: '#f0fdf4',
    borderWidth: 1,
    borderColor: '#bbf7d0',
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
    fontSize: 10,
    fontWeight: '700',
    color: '#0284c7',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  indexText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94a3b8',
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
    backgroundColor: '#fef3c7',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#fde68a',
    gap: 6,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#d97706',
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#b45309',
  },
  activeStatusBadge: { backgroundColor: '#dcfce7', borderColor: '#86efac' },
  activeStatusDot: { backgroundColor: '#16a34a' },
  activeStatusText: { color: '#166534' },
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
    backgroundColor: '#ffffff',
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
    backgroundColor: '#f0fdf4',
    borderWidth: 1,
    borderColor: '#bbf7d0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalTitleTextWrapper: {
    flex: 1,
  },
  modalCategory: {
    fontSize: 10,
    fontWeight: '700',
    color: '#0284c7',
    textTransform: 'uppercase',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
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
    backgroundColor: '#fef3c7',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#fde68a',
    gap: 6,
  },
  modalStatusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#d97706',
  },
  modalStatusText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#b45309',
  },
  modalDescription: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 19,
  },
  modalInfoBox: {
    flexDirection: 'row',
    backgroundColor: '#f1f5f9',
    padding: 10,
    borderRadius: 8,
    gap: 8,
  },
  modalInfoText: {
    fontSize: 11,
    color: colors.textSecondary,
    flex: 1,
    lineHeight: 16,
  },
  modalDismissBtn: {
    backgroundColor: colors.primary,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  modalDismissText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
});

export default SafetyFeaturesScreen;

/**
 * TRAILGUARD Android: Google Maps-Like Navigation HUD
 *
 * High-visibility turn-by-turn navigation overlay designed for real mobility.
 * Displays prominent next-maneuver banners, upcoming turn previews,
 * remaining distance, live ETA, off-route warnings, and session controls.
 */

import React, { useState } from 'react';
import { Modal, StyleSheet, View, Text, TextInput, TouchableOpacity } from 'react-native';
import {
  CornerUpLeft,
  CornerUpRight,
  ArrowUp,
  RotateCcw,
  Flag,
  XCircle,
  Locate,
  AlertTriangle,
  RefreshCw,
  Coffee,
  Play,
  Radio,
} from 'lucide-react-native';
import { RealRouteResult, NavigationSessionState, RealRouteStep } from '../../types/trail';
import { colors } from '../../theme/colors';
import { formatDistance } from '../../services/routing/realRoutingService';
import { TripSafetySession } from '../../services/safety/safetyTypes';

interface NavigationHUDProps {
  route: RealRouteResult;
  sessionState: NavigationSessionState;
  onEndNavigation: () => void;
  onRecenter: () => void;
  onRecalculateRoute?: () => void;
  safetySession?: TripSafetySession | null;
  onAddRest?: (durationMinutes: number, label?: string) => Promise<void> | void;
  onEndRest?: () => Promise<void> | void;
}

export const NavigationHUD: React.FC<NavigationHUDProps> = ({
  route,
  sessionState,
  onEndNavigation,
  onRecenter,
  onRecalculateRoute,
  safetySession,
  onAddRest,
  onEndRest,
}) => {
  const [restModalVisible, setRestModalVisible] = useState(false);
  const [restDuration, setRestDuration] = useState(15);
  const [restLabel, setRestLabel] = useState('');
  const clockNow = safetySession?.lastLocation.timestamp ?? 0;
  const currentStep: RealRouteStep | undefined =
    route.steps[sessionState.currentStepIndex];
  const nextStep: RealRouteStep | undefined =
    route.steps[sessionState.currentStepIndex + 1];
  const maneuverDistanceLabel=currentStep?.maneuverType==='arrive'
    ? (sessionState.hasArrived?'Arrived':'Destination ahead')
    : sessionState.distanceToNextStepMeters<=3?'Start now':`In ${formatDistance(sessionState.distanceToNextStepMeters)}`;
  const activeRest = safetySession?.rests.find(rest => !rest.endedAt && rest.plannedEndAt > clockNow);
  const restMinutesRemaining = activeRest ? Math.max(1, Math.ceil((activeRest.plannedEndAt - clockNow) / 60_000)) : 0;
  const displayedEta = safetySession?.active
    ? new Date(safetySession.plannedArrivalAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : sessionState.estimatedArrivalTime;

  // Helper to render high-contrast maneuver arrow icons
  const renderManeuverIcon = (step?: RealRouteStep, size = 32, color = '#ffffff') => {
    if (!step) return <ArrowUp size={size} color={color} />;

    const type = step.maneuverType.toLowerCase();
    const modifier = (step.maneuverModifier || '').toLowerCase();

    if (type === 'arrive') {
      return <Flag size={size} color="#22c55e" />;
    }
    if (modifier.includes('uturn')) {
      return <RotateCcw size={size} color={color} />;
    }
    if (modifier.includes('left')) {
      return <CornerUpLeft size={size} color={color} />;
    }
    if (modifier.includes('right')) {
      return <CornerUpRight size={size} color={color} />;
    }
    return <ArrowUp size={size} color={color} />;
  };

  return (
    <View style={styles.hudOverlay} pointerEvents="box-none">
      {/* TOP GOOGLE MAPS-STYLE NAVIGATION BANNER */}
      <View style={styles.topBannerContainer}>
        {/* Off-Route Alert Bar if user deviated */}
        {sessionState.hasArrived && <Text accessibilityLiveRegion="polite" style={{padding:16,backgroundColor:'#dcfce7',color:'#14532d',fontWeight:'700'}}>You have reached the route destination.</Text>}
        {sessionState.isOffRoute && (
          <View style={styles.offRouteBanner}>
            <AlertTriangle size={18} color="#ffffff" />
            <Text style={styles.offRouteText} numberOfLines={2}>GPS is {formatDistance(sessionState.distanceFromRouteMeters??0)} from the route. Return to the highlighted line or reroute.</Text>
            {onRecalculateRoute && (
              <TouchableOpacity
                onPress={onRecalculateRoute}
                style={styles.rerouteBtn}
                activeOpacity={0.8}
              >
                <RefreshCw size={14} color="#ffffff" />
                <Text style={styles.rerouteBtnText}>Reroute</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Primary Next Maneuver Card */}
        <View style={styles.maneuverCard}>
          <View style={styles.maneuverIconBox}>
            {renderManeuverIcon(currentStep, 36, '#ffffff')}
          </View>

          <View style={styles.maneuverDetails}>
            <Text style={styles.distanceToTurn}>
              {maneuverDistanceLabel}
            </Text>
            <Text style={styles.instructionText} numberOfLines={2}>
              {currentStep ? currentStep.instruction : 'Follow the route'}
            </Text>
          </View>
        </View>

        {/* Next Subsequent Maneuver Preview */}
        {nextStep && (
          <View style={styles.nextPreviewBar}>
            <Text style={styles.nextPreviewLabel}>THEN</Text>
            <View style={styles.nextPreviewIcon}>
              {renderManeuverIcon(nextStep, 16, '#94a3b8')}
            </View>
            <Text style={styles.nextPreviewText} numberOfLines={1}>
              {nextStep.instruction}
            </Text>
          </View>
        )}
      </View>

      {/* FLOATING MAP CONTROLS ON RIGHT */}
      <View style={styles.floatingControlsContainer}>
        <TouchableOpacity
          style={styles.floatingBtn}
          onPress={onRecenter}
          activeOpacity={0.8}
          accessibilityLabel="Recenter map on your GPS location"
        >
          <Locate size={22} color={colors.primary} />
        </TouchableOpacity>
      </View>

      {/* BOTTOM TRIP PROGRESS DOCK */}
      <View style={styles.bottomDockContainer}>
        <View style={styles.bottomDockCard}>
          <View style={styles.tripStatsRow}>
            {/* Remaining Duration */}
            <View style={styles.statColumn}>
              <Text style={styles.statLargeGreen}>
                {sessionState.remainingDurationMinutes}
                <Text style={styles.statUnit}> min</Text>
              </Text>
              <Text style={styles.statSub}>Remaining</Text>
            </View>

            <View style={styles.statDivider} />

            {/* Remaining Distance */}
            <View style={styles.statColumn}>
              <Text style={styles.statLargeNavy}>
                {formatDistance(sessionState.remainingDistanceMeters)}
              </Text>
              <Text style={styles.statSub}>Distance</Text>
            </View>

            <View style={styles.statDivider} />

            {/* ETA */}
            <View style={styles.statColumn}>
              <Text style={styles.statLargeNavy}>{displayedEta}</Text>
              <Text style={styles.statSub}>ETA</Text>
            </View>
          </View>

          {/* End Navigation Action Bar */}
          <View style={styles.dockActionsRow}>
            {activeRest ? (
              <TouchableOpacity style={styles.restActiveBtn} onPress={() => void onEndRest?.()} activeOpacity={0.8} accessibilityLabel="Resume trek and end current rest">
                <Play size={19} color="#14532d" />
                <Text style={styles.restActiveText}>Resume · {restMinutesRemaining} min left</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={styles.restBtn} onPress={() => setRestModalVisible(true)} activeOpacity={0.8} accessibilityLabel="Add a resting place and duration">
                <Coffee size={19} color="#14532d" />
                <Text style={styles.restBtnText}>Add Rest</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={styles.endNavBtn}
              onPress={onEndNavigation}
              activeOpacity={0.8}
            >
              <XCircle size={20} color="#ffffff" />
              <Text style={styles.endNavBtnText}>End Navigation</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.safetyStatusRow}>
            <Radio size={13} color={safetySession?.active ? '#15803d' : '#64748b'} />
            <Text style={styles.safetyStatusText}>{safetySession?.active ? 'Arrival, stationary and nearby BLE safety monitoring active' : 'Safety monitoring is starting…'}</Text>
          </View>
        </View>
      </View>

      <Modal visible={restModalVisible} transparent animationType="fade" onRequestClose={() => setRestModalVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.restModalCard}>
            <Text style={styles.restModalTitle}>Add resting place</Text>
            <Text style={styles.restModalCopy}>Your current GPS position will be saved. Stationary warnings pause and the ETA extends by the selected time.</Text>
            <TextInput
              value={restLabel}
              onChangeText={setRestLabel}
              placeholder="Rest name (optional)"
              placeholderTextColor="#94a3b8"
              style={styles.restInput}
              maxLength={40}
            />
            <Text style={styles.durationLabel}>REST DURATION</Text>
            <View style={styles.durationRow}>
              {[10, 15, 30, 60].map(minutes => (
                <TouchableOpacity key={minutes} onPress={() => setRestDuration(minutes)} style={[styles.durationChoice, restDuration === minutes && styles.durationChoiceActive]}>
                  <Text style={[styles.durationChoiceText, restDuration === minutes && styles.durationChoiceTextActive]}>{minutes} min</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelRestBtn} onPress={() => setRestModalVisible(false)}><Text style={styles.cancelRestText}>Cancel</Text></TouchableOpacity>
              <TouchableOpacity style={styles.confirmRestBtn} onPress={async () => { await onAddRest?.(restDuration, restLabel); setRestModalVisible(false); setRestLabel(''); }}><Coffee size={18} color="#fff" /><Text style={styles.confirmRestText}>Start Rest</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  hudOverlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'space-between',
    zIndex: 50,
  },
  topBannerContainer: {
    paddingHorizontal: 12,
    paddingTop: 8,
    gap: 4,
  },
  offRouteBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#b91c1c',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 4,
  },
  offRouteText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
  },
  rerouteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 4,
  },
  rerouteBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
  maneuverCard: {
    flexDirection: 'row',
    backgroundColor: '#052e16', // Forest green 950
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8,
    borderWidth: 1,
    borderColor: '#14532d',
    gap: 14,
  },
  maneuverIconBox: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#15803d',
    justifyContent: 'center',
    alignItems: 'center',
  },
  maneuverDetails: {
    flex: 1,
  },
  distanceToTurn: {
    color: '#86efac', // Soft emerald green
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.2,
    marginBottom: 2,
  },
  instructionText: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: '700',
    lineHeight: 22,
  },
  nextPreviewBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0f172a', // Navy slate
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 3,
  },
  nextPreviewLabel: {
    color: '#94a3b8',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  nextPreviewIcon: {
    width: 20,
    alignItems: 'center',
  },
  nextPreviewText: {
    color: '#e2e8f0',
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  floatingControlsContainer: {
    position: 'absolute',
    right: 16,
    bottom: 150,
    gap: 12,
  },
  floatingBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 6,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  bottomDockContainer: {
    paddingHorizontal: 12,
    paddingBottom: 12,
  },
  bottomDockCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 12,
  },
  tripStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  statColumn: {
    alignItems: 'center',
    flex: 1,
  },
  statLargeGreen: {
    fontSize: 22,
    fontWeight: '900',
    color: '#15803d',
  },
  statLargeNavy: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
  },
  statUnit: {
    fontSize: 14,
    fontWeight: '700',
  },
  statSub: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '600',
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 28,
    backgroundColor: '#e2e8f0',
  },
  dockActionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  restBtn: {
    flex: 0.75,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#86efac',
    backgroundColor: '#f0fdf4',
    paddingVertical: 12,
    borderRadius: 10,
    gap: 6,
  },
  restBtnText: { color: '#14532d', fontSize: 14, fontWeight: '800' },
  restActiveBtn: {
    flex: 1.15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#dcfce7',
    borderWidth: 1,
    borderColor: '#4ade80',
    paddingVertical: 12,
    borderRadius: 10,
    gap: 6,
  },
  restActiveText: { color: '#14532d', fontSize: 13, fontWeight: '800' },
  safetyStatusRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 },
  safetyStatusText: { flexShrink: 1, color: '#64748b', fontSize: 10, fontWeight: '600', textAlign: 'center' },
  modalBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(15,23,42,0.58)', padding: 12 },
  restModalCard: { backgroundColor: '#fff', borderRadius: 20, padding: 20, gap: 14, marginBottom: 8 },
  restModalTitle: { fontSize: 21, fontWeight: '900', color: '#0f172a' },
  restModalCopy: { fontSize: 13, lineHeight: 19, color: '#475569' },
  restInput: { borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11, color: '#0f172a', fontSize: 15 },
  durationLabel: { color: '#64748b', fontSize: 11, fontWeight: '800', letterSpacing: 0.8 },
  durationRow: { flexDirection: 'row', gap: 7 },
  durationChoice: { flex: 1, alignItems: 'center', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 9, paddingVertical: 10, backgroundColor: '#f8fafc' },
  durationChoiceActive: { borderColor: '#15803d', backgroundColor: '#dcfce7' },
  durationChoiceText: { color: '#475569', fontSize: 12, fontWeight: '700' },
  durationChoiceTextActive: { color: '#14532d', fontWeight: '900' },
  modalActions: { flexDirection: 'row', gap: 10 },
  cancelRestBtn: { flex: 1, alignItems: 'center', paddingVertical: 13, borderRadius: 10, backgroundColor: '#f1f5f9' },
  cancelRestText: { color: '#334155', fontWeight: '800' },
  confirmRestBtn: { flex: 1.5, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingVertical: 13, borderRadius: 10, backgroundColor: '#166534' },
  confirmRestText: { color: '#fff', fontWeight: '900' },
  endNavBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#dc2626',
    paddingVertical: 12,
    borderRadius: 10,
    gap: 8,
  },
  endNavBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '800',
  },
});

export default NavigationHUD;

import { ui } from '../../theme/ui';
import type { ExpeditionPalette } from '../../theme/expedition';
import { useExpeditionTheme } from '../../theme/ExpeditionTheme';
/**
 * TRAILGUARD Android: Google Maps-Like Navigation HUD
 *
 * High-visibility turn-by-turn navigation overlay designed for real mobility.
 * Displays prominent next-maneuver banners, upcoming turn previews,
 * remaining distance, live ETA, off-route warnings, and session controls.
 */

import { useSafeAreaInsets } from 'react-native-safe-area-context';
import React, { useState } from 'react';
import { Modal, KeyboardAvoidingView, Platform, StyleSheet, View, Text, TextInput, TouchableOpacity } from 'react-native';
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
 const { palette: designPalette } = useExpeditionTheme();
 const styles = React.useMemo(() => createStyles(designPalette), [designPalette]);

  const insets = useSafeAreaInsets();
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
      return <Flag size={size} color={designPalette.muted} />;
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
        {sessionState.hasArrived && <Text accessibilityLiveRegion="polite" style={{padding:16,backgroundColor:designPalette.raised,color:designPalette.text,fontWeight:'700'}}>You have reached the route destination.</Text>}
        {sessionState.isOffRoute && (
          <View style={styles.offRouteBanner}>
            <AlertTriangle size={18} color={designPalette.onAccent} />
            <Text style={styles.offRouteText} numberOfLines={2}>GPS is {formatDistance(sessionState.distanceFromRouteMeters??0)} from the route. Return to the highlighted line or reroute.</Text>
            {onRecalculateRoute && (
              <TouchableOpacity
                onPress={onRecalculateRoute}
                style={styles.rerouteBtn}
                activeOpacity={0.8}
              >
                <RefreshCw size={14} color={designPalette.onAccent} />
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
              {renderManeuverIcon(nextStep, 16, '#9A9A9A')}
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
          <Locate size={22} color={designPalette.accent} />
        </TouchableOpacity>
      </View>

      {/* BOTTOM TRIP PROGRESS DOCK */}
      <View style={[styles.bottomDockContainer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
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
                <Play size={19} color={designPalette.text} />
                <Text style={styles.restActiveText}>Resume · {restMinutesRemaining} min left</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={styles.restBtn} onPress={() => setRestModalVisible(true)} activeOpacity={0.8} accessibilityLabel="Add a resting place and duration">
                <Coffee size={19} color={designPalette.text} />
                <Text style={styles.restBtnText}>Add Rest</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={styles.endNavBtn}
              onPress={onEndNavigation}
              activeOpacity={0.8}
            >
              <XCircle size={20} color={designPalette.onAccent} />
              <Text style={styles.endNavBtnText}>End Navigation</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.safetyStatusRow}>
            <Radio size={13} color={safetySession?.active ? '#111111' : '#6B6B6B'} />
            <Text style={styles.safetyStatusText}>{safetySession?.active ? 'Arrival, stationary and nearby BLE safety monitoring active' : 'Safety monitoring is starting…'}</Text>
          </View>
        </View>
      </View>

      <Modal visible={restModalVisible} transparent animationType="fade" onRequestClose={() => setRestModalVisible(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalBackdrop}>
          <View style={styles.restModalCard}>
            <Text style={styles.restModalTitle}>Add resting place</Text>
            <Text style={styles.restModalCopy}>Your current GPS position will be saved. Stationary warnings pause and the ETA extends by the selected time.</Text>
            <TextInput
              value={restLabel}
              onChangeText={setRestLabel}
              placeholder="Rest name (optional)"
              placeholderTextColor={designPalette.muted}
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
              <TouchableOpacity style={styles.confirmRestBtn} onPress={async () => { await onAddRest?.(restDuration, restLabel); setRestModalVisible(false); setRestLabel(''); }}><Coffee size={18} color={designPalette.onAccent} /><Text style={styles.confirmRestText}>Start Rest</Text></TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
};

const createStyles = (designPalette: ExpeditionPalette) => StyleSheet.create({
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
    backgroundColor: '#D93025',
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
    color: designPalette.onAccent,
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
    color: designPalette.onAccent,
    fontSize: ui.type.caption,
    fontWeight: '700',
  },
  maneuverCard: {
    flexDirection: 'row',
    backgroundColor: designPalette.accent,
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8,
    borderWidth: 1,
    borderColor: '#4F6684',
    gap: 14,
  },
  maneuverIconBox: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#4F6684',
    justifyContent: 'center',
    alignItems: 'center',
  },
  maneuverDetails: {
    flex: 1,
  },
  distanceToTurn: {
    color: '#ECEFF3',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.2,
    marginBottom: 2,
  },
  instructionText: {
    color: designPalette.onAccent,
    fontSize: 17,
    fontWeight: '700',
    lineHeight: 22,
  },
  nextPreviewBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: designPalette.accent,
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
    color: designPalette.muted,
    fontSize: ui.type.caption,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  nextPreviewIcon: {
    width: 20,
    alignItems: 'center',
  },
  nextPreviewText: {
    color: '#E2E2E2',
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
    backgroundColor: designPalette.surface,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 6,
    borderWidth: 1,
    borderColor: designPalette.border,
  },
  bottomDockContainer: {
    paddingHorizontal: 12,
    paddingBottom: 12,
  },
  bottomDockCard: {
    backgroundColor: designPalette.surface,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 8,
    borderWidth: 1,
    borderColor: designPalette.border,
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
    fontWeight: '700',
    color: designPalette.text,
  },
  statLargeNavy: {
    fontSize: 18,
    fontWeight: '700',
    color: designPalette.text,
  },
  statUnit: {
    fontSize: 14,
    fontWeight: '700',
  },
  statSub: {
    fontSize: ui.type.caption,
    color: colors.textSecondary,
    fontWeight: '600',
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 28,
    backgroundColor: '#E2E2E2',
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
    borderColor: '#dddddd',
    backgroundColor: designPalette.raised,
    paddingVertical: 12,
    borderRadius: 10,
    gap: 6,
  },
  restBtnText: { color: designPalette.text, fontSize: 14, fontWeight: '700' },
  restActiveBtn: {
    flex: 1.15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: designPalette.raised,
    borderWidth: 1,
    borderColor: '#aaaaaa',
    paddingVertical: 12,
    borderRadius: 10,
    gap: 6,
  },
  restActiveText: { color: designPalette.text, fontSize: 13, fontWeight: '700' },
  safetyStatusRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 },
  safetyStatusText: { flexShrink: 1, color: designPalette.muted, fontSize: ui.type.caption, fontWeight: '600', textAlign: 'center' },
  modalBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(15,23,42,0.58)', padding: 12 },
  restModalCard: { backgroundColor: designPalette.surface, borderRadius: 20, padding: 20, gap: 14, marginBottom: 8 },
  restModalTitle: { fontSize: 21, fontWeight: '700', color: designPalette.text },
  restModalCopy: { fontSize: 13, lineHeight: 19, color: designPalette.muted },
  restInput: { borderWidth: 1, borderColor: designPalette.border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11, color: designPalette.text, fontSize: 15 },
  durationLabel: { color: designPalette.muted, fontSize: ui.type.caption, fontWeight: '700', letterSpacing: 0.8 },
  durationRow: { flexDirection: 'row', gap: 7 },
  durationChoice: { flex: 1, alignItems: 'center', borderWidth: 1, borderColor: designPalette.border, borderRadius: 9, paddingVertical: 10, backgroundColor: designPalette.raised },
  durationChoiceActive: { borderColor: designPalette.accent, backgroundColor: designPalette.raised },
  durationChoiceText: { color: designPalette.muted, fontSize: 12, fontWeight: '700' },
  durationChoiceTextActive: { color: designPalette.text, fontWeight: '700' },
  modalActions: { flexDirection: 'row', gap: 10 },
  cancelRestBtn: { flex: 1, alignItems: 'center', paddingVertical: 13, borderRadius: 10, backgroundColor: designPalette.raised },
  cancelRestText: { color: designPalette.muted, fontWeight: '700' },
  confirmRestBtn: { flex: 1.5, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingVertical: 13, borderRadius: 10, backgroundColor: designPalette.accent },
  confirmRestText: { color: designPalette.onAccent, fontWeight: '700' },
  endNavBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#444444',
    paddingVertical: 12,
    borderRadius: 10,
    gap: 8,
  },
  endNavBtnText: {
    color: designPalette.onAccent,
    fontSize: 15,
    fontWeight: '700',
  },
});

export default NavigationHUD;

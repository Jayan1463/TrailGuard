/**
 * TRAILGUARD Android: Google Maps-Like Navigation HUD
 *
 * High-visibility turn-by-turn navigation overlay designed for real mobility.
 * Displays prominent next-maneuver banners, upcoming turn previews,
 * remaining distance, live ETA, off-route warnings, and session controls.
 */

import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity } from 'react-native';
import {
  CornerUpLeft,
  CornerUpRight,
  ArrowUp,
  RotateCcw,
  Flag,
  Navigation,
  Compass,
  XCircle,
  Locate,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react-native';
import { RealRouteResult, NavigationSessionState, RealRouteStep } from '../../types/trail';
import { colors } from '../../theme/colors';
import { formatDistance } from '../../services/routing/realRoutingService';

interface NavigationHUDProps {
  route: RealRouteResult;
  sessionState: NavigationSessionState;
  onEndNavigation: () => void;
  onRecenter: () => void;
  onRecalculateRoute?: () => void;
}

export const NavigationHUD: React.FC<NavigationHUDProps> = ({
  route,
  sessionState,
  onEndNavigation,
  onRecenter,
  onRecalculateRoute,
}) => {
  const currentStep: RealRouteStep | undefined =
    route.steps[sessionState.currentStepIndex];
  const nextStep: RealRouteStep | undefined =
    route.steps[sessionState.currentStepIndex + 1];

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
            <Text style={styles.offRouteText}>Off Route • Deviated from planned path</Text>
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
              In {formatDistance(sessionState.distanceToNextStepMeters)}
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
              {nextStep.name ? nextStep.name : nextStep.instruction}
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
              <Text style={styles.statLargeNavy}>{sessionState.estimatedArrivalTime}</Text>
              <Text style={styles.statSub}>ETA</Text>
            </View>
          </View>

          {/* End Navigation Action Bar */}
          <View style={styles.dockActionsRow}>
            <TouchableOpacity
              style={styles.endNavBtn}
              onPress={onEndNavigation}
              activeOpacity={0.8}
            >
              <XCircle size={20} color="#ffffff" />
              <Text style={styles.endNavBtnText}>End Navigation</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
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
  },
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

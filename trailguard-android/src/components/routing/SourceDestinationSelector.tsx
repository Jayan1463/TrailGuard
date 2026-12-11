/**
 * TRAILGUARD Android: Compact Source & Destination Selector Card
 *
 * Provides:
 * - Ultra-compact, responsive layout maximizing the visible map area
 * - Collapsible & expandable panel (allows user to collapse anytime to view 90% map)
 * - 2-line maximum for location names with trailing ellipsis
 * - Secondary coordinate sub-label
 * - Functional GPS Locate, MapPin picker, and Pin Swap buttons
 * - Integrated terrain transport mode selector with compact chips
 * - Clear and Calculate Route actions
 */

import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import {
  MapPin,
  ArrowUpDown,
  Locate,
  RotateCcw,
  Navigation,
  ChevronDown,
  ChevronUp,
} from 'lucide-react-native';
import { LatLngPoint, TerrainTransportationMode } from '../../types/trail';
import { colors } from '../../theme/colors';
import { TransportModeSelector } from './TransportModeSelector';
import { useExpeditionTheme } from '../../theme/ExpeditionTheme';

interface SourceDestinationSelectorProps {
  pinA: LatLngPoint | null;
  pinB: LatLngPoint | null;
  pinAName: string;
  pinBName: string;
  travelMode: TerrainTransportationMode;
  onTravelModeChange: (mode: TerrainTransportationMode) => void;
  onStartPickPinA: () => void;
  onStartPickPinB: () => void;
  onUseCurrentLocationForA: () => void;
  onUseCurrentLocationForB: () => void;
  onSwapPins: () => void;
  onClear: () => void;
  onCalculateRoute: () => void;
  isCalculating: boolean;
  isLocatingGPS: boolean;
  activeSelectionMode: 'pinA' | 'pinB' | null;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

export const SourceDestinationSelector: React.FC<SourceDestinationSelectorProps> = ({
  pinA,
  pinB,
  pinAName,
  pinBName,
  travelMode,
  onTravelModeChange,
  onStartPickPinA,
  onStartPickPinB,
  onUseCurrentLocationForA,
  onUseCurrentLocationForB,
  onSwapPins,
  onClear,
  onCalculateRoute,
  isCalculating,
  isLocatingGPS,
  activeSelectionMode,
  isCollapsed: externalCollapsed,
  onToggleCollapse,
}) => {
  const { palette: p } = useExpeditionTheme();
  const [internalCollapsed, setInternalCollapsed] = useState(false);
  const isCollapsed =
    externalCollapsed !== undefined ? externalCollapsed : internalCollapsed;
  const toggleCollapse =
    onToggleCollapse || (() => setInternalCollapsed(!internalCollapsed));

  const canCalculate = pinA !== null && pinB !== null && !isCalculating;

  // Render Collapsed Slim Summary Bar (Maximizes map visibility)
  if (isCollapsed) {
    return (
      <TouchableOpacity
        style={[styles.collapsedCard, { backgroundColor: p.surface, borderColor: p.border }]}
        onPress={toggleCollapse}
        activeOpacity={0.85}
        accessibilityLabel="Expand route planner card"
      >
        <View style={styles.collapsedLeft}>
          <View style={styles.collapsedPinRow}>
            <View style={[styles.miniDot, { backgroundColor: p.accent }]} />
            <Text style={[styles.collapsedName, { color: p.text }]} numberOfLines={1}>
              {pinA ? pinAName : 'Origin'}
            </Text>
            <Text style={[styles.collapsedArrow, { color: p.muted }]}>→</Text>
            <View style={[styles.miniDot, { backgroundColor: p.muted }]} />
            <Text style={[styles.collapsedName, { color: p.text }]} numberOfLines={1}>
              {pinB ? pinBName : 'Destination'}
            </Text>
          </View>
          <Text style={[styles.collapsedSub, { color: p.muted }]} numberOfLines={1}>
            Mode: {travelMode.toUpperCase()} • Tap to edit / expand
          </Text>
        </View>

        <View style={styles.collapsedActions}>
          {canCalculate && (
            <TouchableOpacity
              style={[styles.collapsedCalcBtn, { backgroundColor: p.accent }]}
              onPress={onCalculateRoute}
              activeOpacity={0.8}
              accessibilityLabel="Calculate route"
            >
              <Navigation size={12} color={p.onAccent} />
              <Text style={[styles.collapsedCalcText, { color: p.onAccent }]}>Route</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={styles.collapseToggleBtn}
            onPress={toggleCollapse}
            activeOpacity={0.7}
            accessibilityLabel="Expand route planner"
          >
            <ChevronDown size={16} color="#6B6B6B" />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  }

  // Render Full Compact Route Planner Card
  return (
    <View style={[styles.card, { backgroundColor: p.surface, borderColor: p.border }]}>
      {/* CARD HEADER WITH COLLAPSE TOGGLE */}
      <View style={styles.cardHeader}>
        <Text style={[styles.cardHeaderTitle, { color: p.muted }]}>ROUTE PLANNER</Text>
        <TouchableOpacity
          style={styles.collapseHeaderBtn}
          onPress={toggleCollapse}
          activeOpacity={0.7}
          accessibilityLabel="Collapse route planner to expand map"
        >
          <Text style={[styles.collapseHeaderText, { color: p.muted }]}>Hide</Text>
          <ChevronUp size={14} color="#6B6B6B" />
        </TouchableOpacity>
      </View>

      {/* Endpoints Container */}
      <View style={styles.endpointsContainer}>
        {/* SOURCE / PIN A ROW */}
        <View style={styles.endpointRow}>
          <View style={[styles.pinBadge, { backgroundColor: p.accent }]}>
            <Text style={[styles.pinBadgeText, { color: p.onAccent }]}>A</Text>
          </View>

          <View style={styles.endpointInfo}>
            <Text style={[styles.endpointLabel, { color: p.muted }]}>START ORIGIN</Text>
            <Text
              style={[styles.endpointName, { color: p.text }]}
              numberOfLines={2}
              ellipsizeMode="tail"
            >
              {pinA ? pinAName : 'Tap map or use GPS to set origin'}
            </Text>
            {pinA && (
              <Text style={[styles.coordSub, { color: p.muted }]} numberOfLines={1}>
                {pinA.latitude.toFixed(4)}, {pinA.longitude.toFixed(4)}
              </Text>
            )}
          </View>

          <View style={styles.actionButtonsRow}>
            {/* Pick on map */}
            <TouchableOpacity
              style={[
                styles.actionBtn, { backgroundColor: p.raised, borderColor: p.border },
                activeSelectionMode === 'pinA' && styles.actionBtnActiveStart,
              ]}
              onPress={onStartPickPinA}
              activeOpacity={0.7}
              accessibilityLabel="Tap map to choose Start"
            >
              <MapPin
                size={18}
                color={activeSelectionMode === 'pinA' ? '#ffffff' : p.accent}
              />
            </TouchableOpacity>

            {/* Set Current GPS */}
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: p.raised, borderColor: p.border }]}
              onPress={onUseCurrentLocationForA}
              activeOpacity={0.7}
              accessibilityLabel="Use current location for Start"
            >
              {isLocatingGPS ? (
                <ActivityIndicator size="small" color={p.accent} />
              ) : (
                <Locate size={18} color={p.accent} />
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* SWAP DIVIDER ROW */}
        <View style={styles.dividerRow}>
          <View style={styles.dividerLine} />
          <TouchableOpacity
            style={styles.swapBtn}
            onPress={onSwapPins}
            activeOpacity={0.8}
            accessibilityLabel="Swap start and destination"
          >
            <ArrowUpDown size={12} color={p.accent} />
          </TouchableOpacity>
        </View>

        {/* DESTINATION / PIN B ROW */}
        <View style={styles.endpointRow}>
          <View style={[styles.pinBadge, { backgroundColor: p.muted }]}>
            <Text style={[styles.pinBadgeText, { color: p.background }]}>B</Text>
          </View>

          <View style={styles.endpointInfo}>
            <Text style={[styles.endpointLabel, { color: p.muted }]}>DESTINATION</Text>
            <Text
              style={[styles.endpointName, { color: p.text }]}
              numberOfLines={2}
              ellipsizeMode="tail"
            >
              {pinB ? pinBName : 'Tap map or search to set destination'}
            </Text>
            {pinB && (
              <Text style={[styles.coordSub, { color: p.muted }]} numberOfLines={1}>
                {pinB.latitude.toFixed(4)}, {pinB.longitude.toFixed(4)}
              </Text>
            )}
          </View>

          <View style={styles.actionButtonsRow}>
            {/* Pick on map */}
            <TouchableOpacity
              style={[
                styles.actionBtn, { backgroundColor: p.raised, borderColor: p.border },
                activeSelectionMode === 'pinB' && styles.actionBtnActiveDest,
              ]}
              onPress={onStartPickPinB}
              activeOpacity={0.7}
              accessibilityLabel="Tap map to choose Destination"
            >
              <MapPin
                size={18}
                color={activeSelectionMode === 'pinB' ? p.onAccent : p.text}
              />
            </TouchableOpacity>

            {/* Set Current GPS */}
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: p.raised, borderColor: p.border }]}
              onPress={onUseCurrentLocationForB}
              activeOpacity={0.7}
              accessibilityLabel="Use current location for Destination"
            >
              <Locate size={18} color={p.accent} />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* TERRAIN TRANSPORTATION MODE SELECTOR */}
      <TransportModeSelector
        selectedMode={travelMode}
        onSelectMode={onTravelModeChange}
        disabled={isCalculating}
      />

      {/* FOOTER ACTIONS: CLEAR & CALCULATE ROUTE */}
      <View style={styles.bottomActionsRow}>
        {(pinA || pinB) && (
          <TouchableOpacity
            style={styles.clearBtn}
            onPress={onClear}
            activeOpacity={0.8}
          >
            <RotateCcw size={13} color="#6B6B6B" />
            <Text style={styles.clearBtnText}>Clear</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={[styles.calculateBtn, { backgroundColor: p.accent }, !canCalculate && styles.calculateBtnDisabled]}
          onPress={onCalculateRoute}
          disabled={!canCalculate}
          activeOpacity={0.85}
        >
          {isCalculating ? (
            <ActivityIndicator size="small" color={p.onAccent} />
          ) : (
            <Navigation size={15} color={p.onAccent} />
          )}
          <Text style={[styles.calculateBtnText, { color: p.onAccent }]}>
            {isCalculating ? 'Calculating...' : 'Calculate Route'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#E2E2E2',
    gap: 6,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 2,
    paddingBottom: 2,
  },
  cardHeaderTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: '#6B6B6B',
    letterSpacing: 0.5,
  },
  collapseHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  collapseHeaderText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#6B6B6B',
  },
  collapsedCard: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#E2E2E2',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 3,
  },
  collapsedLeft: {
    flex: 1,
    marginRight: 6,
  },
  collapsedPinRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  miniDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  collapsedName: {
    fontSize: 11,
    fontWeight: '700',
    color: '#171717',
    flexShrink: 1,
    maxWidth: '42%',
  },
  collapsedArrow: {
    fontSize: 10,
    color: '#9A9A9A',
    fontWeight: '600',
  },
  collapsedSub: {
    fontSize: 9,
    color: '#6B6B6B',
    marginTop: 1,
  },
  collapsedActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  collapsedCalcBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 3,
  },
  collapsedCalcText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800',
  },
  collapseToggleBtn: {
    padding: 3,
  },
  endpointsContainer: {
    gap: 3,
  },
  endpointRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pinBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pinBadgeText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800',
  },
  endpointInfo: {
    flex: 1,
  },
  endpointLabel: {
    fontSize: 8.5,
    fontWeight: '800',
    color: '#6B6B6B',
    letterSpacing: 0.4,
  },
  endpointName: {
    fontSize: 12,
    fontWeight: '700',
    color: '#171717',
    lineHeight: 15,
  },
  coordSub: {
    fontSize: 9,
    color: '#9A9A9A',
    marginTop: 1,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: 4,
  },
  actionBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F0F0F0',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E2E2',
  },
  actionBtnActiveStart: {
    backgroundColor: '#111111',
    borderColor: '#111111',
  },
  actionBtnActiveDest: {
    backgroundColor: '#444444',
    borderColor: '#333333',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 0,
    height: 18,
    paddingLeft: 32,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E2E2E2',
  },
  swapBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#D0D0D0',
    marginLeft: 6,
  },
  bottomActionsRow: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    marginTop: 1,
  },
  clearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 7,
    minHeight: 44,
    justifyContent: 'center',
    backgroundColor: '#F7F7F7',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E2E2E2',
    gap: 3,
  },
  clearBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#5A5A5A',
  },
  calculateBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    paddingVertical: 8,
    minHeight: 44,
    borderRadius: 7,
    gap: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius: 2,
    elevation: 2,
  },
  calculateBtnDisabled: {
    backgroundColor: '#9A9A9A',
    elevation: 0,
    shadowOpacity: 0,
  },
  calculateBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
});

export default SourceDestinationSelector;

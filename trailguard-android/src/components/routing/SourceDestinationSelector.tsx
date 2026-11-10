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
        style={styles.collapsedCard}
        onPress={toggleCollapse}
        activeOpacity={0.85}
        accessibilityLabel="Expand route planner card"
      >
        <View style={styles.collapsedLeft}>
          <View style={styles.collapsedPinRow}>
            <View style={[styles.miniDot, { backgroundColor: '#15803d' }]} />
            <Text style={styles.collapsedName} numberOfLines={1}>
              {pinA ? pinAName : 'Origin'}
            </Text>
            <Text style={styles.collapsedArrow}>→</Text>
            <View style={[styles.miniDot, { backgroundColor: '#dc2626' }]} />
            <Text style={styles.collapsedName} numberOfLines={1}>
              {pinB ? pinBName : 'Destination'}
            </Text>
          </View>
          <Text style={styles.collapsedSub} numberOfLines={1}>
            Mode: {travelMode.toUpperCase()} • Tap to edit / expand
          </Text>
        </View>

        <View style={styles.collapsedActions}>
          {canCalculate && (
            <TouchableOpacity
              style={styles.collapsedCalcBtn}
              onPress={onCalculateRoute}
              activeOpacity={0.8}
              accessibilityLabel="Calculate route"
            >
              <Navigation size={12} color="#ffffff" />
              <Text style={styles.collapsedCalcText}>Route</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={styles.collapseToggleBtn}
            onPress={toggleCollapse}
            activeOpacity={0.7}
            accessibilityLabel="Expand route planner"
          >
            <ChevronDown size={16} color="#64748b" />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  }

  // Render Full Compact Route Planner Card
  return (
    <View style={styles.card}>
      {/* CARD HEADER WITH COLLAPSE TOGGLE */}
      <View style={styles.cardHeader}>
        <Text style={styles.cardHeaderTitle}>ROUTE PLANNER</Text>
        <TouchableOpacity
          style={styles.collapseHeaderBtn}
          onPress={toggleCollapse}
          activeOpacity={0.7}
          accessibilityLabel="Collapse route planner to expand map"
        >
          <Text style={styles.collapseHeaderText}>Hide</Text>
          <ChevronUp size={14} color="#64748b" />
        </TouchableOpacity>
      </View>

      {/* Endpoints Container */}
      <View style={styles.endpointsContainer}>
        {/* SOURCE / PIN A ROW */}
        <View style={styles.endpointRow}>
          <View style={[styles.pinBadge, { backgroundColor: '#15803d' }]}>
            <Text style={styles.pinBadgeText}>A</Text>
          </View>

          <View style={styles.endpointInfo}>
            <Text style={styles.endpointLabel}>START ORIGIN</Text>
            <Text
              style={styles.endpointName}
              numberOfLines={2}
              ellipsizeMode="tail"
            >
              {pinA ? pinAName : 'Tap map or use GPS to set origin'}
            </Text>
            {pinA && (
              <Text style={styles.coordSub} numberOfLines={1}>
                {pinA.latitude.toFixed(4)}, {pinA.longitude.toFixed(4)}
              </Text>
            )}
          </View>

          <View style={styles.actionButtonsRow}>
            {/* Pick on map */}
            <TouchableOpacity
              style={[
                styles.actionBtn,
                activeSelectionMode === 'pinA' && styles.actionBtnActiveStart,
              ]}
              onPress={onStartPickPinA}
              activeOpacity={0.7}
              accessibilityLabel="Tap map to choose Start"
            >
              <MapPin
                size={14}
                color={activeSelectionMode === 'pinA' ? '#ffffff' : colors.primary}
              />
            </TouchableOpacity>

            {/* Set Current GPS */}
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={onUseCurrentLocationForA}
              activeOpacity={0.7}
              accessibilityLabel="Use current location for Start"
            >
              {isLocatingGPS ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Locate size={14} color={colors.primary} />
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
            <ArrowUpDown size={12} color={colors.primary} />
          </TouchableOpacity>
        </View>

        {/* DESTINATION / PIN B ROW */}
        <View style={styles.endpointRow}>
          <View style={[styles.pinBadge, { backgroundColor: '#dc2626' }]}>
            <Text style={styles.pinBadgeText}>B</Text>
          </View>

          <View style={styles.endpointInfo}>
            <Text style={styles.endpointLabel}>DESTINATION</Text>
            <Text
              style={styles.endpointName}
              numberOfLines={2}
              ellipsizeMode="tail"
            >
              {pinB ? pinBName : 'Tap map or search to set destination'}
            </Text>
            {pinB && (
              <Text style={styles.coordSub} numberOfLines={1}>
                {pinB.latitude.toFixed(4)}, {pinB.longitude.toFixed(4)}
              </Text>
            )}
          </View>

          <View style={styles.actionButtonsRow}>
            {/* Pick on map */}
            <TouchableOpacity
              style={[
                styles.actionBtn,
                activeSelectionMode === 'pinB' && styles.actionBtnActiveDest,
              ]}
              onPress={onStartPickPinB}
              activeOpacity={0.7}
              accessibilityLabel="Tap map to choose Destination"
            >
              <MapPin
                size={14}
                color={activeSelectionMode === 'pinB' ? '#ffffff' : '#dc2626'}
              />
            </TouchableOpacity>

            {/* Set Current GPS */}
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={onUseCurrentLocationForB}
              activeOpacity={0.7}
              accessibilityLabel="Use current location for Destination"
            >
              <Locate size={14} color={colors.text.secondary} />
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
            <RotateCcw size={13} color="#64748b" />
            <Text style={styles.clearBtnText}>Clear</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={[
            styles.calculateBtn,
            !canCalculate && styles.calculateBtnDisabled,
          ]}
          onPress={onCalculateRoute}
          disabled={!canCalculate}
          activeOpacity={0.85}
        >
          {isCalculating ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <Navigation size={15} color="#ffffff" />
          )}
          <Text style={styles.calculateBtnText}>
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
    borderColor: '#e2e8f0',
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
    color: '#64748b',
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
    color: '#64748b',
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
    borderColor: '#e2e8f0',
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
    color: '#0f172a',
    flexShrink: 1,
    maxWidth: '42%',
  },
  collapsedArrow: {
    fontSize: 10,
    color: '#94a3b8',
    fontWeight: '600',
  },
  collapsedSub: {
    fontSize: 9,
    color: '#64748b',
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
    color: '#64748b',
    letterSpacing: 0.4,
  },
  endpointName: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0f172a',
    lineHeight: 15,
  },
  coordSub: {
    fontSize: 9,
    color: '#94a3b8',
    marginTop: 1,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: 4,
  },
  actionBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  actionBtnActiveStart: {
    backgroundColor: '#15803d',
    borderColor: '#14532d',
  },
  actionBtnActiveDest: {
    backgroundColor: '#dc2626',
    borderColor: '#b91c1c',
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
    backgroundColor: '#e2e8f0',
  },
  swapBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#cbd5e1',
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
    backgroundColor: '#f8fafc',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 3,
  },
  clearBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  calculateBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    paddingVertical: 8,
    borderRadius: 7,
    gap: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius: 2,
    elevation: 2,
  },
  calculateBtnDisabled: {
    backgroundColor: '#94a3b8',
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

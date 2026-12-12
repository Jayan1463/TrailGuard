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

import React from 'react';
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
  collapsed: boolean;
  onToggleCollapse: () => void;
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
  collapsed,
  onToggleCollapse,
}) => {
  const { palette: p } = useExpeditionTheme();
  const canCalculate = pinA !== null && pinB !== null && !isCalculating;

  // Render Full Compact Route Planner Card
  return (
    <View style={[styles.card, { backgroundColor: p.surface, borderColor: p.border }]}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardHeaderTitle}>DIRECTIONS</Text>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={collapsed ? 'Edit directions' : 'Minimize directions'} onPress={onToggleCollapse} style={styles.headerAction}>
          <Text style={styles.headerActionText}>{collapsed ? 'Edit route' : 'Minimize'}</Text>
          {collapsed ? <ChevronDown size={16} color="#171717" /> : <ChevronUp size={16} color="#171717" />}
        </TouchableOpacity>
      </View>

      {/* Endpoints Container */}
      <View style={styles.endpointsContainer}>
        {/* SOURCE / PIN A ROW */}
        <View style={styles.endpointRow}>
          <View style={[styles.pinBadge, { backgroundColor: '#171717' }]}>
            <Text style={styles.pinBadgeText}>A</Text>
          </View>

          <View style={styles.endpointInfo}>
            <Text style={styles.endpointLabel}>START</Text>
            <Text
              style={[styles.endpointName, { color: p.text }]}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {pinA ? pinAName : 'Tap map or use GPS to set origin'}
            </Text>
            {!collapsed && pinA && (
              <Text style={[styles.coordSub, { color: p.muted }]} numberOfLines={1}>
                {pinA.latitude.toFixed(4)}, {pinA.longitude.toFixed(4)}
              </Text>
            )}
          </View>

          {!collapsed && <View style={styles.actionButtonsRow}>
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
                size={18}
                color={activeSelectionMode === 'pinA' ? '#ffffff' : '#171717'}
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
                <ActivityIndicator size="small" color="#171717" />
              ) : (
                <Locate size={18} color="#171717" />
              )}
            </TouchableOpacity>
          </View>}
        </View>

        {/* SWAP DIVIDER ROW */}
        <View style={styles.dividerRow}>
          <View style={styles.dividerLine} />
          {!collapsed && <TouchableOpacity
            style={styles.swapBtn}
            onPress={onSwapPins}
            activeOpacity={0.8}
            accessibilityLabel="Swap start and destination"
          >
            <ArrowUpDown size={16} color="#171717" />
          </TouchableOpacity>}
        </View>

        {/* DESTINATION / PIN B ROW */}
        <View style={styles.endpointRow}>
          <View style={[styles.pinBadge, { backgroundColor: '#646A67' }]}>
            <Text style={[styles.pinBadgeText, { color: '#FFFFFF' }]}>B</Text>
          </View>

          <View style={styles.endpointInfo}>
            <Text style={styles.endpointLabel}>DESTINATION</Text>
            <Text
              style={[styles.endpointName, { color: p.text }]}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {pinB ? pinBName : 'Tap map or search to set destination'}
            </Text>
            {!collapsed && pinB && (
              <Text style={[styles.coordSub, { color: p.muted }]} numberOfLines={1}>
                {pinB.latitude.toFixed(4)}, {pinB.longitude.toFixed(4)}
              </Text>
            )}
          </View>

          {!collapsed && <View style={styles.actionButtonsRow}>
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
                size={18}
                color={activeSelectionMode === 'pinB' ? '#ffffff' : '#171717'}
              />
            </TouchableOpacity>

            {/* Set Current GPS */}
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={onUseCurrentLocationForB}
              activeOpacity={0.7}
              accessibilityLabel="Use current location for Destination"
            >
              <Locate size={18} color="#171717" />
            </TouchableOpacity>
          </View>}
        </View>
      </View>

      {/* TERRAIN TRANSPORTATION MODE SELECTOR */}
      {!collapsed && <TransportModeSelector
        selectedMode={travelMode}
        onSelectMode={onTravelModeChange}
        disabled={isCalculating}
      />}

      {/* FOOTER ACTIONS: CLEAR & CALCULATE ROUTE */}
      {!collapsed && <View style={styles.bottomActionsRow}>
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
          style={[styles.calculateBtn, !canCalculate && styles.calculateBtnDisabled]}
          onPress={onCalculateRoute}
          disabled={!canCalculate}
          activeOpacity={0.85}
        >
          {isCalculating ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <Navigation size={17} color="#ffffff" />
          )}
          <Text style={styles.calculateBtnText}>
            {isCalculating ? 'Calculating...' : 'Calculate Route'}
          </Text>
        </TouchableOpacity>
      </View>}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingTop: 9,
    paddingBottom: 13,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.09,
    shadowRadius: 14,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#E2E2E2',
    gap: 7,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 2,
    paddingBottom: 1,
  },
  headerAction: { minHeight: 30, flexDirection: 'row', alignItems: 'center', gap: 3, paddingLeft: 8 },
  headerActionText: { fontSize: 11, fontWeight: '700', color: '#171717' },
  cardHeaderTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#6B6B6B',
    letterSpacing: 1.1,
  },
  endpointsContainer: {
    gap: 1,
  },
  endpointRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    minHeight: 46,
  },
  pinBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pinBadgeText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },
  endpointInfo: {
    flex: 1,
  },
  endpointLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: '#6B6B6B',
    letterSpacing: 0.4,
  },
  endpointName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#171717',
    lineHeight: 18,
  },
  coordSub: {
    fontSize: 9,
    color: '#9A9A9A',
    marginTop: 1,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: 5,
  },
  actionBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#F5F5F3',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E2E2',
  },
  actionBtnActiveStart: {
    backgroundColor: '#171717',
    borderColor: '#171717',
  },
  actionBtnActiveDest: {
    backgroundColor: '#171717',
    borderColor: '#171717',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 0,
    height: 16,
    paddingLeft: 36,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E2E2E2',
  },
  swapBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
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
    marginTop: 6,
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
    backgroundColor: '#171717',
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

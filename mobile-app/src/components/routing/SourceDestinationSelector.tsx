import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import {
  MapPin,
  Navigation,
  ArrowUpDown,
  RotateCcw,
  Search,
  CheckCircle,
  AlertTriangle,
} from 'lucide-react-native';
import { colors } from '../../theme/colors';
import { LatLngPoint, RoutingAlgorithm } from '../../types/trail';
import { formatCoordinates } from '../../services/geocoding/geocodingService';

interface SourceDestinationSelectorProps {
  sourcePoint: LatLngPoint | null;
  destinationPoint: LatLngPoint | null;
  sourceLabel?: string;
  destinationLabel?: string;
  selectionMode: 'source' | 'destination';
  onSetSelectionMode: (mode: 'source' | 'destination') => void;
  onUseCurrentLocation: () => void;
  onSwapEndpoints: () => void;
  onResetEndpoints: () => void;
  onCalculateRoute: () => void;
  algorithm: RoutingAlgorithm;
  onToggleAlgorithm: () => void;
  isCalculating: boolean;
  hasCurrentLocation: boolean;
}

export const SourceDestinationSelector: React.FC<SourceDestinationSelectorProps> = ({
  sourcePoint,
  destinationPoint,
  sourceLabel,
  destinationLabel,
  selectionMode,
  onSetSelectionMode,
  onUseCurrentLocation,
  onSwapEndpoints,
  onResetEndpoints,
  onCalculateRoute,
  algorithm,
  onToggleAlgorithm,
  isCalculating,
  hasCurrentLocation,
}) => {
  const canCalculate = Boolean(sourcePoint && destinationPoint && !isCalculating);

  return (
    <View style={styles.card}>
      {/* Mode Selection Tabs: Source vs Destination */}
      <View style={styles.modeTabs}>
        <TouchableOpacity
          style={[
            styles.modeTab,
            selectionMode === 'source' && styles.modeTabActiveSource,
          ]}
          onPress={() => onSetSelectionMode('source')}
          accessibilityRole="tab"
        >
          <View style={[styles.pinDot, { backgroundColor: colors.forest700 }]} />
          <Text
            style={[
              styles.modeTabText,
              selectionMode === 'source' && styles.modeTabTextActive,
            ]}
          >
            1. Tap Source (A)
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.modeTab,
            selectionMode === 'destination' && styles.modeTabActiveDest,
          ]}
          onPress={() => onSetSelectionMode('destination')}
          accessibilityRole="tab"
        >
          <View style={[styles.pinDot, { backgroundColor: colors.dangerRed }]} />
          <Text
            style={[
              styles.modeTabText,
              selectionMode === 'destination' && styles.modeTabTextActive,
            ]}
          >
            2. Tap Dest (B)
          </Text>
        </TouchableOpacity>
      </View>

      {/* Selected Endpoints Details */}
      <View style={styles.endpointsContainer}>
        {/* Source Row */}
        <View style={styles.endpointRow}>
          <View style={[styles.markerIconBadge, { backgroundColor: colors.forest50 }]}>
            <Text style={[styles.markerIconText, { color: colors.forest800 }]}>A</Text>
          </View>
          <View style={styles.endpointTextContainer}>
            <Text style={styles.endpointLabel}>STARTING POINT</Text>
            <Text style={styles.endpointCoord} numberOfLines={1}>
              {sourcePoint
                ? sourceLabel || formatCoordinates(sourcePoint.latitude, sourcePoint.longitude)
                : 'Tap anywhere on map or use GPS...'}
            </Text>
          </View>
        </View>

        {/* Destination Row */}
        <View style={styles.endpointRow}>
          <View style={[styles.markerIconBadge, { backgroundColor: colors.dangerRedLight }]}>
            <Text style={[styles.markerIconText, { color: colors.dangerRed }]}>B</Text>
          </View>
          <View style={styles.endpointTextContainer}>
            <Text style={styles.endpointLabel}>DESTINATION</Text>
            <Text style={styles.endpointCoord} numberOfLines={1}>
              {destinationPoint
                ? destinationLabel || formatCoordinates(destinationPoint.latitude, destinationPoint.longitude)
                : 'Tap anywhere on map to set destination...'}
            </Text>
          </View>
        </View>
      </View>

      {/* Utility Toolbar: GPS button, Swap, Algorithm toggle, Reset */}
      <View style={styles.utilityBar}>
        {hasCurrentLocation && (
          <TouchableOpacity
            style={styles.utilityBtn}
            onPress={onUseCurrentLocation}
            accessibilityLabel={`Set current GPS location as ${selectionMode}`}
          >
            <Navigation size={13} color={colors.infoBlue} />
            <Text style={styles.utilityBtnText}>
              Set GPS as {selectionMode === 'source' ? 'Start' : 'Dest'}
            </Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={styles.utilityBtn}
          onPress={onSwapEndpoints}
          disabled={!sourcePoint || !destinationPoint}
        >
          <ArrowUpDown size={13} color={colors.navy600} />
          <Text style={styles.utilityBtnText}>Swap</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.utilityBtn, styles.algoBtn]}
          onPress={onToggleAlgorithm}
        >
          <Text style={styles.algoBtnText}>Algo: {algorithm}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.utilityBtn} onPress={onResetEndpoints}>
          <RotateCcw size={13} color={colors.navy500} />
          <Text style={styles.utilityBtnText}>Reset</Text>
        </TouchableOpacity>
      </View>

      {/* Find Suitable Route Action Button */}
      <TouchableOpacity
        style={[styles.actionBtn, !canCalculate && styles.actionBtnDisabled]}
        onPress={onCalculateRoute}
        disabled={!canCalculate}
        accessibilityRole="button"
      >
        <Search size={16} color={colors.white} />
        <Text style={styles.actionBtnText}>
          {isCalculating ? 'Computing Optimal Route...' : 'Find Suitable Route'}
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    marginHorizontal: 12,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 4,
  },
  modeTabs: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  modeTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    paddingHorizontal: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.navy50,
  },
  modeTabActiveSource: {
    borderColor: colors.forest700,
    backgroundColor: colors.forest50,
  },
  modeTabActiveDest: {
    borderColor: colors.dangerRed,
    backgroundColor: colors.dangerRedLight,
  },
  pinDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  modeTabText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  modeTabTextActive: {
    color: colors.textPrimary,
    fontWeight: '800',
  },
  endpointsContainer: {
    gap: 8,
    backgroundColor: colors.navy50,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  endpointRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  markerIconBadge: {
    width: 22,
    height: 22,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  markerIconText: {
    fontSize: 11,
    fontWeight: '800',
    fontFamily: 'monospace',
  },
  endpointTextContainer: {
    flex: 1,
  },
  endpointLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: colors.textMuted,
    letterSpacing: 0.5,
  },
  endpointCoord: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textPrimary,
    marginTop: 1,
  },
  utilityBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: 10,
    gap: 6,
  },
  utilityBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderRadius: 6,
    backgroundColor: colors.navy100,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 4,
  },
  utilityBtnText: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  algoBtn: {
    backgroundColor: colors.forest50,
    borderColor: colors.forest700,
  },
  algoBtnText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.forest800,
  },
  actionBtn: {
    backgroundColor: colors.forest800,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
    borderRadius: 10,
    gap: 8,
    shadowColor: colors.forest900,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
  },
  actionBtnDisabled: {
    backgroundColor: colors.navy300,
    elevation: 0,
  },
  actionBtnText: {
    color: colors.white,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
});

/**
 * TRAILGUARD Android: Terrain Transportation Mode Selector
 *
 * Implements selectable transport modes with mode-specific terrain rules:
 * 1. Trekking / Walking
 * 2. Jeep / 4x4 Off-Road
 * 3. Bike / Motorcycle
 * 4. Mountain Bike (MTB)
 */

import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { Footprints, Shield, Bike, Compass } from 'lucide-react-native';
import { TerrainTransportationMode } from '../../types/trail';
import { colors } from '../../theme/colors';

interface TransportModeSelectorProps {
  selectedMode: TerrainTransportationMode;
  onSelectMode: (mode: TerrainTransportationMode) => void;
  disabled?: boolean;
}

interface ModeConfig {
  id: TerrainTransportationMode;
  label: string;
  icon: (color: string) => React.ReactNode;
}

const MODES: ModeConfig[] = [
  {
    id: 'trekking',
    label: 'Trekking',
    icon: (c) => <Footprints size={15} color={c} />,
  },
  {
    id: 'jeep',
    label: 'Jeep / 4x4',
    icon: (c) => <Shield size={15} color={c} />,
  },
  {
    id: 'motorcycle',
    label: 'Motorcycle',
    icon: (c) => <Compass size={15} color={c} />,
  },
  {
    id: 'mountainBike',
    label: 'MTB',
    icon: (c) => <Bike size={15} color={c} />,
  },
];

export const TransportModeSelector: React.FC<TransportModeSelectorProps> = ({
  selectedMode,
  onSelectMode,
  disabled = false,
}) => {
  return (
    <View style={styles.container}>
      {/* Horizontal Mode Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {MODES.map((mode) => {
          const isSelected = selectedMode === mode.id;
          const activeColor = isSelected ? '#ffffff' : '#475569';

          return (
            <TouchableOpacity
              key={mode.id}
              style={[
                styles.modeChip,
                isSelected && styles.modeChipSelected,
                disabled && styles.disabled,
              ]}
              onPress={() => onSelectMode(mode.id)}
              disabled={disabled}
              activeOpacity={0.8}
            >
              {mode.icon(activeColor)}
              <Text style={[styles.modeLabel, isSelected && styles.modeLabelSelected]}>
                {mode.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 2,
  },
  scrollContent: {
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 1,
  },
  modeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#f1f5f9',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  modeChipSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primaryDark,
  },
  modeLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  modeLabelSelected: {
    color: '#ffffff',
  },
  disabled: {
    opacity: 0.6,
  },
});

export default TransportModeSelector;

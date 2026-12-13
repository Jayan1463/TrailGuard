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
import { StyleSheet, View, Text, TouchableOpacity } from 'react-native';
import { Footprints, Shield, Bike, Compass } from 'lucide-react-native';
import { TerrainTransportationMode } from '../../types/trail';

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
    label: 'Trek',
    icon: (c) => <Footprints size={15} color={c} />,
  },
  {
    id: 'jeep',
    label: 'Jeep',
    icon: (c) => <Shield size={15} color={c} />,
  },
  {
    id: 'motorcycle',
    label: 'Moto',
    icon: (c) => <Compass size={15} color={c} />,
  },
  {
    id: 'mountainBike',
    label: 'Bike',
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
      <View style={styles.scrollContent}>
        {MODES.map((mode) => {
          const isSelected = selectedMode === mode.id;
          const activeColor = isSelected ? '#FFFFFF' : '#656B68';

          return (
            <TouchableOpacity
              key={mode.id}
              style={[
                styles.modeChip,
                isSelected && styles.modeChipSelected,
                { backgroundColor: isSelected ? '#171717' : '#F5F5F3', borderColor: isSelected ? '#171717' : '#E2E2E2' },
                disabled && styles.disabled,
              ]}
              onPress={() => onSelectMode(mode.id)}
              disabled={disabled}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={`${mode.id === 'trekking' ? 'Trekking' : mode.id === 'jeep' ? 'Jeep four wheel drive' : mode.id === 'motorcycle' ? 'Motorcycle' : 'Mountain bike'} travel mode`}
              accessibilityState={{ selected: isSelected, disabled }}
            >
              {mode.icon(activeColor)}
              <Text style={[styles.modeLabel, isSelected && styles.modeLabelSelected, { color: activeColor }]}>
                {mode.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 3,
  },
  scrollContent: {
    flexDirection: 'row',
    gap: 5,
  },
  modeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    minWidth: 0,
    minHeight: 42,
    gap: 4,
    backgroundColor: '#F0F0F0',
    paddingVertical: 4,
    paddingHorizontal: 3,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: '#E2E2E2',
  },
  modeChipSelected: {
    backgroundColor: '#171717',
    borderColor: '#171717',
  },
  modeLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#5A5A5A',
  },
  modeLabelSelected: {
    color: '#ffffff',
  },
  disabled: {
    opacity: 0.6,
  },
});

export default TransportModeSelector;

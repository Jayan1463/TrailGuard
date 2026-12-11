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
import { useExpeditionTheme } from '../../theme/ExpeditionTheme';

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
  const { palette: p } = useExpeditionTheme();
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
          const activeColor = isSelected ? p.onAccent : p.muted;

          return (
            <TouchableOpacity
              key={mode.id}
              style={[
                styles.modeChip,
                isSelected && styles.modeChipSelected,
                { backgroundColor: isSelected ? p.accent : p.raised, borderColor: isSelected ? p.accent : p.border },
                disabled && styles.disabled,
              ]}
              onPress={() => onSelectMode(mode.id)}
              disabled={disabled}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={`${mode.label} travel mode`}
              accessibilityState={{ selected: isSelected, disabled }}
            >
              {mode.icon(activeColor)}
              <Text style={[styles.modeLabel, isSelected && styles.modeLabelSelected, { color: activeColor }]}>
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
    justifyContent: 'center',
    minHeight: 44,
    gap: 4,
    backgroundColor: '#F0F0F0',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E2E2E2',
  },
  modeChipSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primaryDark,
  },
  modeLabel: {
    fontSize: 12,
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

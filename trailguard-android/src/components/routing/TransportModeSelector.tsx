import { ui } from '../../theme/ui';
import type { ExpeditionPalette } from '../../theme/expedition';
import { useExpeditionTheme } from '../../theme/ExpeditionTheme';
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
 const { palette: designPalette } = useExpeditionTheme();
 const styles = React.useMemo(() => createStyles(designPalette), [designPalette]);

  return (
    <View style={styles.container}>
      <View style={styles.scrollContent}>
        {MODES.map((mode) => {
          const isSelected = selectedMode === mode.id;
          const activeColor = isSelected ? designPalette.onAccent : designPalette.muted;

          return (
            <TouchableOpacity
              key={mode.id}
              style={[
                styles.modeChip,
                isSelected && styles.modeChipSelected,
                { backgroundColor: isSelected ? designPalette.accent : designPalette.raised, borderColor: isSelected ? designPalette.accent : designPalette.border },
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

const createStyles = (designPalette: ExpeditionPalette) => StyleSheet.create({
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
    minHeight: ui.control.target,
    gap: 4,
    backgroundColor: designPalette.raised,
    paddingVertical: 4,
    paddingHorizontal: 3,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: designPalette.border,
  },
  modeChipSelected: {
    backgroundColor: designPalette.accent,
    borderColor: designPalette.border,
  },
  modeLabel: {
    fontSize: ui.type.caption,
    fontWeight: '700',
    color: designPalette.muted,
  },
  modeLabelSelected: {
    color: designPalette.onAccent,
  },
  disabled: {
    opacity: 0.6,
  },
});

export default TransportModeSelector;

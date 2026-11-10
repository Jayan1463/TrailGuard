import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { FeatureStatus } from '../../types/features';
import { colors } from '../../theme/colors';

interface FeatureStatusBadgeProps {
  status: FeatureStatus;
  label?: string;
}

export const FeatureStatusBadge: React.FC<FeatureStatusBadgeProps> = ({ status, label }) => {
  let bg = colors.navy100;
  let textCol = colors.navy700;
  let borderCol = colors.border;
  let defaultLabel = 'PLANNED';

  switch (status) {
    case 'working':
      bg = colors.forest50;
      textCol = colors.forest800;
      borderCol = colors.forest700;
      defaultLabel = 'WORKING';
      break;
    case 'prototype':
      bg = colors.warningAmberLight;
      textCol = colors.warningAmber;
      borderCol = 'rgba(217, 119, 6, 0.4)';
      defaultLabel = 'PROTOTYPE';
      break;
    case 'planned':
      bg = colors.navy100;
      textCol = colors.navy700;
      borderCol = colors.border;
      defaultLabel = 'PLANNED';
      break;
    case 'unavailable':
      bg = colors.dangerRedLight;
      textCol = colors.dangerRed;
      borderCol = 'rgba(220, 38, 38, 0.4)';
      defaultLabel = 'UNAVAILABLE';
      break;
  }

  return (
    <View style={[styles.badge, { backgroundColor: bg, borderColor: borderCol }]}>
      <Text style={[styles.text, { color: textCol }]}>
        {label || defaultLabel}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 9,
    fontWeight: '800',
    fontFamily: 'monospace',
    letterSpacing: 0.5,
  },
});

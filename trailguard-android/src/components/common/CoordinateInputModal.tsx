import { ui } from '../../theme/ui';
import type { ExpeditionPalette } from '../../theme/expedition';
import { useExpeditionTheme } from '../../theme/ExpeditionTheme';
import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  Modal,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { X, Navigation, Check } from 'lucide-react-native';
import { LatLngPoint } from '../../types/trail';
import { colors } from '../../theme/colors';

interface CoordinateInputModalProps {
  visible: boolean;
  targetPin: 'A' | 'B';
  initialCoords?: LatLngPoint | null;
  onConfirm: (coords: LatLngPoint) => void;
  onClose: () => void;
}

export const CoordinateInputModal: React.FC<CoordinateInputModalProps> = ({
  visible,
  targetPin,
  initialCoords,
  onConfirm,
  onClose,
}) => {
 const { palette: designPalette } = useExpeditionTheme();
 const styles = React.useMemo(() => createStyles(designPalette), [designPalette]);

  const [latText, setLatText] = useState(
    initialCoords ? initialCoords.latitude.toFixed(5) : ''
  );
  const [lngText, setLngText] = useState(
    initialCoords ? initialCoords.longitude.toFixed(5) : ''
  );

  const [lastInput, setLastInput] = useState({ visible, initialCoords });
  if (lastInput.visible !== visible || lastInput.initialCoords !== initialCoords) {
    setLastInput({ visible, initialCoords });
    if (visible) { setLatText(initialCoords?.latitude.toFixed(5) ?? ''); setLngText(initialCoords?.longitude.toFixed(5) ?? ''); }
  }

  const handleApply = () => {
    const lat = parseFloat(latText.trim());
    const lng = parseFloat(lngText.trim());

    if (isNaN(lat) || isNaN(lng)) {
      Alert.alert('Invalid Coordinates', 'Please enter valid decimal numbers.');
      return;
    }

    if (lat < -90 || lat > 90) {
      Alert.alert('Invalid Latitude', 'Latitude must be between -90.0 and +90.0.');
      return;
    }

    if (lng < -180 || lng > 180) {
      Alert.alert('Invalid Longitude', 'Longitude must be between -180.0 and +180.0.');
      return;
    }

    onConfirm({ latitude: lat, longitude: lng });
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.modalOverlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.modalContent}>
          {/* Header */}
          <View style={styles.headerRow}>
            <View style={styles.titleWithIcon}>
              <View
                style={[
                  styles.pinIndicator,
                  {
                    backgroundColor:
                      targetPin === 'A' ? colors.pin.start : colors.pin.destination,
                  },
                ]}
              >
                <Text style={styles.pinIndicatorText}>{targetPin}</Text>
              </View>
              <Text style={styles.modalTitle}>
                Set Pin {targetPin} Coordinates
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <X size={20} color={designPalette.muted} />
            </TouchableOpacity>
          </View>

          <Text style={styles.hintText}>
            Enter decimal coordinates. Snapping (1000m threshold) will connect the point to the nearest approved trail node.
          </Text>

          {/* Latitude Input */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Latitude (Decimal Degrees)</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. 45.3340"
              placeholderTextColor={designPalette.muted}
              keyboardType="numeric"
              value={latText}
              onChangeText={setLatText}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          {/* Longitude Input */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Longitude (Decimal Degrees)</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. 6.8610"
              placeholderTextColor={designPalette.muted}
              keyboardType="numeric"
              value={lngText}
              onChangeText={setLngText}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          {/* Sample Coordinates Quick Presets */}
          <View style={styles.presetSection}>
            <Text style={styles.presetLabel}>Quick Presets in Silverpine:</Text>
            <View style={styles.presetRow}>
              <TouchableOpacity
                style={styles.presetChip}
                onPress={() => {
                  setLatText('46.5385');
                  setLngText('8.4182');
                }}
              >
                <Text style={styles.presetChipText}>Pine Valley Trailhead</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.presetChip}
                onPress={() => {
                  setLatText('46.5742');
                  setLngText('8.4285');
                }}
              >
                <Text style={styles.presetChipText}>Summit Pinnacle</Text>
              </TouchableOpacity>
            </View>
          </View>


          {/* Actions */}
          <View style={styles.buttonRow}>
            <TouchableOpacity style={styles.cancelButton} onPress={onClose}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.confirmButton} onPress={handleApply}>
              <Check size={18} color={designPalette.onAccent} />
              <Text style={styles.confirmButtonText}>Apply Pin {targetPin}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const createStyles = (designPalette: ExpeditionPalette) => StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    width: '100%',
    maxWidth: 400,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  titleWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  pinIndicator: {
    width: 26,
    height: 26,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pinIndicatorText: {
    color: designPalette.onAccent,
    fontSize: 13,
    fontWeight: '700',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: designPalette.text,
  },
  hintText: {
    fontSize: 12,
    color: designPalette.muted,
    marginBottom: 16,
    lineHeight: 16,
  },
  inputGroup: {
    marginBottom: 14,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: designPalette.text,
    marginBottom: 6,
  },
  input: {
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: designPalette.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: designPalette.text,
  },
  presetSection: {
    marginBottom: 18,
    backgroundColor: designPalette.raised,
    padding: 10,
    borderRadius: 8,
  },
  presetLabel: {
    fontSize: ui.type.caption,
    fontWeight: '600',
    color: designPalette.muted,
    marginBottom: 6,
  },
  presetRow: {
    flexDirection: 'row',
    gap: 8,
  },
  presetChip: {
    backgroundColor: '#E2E2E2',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  presetChipText: {
    fontSize: ui.type.caption,
    fontWeight: '600',
    color: designPalette.muted,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: designPalette.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    color: designPalette.muted,
    fontWeight: '600',
    fontSize: 14,
  },
  confirmButton: {
    flex: 2,
    flexDirection: 'row',
    backgroundColor: designPalette.accent,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  confirmButtonText: {
    color: designPalette.onAccent,
    fontWeight: '700',
    fontSize: 14,
  },
});

export default CoordinateInputModal;

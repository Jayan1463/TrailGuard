import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Modal,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { X, Check, MapPin, Compass } from 'lucide-react-native';
import { colors } from '../../theme/colors';
import { LatLngPoint } from '../../types/trail';

interface CoordinateInputModalProps {
  visible: boolean;
  onClose: () => void;
  onApplyCoordinate: (point: LatLngPoint, target: 'source' | 'destination') => void;
}

export const CoordinateInputModal: React.FC<CoordinateInputModalProps> = ({
  visible,
  onClose,
  onApplyCoordinate,
}) => {
  const [latText, setLatText] = useState('46.5385');
  const [lngText, setLngText] = useState('8.4182');
  const [target, setTarget] = useState<'source' | 'destination'>('source');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleApply = () => {
    const lat = parseFloat(latText.trim());
    const lng = parseFloat(lngText.trim());

    if (isNaN(lat) || lat < -90 || lat > 90) {
      setErrorMsg('Latitude must be a valid number between -90.0 and 90.0');
      return;
    }
    if (isNaN(lng) || lng < -180 || lng > 180) {
      setErrorMsg('Longitude must be a valid number between -180.0 and 180.0');
      return;
    }

    setErrorMsg(null);
    onApplyCoordinate({ latitude: lat, longitude: lng }, target);
    onClose();
  };

  const handleLoadPreset = (lat: number, lng: number) => {
    setLatText(lat.toString());
    setLngText(lng.toString());
    setErrorMsg(null);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.overlay}
      >
        <View style={styles.modalCard}>
          <View style={styles.header}>
            <View style={styles.headerTitleRow}>
              <Compass size={18} color={colors.forest700} />
              <Text style={styles.headerTitle}>Manual Coordinate Entry</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <X size={18} color={colors.navy600} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.body}>
            {/* Target Selection: Source or Destination */}
            <Text style={styles.label}>Apply Coordinate As:</Text>
            <View style={styles.targetRow}>
              <TouchableOpacity
                style={[
                  styles.targetBtn,
                  target === 'source' && styles.targetBtnActiveSource,
                ]}
                onPress={() => setTarget('source')}
              >
                <View
                  style={[
                    styles.radioDot,
                    target === 'source' && { backgroundColor: colors.forest700 },
                  ]}
                />
                <Text
                  style={[
                    styles.targetBtnText,
                    target === 'source' && styles.targetBtnTextActive,
                  ]}
                >
                  Source (Start Pin A)
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.targetBtn,
                  target === 'destination' && styles.targetBtnActiveDest,
                ]}
                onPress={() => setTarget('destination')}
              >
                <View
                  style={[
                    styles.radioDot,
                    target === 'destination' && { backgroundColor: colors.dangerRed },
                  ]}
                />
                <Text
                  style={[
                    styles.targetBtnText,
                    target === 'destination' && styles.targetBtnTextActive,
                  ]}
                >
                  Destination (Pin B)
                </Text>
              </TouchableOpacity>
            </View>

            {/* Latitude Input */}
            <Text style={styles.label}>WGS84 Latitude (-90.0 to 90.0):</Text>
            <TextInput
              style={styles.input}
              value={latText}
              onChangeText={setLatText}
              placeholder="e.g. 46.5385"
              keyboardType="numeric"
              autoCapitalize="none"
            />

            {/* Longitude Input */}
            <Text style={styles.label}>WGS84 Longitude (-180.0 to 180.0):</Text>
            <TextInput
              style={styles.input}
              value={lngText}
              onChangeText={setLngText}
              placeholder="e.g. 8.4182"
              keyboardType="numeric"
              autoCapitalize="none"
            />

            {errorMsg && <Text style={styles.errorText}>{errorMsg}</Text>}

            {/* Quick Demo Coordinates */}
            <Text style={[styles.label, { marginTop: 12 }]}>Quick Reserve Landmarks:</Text>
            <View style={styles.presetsRow}>
              <TouchableOpacity
                style={styles.presetChip}
                onPress={() => handleLoadPreset(46.5385, 8.4182)}
              >
                <Text style={styles.presetChipText}>Pine Valley (N-01)</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.presetChip}
                onPress={() => handleLoadPreset(46.5742, 8.4362)}
              >
                <Text style={styles.presetChipText}>Granite Peak (N-10)</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.presetChip}
                onPress={() => handleLoadPreset(46.5612, 8.4215)}
              >
                <Text style={styles.presetChipText}>Eagle Rock (N-05)</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>

          {/* Footer Actions */}
          <View style={styles.footer}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.applyBtn} onPress={handleApply}>
              <Check size={16} color={colors.white} />
              <Text style={styles.applyBtnText}>Set Location</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: colors.white,
    borderRadius: 14,
    width: '100%',
    maxWidth: 400,
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 8,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.navy50,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  closeBtn: {
    padding: 4,
  },
  body: {
    padding: 16,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  targetRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  targetBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    backgroundColor: colors.navy50,
  },
  targetBtnActiveSource: {
    borderColor: colors.forest700,
    backgroundColor: colors.forest50,
  },
  targetBtnActiveDest: {
    borderColor: colors.dangerRed,
    backgroundColor: colors.dangerRedLight,
  },
  radioDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.navy300,
    marginRight: 6,
  },
  targetBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  targetBtnTextActive: {
    color: colors.textPrimary,
    fontWeight: '700',
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    color: colors.textPrimary,
    backgroundColor: colors.white,
    marginBottom: 10,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  errorText: {
    color: colors.dangerRed,
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 8,
  },
  presetsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  presetChip: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    backgroundColor: colors.navy100,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.border,
  },
  presetChipText: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.navy700,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.navy50,
    gap: 10,
  },
  cancelBtn: {
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  cancelBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  applyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.forest800,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  applyBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.white,
  },
});

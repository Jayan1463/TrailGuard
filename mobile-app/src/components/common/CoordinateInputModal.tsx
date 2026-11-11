import React, { useMemo, useState } from 'react';
import { View, Text, TextInput, StyleSheet, Modal, Pressable, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { X, Check, Compass, MapPin } from 'lucide-react-native';
import { ThemeColors } from '../../theme/colors';
import { useTheme } from '../../theme/ThemeContext';
import { LatLngPoint, RouteSelectionTarget } from '../../types/trail';

interface CoordinateInputModalProps {
  visible: boolean;
  onClose: () => void;
  onApplyCoordinate: (point: LatLngPoint, target: RouteSelectionTarget) => void;
}

const presets = [
  { label: 'Pine Valley', code: 'N-01', latitude: 46.5385, longitude: 8.4182 },
  { label: 'Granite Peak', code: 'N-10', latitude: 46.5742, longitude: 8.4362 },
  { label: 'Eagle Rock', code: 'N-05', latitude: 46.5612, longitude: 8.4215 },
];

export const CoordinateInputModal: React.FC<CoordinateInputModalProps> = ({ visible, onClose, onApplyCoordinate }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [latText, setLatText] = useState('46.5385');
  const [lngText, setLngText] = useState('8.4182');
  const [target, setTarget] = useState<RouteSelectionTarget>('source');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleApply = () => {
    const latitude = Number.parseFloat(latText.trim());
    const longitude = Number.parseFloat(lngText.trim());
    if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
      setErrorMsg('Enter a latitude from −90 to 90.');
      return;
    }
    if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
      setErrorMsg('Enter a longitude from −180 to 180.');
      return;
    }
    setErrorMsg(null);
    onApplyCoordinate({ latitude, longitude }, target);
    onClose();
  };

  const loadPreset = (latitude: number, longitude: number) => {
    setLatText(String(latitude));
    setLngText(String(longitude));
    setErrorMsg(null);
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.header}>
            <View style={styles.titleIcon}><Compass size={19} color={colors.forest700} /></View>
            <View style={styles.titleBlock}>
              <Text style={styles.eyebrow}>PRECISE PLACEMENT</Text>
              <Text style={styles.title}>Enter coordinates</Text>
            </View>
            <Pressable onPress={onClose} style={styles.iconButton} accessibilityRole="button" accessibilityLabel="Close coordinate entry">
              <X size={19} color={colors.textSecondary} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
            <Text style={styles.label}>Set as</Text>
            <View style={styles.segmentedControl}>
              {(['source', 'waypoint', 'destination'] as const).map((value) => {
                const selected = target === value;
                return (
                  <Pressable key={value} onPress={() => setTarget(value)} style={[styles.segment, selected && styles.segmentActive]} accessibilityRole="radio" accessibilityState={{ selected }}>
                    <MapPin size={15} color={selected ? '#ffffff' : value === 'source' ? colors.forest700 : colors.dangerRed} />
                    <Text style={[styles.segmentText, selected && styles.segmentTextActive]}>{value === 'source' ? 'Start' : value === 'destination' ? 'Destination' : 'Waypoint'}</Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.inputRow}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Latitude</Text>
                <TextInput style={[styles.input, errorMsg?.includes('latitude') && styles.inputError]} value={latText} onChangeText={setLatText} placeholder="46.5385" placeholderTextColor={colors.textLight} keyboardType="numbers-and-punctuation" autoCapitalize="none" accessibilityLabel="Latitude" />
                <Text style={styles.hint}>−90 to 90</Text>
              </View>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Longitude</Text>
                <TextInput style={[styles.input, errorMsg?.includes('longitude') && styles.inputError]} value={lngText} onChangeText={setLngText} placeholder="8.4182" placeholderTextColor={colors.textLight} keyboardType="numbers-and-punctuation" autoCapitalize="none" accessibilityLabel="Longitude" />
                <Text style={styles.hint}>−180 to 180</Text>
              </View>
            </View>

            {errorMsg ? <Text style={styles.errorText} accessibilityRole="alert">{errorMsg}</Text> : null}

            <Text style={[styles.label, styles.landmarkLabel]}>Reserve landmarks</Text>
            <View style={styles.presetList}>
              {presets.map((preset) => (
                <Pressable key={preset.code} style={({ pressed }) => [styles.preset, pressed && styles.pressed]} onPress={() => loadPreset(preset.latitude, preset.longitude)}>
                  <MapPin size={15} color={colors.forest700} />
                  <Text style={styles.presetText}>{preset.label}</Text>
                  <Text style={styles.presetCode}>{preset.code}</Text>
                </Pressable>
              ))}
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <Pressable style={({ pressed }) => [styles.cancelButton, pressed && styles.pressed]} onPress={onClose}><Text style={styles.cancelText}>Cancel</Text></Pressable>
            <Pressable style={({ pressed }) => [styles.applyButton, pressed && styles.pressed]} onPress={handleApply}>
              <Check size={17} color="#ffffff" /><Text style={styles.applyText}>Set location</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  overlay: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'center', padding: 20 },
  card: { width: '100%', maxWidth: 440, maxHeight: '82%', alignSelf: 'center', backgroundColor: colors.elevatedBg, borderRadius: 22, overflow: 'hidden', borderWidth: 1, borderColor: colors.border, shadowColor: colors.shadow, shadowOffset: { width: 0, height: 14 }, shadowOpacity: 0.24, shadowRadius: 28, elevation: 12 },
  header: { flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
  titleIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.forest50, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  titleBlock: { flex: 1 },
  eyebrow: { color: colors.forest700, fontSize: 9.5, fontWeight: '800', letterSpacing: 1 },
  title: { color: colors.textPrimary, fontSize: 18, fontWeight: '700', marginTop: 1 },
  iconButton: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.surfaceMuted, alignItems: 'center', justifyContent: 'center' },
  body: { padding: 16, paddingBottom: 18 },
  label: { fontSize: 10.5, fontWeight: '800', color: colors.textMuted, letterSpacing: 0.7, textTransform: 'uppercase', marginBottom: 7 },
  segmentedControl: { flexDirection: 'row', backgroundColor: colors.surfaceMuted, borderRadius: 12, padding: 3, marginBottom: 18 },
  segment: { flex: 1, minHeight: 40, borderRadius: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  segmentActive: { backgroundColor: colors.forest700 },
  segmentText: { color: colors.textSecondary, fontSize: 12, fontWeight: '700' },
  segmentTextActive: { color: '#ffffff' },
  inputRow: { flexDirection: 'row', gap: 10 },
  inputGroup: { flex: 1 },
  input: { height: 48, borderRadius: 12, borderWidth: 1, borderColor: colors.borderDark, backgroundColor: colors.cardBg, color: colors.textPrimary, fontSize: 15, fontWeight: '600', paddingHorizontal: 12 },
  inputError: { borderColor: colors.dangerRed },
  hint: { color: colors.textMuted, fontSize: 10, marginTop: 5 },
  errorText: { color: colors.dangerRed, fontSize: 11.5, fontWeight: '600', marginTop: 10 },
  landmarkLabel: { marginTop: 20 },
  presetList: { gap: 7 },
  preset: { minHeight: 42, paddingHorizontal: 12, borderRadius: 11, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.cardBg, flexDirection: 'row', alignItems: 'center', gap: 8 },
  presetText: { flex: 1, color: colors.textPrimary, fontSize: 12.5, fontWeight: '600' },
  presetCode: { color: colors.textMuted, fontSize: 10.5, fontWeight: '700' },
  footer: { flexDirection: 'row', gap: 10, padding: 14, borderTopWidth: 1, borderTopColor: colors.border },
  cancelButton: { flex: 0.7, height: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.borderDark },
  cancelText: { color: colors.textSecondary, fontSize: 13, fontWeight: '700' },
  applyButton: { flex: 1.3, height: 46, borderRadius: 12, backgroundColor: colors.forest700, flexDirection: 'row', gap: 7, alignItems: 'center', justifyContent: 'center' },
  applyText: { color: '#ffffff', fontSize: 13, fontWeight: '800' },
  pressed: { opacity: 0.72 },
});

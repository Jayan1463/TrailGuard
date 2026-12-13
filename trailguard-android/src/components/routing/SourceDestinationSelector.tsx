import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ArrowUpDown, ChevronDown, ChevronUp, Locate, MapPin, Navigation, RotateCcw, Route, SlidersHorizontal, Mountain, Zap } from 'lucide-react-native';
import { LatLngPoint, TerrainTransportationMode } from '../../types/trail';
import { TransportModeSelector } from './TransportModeSelector';

interface SourceDestinationSelectorProps {
  profile: string;
  onProfileChange: (profile: 'fastest' | 'shortest' | 'minimumAscent' | 'custom') => void;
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

export const SourceDestinationSelector: React.FC<SourceDestinationSelectorProps> = (props) => {
  const { pinA, pinB, pinAName, pinBName, collapsed, isCalculating, activeSelectionMode } = props;
  const endpoints = [
    { key: 'pinA', point: pinA, name: pinAName, placeholder: 'Choose a starting point', pick: props.onStartPickPinA, gps: props.onUseCurrentLocationForA },
    { key: 'pinB', point: pinB, name: pinBName, placeholder: 'Choose a destination', pick: props.onStartPickPinB, gps: props.onUseCurrentLocationForB },
  ];
  const objectives = [
    { id: 'fastest' as const, label: 'Fastest', Icon: Zap },
    { id: 'shortest' as const, label: 'Shortest', Icon: Route },
    { id: 'minimumAscent' as const, label: 'Min ascent', Icon: Mountain },
    { id: 'custom' as const, label: 'Custom', Icon: SlidersHorizontal },
  ];
  return <View style={styles.card}>
    <View style={styles.header}>
      <View style={styles.heading}><Route size={21} color="#173B30" /><Text style={styles.title}>Directions</Text></View>
      <View style={styles.heading}>
        {(pinA || pinB) && !collapsed && <TouchableOpacity accessibilityLabel="Clear route" onPress={props.onClear} style={styles.headerButton}><RotateCcw size={18} color="#728075" /></TouchableOpacity>}
        <TouchableOpacity accessibilityLabel={collapsed ? 'Edit directions' : 'Minimize directions'} accessibilityRole="button" onPress={props.onToggleCollapse} style={styles.headerButton}>{collapsed ? <ChevronDown size={21} color="#173B30" /> : <ChevronUp size={21} color="#173B30" />}</TouchableOpacity>
      </View>
    </View>
    {!collapsed && <TransportModeSelector selectedMode={props.travelMode} onSelectMode={props.onTravelModeChange} disabled={isCalculating} />}
    <View style={styles.locations}>
      {!collapsed && <TouchableOpacity accessibilityLabel="Swap start and destination" accessibilityRole="button" onPress={props.onSwapPins} style={styles.swap}><ArrowUpDown size={19} color="#173B30" /></TouchableOpacity>}
      <View style={styles.fields}>
        {endpoints.map((endpoint, index) => <View key={endpoint.key} style={[styles.field, activeSelectionMode === endpoint.key && styles.fieldActive]}>
          <TouchableOpacity style={styles.place} accessibilityLabel={`Choose ${index === 0 ? 'start' : 'destination'} on map`} accessibilityRole="button" onPress={endpoint.pick}>
            {index === 0 ? <View style={styles.startDot} /> : <MapPin size={19} color="#173B30" />}
            <Text style={[styles.placeText, !endpoint.point && styles.placeholder]} numberOfLines={1}>{endpoint.point ? endpoint.name : endpoint.placeholder}</Text>
          </TouchableOpacity>
          {!collapsed && <TouchableOpacity style={styles.gps} accessibilityRole="button" accessibilityLabel={`Use current location for ${index === 0 ? 'start' : 'destination'}`} onPress={endpoint.gps}>{props.isLocatingGPS ? <ActivityIndicator size="small" color="#173B30" /> : <Locate size={19} color="#173B30" />}</TouchableOpacity>}
        </View>)}
      </View>
    </View>
    {!collapsed && <>
      <View style={styles.objectives}>{objectives.map(({ id, label, Icon }) => <TouchableOpacity key={id} accessibilityRole="button" accessibilityState={{ selected: props.profile === id }} disabled={isCalculating} onPress={() => props.onProfileChange(id)} style={[styles.objective, props.profile === id && styles.objectiveActive]}>
        <Icon size={15} color={props.profile === id ? '#FFFFFF' : '#173B30'} /><Text style={[styles.objectiveText, props.profile === id && styles.activeText]} numberOfLines={1}>{label}</Text>
      </TouchableOpacity>)}</View>
      <TouchableOpacity accessibilityRole="button" disabled={!pinA || !pinB || isCalculating} onPress={props.onCalculateRoute} style={[styles.calculate, (!pinA || !pinB || isCalculating) && styles.disabled]}>
        {isCalculating ? <ActivityIndicator size="small" color="#FFFFFF" /> : <Navigation size={20} color="#FFFFFF" />}<Text style={styles.calculateText}>{isCalculating ? 'Calculating…' : 'Calculate Route'}</Text>
      </TouchableOpacity>
    </>}
  </View>;
};
const styles = StyleSheet.create({
  card: { backgroundColor: '#FFFFFF', borderRadius: 22, borderWidth: 1, borderColor: '#E4E7DF', padding: 14, gap: 12, shadowColor: '#000000', shadowOpacity: 0.1, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 5 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, heading: { flexDirection: 'row', alignItems: 'center', gap: 10 }, title: { fontSize: 21, fontWeight: '700', color: '#1D2A23' }, headerButton: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  locations: { flexDirection: 'row', alignItems: 'center', gap: 8 }, swap: { width: 32, height: 44, alignItems: 'center', justifyContent: 'center' }, fields: { flex: 1, gap: 10 }, field: { minHeight: 48, borderRadius: 14, borderWidth: 1, borderColor: '#E4E7DF', backgroundColor: '#F0F3EC', flexDirection: 'row', alignItems: 'center', paddingLeft: 12, paddingRight: 5 }, fieldActive: { borderColor: '#173B30' }, place: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 11, minHeight: 46 }, placeText: { flex: 1, fontSize: 14, color: '#1D2A23', fontWeight: '500' }, placeholder: { color: '#728075' }, gps: { width: 36, height: 36, borderWidth: 1, borderColor: '#E4E7DF', borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' }, startDot: { width: 16, height: 16, borderWidth: 4, borderColor: '#173B30', borderRadius: 8, marginHorizontal: 1 },
  objectives: { flexDirection: 'row', gap: 5 }, objective: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, minHeight: 40, borderRadius: 11, borderWidth: 1, borderColor: '#E4E7DF', backgroundColor: '#F0F3EC' }, objectiveActive: { backgroundColor: '#173B30', borderColor: '#173B30' }, objectiveText: { fontSize: 10, fontWeight: '600', color: '#173B30' }, activeText: { color: '#FFFFFF' }, calculate: { minHeight: 48, borderRadius: 15, backgroundColor: '#173B30', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 }, disabled: { opacity: 0.45 }, calculateText: { fontSize: 16, fontWeight: '600', color: '#FFFFFF' },
});
export default SourceDestinationSelector;

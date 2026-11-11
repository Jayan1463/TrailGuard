import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Compass, Globe2, Search, X } from 'lucide-react-native';
import { GeocodingResult, RouteSelectionTarget, TrailNode } from '../../types/trail';
import { searchPlacesCombined } from '../../services/geocoding/geocodingService';
import { radii, shadows, ThemeColors } from '../../theme/colors';
import { useTheme } from '../../theme/ThemeContext';

interface Props {
  trailNodes: TrailNode[];
  onSelectResult: (result: GeocodingResult, target: RouteSelectionTarget) => void;
  selectionMode: RouteSelectionTarget;
}

export const LocationSearchBar: React.FC<Props> = ({ trailNodes, onSelectResult, selectionMode }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GeocodingResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      setLoading(false);
      return;
    }
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const nextResults = await searchPlacesCombined(query, trailNodes);
        if (active) setResults(nextResults);
      } catch {
        if (active) setResults([]);
      } finally {
        if (active) setLoading(false);
      }
    }, 250);
    return () => { active = false; clearTimeout(timer); };
  }, [query, trailNodes]);

  const select = (item: GeocodingResult) => {
    onSelectResult(item, selectionMode);
    setQuery(item.name);
    setResults([]);
    setFocused(false);
  };

  return (
    <View style={styles.container} pointerEvents="box-none">
      <View style={[styles.searchBox, focused && styles.searchBoxFocused]}>
        <View style={[styles.modeDot, { backgroundColor: selectionMode === 'source' ? colors.forest600 : selectionMode === 'destination' ? colors.crimson500 : colors.warningAmber }]} />
        <Search size={18} color={colors.textMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          onFocus={() => setFocused(true)}
          onBlur={() => { if (!results.length) setFocused(false); }}
          style={styles.input}
          placeholder={selectionMode === 'source' ? 'Find your starting point' : selectionMode === 'destination' ? 'Search destination' : 'Search waypoint'}
          placeholderTextColor={colors.textLight}
          returnKeyType="search"
          autoCorrect={false}
          clearButtonMode="never"
          accessibilityLabel={`Search ${selectionMode}`}
        />
        {loading ? <ActivityIndicator size="small" color={colors.forest600} /> : query ? (
          <TouchableOpacity style={styles.clearButton} onPress={() => { setQuery(''); setResults([]); }} accessibilityLabel="Clear search">
            <X size={17} color={colors.textMuted} />
          </TouchableOpacity>
        ) : null}
      </View>

      {focused && query.trim().length > 0 && (
        <View style={styles.resultsCard}>
          {loading && results.length === 0 ? (
            <View style={styles.stateRow}><Text style={styles.stateText}>Searching trails and places…</Text></View>
          ) : results.length === 0 ? (
            <View style={styles.stateRow}><Text style={styles.stateText}>No matching trail or place found</Text></View>
          ) : (
            <FlatList
              data={results}
              keyExtractor={(item) => item.id}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              renderItem={({ item }) => (
                <TouchableOpacity style={styles.result} onPress={() => select(item)} accessibilityRole="button">
                  <View style={[styles.resultIcon, item.isTrailNode ? styles.resultIconTrail : styles.resultIconPlace]}>
                    {item.isTrailNode ? <Compass size={16} color={colors.forest700} /> : <Globe2 size={16} color={colors.infoBlue} />}
                  </View>
                  <View style={styles.resultText}>
                    <Text style={styles.resultName} numberOfLines={1}>{item.name}</Text>
                    <Text style={styles.resultDescription} numberOfLines={1}>{item.description || (item.isTrailNode ? 'Trail network waypoint' : 'Online place result')}</Text>
                  </View>
                  <Text style={styles.resultType}>{item.isTrailNode ? 'TRAIL' : 'PLACE'}</Text>
                </TouchableOpacity>
              )}
            />
          )}
        </View>
      )}
    </View>
  );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: { position: 'absolute', top: 12, left: 12, right: 66, zIndex: 50 },
  searchBox: {
    height: 48, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 13,
    borderRadius: radii.lg, backgroundColor: colors.mapControl, borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border, shadowColor: colors.shadow, ...shadows.soft,
  },
  searchBoxFocused: { borderColor: colors.forest600, shadowOpacity: 0.16 },
  modeDot: { width: 8, height: 8, borderRadius: 4 },
  input: { flex: 1, height: 46, paddingVertical: 0, color: colors.textPrimary, fontSize: 14, fontWeight: '500' },
  clearButton: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center' },
  resultsCard: {
    marginTop: 8, maxHeight: 280, overflow: 'hidden', borderRadius: radii.lg,
    backgroundColor: colors.elevatedBg, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border,
    shadowColor: colors.shadow, ...shadows.raised,
  },
  stateRow: { padding: 18, alignItems: 'center' },
  stateText: { color: colors.textMuted, fontSize: 13 },
  result: { minHeight: 62, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 9, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  resultIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  resultIconTrail: { backgroundColor: colors.forest50 },
  resultIconPlace: { backgroundColor: colors.infoBlueLight },
  resultText: { flex: 1, minWidth: 0 },
  resultName: { color: colors.textPrimary, fontSize: 13.5, fontWeight: '700' },
  resultDescription: { color: colors.textMuted, fontSize: 11, marginTop: 2 },
  resultType: { color: colors.textLight, fontSize: 9, fontWeight: '800', letterSpacing: 0.5, marginLeft: 8 },
});

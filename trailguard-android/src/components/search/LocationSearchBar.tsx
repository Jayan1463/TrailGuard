import { ui } from '../../theme/ui';
import type { ExpeditionPalette } from '../../theme/expedition';
import { useExpeditionTheme } from '../../theme/ExpeditionTheme';
/**
 * TRAILGUARD Android: Global Location Search Bar
 *
 * Real-time autocomplete place search bar querying OpenStreetMap & Photon.
 * Allows searching any city, address, or landmark worldwide.
 */

import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  TextInput,
  TouchableOpacity,
  Text,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import { Search, X, MapPin } from 'lucide-react-native';
import { geocodingService } from '../../services/geocoding/geocodingService';
import { GeocodingResult } from '../../types/trail';

interface LocationSearchBarProps {
  onSelectResult: (result: GeocodingResult) => void;
  placeholder?: string;
}

export const LocationSearchBar: React.FC<LocationSearchBarProps> = ({
  onSelectResult,
  placeholder = 'Search places or trails',
}) => {
 const { palette: designPalette } = useExpeditionTheme();
 const styles = React.useMemo(() => createStyles(designPalette), [designPalette]);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GeocodingResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      if (query.trim().length < 2) { setResults([]); setIsOpen(false); setIsSearching(false); return; }
      setIsOpen(true); setIsSearching(true);
      try { const found = await geocodingService.searchGlobalPlaces(query, 6); if(active) setResults(found); }
      catch { if(active) setResults([]); }
      finally { if(active) setIsSearching(false); }
    }, 350);
    return () => { active=false; clearTimeout(timer); };
  }, [query]);

  const handleSelect = (item: GeocodingResult) => {
    setQuery('');
    setIsOpen(false);
    setResults([]);
    onSelectResult(item);
  };

  const handleClear = () => {
    setQuery('');
    setIsOpen(false);
    setResults([]);
  };

  return (
    <View style={styles.container}>
      <View style={styles.inputContainer}>
        <Search size={18} color={designPalette.muted} style={styles.searchIcon} />
        <TextInput
          style={styles.input}
          accessibilityLabel="Search places"
          testID="place-search-input"
          placeholder={placeholder}
          placeholderTextColor={designPalette.muted}
          value={query}
          onChangeText={setQuery}
          returnKeyType="search"
          onFocus={() => {
            if (query.trim().length >= 2) setIsOpen(true);
          }}
          autoCapitalize="none"
          autoCorrect={false}
        />
        {isSearching && (
          <ActivityIndicator size="small" color={designPalette.accent} style={styles.spinner} />
        )}
        {query.length > 0 && !isSearching && (
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Clear search" onPress={handleClear} style={styles.clearButton}>
            <X size={16} color={designPalette.muted} />
          </TouchableOpacity>
        )}
      </View>

      {isOpen && results.length > 0 && (
        <View style={styles.resultsDropdown}>
          <FlatList
            data={results}
            keyExtractor={(item) => item.id}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.resultItem}
                onPress={() => handleSelect(item)}
                activeOpacity={0.7}
              >
                <View style={styles.placeIconBox}>
                  <MapPin size={16} color={designPalette.accent} />
                </View>
                <View style={styles.textColumn}>
                  <Text style={styles.resultName} numberOfLines={1}>
                    {item.name}
                  </Text>
                  {item.description && (
                    <Text style={styles.resultDesc} numberOfLines={1}>
                      {item.description}
                    </Text>
                  )}
                </View>
              </TouchableOpacity>
            )}
          />
        </View>
      )}
    </View>
  );
};

const createStyles = (designPalette: ExpeditionPalette) => StyleSheet.create({
  container: {
    position: 'relative',
    zIndex: 40,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: designPalette.surface,
    borderRadius: ui.radius.control,
    borderWidth: 1,
    borderColor: designPalette.border,
    paddingHorizontal: 16,
    minHeight: 48,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 2,
  },
  searchIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: designPalette.text,
    paddingVertical: 0,
  },
  spinner: {
    marginRight: 6,
  },
  clearButton: {
    minWidth: ui.control.target, minHeight: ui.control.target, alignItems: 'center', justifyContent: 'center',
  },
  resultsDropdown: {
    position: 'absolute',
    top: 60,
    left: 0,
    right: 0,
    backgroundColor: designPalette.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: designPalette.border,
    maxHeight: 220,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
    zIndex: 50,
  },
  resultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: designPalette.border,
  },
  placeIconBox: {
    width: 30,
    height: 30,
    borderRadius: 6,
    backgroundColor: designPalette.raised,
    borderWidth: 1,
    borderColor: '#D8D8D8',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  textColumn: {
    flex: 1,
  },
  resultName: {
    fontSize: 13,
    fontWeight: '700',
    color: designPalette.text,
  },
  resultDesc: {
    fontSize: ui.type.caption,
    color: designPalette.muted,
    marginTop: 2,
  },
});

export default LocationSearchBar;

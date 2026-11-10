import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import { Search, X, MapPin, Compass, Globe } from 'lucide-react-native';
import { colors } from '../../theme/colors';
import { TrailNode, GeocodingResult } from '../../types/trail';
import { searchPlacesCombined } from '../../services/geocoding/geocodingService';

interface LocationSearchBarProps {
  trailNodes: TrailNode[];
  onSelectResult: (result: GeocodingResult, target: 'source' | 'destination' | 'view') => void;
  selectionMode: 'source' | 'destination';
}

export const LocationSearchBar: React.FC<LocationSearchBarProps> = ({
  trailNodes,
  onSelectResult,
  selectionMode,
}) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GeocodingResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      setIsLoading(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsLoading(true);
      try {
        const res = await searchPlacesCombined(query, trailNodes);
        setResults(res);
      } catch {
        setResults([]);
      } finally {
        setIsLoading(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [query, trailNodes]);

  const handleClear = () => {
    setQuery('');
    setResults([]);
  };

  const handleItemPress = (item: GeocodingResult) => {
    onSelectResult(item, selectionMode);
    setQuery(item.name);
    setResults([]);
    setIsFocused(false);
  };

  return (
    <View style={styles.container}>
      {/* Search Input Bar */}
      <View style={[styles.inputBox, isFocused && styles.inputBoxFocused]}>
        <Search size={16} color={colors.navy500} style={styles.searchIcon} />
        <TextInput
          style={styles.input}
          value={query}
          onChangeText={setQuery}
          onFocus={() => setIsFocused(true)}
          placeholder={`Search trails or places for ${
            selectionMode === 'source' ? 'Source (Pin A)' : 'Destination (Pin B)'
          }...`}
          placeholderTextColor={colors.navy400}
          returnKeyType="search"
          autoCorrect={false}
        />
        {isLoading && (
          <ActivityIndicator size="small" color={colors.forest700} style={styles.spinner} />
        )}
        {query.length > 0 && !isLoading && (
          <TouchableOpacity onPress={handleClear} style={styles.clearBtn}>
            <X size={16} color={colors.navy600} />
          </TouchableOpacity>
        )}
      </View>

      {/* Autocomplete Dropdown List */}
      {isFocused && results.length > 0 && (
        <View style={styles.dropdownCard}>
          <FlatList
            data={results}
            keyExtractor={(item) => item.id}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.resultItem}
                onPress={() => handleItemPress(item)}
              >
                <View style={styles.itemIconContainer}>
                  {item.isTrailNode ? (
                    <Compass size={16} color={colors.forest700} />
                  ) : (
                    <Globe size={16} color={colors.infoBlue} />
                  )}
                </View>
                <View style={styles.itemTextContainer}>
                  <Text style={styles.itemName} numberOfLines={1}>
                    {item.name}
                  </Text>
                  {item.description ? (
                    <Text style={styles.itemDesc} numberOfLines={1}>
                      {item.description}
                    </Text>
                  ) : null}
                </View>
                <View
                  style={[
                    styles.tagBadge,
                    item.isTrailNode ? styles.tagTrail : styles.tagOsm,
                  ]}
                >
                  <Text
                    style={[
                      styles.tagText,
                      item.isTrailNode ? styles.tagTextTrail : styles.tagTextOsm,
                    ]}
                  >
                    {item.isTrailNode ? 'TRAIL' : 'PLACE'}
                  </Text>
                </View>
              </TouchableOpacity>
            )}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
          />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 10,
    left: 12,
    right: 12,
    zIndex: 40,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    height: 44,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 4,
  },
  inputBoxFocused: {
    borderColor: colors.forest700,
    shadowOpacity: 0.2,
  },
  searchIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 13,
    color: colors.textPrimary,
    paddingVertical: 0,
  },
  spinner: {
    marginLeft: 6,
  },
  clearBtn: {
    padding: 4,
    marginLeft: 4,
  },
  dropdownCard: {
    marginTop: 6,
    backgroundColor: colors.white,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    maxHeight: 220,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 6,
    overflow: 'hidden',
  },
  resultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  itemIconContainer: {
    width: 28,
    alignItems: 'center',
    marginRight: 8,
  },
  itemTextContainer: {
    flex: 1,
    marginRight: 8,
  },
  itemName: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  itemDesc: {
    fontSize: 10,
    color: colors.textMuted,
    marginTop: 2,
  },
  tagBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  tagTrail: {
    backgroundColor: colors.forest50,
  },
  tagOsm: {
    backgroundColor: colors.infoBlueLight,
  },
  tagText: {
    fontSize: 9,
    fontWeight: '800',
    fontFamily: 'monospace',
  },
  tagTextTrail: {
    color: colors.forest700,
  },
  tagTextOsm: {
    color: colors.infoBlue,
  },
  separator: {
    height: 1,
    backgroundColor: colors.navy100,
  },
});

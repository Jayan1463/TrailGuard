import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Svg, { Circle, Polyline } from 'react-native-svg';
import { ArrowRight, Heart, LocateFixed, MapPin, Mountain, RefreshCw, Search } from 'lucide-react-native';
import type { TrailSegment } from '../types/trail';
import { checkLocationPermission, getCurrentDeviceLocation, requestLocationPermission } from '../services/location/locationService';
import { bundledAlpineTrails, DiscoveredTrail, fetchNearbyDiscoveredTrails } from '../services/explore/trailDiscovery';
import { useExpeditionTheme } from '../theme/ExpeditionTheme';

const FAVORITES_KEY = '@trailguard/explore-saved-trails/v2';
const alpineTrails = bundledAlpineTrails();
type Feed = 'nearby' | 'alpine' | 'saved';
type Filter = 'All' | 'Paths' | 'Tracks';

function TrailPreview({ trail, height = 178 }: { trail: DiscoveredTrail; height?: number }) {
  const { isDark } = useExpeditionTheme();
  const points = trail.segment.coordinates;
  const lats = points.map(point => point[0]);
  const lons = points.map(point => point[1]);
  const minLat = Math.min(...lats), maxLat = Math.max(...lats);
  const minLon = Math.min(...lons), maxLon = Math.max(...lons);
  const spanLat = Math.max(maxLat - minLat, 0.00001), spanLon = Math.max(maxLon - minLon, 0.00001);
  const scaled = points.map(([lat, lon]) => `${14 + ((lon - minLon) / spanLon) * 72},${86 - ((lat - minLat) / spanLat) * 72}`).join(' ');
  const start = points[0], end = points[points.length - 1];
  const dot = ([lat, lon]: [number, number]) => ({ x: 14 + ((lon - minLon) / spanLon) * 72, y: 86 - ((lat - minLat) / spanLat) * 72 });
  const a = dot(start), b = dot(end);
  return <View style={[styles.preview, { height, width: height === 96 ? 108 : '100%', backgroundColor: isDark ? '#314638' : '#E9EDE1' }]}>
    <View style={styles.previewGrid}>{[0, 1, 2, 3, 4].map(index => <View key={index} style={[styles.gridLine, { top: `${index * 25}%` }]} />)}</View>
    <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
      <Polyline points={scaled} fill="none" stroke={isDark ? '#CBE0C2' : '#245A41'} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <Circle cx={a.x} cy={a.y} r="3.3" fill="#DA6E3C" stroke="#FFFFFF" strokeWidth="1.2" />
      <Circle cx={b.x} cy={b.y} r="3.3" fill="#173B30" stroke="#FFFFFF" strokeWidth="1.2" />
    </Svg>
    <View style={styles.previewTag}><Text style={styles.previewTagText}>MAPPED TRAIL PATH</Text></View>
  </View>;
}

export function ExploreScreen({ onOpenTrail }: { onOpenTrail: (segment: TrailSegment) => void }) {
  const { palette: p } = useExpeditionTheme();
  const [feed, setFeed] = useState<Feed>('alpine');
  const [filter, setFilter] = useState<Filter>('All');
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [nearby, setNearby] = useState<DiscoveredTrail[]>([]);
  const [saved, setSaved] = useState<DiscoveredTrail[]>([]);
  const [loading, setLoading] = useState(false);
  const [nearbyMessage, setNearbyMessage] = useState('Use your location to discover mapped trails nearby.');

  const refreshNearby = useCallback(async (askPermission: boolean) => {
    setLoading(true);
    setNearbyMessage('Finding mapped trails near you…');
    try {
      const permission = askPermission ? await requestLocationPermission() : await checkLocationPermission();
      if (!permission.granted) {
        setNearbyMessage('Allow location access to find nearby mapped trails.');
        return;
      }
      const position = await getCurrentDeviceLocation();
      if (!position.success || !position.location) throw new Error(position.error || 'Current location is unavailable.');
      const trails = await fetchNearbyDiscoveredTrails(position.location);
      setNearby(trails);
      setFeed('nearby');
      setNearbyMessage(trails.length ? `${trails.length} named paths mapped near you.` : 'No named mapped trails found here. Try the Alpine library.');
    } catch (error) {
      setNearbyMessage(error instanceof Error ? error.message : 'Nearby trails are unavailable. Try again.');
      setFeed('nearby');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(FAVORITES_KEY).then(value => {
      if (!active || !value) return;
      const data: unknown = JSON.parse(value);
      if (Array.isArray(data)) setSaved(data.filter((item): item is DiscoveredTrail => Boolean(item && typeof item === 'object' && typeof item.id === 'string' && item.segment && Array.isArray(item.segment.coordinates))));
    }).catch(() => undefined);
    checkLocationPermission().then(permission => { if (active && permission.granted) void refreshNearby(false); }).catch(() => undefined);
    return () => { active = false; };
  }, [refreshNearby]);

  const toggleSaved = useCallback((trail: DiscoveredTrail) => {
    setSaved(current => {
      const next = current.some(item => item.id === trail.id) ? current.filter(item => item.id !== trail.id) : [...current, trail];
      void AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(next)).catch(() => undefined);
      return next;
    });
  }, []);

  const source = feed === 'nearby' ? nearby : feed === 'saved' ? saved : alpineTrails;
  const filtered = useMemo(() => source.filter(trail =>
    (filter === 'All' || trail.category === filter) && trail.segment.name.toLowerCase().includes(query.trim().toLowerCase())
  ), [source, filter, query]);
  const featured = filtered[0];
  const list = filtered.slice(1);
  const distance = (trail: DiscoveredTrail) => `${(trail.segment.distanceMeters / 1000).toFixed(1)} km mapped`;
  const proximity = (trail: DiscoveredTrail) => trail.distanceFromCenterMeters === undefined ? 'Alpine network' : `${(trail.distanceFromCenterMeters / 1000).toFixed(1)} km from you`;

  return <SafeAreaView style={[styles.safe, { backgroundColor: p.background }]} edges={['top']}>
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
      <View style={styles.header}>
        <View><Text style={[styles.kicker, { color: p.accent }]}>TRAIL / DAYS</Text><Text style={[styles.subtitle, { color: p.muted }]}>Explore real mapped paths</Text></View>
        <TouchableOpacity accessibilityLabel={searchOpen ? 'Close trail search' : 'Search trails'} testID="explore-search-toggle" onPress={() => { setSearchOpen(value => !value); setQuery(''); }} style={styles.searchButton}><Search size={22} color={p.accent} /></TouchableOpacity>
      </View>
      {searchOpen && <View style={[styles.searchBox, { backgroundColor: p.surface, borderColor: p.border }]}><Search size={18} color={p.muted} /><TextInput testID="explore-search-input" autoFocus value={query} onChangeText={setQuery} placeholder="Search mapped trail names" placeholderTextColor={p.muted} style={[styles.searchInput, { color: p.text }]} autoCapitalize="none" /></View>}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {(['nearby', 'alpine', 'saved'] as Feed[]).map(item => <TouchableOpacity key={item} testID={`explore-feed-${item}`} accessibilityRole="button" accessibilityState={{ selected: feed === item }} onPress={() => { setFeed(item); setFilter('All'); if (item === 'nearby' && !nearby.length && !loading) void refreshNearby(true); }} style={[styles.chip, { backgroundColor: feed === item ? p.accent : p.surface, borderColor: feed === item ? p.accent : p.border }]}><Text style={[styles.chipText, { color: feed === item ? p.onAccent : p.muted }]}>{item === 'alpine' ? 'Alpine library' : item === 'nearby' ? 'Near me' : 'Saved'}</Text></TouchableOpacity>)}
      </ScrollView>
      <View style={styles.filterRow}>{(['All', 'Paths', 'Tracks'] as Filter[]).map(item => <TouchableOpacity key={item} testID={`explore-filter-${item.toLowerCase()}`} onPress={() => setFilter(item)} style={[styles.filter, { borderBottomColor: filter === item ? p.accent : 'transparent' }]}><Text style={{ color: filter === item ? p.accent : p.muted, fontSize: 13, fontWeight: '700' }}>{item}</Text></TouchableOpacity>)}</View>
      {feed === 'nearby' && <View style={styles.feedInfo}><MapPin color={p.accent} size={15}/><Text style={[styles.feedInfoText, { color: p.muted }]}>{nearbyMessage}</Text><TouchableOpacity testID="explore-refresh-nearby" accessibilityLabel="Refresh nearby trails" onPress={() => void refreshNearby(true)} disabled={loading}>{loading ? <ActivityIndicator size="small" color={p.accent}/> : <RefreshCw size={18} color={p.accent}/>}</TouchableOpacity></View>}
      {feed === 'alpine' && <Text style={[styles.libraryNote, { color: p.muted }]}>{alpineTrails.length} named trail segments from the bundled Chamonix network · available offline</Text>}
      {featured ? <>
        <TouchableOpacity testID="explore-featured-trail" accessibilityLabel={`Plan ${featured.segment.name}`} onPress={() => onOpenTrail(featured.segment)} activeOpacity={0.88} style={[styles.featured, { backgroundColor: p.surface, borderColor: p.border }]}>
          <TrailPreview trail={featured} height={196} />
          <View style={styles.featuredBody}><Text style={[styles.eyebrow, { color: p.warning }]}>{feed === 'nearby' ? 'CLOSEST MAPPED TRAIL' : feed === 'saved' ? 'SAVED TRAIL' : 'ALPINE LIBRARY'}</Text><Text style={[styles.featuredTitle, { color: p.text }]} numberOfLines={2}>{featured.segment.name}</Text><Text style={[styles.meta, { color: p.muted }]}>{distance(featured)}  ·  {proximity(featured)}</Text><View style={[styles.heroArrow, { backgroundColor: p.warning }]}><ArrowRight color="#FFFFFF" size={21}/></View></View>
        </TouchableOpacity>
        <View style={styles.sectionHeader}><Text style={[styles.sectionTitle, { color: p.accent }]}>{feed === 'saved' ? 'Saved paths' : feed === 'nearby' ? 'More near you' : 'Explore the network'}</Text><Text style={[styles.count, { color: p.muted }]}>{filtered.length} trails</Text></View>
        {list.map(trail => { const isSaved = saved.some(item => item.id === trail.id); return <TouchableOpacity key={trail.id} testID={`explore-trail-${trail.id}`} accessibilityLabel={`Plan ${trail.segment.name}`} onPress={() => onOpenTrail(trail.segment)} activeOpacity={0.85} style={[styles.card, { backgroundColor: p.surface, borderColor: p.border }]}><TrailPreview trail={trail} height={96}/><View style={styles.cardBody}><Text numberOfLines={2} style={[styles.cardTitle, { color: p.text }]}>{trail.segment.name}</Text><Text style={[styles.meta, { color: p.muted }]}>{distance(trail)}</Text><Text style={[styles.meta, { color: p.muted }]}>{proximity(trail)}</Text></View><TouchableOpacity testID={`favorite-${trail.id}`} accessibilityLabel={`${isSaved ? 'Remove' : 'Save'} ${trail.segment.name}`} onPress={() => toggleSaved(trail)} style={[styles.heartButton, { backgroundColor: p.raised }]}><Heart size={18} color={isSaved ? p.warning : p.accent} fill={isSaved ? p.warning : 'none'}/></TouchableOpacity></TouchableOpacity>; })}
      </> : <View style={[styles.empty, { backgroundColor: p.surface, borderColor: p.border }]}><Mountain size={30} color={p.accent}/><Text style={[styles.emptyTitle, { color: p.text }]}>{loading ? 'Finding trails…' : feed === 'saved' ? 'No saved trails yet' : 'No trails found'}</Text><Text style={[styles.emptyText, { color: p.muted }]}>{feed === 'saved' ? 'Save a mapped trail to keep it here.' : feed === 'nearby' ? nearbyMessage : 'Try another trail name or filter.'}</Text>{feed === 'nearby' && <TouchableOpacity onPress={() => void refreshNearby(true)} style={[styles.retry, { backgroundColor: p.accent }]}><LocateFixed size={16} color={p.onAccent}/><Text style={{ color: p.onAccent, fontWeight: '700' }}>Try again</Text></TouchableOpacity>}</View>}
      <Text style={[styles.dataNote, { color: p.muted }]}>Trail lines and distances come from mapped geometry. Verify conditions before travelling.</Text>
    </ScrollView>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safe: { flex: 1 }, content: { paddingHorizontal: 18, paddingBottom: 120 },
  header: { paddingTop: 12, paddingBottom: 17, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  kicker: { fontSize: 16, fontWeight: '800', letterSpacing: 4 }, subtitle: { marginTop: 5, fontSize: 12 },
  searchButton: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center' },
  searchBox: { minHeight: 48, borderRadius: 14, borderWidth: 1, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 10, marginBottom: 12 },
  searchInput: { flex: 1, fontSize: 15, paddingVertical: 10 }, chips: { gap: 8, paddingBottom: 12 },
  chip: { paddingHorizontal: 18, minHeight: 38, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' }, chipText: { fontSize: 12, fontWeight: '700' },
  filterRow: { flexDirection: 'row', gap: 20, marginBottom: 14 }, filter: { paddingVertical: 8, borderBottomWidth: 2 },
  feedInfo: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 13 }, feedInfoText: { flex: 1, fontSize: 12, lineHeight: 17 },
  libraryNote: { fontSize: 12, lineHeight: 18, marginBottom: 14 },
  featured: { borderRadius: 20, overflow: 'hidden', borderWidth: 1 }, featuredBody: { padding: 17, paddingRight: 68, minHeight: 130 }, eyebrow: { fontSize: 10, fontWeight: '900', letterSpacing: 1.1 },
  featuredTitle: { marginTop: 5, fontFamily: 'Georgia', fontSize: 25, fontWeight: '700' }, meta: { fontSize: 11, lineHeight: 17, marginTop: 5 },
  heroArrow: { position: 'absolute', right: 16, bottom: 16, width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  preview: { overflow: 'hidden' }, previewGrid: { ...StyleSheet.absoluteFill }, gridLine: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: 'rgba(35,79,54,0.09)' },
  previewTag: { position: 'absolute', top: 11, left: 11, backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 5 }, previewTagText: { color: '#245A41', fontSize: 9, fontWeight: '800', letterSpacing: 0.7 },
  sectionHeader: { marginTop: 22, marginBottom: 11, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, sectionTitle: { fontFamily: 'Georgia', fontSize: 21, fontWeight: '700' }, count: { fontSize: 12 },
  card: { minHeight: 108, borderRadius: 15, overflow: 'hidden', borderWidth: 1, flexDirection: 'row', marginBottom: 10 }, cardBody: { flex: 1, padding: 12, paddingRight: 36 }, cardTitle: { fontFamily: 'Georgia', fontSize: 15, fontWeight: '700' }, heartButton: { position: 'absolute', top: 9, right: 9, width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  empty: { borderWidth: 1, padding: 28, alignItems: 'center', gap: 8, borderRadius: 17 }, emptyTitle: { fontFamily: 'Georgia', fontSize: 19, fontWeight: '700' }, emptyText: { textAlign: 'center', fontSize: 13, lineHeight: 18 }, retry: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, marginTop: 7 },
  dataNote: { marginTop: 15, fontSize: 11, lineHeight: 16, textAlign: 'center' },
});

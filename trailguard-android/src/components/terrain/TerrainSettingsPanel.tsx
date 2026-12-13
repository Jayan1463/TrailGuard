import type { ExpeditionPalette } from '../../theme/expedition';
import { useExpeditionTheme } from '../../theme/ExpeditionTheme';
import React, {useState} from 'react';
import {View,Text,TouchableOpacity,StyleSheet,Alert,Linking} from 'react-native';
import Slider from '@react-native-community/slider';
import * as DocumentPicker from 'expo-document-picker';
import {File} from 'expo-file-system';
import {TerrainSettings,saveTerrainSettings,validateTerrainSettings} from '../../services/storage/terrainSettings';
import {TerrainRoutingWeights} from '../../services/routing/terrainRoutingEngine';
import {ImportedWorkspace,saveImportedWorkspace} from '../../services/import/importStorage';
import {importTrailText,importGeoTiff,validateDem,validateTerrainCostSurfacePackage,MAX_IMPORT_BYTES} from '../../services/import/dataImport';
import {DemService,demService} from '../../services/dem/demService';
import {TrailNetworkDataset} from '../../types/trail';
import {LatLngPoint} from '../../types/trail';
import {fetchOverpassTrails} from '../../services/import/overpassTrails';
import {importWorldCoverGeoTiff} from '../../services/import/worldCover';
import {findCopernicusDemItems} from '../../services/import/copernicusStac';
const objectives:TerrainSettings['profile'][]=['auto','shortest','fastest','minimumAscent','minimumSteepness','balanced','easiest','vehicle','custom'];
const labels:Record<string,string>={auto:'Compare profiles',shortest:'Shortest',fastest:'Fastest',minimumAscent:'Minimum ascent',minimumSteepness:'Minimum steepness',balanced:'Balanced',easiest:'Easiest',vehicle:'Vehicle',custom:'Custom weights',distanceWeight:'Distance',slopeAscentWeight:'Ascent',slopeDescentWeight:'Descent',surfaceRoughnessWeight:'Roughness',vehicleTrackGradeWeight:'Track grade'};
interface Props {saveActionRef?:React.Ref<{save:()=>Promise<void>}>;settings:TerrainSettings;workspace:ImportedWorkspace;trailSearchPoint?:LatLngPoint|null;onSettings:(s:TerrainSettings)=>void;onImport:(w:ImportedWorkspace,d:DemService,network?:TrailNetworkDataset)=>void}
export function TerrainSettingsPanel({saveActionRef,settings,workspace,trailSearchPoint,onSettings,onImport}:Props){
 const { palette: designPalette } = useExpeditionTheme();
 const s = React.useMemo(() => createStyles(designPalette), [designPalette]);

 const [draft,setDraft]=useState(settings);const [busy,setBusy]=useState(false);const [message,setMessage]=useState('');
 const apply=async()=>{try{const value=validateTerrainSettings(draft);await saveTerrainSettings(value);onSettings(value);setMessage('Settings saved. Replan to apply them.');}catch(e){Alert.alert('Settings not saved',String(e));}};
 React.useImperativeHandle(saveActionRef,()=>({save:apply}));
 const pick=async()=>{setBusy(true);try{
  const result=await DocumentPicker.getDocumentAsync({copyToCacheDirectory:true,multiple:false,type:'*/*'});if(result.canceled)return;
  const asset=result.assets[0];const f=new File(asset.uri);if((asset.size??f.size)>MAX_IMPORT_BYTES)throw new Error('File exceeds 32 MB. Crop it before import.');
  let next={...workspace};const lower=asset.name.toLowerCase();
  if(/\.tiff?$/.test(lower))next={...next,dem:await importGeoTiff(await f.arrayBuffer(),asset.name),overlays:[],overlaySource:undefined};
  else {const text=await f.text();if(lower.endsWith('.gpx'))next={...next,trailText:text,trailFormat:'gpx',trailName:asset.name};
   else {const json=JSON.parse(text);if(json.dem&&json.overlays){const pack=validateTerrainCostSurfacePackage(json);next={...next,dem:pack.dem,overlays:pack.overlays,overlaySource:`User terrain package: ${asset.name}`};}else if(json.elevations){next={...next,dem:validateDem(json),overlays:[],overlaySource:undefined};}else next={...next,trailText:text,trailFormat:'geojson',trailName:asset.name};}}
  const dem=next.dem?new DemService(next.dem):demService;
  const dataset=next.trailText&&next.trailFormat?importTrailText(next.trailText,next.trailFormat,dem,next.trailName):undefined;
  await saveImportedWorkspace(next);onImport(next,dem,dataset);setMessage(`Imported ${asset.name}. User data is not independently verified.`);
 }catch(e){Alert.alert('Import rejected',String(e));}finally{setBusy(false);}};
 const importNearbyTrails=async()=>{if(!trailSearchPoint)return;setBusy(true);try{
  const trailText=await fetchOverpassTrails(trailSearchPoint);
  if(trailText.length>MAX_IMPORT_BYTES)throw new Error('Trail response exceeds 32 MB. Choose a smaller area.');
  const trailName=`OpenStreetMap trails near ${trailSearchPoint.latitude.toFixed(4)}, ${trailSearchPoint.longitude.toFixed(4)}`;
  const next={...workspace,trailText,trailFormat:'geojson' as const,trailName};
  const dem=next.dem?new DemService(next.dem):demService;
  const dataset=importTrailText(trailText,'geojson',dem,trailName);
  await saveImportedWorkspace(next);onImport(next,dem,dataset);
  setMessage(`Imported ${dataset.segments.length} mapped trail segments. OSM access tags and current conditions require local verification.`);
 }catch(e){Alert.alert('Trail download failed',String(e));}finally{setBusy(false);}};
 const importWorldCover=async()=>{setBusy(true);try{
  const result=await DocumentPicker.getDocumentAsync({copyToCacheDirectory:true,multiple:false,type:'*/*'});if(result.canceled)return;
  const asset=result.assets[0];if(!/\.tiff?$/i.test(asset.name))throw new Error('Select a cropped WorldCover EPSG:4326 GeoTIFF.');
  const file=new File(asset.uri);if((asset.size??file.size)>MAX_IMPORT_BYTES)throw new Error('WorldCover file exceeds 32 MB. Crop it first.');
  const dem=workspace.dem??demService.getDataset();
  const overlays=await importWorldCoverGeoTiff(await file.arrayBuffer(),dem,workspace.overlays);
  const next={...workspace,dem,overlays,overlaySource:`ESA WorldCover 2021 (user supplied: ${asset.name})`};
  validateTerrainCostSurfacePackage({version:1,dem,overlays});
  const activeDem=new DemService(dem);
  const dataset=next.trailText&&next.trailFormat?importTrailText(next.trailText,next.trailFormat,activeDem,next.trailName):undefined;
  await saveImportedWorkspace(next);onImport(next,activeDem,dataset);
  setMessage(`Added ${overlays.length} terrain cells from WorldCover. Replan to apply planning costs.`);
 }catch(e){Alert.alert('WorldCover import failed',String(e));}finally{setBusy(false);}};
 const findDemTiles=async()=>{if(!trailSearchPoint)return;setBusy(true);try{
  const items=await findCopernicusDemItems(trailSearchPoint);
  Alert.alert('Copernicus DEM GLO-30',items.length
    ? `${items.length} catalog item(s) found near the selected point:\n${items.slice(0,4).map(item=>item.id).join('\n')}\n\nDownload and crop the COG with authorized Copernicus Data Space access, then import the GeoTIFF here.`
    : 'No Copernicus DEM catalog items found for this area.');
 }catch(e){Alert.alert('DEM catalog search failed',String(e));}finally{setBusy(false);}};
 const openOfficialSource=async(url:string)=>{try{await Linking.openURL(url);}catch{Alert.alert('Cannot open source','Open the official source in a browser when connected.');}};
 return <View style={s.card}><Text style={s.title}>Routing surface</Text><Text style={s.text}>Follow mapped trails, or plan a terrain corridor using elevation data.</Text>
 <View style={s.choices}><TouchableOpacity testID="routing-mode-trail" accessibilityRole="button" accessibilityState={{selected:draft.routingMode==='trail'}} onPress={()=>setDraft({...draft,routingMode:'trail'})} style={[s.choice,draft.routingMode==='trail'&&s.active]}><Text style={{color:draft.routingMode==='trail'?designPalette.onAccent:designPalette.text}}>Mapped trail graph</Text></TouchableOpacity><TouchableOpacity testID="routing-mode-offtrail" accessibilityRole="button" accessibilityState={{selected:draft.routingMode==='offTrail'}} onPress={()=>setDraft({...draft,routingMode:'offTrail'})} style={[s.choice,draft.routingMode==='offTrail'&&s.active]}><Text style={{color:draft.routingMode==='offTrail'?designPalette.onAccent:designPalette.text}}>Off-trail terrain</Text></TouchableOpacity></View>
 {draft.routingMode==='offTrail'&&<View><Text style={s.text}>Hard maximum slope: {draft.maximumOffTrailSlopePercent.toFixed(0)}%</Text><Slider testID="maximum-offtrail-slope" accessibilityLabel="Maximum off-trail slope" minimumValue={5} maximumValue={80} step={1} value={draft.maximumOffTrailSlopePercent} onValueChange={maximumOffTrailSlopePercent=>setDraft(prev=>({...prev,maximumOffTrailSlopePercent}))}/><Text style={s.warning}>NoData cells and terrain above this grade are blocked. This generates an unverified corridor, not a certified trail.</Text></View>}
 <Text style={s.title}>Terrain preferences</Text><Text style={s.text}>Choose your priority. Minimum steepness favours gentler terrain.</Text>
 <View style={s.choices}>{objectives.map(profile=><TouchableOpacity testID={`objective-${profile}`} key={profile} accessibilityRole="button" accessibilityState={{selected:draft.profile===profile}} onPress={()=>setDraft({...draft,profile})} style={[s.choice,draft.profile===profile&&s.active]}><Text style={{color:draft.profile===profile?designPalette.onAccent:designPalette.text}}>{labels[profile]}</Text></TouchableOpacity>)}</View>
 {draft.profile==='custom'&&(Object.keys(draft.weights) as (keyof TerrainRoutingWeights)[]).map(key=><View key={key}><Text style={s.text}>{labels[key]}: {draft.weights[key].toFixed(1)}</Text><Slider testID={`weight-${key}`} accessibilityLabel={`${labels[key]} weight`} minimumValue={0} maximumValue={10} step={0.1} value={draft.weights[key]} onValueChange={value=>setDraft(prev=>({...prev,weights:{...prev.weights,[key]:value}}))}/></View>)}
 {!saveActionRef && <TouchableOpacity testID="save-terrain-settings" accessibilityRole="button" style={s.button} onPress={apply}><Text style={s.white}>Save terrain settings</Text></TouchableOpacity>}
 <Text style={s.title}>Your terrain data</Text><Text style={s.text}>Import a north-up WGS84 DEM JSON/GeoTIFF, or a terrain package containing DEM plus blocked, land-cover, hazard and confidence cells. GPX/GeoJSON is optional and used only by trail mode.</Text>
 <Text style={s.text}>{workspace.trailName??'Bundled trail network'} · {workspace.dem?.dataset??'Bundled DEM'} · {workspace.overlays?.length??0} terrain constraints</Text>
 {!!workspace.overlaySource&&<Text style={s.text}>Overlay source: {workspace.overlaySource}</Text>}
 <TouchableOpacity testID="download-osm-trails" accessibilityRole="button" disabled={busy||!trailSearchPoint} style={[s.button,(busy||!trailSearchPoint)&&{opacity:0.5}]} onPress={importNearbyTrails}><Text style={s.white}>{busy?'Working…':'Download nearby OSM trails (2 km)'}</Text></TouchableOpacity>
 <TouchableOpacity testID="find-copernicus-dem" accessibilityRole="button" disabled={busy||!trailSearchPoint} style={[s.button,(busy||!trailSearchPoint)&&{opacity:0.5}]} onPress={findDemTiles}><Text style={s.white}>{busy?'Working…':'Find Copernicus DEM tiles nearby'}</Text></TouchableOpacity>
 {!trailSearchPoint&&<Text style={s.text}>Set a map pin or allow GPS to choose the trail search area.</Text>}
 <Text style={s.warning}>OpenStreetMap trails are community mapped and may be incomplete, closed, or restricted. Download is for planning only; check official access and current conditions.</Text>
 <TouchableOpacity testID="import-terrain-data" accessibilityRole="button" disabled={busy} style={s.button} onPress={pick}><Text style={s.white}>{busy?'Importing…':'Import from device'}</Text></TouchableOpacity>
 <TouchableOpacity testID="import-worldcover" accessibilityRole="button" disabled={busy} style={s.button} onPress={importWorldCover}><Text style={s.white}>{busy?'Importing…':'Add cropped ESA WorldCover GeoTIFF'}</Text></TouchableOpacity>
 <Text style={s.warning}>WorldCover classes become planning costs; water cells are blocked. This 2021 land-cover map cannot verify current conditions or legal access.</Text>
 <Text style={s.title}>Official conditions and forest sources</Text><Text style={s.text}>These public sites open outside TrailGuard. Their content is not automatically applied to routes.</Text>
 <View style={s.choices}>
  <TouchableOpacity accessibilityRole="link" style={s.choice} onPress={()=>openOfficialSource('https://mausam.imd.gov.in/')}><Text style={s.text}>IMD weather</Text></TouchableOpacity>
  <TouchableOpacity accessibilityRole="link" style={s.choice} onPress={()=>openOfficialSource('https://firms.modaps.eosdis.nasa.gov/map/')}><Text style={s.text}>NASA FIRMS fire map</Text></TouchableOpacity>
  <TouchableOpacity accessibilityRole="link" style={s.choice} onPress={()=>openOfficialSource('https://fsi.nic.in/')}><Text style={s.text}>Forest Survey of India</Text></TouchableOpacity>
  <TouchableOpacity accessibilityRole="link" style={s.choice} onPress={()=>openOfficialSource('https://bhuvan.nrsc.gov.in/')}><Text style={s.text}>Bhuvan maps</Text></TouchableOpacity>
 </View>
 <TouchableOpacity accessibilityRole="button" style={s.choice} disabled={busy} onPress={async()=>{try{await saveImportedWorkspace({});onImport({},demService);setMessage('Bundled data restored.');}catch(e){Alert.alert('Reset failed',String(e));}}}><Text style={s.text}>Restore bundled data</Text></TouchableOpacity>
 {!!message&&<Text accessibilityLiveRegion="polite" style={s.text}>{message}</Text>}</View>;
}
const createStyles=(designPalette: ExpeditionPalette) => StyleSheet.create({card:{padding:16,gap:12,backgroundColor:designPalette.raised,borderRadius:16},title:{fontSize:17,fontWeight:'700',color:designPalette.text},text:{fontSize:13,lineHeight:20,color:designPalette.muted},warning:{fontSize:12,lineHeight:18,color:designPalette.text,backgroundColor:designPalette.raised,padding:10,borderRadius:8},choices:{flexDirection:'row',flexWrap:'wrap',gap:8},choice:{minHeight:44,padding:12,borderRadius:10,backgroundColor:designPalette.raised,justifyContent:'center'},active:{backgroundColor:designPalette.accent},button:{minHeight:48,padding:12,borderRadius:10,backgroundColor:designPalette.accent,justifyContent:'center'},white:{color:designPalette.onAccent,fontWeight:'700',textAlign:'center'}});

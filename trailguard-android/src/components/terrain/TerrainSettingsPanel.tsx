import React, {useState} from 'react';
import {View,Text,TouchableOpacity,StyleSheet,Alert} from 'react-native';
import Slider from '@react-native-community/slider';
import * as DocumentPicker from 'expo-document-picker';
import {File} from 'expo-file-system';
import {TerrainSettings,saveTerrainSettings,validateTerrainSettings} from '../../services/storage/terrainSettings';
import {TerrainRoutingWeights} from '../../services/routing/terrainRoutingEngine';
import {ImportedWorkspace,saveImportedWorkspace} from '../../services/import/importStorage';
import {importTrailText,importGeoTiff,validateDem,MAX_IMPORT_BYTES} from '../../services/import/dataImport';
import {DemService,demService} from '../../services/dem/demService';
import {TrailNetworkDataset} from '../../types/trail';
const objectives:TerrainSettings['profile'][]=['auto','shortest','fastest','minimumAscent','minimumSteepness','balanced','easiest','vehicle','custom'];
const labels:Record<string,string>={auto:'Compare profiles',shortest:'Shortest',fastest:'Fastest',minimumAscent:'Minimum ascent',minimumSteepness:'Minimum steepness',balanced:'Balanced',easiest:'Easiest',vehicle:'Vehicle',custom:'Custom weights',distanceWeight:'Distance',slopeAscentWeight:'Ascent',slopeDescentWeight:'Descent',surfaceRoughnessWeight:'Roughness',vehicleTrackGradeWeight:'Track grade'};
interface Props {settings:TerrainSettings;workspace:ImportedWorkspace;onSettings:(s:TerrainSettings)=>void;onImport:(w:ImportedWorkspace,d:DemService,network?:TrailNetworkDataset)=>void}
export function TerrainSettingsPanel({settings,workspace,onSettings,onImport}:Props){
 const [draft,setDraft]=useState(settings);const [busy,setBusy]=useState(false);const [message,setMessage]=useState('');
 const apply=async()=>{try{const value=validateTerrainSettings(draft);await saveTerrainSettings(value);onSettings(value);setMessage('Settings saved. Replan to apply them.');}catch(e){Alert.alert('Settings not saved',String(e));}};
 const pick=async()=>{setBusy(true);try{
  const result=await DocumentPicker.getDocumentAsync({copyToCacheDirectory:true,multiple:false,type:'*/*'});if(result.canceled)return;
  const asset=result.assets[0];const f=new File(asset.uri);if((asset.size??f.size)>MAX_IMPORT_BYTES)throw new Error('File exceeds 32 MB. Crop it before import.');
  let next={...workspace};const lower=asset.name.toLowerCase();
  if(/\.tiff?$/.test(lower))next.dem=await importGeoTiff(await f.arrayBuffer(),asset.name);
  else {const text=await f.text();if(lower.endsWith('.gpx'))next={...next,trailText:text,trailFormat:'gpx',trailName:asset.name};
   else {const json=JSON.parse(text);if(json.elevations)next.dem=validateDem(json);else next={...next,trailText:text,trailFormat:'geojson',trailName:asset.name};}}
  const dem=next.dem?new DemService(next.dem):demService;
  const dataset=next.trailText&&next.trailFormat?importTrailText(next.trailText,next.trailFormat,dem,next.trailName):undefined;
  await saveImportedWorkspace(next);onImport(next,dem,dataset);setMessage(`Imported ${asset.name}. User data is not independently verified.`);
 }catch(e){Alert.alert('Import rejected',String(e));}finally{setBusy(false);}};
 return <View style={s.card}><Text style={s.title}>Terrain preferences</Text><Text style={s.text}>Choose the objective to optimize. Minimum steepness minimizes the worst grade, not the average.</Text>
 <View style={s.choices}>{objectives.map(profile=><TouchableOpacity testID={`objective-${profile}`} key={profile} accessibilityRole="button" accessibilityState={{selected:draft.profile===profile}} onPress={()=>setDraft({...draft,profile})} style={[s.choice,draft.profile===profile&&s.active]}><Text style={{color:draft.profile===profile?'white':'#123a2c'}}>{labels[profile]}</Text></TouchableOpacity>)}</View>
 {draft.profile==='custom'&&(Object.keys(draft.weights) as (keyof TerrainRoutingWeights)[]).map(key=><View key={key}><Text style={s.text}>{labels[key]}: {draft.weights[key].toFixed(1)}</Text><Slider testID={`weight-${key}`} accessibilityLabel={`${labels[key]} weight`} minimumValue={0} maximumValue={10} step={0.1} value={draft.weights[key]} onValueChange={value=>setDraft(prev=>({...prev,weights:{...prev.weights,[key]:value}}))}/></View>)}
 <TouchableOpacity testID="save-terrain-settings" accessibilityRole="button" style={s.button} onPress={apply}><Text style={s.white}>Save terrain settings</Text></TouchableOpacity>
 <Text style={s.title}>Your trail data</Text><Text style={s.text}>Import GPX, GeoJSON, DEM JSON or north-up WGS84 GeoTIFF. Unsupported CRSs are rejected. Import a covering DEM before routes outside the bundled study area.</Text>
 <Text style={s.text}>{workspace.trailName??'Bundled trail network'} · {workspace.dem?.dataset??'Bundled DEM'}</Text>
 <TouchableOpacity testID="import-terrain-data" accessibilityRole="button" disabled={busy} style={s.button} onPress={pick}><Text style={s.white}>{busy?'Importing…':'Import from device'}</Text></TouchableOpacity>
 <TouchableOpacity accessibilityRole="button" style={s.choice} disabled={busy} onPress={async()=>{try{await saveImportedWorkspace({});onImport({},demService);setMessage('Bundled data restored.');}catch(e){Alert.alert('Reset failed',String(e));}}}><Text>Restore bundled data</Text></TouchableOpacity>
 {!!message&&<Text accessibilityLiveRegion="polite" style={s.text}>{message}</Text>}</View>;
}
const s=StyleSheet.create({card:{padding:16,gap:12,backgroundColor:'#f0f7f3',borderRadius:16},title:{fontSize:17,fontWeight:'700',color:'#123a2c'},text:{fontSize:13,lineHeight:20,color:'#345348'},choices:{flexDirection:'row',flexWrap:'wrap',gap:8},choice:{minHeight:44,padding:12,borderRadius:10,backgroundColor:'#e0ece4',justifyContent:'center'},active:{backgroundColor:'#047857'},button:{minHeight:48,padding:12,borderRadius:10,backgroundColor:'#047857',justifyContent:'center'},white:{color:'white',fontWeight:'700',textAlign:'center'}});

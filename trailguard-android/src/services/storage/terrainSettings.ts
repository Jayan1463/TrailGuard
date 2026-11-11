import AsyncStorage from '@react-native-async-storage/async-storage';
import { RouteProfileType } from '../../types/trail';
import { DEFAULT_WEIGHT_PROFILES, TerrainRoutingWeights } from '../routing/terrainRoutingEngine';
export interface TerrainSettings { version:1; profile:RouteProfileType | 'auto'; weights:TerrainRoutingWeights }
export const DEFAULT_TERRAIN_SETTINGS:TerrainSettings={version:1,profile:'auto',weights:{...DEFAULT_WEIGHT_PROFILES.custom}};
export function validateTerrainSettings(raw:unknown):TerrainSettings {
  const s=raw as TerrainSettings;
  if(!s||s.version!==1||!(s.profile==='auto'||Object.hasOwn(DEFAULT_WEIGHT_PROFILES,s.profile)))throw new Error('Invalid terrain settings version or objective.');
  const keys=Object.keys(DEFAULT_WEIGHT_PROFILES.custom) as (keyof TerrainRoutingWeights)[];
  if(!s.weights || keys.some(k=>!Number.isFinite(s.weights[k])||s.weights[k]<0||s.weights[k]>10)||keys.every(k=>s.weights[k]===0))throw new Error('Weights must be between 0 and 10, with at least one above zero.');
  return {version:1,profile:s.profile,weights:Object.fromEntries(keys.map(k=>[k,s.weights[k]])) as unknown as TerrainRoutingWeights};
}
const KEY='@trailguard/terrain-settings/v1';
export async function loadTerrainSettings():Promise<TerrainSettings>{const raw=await AsyncStorage.getItem(KEY);return raw?validateTerrainSettings(JSON.parse(raw)):DEFAULT_TERRAIN_SETTINGS;}
let writes:Promise<unknown>=Promise.resolve();
export function saveTerrainSettings(value:TerrainSettings):Promise<void>{const checked=validateTerrainSettings(value);const next=writes.catch(()=>undefined).then(()=>AsyncStorage.setItem(KEY,JSON.stringify(checked)));writes=next;return next;}

import { describe,it,expect,vi } from 'vitest';
import { DemService } from '../services/dem/demService';
import { TerrainRoutingEngine,DEFAULT_WEIGHT_PROFILES } from '../services/routing/terrainRoutingEngine';
import { OffTrailRoutingEngine,buildOffTrailInstructions } from '../services/routing/offTrailRoutingEngine';
import { fetchRemoteDemCorridor } from '../services/dem/remoteDemService';
import { SpatialIndex } from '../services/gis/SpatialIndex';
import { importTrailText,validateDem,validateCRS,importGeoTiff,validateTerrainCostSurfacePackage } from '../services/import/dataImport';
import { TrailNetworkDataset,TrailSegment,RouteProfileType,RealRouteResult } from '../types/trail';
import { initializeNavigationSession,processLocationUpdate } from '../services/navigation/navigationEngine';
import { validateProvider,PUBLIC_MAP_PROVIDERS } from '../services/maps/providers';
import { writeArrayBuffer } from 'geotiff';
vi.mock('@react-native-async-storage/async-storage',()=>({default:{getItem:vi.fn(),setItem:vi.fn(async()=>undefined)}}));
import {validateTerrainSettings,DEFAULT_TERRAIN_SETTINGS,saveTerrainSettings} from '../services/storage/terrainSettings';
const grid={dataset:'Fixture',source:'Test',crs:'EPSG:4326',bounds:{minLat:0,maxLat:0.02,minLon:0,maxLon:0.02},dimensions:{rows:3,cols:3},resolutionMeters:30,verticalAccuracyMeters:0,nodataValue:-9999,elevations:[[0,0,0],[0,700,0],[0,0,0]]};
const flat=new DemService({...grid,elevations:[[10,10,10],[10,10,10],[10,10,10]]});
const edge=(id:string,a:string,b:string,coordinates:[number,number][],overrides:Partial<TrailSegment>={}):TrailSegment=>({id,name:id,startNodeId:a,endNodeId:b,coordinates,distanceMeters:1000,status:'open',difficulty:'easy',bidirectional:true,highway:'track',surface:'gravel',access:{trekking:true,jeep:true,motorcycle:true,mountainBike:true},...overrides});
const simple:TrailNetworkDataset={areaName:'Fixture',region:'Test',nodes:[{id:'a',name:'A',type:'junction',lat:0.01,lng:0},{id:'b',name:'B',type:'junction',lat:0.01,lng:0.02}],segments:[edge('ab','a','b',[[0.01,0],[0.01,0.02]])]};
const a={latitude:0.01,longitude:0.004},b={latitude:0.01,longitude:0.016};
describe('Segment snapping and objective correctness',()=>{
 it('routes interior points without a node detour and preserves partial edge cost',()=>{
  const engine=new TerrainRoutingEngine(simple,flat);const result=engine.calculateMultiChoiceRoutes({sourcePoint:a,destinationPoint:b,profile:'shortest'});
  expect(result.success).toBe(true);expect(result.availableRoutes[0].totalDistanceMeters).toBeCloseTo(600,3);
  expect(result.availableRoutes[0].routeCoordinates[0][1]).toBeCloseTo(a.longitude,6);expect(result.availableRoutes[0].routeCoordinates.at(-1)![1]).toBeCloseTo(b.longitude,6);
  expect(engine.calculateMultiChoiceRoutes({sourcePoint:b,destinationPoint:a,profile:'shortest'}).success).toBe(true);
 });
 it('preserves one-way edges and destination-only sinks',()=>{
  const engine=new TerrainRoutingEngine({...simple,segments:[{...simple.segments[0],bidirectional:false}]},flat);
  expect(engine.calculateMultiChoiceRoutes({sourcePoint:a,destinationPoint:{latitude:0.01,longitude:0.02},profile:'shortest'}).success).toBe(true);
  expect(engine.calculateMultiChoiceRoutes({sourcePoint:b,destinationPoint:a,profile:'shortest'}).success).toBe(false);
 });
 it('snaps to the nearest compatible segment and respects radius',()=>{
  const dataset={...simple,nodes:[...simple.nodes,{id:'c',name:'C',type:'junction' as const,lat:0.011,lng:0},{id:'d',name:'D',type:'junction' as const,lat:0.011,lng:0.02}],segments:[{...simple.segments[0],highway:'footway'},edge('cd','c','d',[[0.011,0],[0.011,0.02]])]};
  const engine=new TerrainRoutingEngine(dataset,flat);expect(engine.snapPointToNetwork(a,500,'jeep')?.segment.id).toBe('cd');expect(engine.snapPointToNetwork(a,50,'jeep')).toBeNull();
 });
 it('distinguishes objectives and matches Dijkstra, including zero ascent',()=>{
  const dataset={...simple,nodes:[...simple.nodes,{id:'c',name:'C',type:'junction' as const,lat:0.02,lng:0},{id:'d',name:'D',type:'junction' as const,lat:0.02,lng:0.02}],segments:[{...simple.segments[0],coordinates:[[0.01,0],[0.01,0.01],[0.01,0.02]] as [number,number][],surface:'scree'},edge('ac','a','c',[[0.01,0],[0.02,0]],{distanceMeters:600,surface:'asphalt'}),edge('cd','c','d',[[0.02,0],[0.02,0.02]],{distanceMeters:1000,surface:'asphalt'}),edge('db','d','b',[[0.02,0.02],[0.01,0.02]],{distanceMeters:600,surface:'asphalt'})]};
  const engine=new TerrainRoutingEngine(dataset,new DemService(grid));const points={sourcePoint:{latitude:0.01,longitude:0},destinationPoint:{latitude:0.01,longitude:0.02},mode:'trekking' as const};
  expect(engine.calculateMultiChoiceRoutes({...points,profile:'shortest'}).availableRoutes[0].segmentIds).toEqual(['ab']);
  for(const profile of Object.keys(DEFAULT_WEIGHT_PROFILES) as RouteProfileType[]){const c=engine.compareProfileAlgorithms({...points,profileType:profile})!;expect(Number.isFinite(c.astarCost)).toBe(true);expect(c.astarCost).toBeCloseTo(c.dijkstraCost,5);}
  for(const profile of ['minimumAscent','minimumSteepness','fastest'] as RouteProfileType[]){const choice=engine.calculateMultiChoiceRoutes({...points,profile}).availableRoutes[0];expect(choice.segmentIds).toEqual(['ac','cd','db']);if(profile!=='fastest')expect(choice.totalOptimizationCost).toBe(0);}
 });
 it('rejects invalid weights and persists valid preferences',async()=>{
  expect(()=>validateTerrainSettings({...DEFAULT_TERRAIN_SETTINGS,weights:{...DEFAULT_WEIGHT_PROFILES.custom,distanceWeight:-1}})).toThrow();
  expect(()=>validateTerrainSettings({...DEFAULT_TERRAIN_SETTINGS,weights:Object.fromEntries(Object.keys(DEFAULT_WEIGHT_PROFILES.custom).map(k=>[k,0]))})).toThrow();
  await expect(saveTerrainSettings({...DEFAULT_TERRAIN_SETTINGS,profile:'fastest'})).resolves.toBeUndefined();
  expect(validateTerrainSettings({version:1,profile:'auto',weights:DEFAULT_WEIGHT_PROFILES.custom})).toMatchObject({version:3,routingMode:'offTrail',maximumOffTrailSlopePercent:35});
 });
});
describe('Routeless terrain cost surface',()=>{
 const elevations=Array.from({length:7},(_,row)=>Array.from({length:7},(_,col)=>col===3&&row!==1?500:100));
 const dataset={dataset:'Any-region DEM',source:'Fixture',crs:'EPSG:4326',bounds:{minLat:10,maxLat:10.006,minLon:76,maxLon:76.006},dimensions:{rows:7,cols:7},resolutionMeters:110,verticalAccuracyMeters:2,nodataValue:-9999,elevations};
 const dem=new DemService(dataset);const source=dem.gridCellToCoordinate(3,0),destination=dem.gridCellToCoordinate(3,6);
 const request={sourcePoint:source,destinationPoint:destination,sourceName:'A',destinationName:'B',mode:'trekking' as const,profile:'balanced' as const,maximumSlopePercent:30};
 it('finds a least-cost corridor without any registered trail graph',()=>{
  const result=new OffTrailRoutingEngine(dem).calculateRoute(request);
  expect(result.success).toBe(true);expect(result.availableRoutes[0].surfaceBreakdown.roughPercent).toBe(100);
  expect(result.availableRoutes[0].routeCoordinates.some(([lat])=>lat>10.004)).toBe(true);
  expect(result.availableRoutes[0].warnings.join(' ')).toContain('not a verified trail');
 });
 it('blocks NoData, hazard exclusions and excessive grade instead of inventing a crossing',()=>{
  expect(new OffTrailRoutingEngine(dem,[{row:1,col:3,blocked:true}]).calculateRoute(request).success).toBe(false);
  const noData=new DemService({...dataset,elevations:elevations.map((row,r)=>row.map((v,c)=>c===3?-9999:v))});
  expect(new OffTrailRoutingEngine(noData).calculateRoute(request).success).toBe(false);
  expect(new OffTrailRoutingEngine(dem).calculateRoute({...request,maximumSlopePercent:4}).status).toBe('validation_error');
 });
 it('validates portable terrain constraints for arbitrary DEM regions',()=>{
  const pack=validateTerrainCostSurfacePackage({version:1,dem:dataset,overlays:[{row:1,col:3,blocked:true,landCoverMultiplier:3,hazardPenalty:50,confidence:0.8}]});
  expect(pack.overlays).toHaveLength(1);
  expect(()=>validateTerrainCostSurfacePackage({version:1,dem:dataset,overlays:[{row:99,col:0}]})).toThrow();
  expect(()=>validateTerrainCostSurfacePackage({version:1,dem:dataset,overlays:[{row:1,col:1,confidence:2}]})).toThrow();
 });
 it('generates actionable compass and turn instructions from the computed terrain polyline',()=>{
  const steps=buildOffTrailInstructions([[0,0],[0,0.001],[0.001,0.001]],120,'Camp');
  expect(steps[0].instruction).toMatch(/^Head east .* for \d+ m$/);expect(steps[0].location).toEqual({latitude:0,longitude:0.001});
  expect(steps[1].instruction).toMatch(/left.*north/i);expect(steps.at(-1)?.instruction).toBe('Arrive at Camp');
 });
});
describe('Automatic regional elevation surface',()=>{
 it('downloads batched elevations and builds a WGS84 grid for arbitrary nearby points',async()=>{
  vi.useFakeTimers();
  const request=vi.fn(async (_url:string,options:{body:string})=>{const body=JSON.parse(options.body);const count=String(body.locations).split('|').length;return{ok:true,status:200,json:async()=>({status:'OK',results:Array.from({length:count},(_,i)=>({elevation:100+i%5}))})};});
  vi.stubGlobal('fetch',request);const pending=fetchRemoteDemCorridor({latitude:11.0173,longitude:77.0198},{latitude:11.018,longitude:77.0205});
  await vi.runAllTimersAsync();const dem=await pending;vi.useRealTimers();vi.unstubAllGlobals();
  expect(dem.crs).toBe('EPSG:4326');expect(dem.dimensions.rows*dem.dimensions.cols).toBeGreaterThan(100);expect(request).toHaveBeenCalledTimes(Math.ceil(dem.dimensions.rows*dem.dimensions.cols/100));
 });
 it('requires an imported regional DEM for expeditions over 50 km',async()=>{await expect(fetchRemoteDemCorridor({latitude:0,longitude:0},{latitude:1,longitude:1})).rejects.toThrow('50 km');});
});
it('queries a regional spatial index without scanning 40,000 entries',()=>{
 const index=new SpatialIndex(Array.from({length:40000},(_,value)=>{const lat=Math.floor(value/200)*0.01,lon=value%200*0.01;return{value,minLat:lat,maxLat:lat+0.001,minLon:lon,maxLon:lon+0.001};}));
 expect(index.near(0.5,0.5,50)).toContain(10050);expect(index.lastVisitedEntries).toBeLessThan(100);
});
describe('User imports',()=>{
 it('converts GeoJSON lon/lat and preserves direction and access',()=>{
  const n=importTrailText(JSON.stringify({type:'Feature',properties:{oneway:true,motor_vehicle:'no'},geometry:{type:'LineString',coordinates:[[0,0.01],[0.02,0.01]]}}),'geojson',flat);
  expect(n.segments[0].coordinates).toEqual([[0.01,0],[0.01,0.02]]);expect(n.segments[0].bidirectional).toBe(false);expect(n.segments[0].access?.jeep).toBe(false);
 });
 it('keeps GPX breaks disconnected and rejects malformed/unsafe XML',()=>{
  const n=importTrailText('<gpx><trk><trkseg><trkpt lat="0.01" lon="0"/><trkpt lat="0.01" lon="0.005"/></trkseg><trkseg><trkpt lat="0.01" lon="0.015"/><trkpt lat="0.01" lon="0.02"/></trkseg></trk></gpx>','gpx',flat);
  expect(n.segments).toHaveLength(2);expect(new TerrainRoutingEngine(n,flat).calculateMultiChoiceRoutes({sourcePoint:{latitude:0.01,longitude:0},destinationPoint:{latitude:0.01,longitude:0.02}}).success).toBe(false);
  expect(()=>importTrailText('<!DOCTYPE gpx><gpx/>','gpx',flat)).toThrow();expect(()=>importTrailText('<gpx>','gpx',flat)).toThrow();
 });
 it('rejects projected CRS, invalid grids and invalid geometry',()=>{
  expect(()=>validateCRS('EPSG:3857')).toThrow();expect(()=>validateDem({...grid,crs:'EPSG:32632'})).toThrow();expect(()=>validateDem({...grid,elevations:[[NaN]]})).toThrow();
  expect(()=>importTrailText('{"type":"Point","coordinates":[0,0]}','geojson',flat)).toThrow();expect(()=>importTrailText('{"type":"LineString","coordinates":[[999,0],[0,0]]}','geojson',flat)).toThrow();
 });
 it('decodes an actual GeoTIFF and correctly places pixel centers',async()=>{
  const buffer=writeArrayBuffer([1,2,3,4],{width:2,height:2,GeographicTypeGeoKey:4326,ModelPixelScale:[0.01,0.01,0],ModelTiepoint:[0,0,0,0,0.02,0],GTRasterTypeGeoKey:1});
  const d=await importGeoTiff(buffer,'fixture.tif');expect(d.elevations).toEqual([[1,2],[3,4]]);expect(d.bounds.minLon).toBeCloseTo(0.005);expect(d.bounds.maxLat).toBeCloseTo(0.015);expect(new DemService(d).getElevationAtPoint({latitude:0.01,longitude:0.01}).elevationMeters).toBe(2.5);
 });
});
describe('Projected navigation',()=>{
 const route:RealRouteResult={success:true,status:'success',message:'',totalDistanceMeters:1000,totalDistanceKm:1,estimatedDurationMinutes:10,mode:'trekking',routeCoordinates:[[0,0],[0,0.01]],steps:[{index:0,instruction:'Go',maneuverType:'depart',name:'Trail',distanceMeters:1000,durationSeconds:600,location:{latitude:0,longitude:0}},{index:1,instruction:'Arrive',maneuverType:'arrive',name:'End',distanceMeters:0,durationSeconds:0,location:{latitude:0,longitude:0.01}}],summary:'',sourcePoint:{latitude:0,longitude:0},destinationPoint:{latitude:0,longitude:0.01},sourceName:'A',destinationName:'B'};
 it('measures partial progress and arrival',()=>{
  const state=processLocationUpdate(initializeNavigationSession(route),{latitude:0,longitude:0.005},route,90,1,5);expect(state.remainingDistanceMeters).toBe(500);expect(state.remainingDurationMinutes).toBe(5);
  const arrived=processLocationUpdate(state,{latitude:0,longitude:0.01},route,90,1,5);expect(arrived.hasArrived).toBe(true);expect(arrived.remainingDistanceMeters).toBe(0);
 });
 it('uses continuity and heading at a self-intersection',()=>{
  const crossing={...route,routeCoordinates:[[0,0],[0.01,0.01],[0,0.01],[0.01,0]] as [number,number][]};
  const state=processLocationUpdate(initializeNavigationSession(crossing),{latitude:0.0048,longitude:0.0048},crossing,45,2,5);const next=processLocationUpdate(state,{latitude:0.005,longitude:0.005},crossing,45,2,5);
  expect(next.matchedSegmentIndex).toBe(0);expect(next.progressMeters!-state.progressMeters!).toBeLessThan(40);
 });
 it('does not advance on poor GPS accuracy',()=>{const s=processLocationUpdate(initializeNavigationSession(route),{latitude:0,longitude:0.003},route,90,1,5);expect(processLocationUpdate(s,{latitude:0,longitude:0.009},route,90,1,150).progressMeters).toBe(s.progressMeters);});
});
it('requires secure attributed map providers',()=>{expect(PUBLIC_MAP_PROVIDERS.map(validateProvider)).toHaveLength(3);expect(()=>validateProvider({...PUBLIC_MAP_PROVIDERS[0],url:'http://example.com/{z}/{x}/{y}'})).toThrow();});

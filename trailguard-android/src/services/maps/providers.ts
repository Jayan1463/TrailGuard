export interface MapProvider { id:string; label:string; url:string; attribution:string; licenseUrl:string; minZoom:number; maxNativeZoom:number; overlay:boolean; bounds?:[[number,number],[number,number]] }
const ign=(layer:string,matrix:string)=>`https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=${layer}&STYLE=normal&FORMAT=image/png&TILEMATRIXSET=${matrix}&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}`;
/** Public sources; no paid account, embedded secret, or permission to bulk download. */
export const PUBLIC_MAP_PROVIDERS:MapProvider[]=[
 {id:'satellite',label:'Satellite overview · NASA (coarse)',url:'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_NextGeneration/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg',attribution:'NASA Blue Marble / GIBS',licenseUrl:'https://nasa-gibs.github.io/gibs-api-docs/access-basics/',minZoom:0,maxNativeZoom:8,overlay:false},
 {id:'contours',label:'Contours · IGN France',url:ign('ELEVATION.CONTOUR.LINE','PM_6_18'),attribution:'IGN France · Licence Ouverte 2.0',licenseUrl:'https://www.data.gouv.fr/datasets/courbes-de-niveau-4',minZoom:6,maxNativeZoom:18,overlay:true,bounds:[[41,-6],[52,10]]},
 {id:'hillshade',label:'Hillshade · IGN France',url:ign('ELEVATION.ELEVATIONGRIDCOVERAGE.SHADOW','PM_0_15'),attribution:'IGN France · Licence Ouverte 2.0',licenseUrl:'https://geoservices.ign.fr/documentation/donnees/altimetrie/rgealti',minZoom:0,maxNativeZoom:15,overlay:true,bounds:[[41,-6],[52,10]]},
];
export function validateProvider(p:MapProvider):MapProvider {
 if(!p.url.startsWith('https://')||!['{z}','{x}','{y}'].every(k=>p.url.includes(k)))throw new Error('Map provider requires an HTTPS XYZ tile template.');
 if(!p.attribution.trim()||!p.licenseUrl.startsWith('https://')||!Number.isInteger(p.maxNativeZoom)||p.maxNativeZoom<0||p.maxNativeZoom>22)throw new Error('Provider requires attribution, licence URL and valid maximum native zoom.');
 return p;
}
// These must be PUBLIC client credentials/URLs, never private API secrets.
const urls={satellite:process.env.EXPO_PUBLIC_SATELLITE_TILE_URL,contours:process.env.EXPO_PUBLIC_CONTOUR_TILE_URL,hillshade:process.env.EXPO_PUBLIC_HILLSHADE_TILE_URL};
export const MAP_PROVIDERS=PUBLIC_MAP_PROVIDERS.map(p=>{
 const url=urls[p.id as keyof typeof urls];if(!url)return validateProvider(p);
 const attribution=process.env.EXPO_PUBLIC_TILE_ATTRIBUTION;const licenseUrl=process.env.EXPO_PUBLIC_TILE_LICENSE_URL;
 if(!attribution||!licenseUrl)throw new Error('Custom map URLs require EXPO_PUBLIC_TILE_ATTRIBUTION and EXPO_PUBLIC_TILE_LICENSE_URL.');
 return validateProvider({...p,url,attribution,licenseUrl,bounds:undefined,label:`Custom ${p.id}`,maxNativeZoom:18});
});

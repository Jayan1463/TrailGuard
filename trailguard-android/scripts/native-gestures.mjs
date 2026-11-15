/** Real W3C multi-touch against an installed build through Appium. No simulator mocks. */
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const base=process.env.APPIUM_URL??'http://127.0.0.1:4723';
const platform=process.env.NATIVE_PLATFORM??'iOS';
if(!process.env.NATIVE_UDID)throw new Error('Set NATIVE_UDID to an available device/simulator and install the app first.');
let session;
async function call(path,body,method=body?'POST':'GET'){
 const response=await fetch(`${base}${path}`,{method,headers:{'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(45000)});
 const result=await response.json();if(!response.ok||result.value?.error)throw new Error(JSON.stringify(result.value));return result.value;
}
const api=(path,body,method)=>call(`/session/${session}${path}`,body,method);
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function mapContext(){const names=await api('/contexts');const name=names.find(n=>n.startsWith('WEBVIEW'));assert(name,'No inspectable WebView. Use a development build with WebView debugging.');await api('/context',{name});}
async function mapState(){await mapContext();const state=await api('/execute/sync',{script:'return window.trailguardMap ? {zoom:window.trailguardMap.getZoom(),center:window.trailguardMap.getCenter()} : null;',args:[]});await api('/context',{name:'NATIVE_APP'});assert(state,'Leaflet did not initialize');return state;}
async function gesture(points){await api('/actions',{actions:points.map((p,i)=>({type:'pointer',id:`finger${i}`,parameters:{pointerType:'touch'},actions:[{type:'pointerMove',duration:0,x:Math.round(p[0]),y:Math.round(p[1]),origin:'viewport'},{type:'pointerDown',button:0},{type:'pause',duration:150},{type:'pointerMove',duration:700,x:Math.round(p[2]),y:Math.round(p[3]),origin:'viewport'},{type:'pointerUp',button:0}]}))});await api('/actions',undefined,'DELETE');await wait(1000);}
try{
 const caps={platformName:platform,'appium:automationName':platform==='iOS'?'XCUITest':'UiAutomator2','appium:udid':process.env.NATIVE_UDID,'appium:noReset':true};
 if(platform==='iOS')caps['appium:bundleId']=process.env.NATIVE_APP_ID??'com.trailguard.app';else{caps['appium:appPackage']=process.env.NATIVE_APP_ID??'com.trailguard.app';caps['appium:appActivity']='.MainActivity';}
 const result=await call('/session',{capabilities:{alwaysMatch:caps}});session=result.sessionId;
 await wait(1500);const initial=await mapState();
 const element=await api('/element',{using:platform==='iOS'?'accessibility id':'id',value:'terrain-map-webview'});
 const id=element['element-6066-11e4-a52e-4f735466cecf'];const r=await api(`/element/${id}/rect`);
 const cx=r.x+r.width/2,cy=r.y+r.height/2;
 await gesture([[cx-25,cy,cx-110,cy],[cx+25,cy,cx+110,cy]]);
 const zoomed=await mapState();assert(zoomed.zoom>initial.zoom,'Native pinch-out did not increase map zoom');
 await gesture([[cx+70,cy,cx-70,cy]]);
 const panned=await mapState();assert(Math.abs(panned.center.lng-zoomed.center.lng)>0.000001,'Native swipe did not pan the map');
 await gesture([[cx-100,cy,cx-20,cy],[cx+100,cy,cx+20,cy]]);
 const out=await mapState();assert(out.zoom<zoomed.zoom,'Native pinch-in did not decrease zoom');
 await mkdir('test-results/native',{recursive:true});
 await writeFile('test-results/native/gestures.png',Buffer.from(await api('/screenshot'),'base64'));
 await writeFile('test-results/native/gestures.json',JSON.stringify({platform,initial,zoomed,panned,out},null,2));
 console.log('PASS: native pinch-out, pan, pinch-in; evidence in test-results/native');
} finally {if(session)await call(`/session/${session}`,undefined,'DELETE');}

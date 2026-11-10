const fs = require('fs');

// Load raw OSM trails and DEM
const rawOsm = JSON.parse(fs.readFileSync('scratch/rawOsmTrails.json'));
const dem = JSON.parse(fs.readFileSync('src/data/dem/studyAreaDem.json'));

function getElevation(lat, lon) {
  const { minLat, maxLat, minLon, maxLon } = dem.bounds;
  const { rows, cols } = dem.dimensions;
  if (lat < minLat || lat > maxLat || lon < minLon || lon > maxLon) return null;

  const latFrac = (maxLat - lat) / (maxLat - minLat) * (rows - 1);
  const lonFrac = (lon - minLon) / (maxLon - minLon) * (cols - 1);

  const r0 = Math.max(0, Math.min(rows - 1, Math.floor(latFrac)));
  const r1 = Math.min(rows - 1, r0 + 1);
  const c0 = Math.max(0, Math.min(cols - 1, Math.floor(lonFrac)));
  const c1 = Math.min(cols - 1, c0 + 1);

  const dr = latFrac - r0;
  const dc = lonFrac - c0;

  const e00 = dem.elevations[r0][c0];
  const e01 = dem.elevations[r0][c1];
  const e10 = dem.elevations[r1][c0];
  const e11 = dem.elevations[r1][c1];

  const top = e00 * (1 - dc) + e01 * dc;
  const bottom = e10 * (1 - dc) + e11 * dc;
  return Math.round((top * (1 - dr) + bottom * dr) * 10) / 10;
}

function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180) * Math.cos(lat2*Math.PI/180) * Math.sin(dLon/2)**2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

console.log('Compiling OSM ways into a topological trail network...');
// Map unique node coordinates to clean node IDs
const nodeMap = new Map(); // "lat,lon" -> { id, lat, lon, elevation, degree }
let nodeIdx = 1;

function getOrCreateNode(lat, lon) {
  const key = lat.toFixed(5) + ',' + lon.toFixed(5);
  if (!nodeMap.has(key)) {
    const id = `NODE-${String(nodeIdx++).padStart(4, '0')}`;
    const elev = getElevation(lat, lon);
    nodeMap.set(key, { id, lat, lon, elevationMeters: elev, degree: 0 });
  }
  return nodeMap.get(key);
}

const segments = [];
let segIdx = 1;

rawOsm.elements.forEach(way => {
  if (!way.geometry || way.geometry.length < 2) return;

  const tags = way.tags || {};
  const hw = tags.highway || 'path';
  const tracktype = tags.tracktype || (hw === 'track' ? 'grade2' : undefined);
  const surface = tags.surface || (hw === 'track' ? 'gravel' : hw === 'path' ? 'ground' : 'asphalt');
  const name = tags.name || (hw === 'track' ? 'Forest Track' : 'Alpine Trail');

  // Compute total distance and polyline coords
  const coords = [];
  let dist = 0;
  for (let i = 0; i < way.geometry.length; i++) {
    const pt = way.geometry[i];
    coords.push([pt.lat, pt.lon]);
    if (i > 0) {
      const prev = way.geometry[i - 1];
      dist += haversine(prev.lat, prev.lon, pt.lat, pt.lon);
    }
  }

  const startPt = way.geometry[0];
  const endPt = way.geometry[way.geometry.length - 1];
  const startNode = getOrCreateNode(startPt.lat, startPt.lon);
  const endNode = getOrCreateNode(endPt.lat, endPt.lon);

  startNode.degree++;
  endNode.degree++;

  const startElev = startNode.elevationMeters || 1000;
  const endElev = endNode.elevationMeters || 1000;
  const elevDiff = endElev - startElev;
  const slopePercent = dist > 0 ? (elevDiff / dist) * 100 : 0;

  // Determine access rules based on OSM tags
  // foot: yes for path, footway, track unless foot=no
  const footAllowed = tags.foot !== 'no';
  // 4x4 / Jeep: only track with grade1-3 or unclassified/service, never narrow foot paths
  const jeepAllowed = (hw === 'track' || hw === 'unclassified' || hw === 'service') &&
    tags.motor_vehicle !== 'no' && tags.vehicle !== 'no' &&
    (!tracktype || ['grade1', 'grade2', 'grade3'].includes(tracktype));
  // Motorcycle: tracks and wider trails where motorized is not prohibited
  const motorcycleAllowed = (hw === 'track' || hw === 'unclassified' || hw === 'service') &&
    tags.motor_vehicle !== 'no' && tags.motorcycle !== 'no';
  // MTB: cycleways, tracks, and paths where bicycle != no
  const mtbAllowed = tags.bicycle !== 'no' && hw !== 'steps';

  segments.push({
    id: `SEG-${String(segIdx++).padStart(4, '0')}`,
    osmId: way.id,
    name,
    startNodeId: startNode.id,
    endNodeId: endNode.id,
    distanceMeters: Math.round(dist),
    startElevationMeters: startElev,
    endElevationMeters: endElev,
    elevationGainMeters: Math.max(0, elevDiff),
    elevationLossMeters: Math.max(0, -elevDiff),
    slopePercent: Math.round(slopePercent * 10) / 10,
    highway: hw,
    tracktype,
    surface,
    sacScale: tags.sac_scale || (Math.abs(slopePercent) > 20 ? 'mountain_hiking' : 'hiking'),
    access: {
      trekking: footAllowed,
      jeep: jeepAllowed,
      motorcycle: motorcycleAllowed,
      mountainBike: mtbAllowed
    },
    bidirectional: true,
    coordinates: coords
  });
});

console.log(`Extracted: ${nodeMap.size} nodes and ${segments.length} trail segments`);

const nodesList = Array.from(nodeMap.values()).map(n => {
  let type = 'junction';
  if (n.degree === 1) type = 'trailhead';
  if (n.elevationMeters && n.elevationMeters > 1500) type = 'viewpoint';
  return {
    id: n.id,
    name: type === 'trailhead' ? `Trailhead ${n.id}` : type === 'viewpoint' ? `Alpine Point ${n.id}` : `Junction ${n.id}`,
    lat: n.lat,
    lng: n.lon,
    type,
    elevationMeters: n.elevationMeters
  };
});

const dataset = {
  areaName: 'Mont Blanc & Chamonix Alpine Reserve',
  region: 'Haute-Savoie, French Alps',
  source: 'OpenStreetMap (OSM) & Copernicus DEM GLO-30',
  bounds: {
    minLat: 45.876,
    maxLat: 45.912,
    minLon: 6.797,
    maxLon: 6.874
  },
  nodes: nodesList,
  segments
};

const outDir = 'src/data/trails';
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync('src/data/trails/alpineTrailNetwork.json', JSON.stringify(dataset, null, 2));
console.log('Saved src/data/trails/alpineTrailNetwork.json successfully!');

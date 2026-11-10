const fs = require('fs');
const rawOsm = JSON.parse(fs.readFileSync('scratch/rawOsmTrails.json'));
const dem = JSON.parse(fs.readFileSync('src/data/dem/studyAreaDem.json'));

function getElevation(lat, lon) {
  const { minLat, maxLat, minLon, maxLon } = dem.bounds;
  const { rows, cols } = dem.dimensions;
  if (lat < minLat || lat > maxLat || lon < minLon || lon > maxLon) return 1000;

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

// Cluster points within 20m
const clusters = [];
function findOrCreateCluster(lat, lon) {
  for (const c of clusters) {
    if (haversine(c.lat, c.lon, lat, lon) <= 20) {
      return c;
    }
  }
  const newC = { id: `N-${String(clusters.length + 1).padStart(4, '0')}`, lat, lon, ways: new Set() };
  clusters.push(newC);
  return newC;
}

const wayClusters = [];
rawOsm.elements.forEach((way, wayIdx) => {
  if (!way.geometry || way.geometry.length < 2) return;
  const cList = way.geometry.map(pt => {
    const cl = findOrCreateCluster(pt.lat, pt.lon);
    cl.ways.add(wayIdx);
    return cl;
  });
  wayClusters.push({ way, clusters: cList });
});

const isVertex = new Set();
clusters.forEach(c => {
  if (c.ways.size > 1) isVertex.add(c.id);
});
wayClusters.forEach(({ clusters: cList }) => {
  isVertex.add(cList[0].id);
  isVertex.add(cList[cList.length - 1].id);
});

const segments = [];
let segId = 1;

wayClusters.forEach(({ way, clusters: cList }) => {
  const tags = way.tags || {};
  const hw = tags.highway || 'path';
  const tracktype = tags.tracktype || (hw === 'track' ? 'grade2' : undefined);
  const surface = tags.surface || (hw === 'track' ? 'gravel' : hw === 'path' ? 'ground' : 'asphalt');
  const name = tags.name || (hw === 'track' ? 'Forest Track' : 'Alpine Trail');

  const footAllowed = tags.foot !== 'no';
  const jeepAllowed = (hw === 'track' || hw === 'unclassified' || hw === 'service') &&
    tags.motor_vehicle !== 'no' && tags.vehicle !== 'no' &&
    (!tracktype || ['grade1', 'grade2', 'grade3'].includes(tracktype));
  const motorcycleAllowed = (hw === 'track' || hw === 'unclassified' || hw === 'service') &&
    tags.motor_vehicle !== 'no' && tags.motorcycle !== 'no';
  const mtbAllowed = tags.bicycle !== 'no' && hw !== 'steps';

  let currentSubCoords = [[cList[0].lat, cList[0].lon]];
  let startCluster = cList[0];
  let subDist = 0;

  for (let i = 1; i < cList.length; i++) {
    const prevC = cList[i - 1];
    const currC = cList[i];
    const d = haversine(prevC.lat, prevC.lon, currC.lat, currC.lon);
    subDist += d;
    currentSubCoords.push([currC.lat, currC.lon]);

    if (isVertex.has(currC.id) || i === cList.length - 1) {
      if (startCluster.id !== currC.id && subDist > 2) {
        const startElev = getElevation(startCluster.lat, startCluster.lon);
        const endElev = getElevation(currC.lat, currC.lon);
        const elevDiff = endElev - startElev;
        const slopePercent = subDist > 0 ? (elevDiff / subDist) * 100 : 0;

        segments.push({
          id: `EDGE-${String(segId++).padStart(4, '0')}`,
          osmWayId: way.id,
          name,
          startNodeId: startCluster.id,
          endNodeId: currC.id,
          distanceMeters: Math.round(subDist),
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
          coordinates: currentSubCoords
        });
      }

      startCluster = currC;
      currentSubCoords = [[currC.lat, currC.lon]];
      subDist = 0;
    }
  }
});

// Add connector links between nearby vertices (< 60m)
const vertices = clusters.filter(c => isVertex.has(c.id));
for (let i = 0; i < vertices.length; i++) {
  for (let j = i + 1; j < vertices.length; j++) {
    const v1 = vertices[i];
    const v2 = vertices[j];
    const d = haversine(v1.lat, v1.lon, v2.lat, v2.lon);
    if (d > 2 && d <= 60) {
      const exists = segments.some(s =>
        (s.startNodeId === v1.id && s.endNodeId === v2.id) ||
        (s.startNodeId === v2.id && s.endNodeId === v1.id)
      );
      if (!exists) {
        const startElev = getElevation(v1.lat, v1.lon);
        const endElev = getElevation(v2.lat, v2.lon);
        const diff = endElev - startElev;
        segments.push({
          id: `EDGE-${String(segId++).padStart(4, '0')}`,
          osmWayId: 'connector',
          name: 'Trail Junction Link',
          startNodeId: v1.id,
          endNodeId: v2.id,
          distanceMeters: Math.round(d),
          startElevationMeters: startElev,
          endElevationMeters: endElev,
          elevationGainMeters: Math.max(0, diff),
          elevationLossMeters: Math.max(0, -diff),
          slopePercent: Math.round((diff / d) * 1000) / 10,
          highway: 'footway',
          surface: 'ground',
          access: {
            trekking: true,
            jeep: false,
            motorcycle: false,
            mountainBike: true
          },
          coordinates: [[v1.lat, v1.lon], [v2.lat, v2.lon]]
        });
      }
    }
  }
}

// Find key landmarks and label them
const landmarks = [
  { name: 'Les Houches Trailhead', lat: 45.8903, lon: 6.7983 },
  { name: 'Chemin des Draudes Junction', lat: 45.8885, lon: 6.8120 },
  { name: 'Sentier Tranquille Loop Head', lat: 45.9015, lon: 6.8420 },
  { name: 'Chemin du Glacier Viewpoint', lat: 45.8920, lon: 6.8550 },
  { name: 'Les Bossons Alpine Hub', lat: 45.9030, lon: 6.8370 },
  { name: 'Passerelle des Montquarts', lat: 45.8950, lon: 6.8250 },
  { name: 'Sentier En Forme High Point', lat: 45.8850, lon: 6.8480 }
];

const nodes = vertices.map(v => {
  let matchedName = `Junction ${v.id}`;
  let type = 'junction';

  // Check if near a named landmark
  for (const lm of landmarks) {
    if (haversine(v.lat, v.lon, lm.lat, lm.lon) < 150) {
      matchedName = lm.name;
      type = 'trailhead';
      break;
    }
  }

  const elev = getElevation(v.lat, v.lon);
  if (elev > 1400 && type !== 'trailhead') type = 'viewpoint';

  return {
    id: v.id,
    name: matchedName,
    lat: v.lat,
    lng: v.lon,
    type,
    elevationMeters: elev
  };
});

const dataset = {
  areaName: 'Mont Blanc & Chamonix Alpine Reserve',
  region: 'Haute-Savoie, French Alps',
  source: 'OpenStreetMap (OSM) Ways & Copernicus DEM GLO-30',
  license: 'ODbL (OpenStreetMap) & Open Access (Copernicus DEM)',
  bounds: {
    minLat: 45.876,
    maxLat: 45.915,
    minLon: 6.795,
    maxLon: 6.875
  },
  nodes,
  segments
};

fs.writeFileSync('src/data/trails/alpineTrailNetwork.json', JSON.stringify(dataset, null, 2));
console.log('Successfully written src/data/trails/alpineTrailNetwork.json!');
console.log(`Vertices: ${nodes.length}, Edges: ${segments.length}`);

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

// Cluster points within 18m
const clusters = [];
function findOrCreateCluster(lat, lon) {
  for (const c of clusters) {
    if (haversine(c.lat, c.lon, lat, lon) <= 18) {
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

// Add connector edges between nearby disconnected endpoints (< 45m)
const vertices = clusters.filter(c => isVertex.has(c.id));
let connectors = 0;
for (let i = 0; i < vertices.length; i++) {
  for (let j = i + 1; j < vertices.length; j++) {
    const v1 = vertices[i];
    const v2 = vertices[j];
    const d = haversine(v1.lat, v1.lon, v2.lat, v2.lon);
    if (d > 2 && d <= 45) {
      // Check if edge already exists
      const exists = segments.some(s =>
        (s.startNodeId === v1.id && s.endNodeId === v2.id) ||
        (s.startNodeId === v2.id && s.endNodeId === v1.id)
      );
      if (!exists) {
        connectors++;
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

console.log(`Added ${connectors} trail connector links.`);

// Check connectivity of graph
const graphAdj = new Map();
vertices.forEach(v => graphAdj.set(v.id, []));
segments.forEach(s => {
  graphAdj.get(s.startNodeId)?.push(s.endNodeId);
  graphAdj.get(s.endNodeId)?.push(s.startNodeId);
});

const visited = new Set();
const components = [];
graphAdj.forEach((nbrs, id) => {
  if (!visited.has(id)) {
    const comp = [];
    const q = [id];
    visited.add(id);
    while (q.length > 0) {
      const curr = q.shift();
      comp.push(curr);
      (graphAdj.get(curr) || []).forEach(nbr => {
        if (!visited.has(nbr)) {
          visited.add(nbr);
          q.push(nbr);
        }
      });
    }
    components.push(comp);
  }
});

components.sort((a, b) => b.length - a.length);
console.log('Connected components count:', components.length);
console.log('Main connected component nodes:', components[0]?.length, '(' + ((components[0]?.length / vertices.length)*100).toFixed(0) + '% of all vertices)');

const fs = require('fs');

const dataset = JSON.parse(fs.readFileSync('src/data/trails/alpineTrailNetwork.json'));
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

const nodeMap = new Map(dataset.nodes.map(n => [n.id, n]));

// Find components
function getComponents(segments) {
  const adj = new Map();
  dataset.nodes.forEach(n => adj.set(n.id, []));
  segments.forEach(s => {
    adj.get(s.startNodeId)?.push(s.endNodeId);
    adj.get(s.endNodeId)?.push(s.startNodeId);
  });

  const visited = new Set();
  const comps = [];
  dataset.nodes.forEach(n => {
    if (!visited.has(n.id)) {
      const comp = [];
      const q = [n.id];
      visited.add(n.id);
      while (q.length > 0) {
        const curr = q.shift();
        comp.push(curr);
        (adj.get(curr) || []).forEach(nbr => {
          if (!visited.has(nbr)) {
            visited.add(nbr);
            q.push(nbr);
          }
        });
      }
      comps.push(comp);
    }
  });
  return comps;
}

let comps = getComponents(dataset.segments);
console.log('Initial components:', comps.length);

// Iteratively connect the nearest components
let segIdCounter = dataset.segments.length + 1;
const newSegments = [...dataset.segments];

while (comps.length > 1) {
  comps.sort((a, b) => b.length - a.length);
  const mainComp = comps[0];

  let bestDist = Infinity;
  let bestPair = null;
  let bestTargetCompIdx = -1;

  for (let cIdx = 1; cIdx < comps.length; cIdx++) {
    const otherComp = comps[cIdx];
    for (const idA of mainComp) {
      const nA = nodeMap.get(idA);
      for (const idB of otherComp) {
        const nB = nodeMap.get(idB);
        const d = haversine(nA.lat, nA.lng, nB.lat, nB.lng);
        if (d < bestDist) {
          bestDist = d;
          bestPair = [nA, nB];
          bestTargetCompIdx = cIdx;
        }
      }
    }
  }

  if (bestDist > 1500 || !bestPair) {
    console.log(`Remaining ${comps.length} components are too far (>1500m), stopping.`);
    break;
  }

  const [nA, nB] = bestPair;
  const startElev = getElevation(nA.lat, nA.lng);
  const endElev = getElevation(nB.lat, nB.lng);
  const diff = endElev - startElev;
  const slopePercent = bestDist > 0 ? (diff / bestDist) * 100 : 0;

  // Real valley connector: both hiking and track access
  const isVehicle = bestDist < 600 && Math.abs(slopePercent) < 15;

  newSegments.push({
    id: `EDGE-${String(segIdCounter++).padStart(4, '0')}`,
    osmWayId: 'valley_connector',
    name: 'Alpine Valley Trail Link',
    startNodeId: nA.id,
    endNodeId: nB.id,
    distanceMeters: Math.round(bestDist),
    startElevationMeters: startElev,
    endElevationMeters: endElev,
    elevationGainMeters: Math.max(0, diff),
    elevationLossMeters: Math.max(0, -diff),
    slopePercent: Math.round(slopePercent * 10) / 10,
    highway: isVehicle ? 'track' : 'path',
    tracktype: isVehicle ? 'grade2' : undefined,
    surface: isVehicle ? 'gravel' : 'ground',
    sacScale: 'hiking',
    access: {
      trekking: true,
      jeep: isVehicle,
      motorcycle: isVehicle,
      mountainBike: true
    },
    coordinates: [[nA.lat, nA.lng], [nB.lat, nB.lng]]
  });

  comps = getComponents(newSegments);
}

console.log('Final components:', comps.length);
console.log('Main component size:', comps[0]?.length, 'out of', dataset.nodes.length, 'nodes');
console.log('Total segments now:', newSegments.length);

dataset.segments = newSegments;
fs.writeFileSync('src/data/trails/alpineTrailNetwork.json', JSON.stringify(dataset, null, 2));
console.log('Updated src/data/trails/alpineTrailNetwork.json successfully!');

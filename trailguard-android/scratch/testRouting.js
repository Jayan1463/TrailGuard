const fs = require('fs');

const dataset = JSON.parse(fs.readFileSync('src/data/trails/alpineTrailNetwork.json'));

// Build adjacency
const adj = new Map();
dataset.nodes.forEach(n => adj.set(n.id, []));
dataset.segments.forEach(s => {
  adj.get(s.startNodeId)?.push({ target: s.endNodeId, segment: s });
  adj.get(s.endNodeId)?.push({ target: s.startNodeId, segment: s });
});

// Cost function based on mode and profile
function calculateCost(segment, fromNode, toNode, mode, profile) {
  // 1. Strict access check
  if (!segment.access[mode]) {
    return Infinity;
  }

  const d = segment.distanceMeters;
  const elevDiff = toNode.elevationMeters - fromNode.elevationMeters;
  const slope = d > 0 ? elevDiff / d : 0;
  const absSlope = Math.abs(slope);

  // Surface multiplier
  const surf = segment.surface?.toLowerCase() || 'ground';
  let surfMult = 1.0;
  if (surf === 'asphalt' || surf === 'paved') {
    surfMult = mode === 'trekking' ? 1.25 : 0.9; // trekkers prefer dirt/trails
  } else if (surf === 'gravel') {
    surfMult = 1.05;
  } else if (surf === 'ground' || surf === 'dirt') {
    surfMult = mode === 'jeep' ? 1.4 : 1.0;
  } else if (surf === 'rock' || surf === 'scree') {
    surfMult = mode === 'jeep' ? Infinity : mode === 'mountainBike' ? 2.5 : 1.8;
  }

  // Mode specific slope penalties
  let slopeCost = 0;
  if (mode === 'trekking') {
    // Tobler-inspired effort
    if (slope > 0) {
      slopeCost = d * 2.8 * Math.pow(slope, 1.8);
    } else {
      // Steep downhill stresses knees
      slopeCost = d * 1.6 * Math.pow(absSlope, 1.5);
    }
  } else if (mode === 'jeep') {
    if (absSlope > 0.20) return Infinity; // 20%+ is impassable for standard 4x4
    slopeCost = d * 4.0 * Math.pow(absSlope, 1.5);
    if (segment.tracktype === 'grade3') surfMult *= 2.0;
    if (segment.tracktype === 'grade4' || segment.tracktype === 'grade5') return Infinity;
  } else if (mode === 'motorcycle') {
    if (absSlope > 0.28) return Infinity;
    slopeCost = d * 2.5 * Math.pow(absSlope, 1.6);
  } else if (mode === 'mountainBike') {
    if (slope > 0.16) slopeCost = d * 3.5 * Math.pow(slope, 1.5); // push bike
    if (slope < -0.32) slopeCost = d * 3.0 * Math.pow(absSlope, 1.6); // dangerous descent
  }

  // Profile weighting:
  // Shortest: purely distance-focused
  if (profile === 'shortest') {
    return d;
  }
  // Easiest terrain: heavily penalizes slope and rough surface
  if (profile === 'easiest') {
    return d * 0.4 + slopeCost * 3.5 + (surfMult - 1.0) * d * 2.5;
  }
  // Balanced: moderate balance
  if (profile === 'balanced') {
    return d * 1.0 + slopeCost * 1.2 + (surfMult - 1.0) * d * 0.8;
  }
  // Vehicle suitable: prioritizes grade1/2 gravel and solid tracks
  if (profile === 'vehicle') {
    const trackPenalty = segment.tracktype === 'grade1' ? 0 : segment.tracktype === 'grade2' ? 50 : 250;
    return d * 1.0 + slopeCost * 1.5 + trackPenalty;
  }

  return d + slopeCost;
}

// Dijkstra / A* search
function findRoute(startId, destId, mode, profile) {
  const dist = new Map();
  const cameFrom = new Map();
  const pq = [{ id: startId, cost: 0 }];
  dist.set(startId, 0);

  const nodeMap = new Map(dataset.nodes.map(n => [n.id, n]));

  while (pq.length > 0) {
    pq.sort((a, b) => a.cost - b.cost);
    const { id: u, cost: uCost } = pq.shift();

    if (u === destId) break;
    if (uCost > (dist.get(u) ?? Infinity)) continue;

    const uNode = nodeMap.get(u);
    for (const edge of adj.get(u) || []) {
      const v = edge.target;
      const vNode = nodeMap.get(v);
      const edgeCost = calculateCost(edge.segment, uNode, vNode, mode, profile);
      if (edgeCost === Infinity) continue;

      const alt = uCost + edgeCost;
      if (alt < (dist.get(v) ?? Infinity)) {
        dist.set(v, alt);
        cameFrom.set(v, { prev: u, segment: edge.segment });
        pq.push({ id: v, cost: alt });
      }
    }
  }

  if (!cameFrom.has(destId)) return null;

  // Reconstruct
  const path = [];
  let curr = destId;
  let totalDist = 0;
  let totalGain = 0;
  let totalLoss = 0;
  while (curr !== startId) {
    const step = cameFrom.get(curr);
    path.unshift(step.segment);
    totalDist += step.segment.distanceMeters;
    totalGain += step.segment.elevationGainMeters;
    totalLoss += step.segment.elevationLossMeters;
    curr = step.prev;
  }

  return {
    profile,
    mode,
    segmentsCount: path.length,
    distanceKm: (totalDist / 1000).toFixed(2),
    elevationGain: Math.round(totalGain),
    elevationLoss: Math.round(totalLoss)
  };
}

// Test with 2 distant nodes in the main component
const startNode = dataset.nodes[10].id;
const destNode = dataset.nodes[80].id;
console.log(`Testing Route from ${startNode} to ${destNode}:`);

console.log('--- TREKKING ---');
console.log('Shortest:', findRoute(startNode, destNode, 'trekking', 'shortest'));
console.log('Easiest:', findRoute(startNode, destNode, 'trekking', 'easiest'));
console.log('Balanced:', findRoute(startNode, destNode, 'trekking', 'balanced'));

console.log('--- JEEP ---');
console.log('Vehicle-Suitable:', findRoute(startNode, destNode, 'jeep', 'vehicle'));

console.log('--- MOUNTAIN BIKE ---');
console.log('Balanced:', findRoute(startNode, destNode, 'mountainBike', 'balanced'));

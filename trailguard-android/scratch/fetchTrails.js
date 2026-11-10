const https = require('https');
const fs = require('fs');

function fetchSector(endpoint, bbox, name) {
  const query = `[out:json][timeout:30];
(
  way["highway"="path"](${bbox});
  way["highway"="track"](${bbox});
  way["highway"="footway"](${bbox});
);
out body geom 200;`;

  const url = endpoint + '?data=' + encodeURIComponent(query);
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: { 'User-Agent': 'TRAILGUARD-Alpine-Dataset/1.0' } }, res => {
      if (res.statusCode !== 200) {
        return reject(new Error(`Status ${res.statusCode} from ${endpoint}`));
      }
      let d = '';
      res.on('data', c => d += c);
      res.on('end', () => {
        try {
          const j = JSON.parse(d);
          console.log(`Sector ${name} via ${endpoint}: ${j.elements?.length} ways received`);
          resolve(j.elements || []);
        } catch(e) { reject(e); }
      });
    });
    req.on('error', reject);
    req.setTimeout(25000, () => {
      req.destroy();
      reject(new Error('Timeout'));
    });
  });
}

const endpoints = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter'
];

async function trySector(bbox, name) {
  for (const ep of endpoints) {
    try {
      console.log(`Trying ${name} on ${ep}...`);
      const res = await fetchSector(ep, bbox, name);
      if (res.length > 0) return res;
    } catch(e) {
      console.log(`Failed on ${ep}: ${e.message}`);
    }
  }
  return [];
}

async function run() {
  const existing = JSON.parse(fs.readFileSync('scratch/rawOsmTrails.json')).elements || [];
  console.log(`Existing elements: ${existing.length}`);
  const idSet = new Set(existing.map(e => e.id));

  // Sector 1: Chamonix Centre
  const s1 = await trySector('45.91,6.85,45.94,6.89', 'Chamonix-Centre');
  s1.forEach(e => { if (!idSet.has(e.id)) { existing.push(e); idSet.add(e.id); } });

  // Sector 3: Les Houches
  const s3 = await trySector('45.88,6.77,45.91,6.82', 'Les Houches');
  s3.forEach(e => { if (!idSet.has(e.id)) { existing.push(e); idSet.add(e.id); } });

  console.log(`Total combined unique ways: ${existing.length}`);
  fs.writeFileSync('scratch/rawOsmTrails.json', JSON.stringify({ elements: existing }));
}
run();

const https = require('https');
const fs = require('fs');

const query = `[out:json][timeout:25];
(
  way["highway"="path"](45.91,6.85,45.94,6.89);
  way["highway"="track"](45.91,6.85,45.94,6.89);
);
out body geom 150;`;

const url = 'https://overpass-api.de/api/interpreter?data=' + encodeURIComponent(query);
console.log('Fetching Chamonix Centre paths and tracks...');
https.get(url, { headers: { 'User-Agent': 'TRAILGUARD/1.0' } }, res => {
  console.log('Status:', res.statusCode);
  if (res.statusCode !== 200) return;
  let d = '';
  res.on('data', c => d += c);
  res.on('end', () => {
    try {
      const j = JSON.parse(d);
      console.log('Ways found:', j.elements?.length);
      if (j.elements?.length > 0) {
        const raw = JSON.parse(fs.readFileSync('scratch/rawOsmTrails.json'));
        const ids = new Set(raw.elements.map(e => e.id));
        let added = 0;
        j.elements.forEach(e => {
          if (!ids.has(e.id)) {
            raw.elements.push(e);
            ids.add(e.id);
            added++;
          }
        });
        console.log(`Added ${added} new unique ways. Total now: ${raw.elements.length}`);
        fs.writeFileSync('scratch/rawOsmTrails.json', JSON.stringify(raw));
      }
    } catch(e) { console.error('Error:', e.message); }
  });
}).on('error', e => console.error(e));

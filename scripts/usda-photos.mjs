// The USDA's free aerial photos (NAIP) of golf courses, in squares, for making their hole maps (Kevin, Dec 30 2026: "Get the photos";
// Dec 31: "start from Houston, work outwards"). Public domain; the USDA asks for a credit. Run by .github/workflows/usda-photos.yml.
// usage: node scripts/usda-photos.mjs <folder> "<name>:<UTM zone's EPSG>:<west,south,east,north in metres>[:<server>]" ...
//   server: naipplus (whole country, 2022 and 2023, the default) or ms2025 (Mississippi, 2025), or when (only the photos' dates)
import fs from 'fs'; import path from 'path';
const [, , out, ...jobs] = process.argv, res = 0.3, px = 2048, m = px * res;
const SERVERS = { ms2025: ['https://gis.mississippi.edu/server/rest/services/Raster/MS_NAIP_2025/MapServer', 'export', 'format=jpg'], naipplus: ['https://imagery.geoplatform.gov/iipp/rest/services/NAIP/NAIP_plus/ImageServer', 'exportImage', 'format=jpg&compressionQuality=93&pixelType=U8&bandIds=0,1,2&interpolation=RSP_CubicConvolution'] };
fs.mkdirSync(out, { recursive: true }); let bad = 0;
const ask = q => `where=${encodeURIComponent(q)}`;
const get = async (url, min) => { for (let t = 0; t < 4; t++) { try { const q = await fetch(url, { signal: AbortSignal.timeout(90000) }), a = Buffer.from(await q.arrayBuffer()); if (q.ok && a.length > min) return a; console.log(q.status, a.slice(0, 160).toString()); } catch (e) { console.log(String(e.cause || e).slice(0, 120)); } await new Promise(r => setTimeout(r, 2000 * (t + 1))); } return null; };
for (const j of jobs) { const [name, epsg, b, srv = 'naipplus'] = j.split(':'), [W, S, E, N] = b.split(',').map(Number), [url, op, more] = SERVERS[srv] || SERVERS.naipplus, list = [];
  if (srv !== 'ms2025') { const a = await get(`${url}/query?${ask('category=1')}&geometry=${encodeURIComponent(JSON.stringify({ xmin: W, ymin: S, xmax: E, ymax: N, spatialReference: { wkid: +epsg } }))}&geometryType=esriGeometryEnvelope&spatialRel=esriSpatialRelIntersects&inSR=${epsg}&outFields=name,year,state,minps,category&returnGeometry=false&f=json`, 20); if (a) fs.writeFileSync(path.join(out, name + '.when.json'), a); if (srv === 'when') continue; }
  for (let r = 0; N - r * m > S; r++) for (let c = 0; W + c * m < E; c++) list.push([r, c]);
  let n = 0; await Promise.all(Array.from({ length: 4 }, async () => { while (list.length) { const [r, c] = list.shift(), box = [W + c * m, N - (r + 1) * m, W + (c + 1) * m, N - r * m]; const a = await get(`${url}/${op}?bbox=${box}&bboxSR=${epsg}&imageSR=${epsg}&size=${px},${px}&${more}&f=image`, 5000); if (a) { n++; fs.writeFileSync(path.join(out, `${name}-${r}-${c}.jpg`), a); } else { bad++; console.log('NO', name, r, c); } } }));
  fs.writeFileSync(path.join(out, name + '.box.json'), JSON.stringify({ name, epsg: +epsg, west: W, north: N, res, px, server: srv })); console.log('GOT', name, n);
}
console.log('missing: ' + bad);

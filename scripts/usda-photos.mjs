// The USDA's free aerial photos (NAIP) of a course, in squares, for making its hole map (Kevin, Dec 30 2026: "Get the photos").
// Public domain; the USDA asks for a credit. The 2025 set is served by the State of Mississippi (MARIS). Other states: change SERVERS.
// usage: node scripts/usda-photos.mjs <folder> <name> <west,south,east,north in UTM 16N metres> [metres per dot]
import fs from 'fs'; import path from 'path';
const [,, out, name, b, res = '0.3', only = ''] = process.argv, [W, S, E, N] = b.split(',').map(Number), px = 2048, m = px * Number(res);
const SERVERS = { naip2025: ['https://gis.mississippi.edu/server/rest/services/Raster/MS_NAIP_2025/MapServer', 'export', 'format=png24'], naipplus: ['https://imagery.geoplatform.gov/iipp/rest/services/NAIP/NAIP_plus/ImageServer', 'exportImage', 'format=png&pixelType=U8&bandIds=0,1,2'] };
fs.mkdirSync(out, { recursive: true });
for (const [k, [url, op, more]] of Object.entries(SERVERS)) {
  if (only && k !== only) continue;
  try { const i = await (await fetch(url + '?f=pjson')).text(); fs.writeFileSync(path.join(out, k + '.json'), i.slice(0, 20000)); console.log(k, i.length); } catch (e) { console.log(k, 'no answer', String(e.cause || e).slice(0, 120)); continue; }
  for (let r = 0; N - r * m > S; r++) for (let c = 0; W + c * m < E; c++) {
    const box = [W + c * m, N - (r + 1) * m, W + (c + 1) * m, N - r * m]; let ok = '';
    for (let t = 0; t < 3 && !ok; t++) try { const q = await fetch(`${url}/${op}?bbox=${box}&bboxSR=26916&imageSR=26916&size=${px},${px}&${more}&f=image`, { signal: AbortSignal.timeout(120000) }), a = Buffer.from(await q.arrayBuffer()); if (q.ok && a.length > 5000) { fs.writeFileSync(path.join(out, `${name}-${k}-${r}-${c}.png`), a); fs.writeFileSync(path.join(out, `${name}-${k}-${r}-${c}.txt`), box.join()); ok = a.length; } else console.log(q.status, a.slice(0, 160).toString()); } catch (e) { console.log(String(e.cause || e).slice(0, 120)); }
    console.log(name, k, r, c, ok || 'NO');
  }
}

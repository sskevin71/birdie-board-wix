// usage: node codec.mjs dec <app.js> <out.html> | enc <app.js> <in.html>
import fs from 'fs';
const [,, mode, app, html] = process.argv;
const src = fs.readFileSync(app, 'utf8');
const m = src.match(/^([\s\S]*?export const \w+ = )("[\s\S]*")(;\s*)$/);
if (!m) throw new Error('shape');
if (mode === 'dec') { const h = JSON.parse(m[2]); fs.writeFileSync(html, h); console.log('roundtrip identical:', JSON.stringify(h) === m[2], h.length); }
else { fs.writeFileSync(app, m[1] + JSON.stringify(fs.readFileSync(html, 'utf8')) + m[3]); }

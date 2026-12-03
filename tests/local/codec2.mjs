// usage: node codec2.mjs dec <app.js> <EXPORT_NAME> <out.html> | enc <app.js> <EXPORT_NAME> <in.html>   (files with more than one export, one per line)
import fs from 'fs';
const [,, mode, app, name, html] = process.argv;
const lines = fs.readFileSync(app, 'utf8').split('\n');
const i = lines.findIndex(l => l.startsWith('export const ' + name + ' = "'));
if (i < 0) throw new Error('no export ' + name);
const m = lines[i].match(/^(export const \w+ = )(".*")(;\s*)$/); if (!m) throw new Error('shape');
if (mode === 'dec') { const h = JSON.parse(m[2]); fs.writeFileSync(html, h); console.log('roundtrip identical:', JSON.stringify(h) === m[2], h.length); }
else { lines[i] = m[1] + JSON.stringify(fs.readFileSync(html, 'utf8')) + m[3]; fs.writeFileSync(app, lines.join('\n')); }

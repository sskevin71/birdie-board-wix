// B125 piece 4: puts the language engine (lang-engine.html) and an app's words (<app>-lang-words.html) into the app
// as block 'lang' (ids bbs-lang-css, bbs-lang, bbs-lang-<app>). The words go first so the engine finds them.
// usage: node tests/local/lang-apply.mjs <src/public/xApp.js> <tests/local/xx-lang-words.html>
import fs from 'fs'; import os from 'os'; import path from 'path'; import { execFileSync } from 'child_process'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const [,, app, words] = process.argv;
const tmp = path.join(os.tmpdir(), 'lang-block-' + Date.now() + '.html');
fs.writeFileSync(tmp, fs.readFileSync(words, 'utf8').trim() + '\n' + fs.readFileSync(path.join(here, 'lang-engine.html'), 'utf8').trim());
execFileSync('node', [path.join(here, 'block-apply.mjs'), app, tmp, 'lang'], { stdio: 'inherit' });
console.log('lang block in', app);

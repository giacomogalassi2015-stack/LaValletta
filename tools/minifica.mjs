/* Prepara i file leggeri che il sito carica davvero.

   Si modificano SEMPRE style.css, script.js e booking.js, quelli con i
   commenti. Poi si lancia, dalla cartella del sito:

       node tools/minifica.mjs

   Lo script riscrive min/ e aggiorna da solo il numero ?v= nelle pagine,
   così i visitatori ricevono subito la versione nuova.

   Serve esbuild. Lo cerca qui sotto; se non c'è: npm install -g esbuild
   e poi  ESBUILD=percorso/di/esbuild node tools/minifica.mjs            */
import { createRequire } from 'module';
import { createHash } from 'crypto';
import fs from 'fs';
import path from 'path';

const radice = path.resolve(import.meta.dirname, '..');
const require = createRequire(import.meta.url);
const posti = [process.env.ESBUILD, 'esbuild', 'C:/giochi/marea-bassa/node_modules/esbuild'].filter(Boolean);
let esbuild = null;
for (const p of posti) { try { esbuild = require(p); break; } catch {} }
if (!esbuild) { console.error('esbuild non trovato: leggi le istruzioni in cima a questo file.'); process.exit(1); }

fs.mkdirSync(path.join(radice, 'min'), { recursive: true });
const versioni = {};
for (const f of ['style.css', 'script.js', 'booking.js']) {
  const src = fs.readFileSync(path.join(radice, f), 'utf8');
  const out = esbuild.transformSync(src, { loader: f.endsWith('.css') ? 'css' : 'js', minify: true, charset: 'utf8',
    ...(f.endsWith('.js') ? { target: 'es2018' } : {}) }).code;
  fs.writeFileSync(path.join(radice, 'min', f), out);
  versioni[f] = createHash('sha1').update(out).digest('hex').slice(0, 8);
  console.log(f, Buffer.byteLength(src), '->', Buffer.byteLength(out));
}

let pagine = 0;
(function giro(dir) {
  for (const v of fs.readdirSync(dir, { withFileTypes: true })) {
    if (v.name.startsWith('.') || v.name === 'node_modules') continue;
    const p = path.join(dir, v.name);
    if (v.isDirectory()) { giro(p); continue; }
    if (!v.name.endsWith('.html')) continue;
    const s = fs.readFileSync(p, 'utf8');
    const n = s.replace(/"\/(?:min\/)?(style\.css|script\.js|booking\.js)(?:\?v=[\w-]+)?"/g, (m, f) => `"/min/${f}?v=${versioni[f]}"`);
    if (n !== s) { fs.writeFileSync(p, n); pagine++; }
  }
})(radice);
console.log('pagine aggiornate:', pagine);

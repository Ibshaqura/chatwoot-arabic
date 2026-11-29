// Chatwoot Arabic rewrite helper.
//   export <cw> <file.json>            -> prints {key: english} for strings that need Arabic (all of them)
//   apply  <cw> <file.json> <ar.json>  -> validates and writes translations into locale/ar/<file.json>
//   check  <cw> <file.json>            -> lists keys still without Arabic
import fs from 'node:fs';
import path from 'node:path';

const [cmd, root, fileArg, trFile] = process.argv.slice(2);
// "fazer-ai:<file>.json" targets the fork's own translation tree
const isFork = fileArg.startsWith('fazer-ai:');
const file = isFork ? fileArg.slice('fazer-ai:'.length) : fileArg;
const base = path.join(root, isFork ? 'app/javascript/dashboard/i18n/fazer-ai/locale' : 'app/javascript/dashboard/i18n/locale');
fs.mkdirSync(path.join(base, 'ar'), { recursive: true });
const read = (f) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {});
const flat = (o, p = '', out = {}) => {
  for (const [k, v] of Object.entries(o || {})) {
    const key = p ? `${p}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) flat(v, key, out);
    else out[key] = v;
  }
  return out;
};
const needs = (v) => typeof v === 'string' && /[A-Za-z]/.test(v.replace(/\{[^}]*\}|%\{[^}]*\}|@:[\w.]+|<[^>]+>|https?:\S+/g, ''));
// tokens that must survive translation unchanged
const tokens = (s) =>
  [
    ...(s.match(/%\{[^}]+\}/g) || []),
    ...(s.match(/\{\{[^}]+\}\}/g) || []),
    ...(s.replace(/%\{[^}]+\}|\{\{[^}]+\}\}/g, '').match(/\{[^}]+\}/g) || []),
    ...(s.match(/@:[\w.]+/g) || []),
    ...(s.match(/<\/?[a-zA-Z][^>]*>/g) || []).map((t) => t.replace(/\s+/g, ' ')),
  ].sort();
const pipes = (s) => (s.match(/\s\|\s/g) || []).length;

const en = read(path.join(base, 'en', file));
const enF = flat(en);

if (cmd === 'export') {
  const out = {};
  for (const [k, v] of Object.entries(enF)) if (needs(v)) out[k] = v;
  process.stdout.write(JSON.stringify(out, null, 0).replace(/","/g, '",\n"') + '\n');
  console.error(`${Object.keys(out).length} strings`);
} else if (cmd === 'apply') {
  const tr = JSON.parse(fs.readFileSync(trFile, 'utf8'));
  const errs = [];
  for (const [k, v] of Object.entries(tr)) {
    if (!(k in enF)) { errs.push(`unknown key ${k}`); continue; }
    const e = String(enF[k]);
    if (JSON.stringify(tokens(e)) !== JSON.stringify(tokens(v))) errs.push(`tokens ${k}: en=${tokens(e)} ar=${tokens(v)}`);
    if (pipes(e) !== pipes(v)) errs.push(`plural pipes ${k}: en=${pipes(e)} ar=${pipes(v)}`);
    // identical to English is allowed on purpose (examples, brand names, codes)
    if (!/[؀-ۿ]/.test(v) && needs(e) && v.toLowerCase() !== e.toLowerCase()) errs.push(`no arabic ${k}: ${v}`);
  }
  if (errs.length) { console.log('REJECTED:\n' + errs.join('\n')); process.exit(1); }
  // rebuild ar with en's structure/order; take translation > existing ar > english
  const arPath = path.join(base, 'ar', file);
  const arF = flat(read(arPath));
  const build = (node, p = '') => {
    const out = Array.isArray(node) ? [] : {};
    for (const [k, v] of Object.entries(node)) {
      const key = p ? `${p}.${k}` : k;
      if (v && typeof v === 'object' && !Array.isArray(v)) out[k] = build(v, key);
      else out[k] = key in tr ? tr[key] : key in arF ? arF[key] : v;
    }
    return out;
  };
  fs.writeFileSync(arPath, JSON.stringify(build(en), null, 2) + '\n');
  console.log(`applied ${Object.keys(tr).length} strings to ar/${file}`);
} else if (cmd === 'check') {
  const arF = flat(read(path.join(base, 'ar', file)));
  const left = Object.entries(enF).filter(([k, v]) => needs(v) && !/[؀-ۿ]/.test(String(arF[k] ?? '')));
  console.log(`${file}: ${left.length} without Arabic`);
  left.slice(0, 20).forEach(([k, v]) => console.log('  ' + k + ' = ' + String(v).slice(0, 80)));
}

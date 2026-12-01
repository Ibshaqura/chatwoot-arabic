// Ships only the interface languages we use (Arabic + English) in the dashboard bundle.
// Upstream eager-loads all ~45 locales (~15 MB raw) on every first open, which is far too
// heavy on slow connections. Other languages fall back to English if someone picks them.
// Usage: node patch-locales.cjs <app root> [langs, default "ar,en"]
const fs = require('fs');
const path = require('path');
const root = process.argv[2];
const keep = (process.argv[3] || 'ar,en').split(',');

const dash = path.join(root, 'app/javascript/dashboard/i18n/index.js');
let src = fs.readFileSync(dash, 'utf8');
const before = (src.match(/'\.\/locale\/[^/]+\/\*\.json',/g) || []).length;
src = src.replace(/^\s*'\.\/locale\/([^/]+)\/\*\.json',\n/gm, (line, lang) => (keep.includes(lang) ? line : ''));
const after = (src.match(/'\.\/locale\/[^/]+\/\*\.json',/g) || []).length;
if (after !== keep.length) throw new Error(`dashboard locales: expected ${keep.length}, got ${after}`);
fs.writeFileSync(dash, src);

const fork = path.join(root, 'app/javascript/dashboard/i18n/fazer-ai/index.js');
let fsrc = fs.readFileSync(fork, 'utf8');
const glob = "import.meta.glob('./locale/*/*.json'";
if (!fsrc.includes(glob)) throw new Error('fork locale glob not found');
fsrc = fsrc.replace(glob, `import.meta.glob(['${keep.map(l => `./locale/${l}/*.json`).join("', '")}']`);
fs.writeFileSync(fork, fsrc);

console.log(`dashboard locales ${before} -> ${after} (${keep.join(', ')}); fork locales limited too`);

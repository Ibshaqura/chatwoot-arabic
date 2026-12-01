// Renders the ChatX icon into every favicon / app-icon file Chatwoot serves from /public,
// and copies the SVG logos into /public/brand-assets. Usage: node gen-icons.mjs <outDir>
import { mkdirSync, copyFileSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const out = process.argv[2];
const here = dirname(fileURLToPath(import.meta.url));
const icon = readFileSync(join(here, 'icon.svg'));
const badge = readFileSync(join(here, 'icon-badge.svg'));

const plain = {
  'favicon-16x16.png': 16, 'favicon-32x32.png': 32, 'favicon-96x96.png': 96, 'favicon-512x512.png': 512,
  'apple-icon.png': 192, 'apple-icon-precomposed.png': 192,
  'apple-touch-icon.png': 180, 'apple-touch-icon-precomposed.png': 180,
  'ms-icon-70x70.png': 70, 'ms-icon-144x144.png': 144, 'ms-icon-150x150.png': 150, 'ms-icon-310x310.png': 310,
};
for (const s of [57, 60, 72, 76, 114, 120, 144, 152, 180]) plain[`apple-icon-${s}x${s}.png`] = s;
for (const s of [36, 48, 72, 96, 144, 192]) plain[`android-icon-${s}x${s}.png`] = s;
const badged = { 'favicon-badge-16x16.png': 16, 'favicon-badge-32x32.png': 32, 'favicon-badge-96x96.png': 96 };

mkdirSync(join(out, 'brand-assets'), { recursive: true });
const jobs = [
  ...Object.entries(plain).map(([f, s]) => sharp(icon, { density: 300 }).resize(s, s).png().toFile(join(out, f))),
  ...Object.entries(badged).map(([f, s]) => sharp(badge, { density: 300 }).resize(s, s).png().toFile(join(out, f))),
];
await Promise.all(jobs);
await sharp(icon, { density: 300 }).resize(32, 32).toFormat('png').toFile(join(out, 'favicon.png'));
for (const f of ['logo.svg', 'logo_dark.svg', 'logo_ar.svg', 'logo_dark_ar.svg', 'logo_thumbnail.svg']) copyFileSync(join(here, f), join(out, 'brand-assets', f));
console.log(`wrote ${jobs.length + 1} icons and 5 logos to ${out}`);

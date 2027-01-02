// Takes the pictures the lessons use out of the official SJA First Aid Reference Guide, and packs them for the game in assets/guide/. Lesson pictures © St. John Ambulance (https://sja.ca).
//   node tools/guide-pictures.mjs [guide.pdf]     without a file it downloads the guide. Needs python3 with Pillow, and poppler's pdfimages and pdftoppm.
import { mkdirSync, existsSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { LESSONS, packOf } from '../src/lessons/index.js';
const URL_ = 'https://sja.ca/sites/default/files/2025-04/SJA-First-Aid-Reference-Guide-English.pdf', dir = new URL('../.cache/guide/', import.meta.url).pathname; mkdirSync(dir, { recursive: true });
let pdf = process.argv[2]; if (!pdf) { pdf = dir + 'guide.pdf'; if (!existsSync(pdf)) execFileSync('curl', ['-sSfL', '-o', pdf, URL_], { stdio: 'inherit' }); }
const want = {}, names = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.values(v).flatMap(names) : [v ?? []].flat());
for (const [id, parts] of Object.entries(LESSONS)) for (const p of parts) for (const x of [...p.cards, ...p.quiz]) for (const n of names(x.pic)) (want[packOf(id)] ??= new Set()).add(n);
writeFileSync(dir + 'want.json', JSON.stringify(Object.fromEntries(Object.entries(want).map(([k, v]) => [k, [...v].sort()]))));
execFileSync('python3', ['-I', new URL('guide_pictures.py', import.meta.url).pathname, pdf, dir, new URL('../assets/guide/', import.meta.url).pathname], { stdio: 'inherit' });

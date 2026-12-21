// Draws every card (light and dark) into profile/cards/ and writes README.md and a local preview page.
// Run: npm run render      (npm run build fetches your real numbers first)
import { readFile, writeFile, mkdir, readdir, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

import { buildTheme } from './lib/theme.mjs';
import { validateSvg } from './lib/card.mjs';
import { loadFonts } from './lib/font.mjs';
import { loadIcons } from './lib/icons.mjs';
import { avatarGrid } from './lib/avatar.mjs';
import { sampleData } from './lib/sample.mjs';
import { buildLayout, buildReadme, buildPreview } from './lib/readme.mjs';
import { header } from './lib/cards/header.mjs';
import { about } from './lib/cards/about.mjs';
import { stack } from './lib/cards/stack.mjs';
import { stats } from './lib/cards/stats.mjs';
import { languages } from './lib/cards/languages.mjs';
import { streak } from './lib/cards/streak.mjs';
import { projectsHeading, projectCard } from './lib/cards/projects.mjs';
import { linkCard } from './lib/cards/links.mjs';
import { footer } from './lib/cards/footer.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const profileDir = join(root, 'profile');
const cardsDir = join(profileDir, 'cards');

// ---- config ----
const cfg = JSON.parse(await readFile(join(profileDir, 'config.json'), 'utf8'));
for (const key of ['username', 'name', 'role', 'location']) {
  if (!cfg[key]) throw new Error(`profile/config.json is missing "${key}".`);
}
for (const key of ['about', 'stack', 'projects', 'links']) {
  if (!Array.isArray(cfg[key])) throw new Error(`profile/config.json: "${key}" must be a list.`);
}

// ---- data: real if it was fetched, otherwise sample ----
let data = null;
const dataFile = join(profileDir, 'data', 'github.json');
if (existsSync(dataFile)) {
  try {
    const d = JSON.parse(await readFile(dataFile, 'utf8'));
    if (d?.stats && d?.calendar?.days?.length > 7) data = d;
    else console.warn('[render] profile/data/github.json looks incomplete, using sample data.');
  } catch (e) {
    console.warn('[render] Could not read profile/data/github.json, using sample data:', e.message);
  }
}
if (!data) data = sampleData();
console.log(data.isSample ? '[render] Using SAMPLE data. Run "npm run fetch" (with a token) for your real numbers.' : `[render] Using real data fetched ${data.fetchedAt}.`);

// ---- helpers: font, logos, photo ----
const fonts = await loadFonts();
if (fonts.mode === 'none') console.warn('[render] JetBrains Mono could not be embedded (run "npm install"). Cards will use the system monospace font.');
else console.log(`[render] Font embedding: ${fonts.mode}`);
const haveLogos = await loadIcons();
if (!haveLogos) console.warn('[render] simple-icons is not installed (run "npm install"). Tools without a logo get a monogram.');

const photo = join(profileDir, cfg.avatar?.file || 'avatar.jpg');
if (!existsSync(photo)) throw new Error(`Photo not found: ${photo}. Put your photo at profile/${cfg.avatar?.file || 'avatar.jpg'}.`);
const grid = await avatarGrid(photo, cfg.avatar, 40);

// ---- draw ----
await mkdir(cardsDir, { recursive: true });
for (const f of await readdir(cardsDir)) if (f.endsWith('.svg')) await rm(join(cardsDir, f));

const alts = {};
let count = 0;
const sizes = [];
for (const name of ['light', 'dark']) {
  const theme = buildTheme(name, cfg.theme);
  const ctx = { cfg, theme, data, grid };
  const cards = [
    header(ctx),
    about(ctx),
    stack(ctx),
    stats(ctx),
    languages(ctx),
    streak(ctx),
    projectsHeading(ctx),
    ...cfg.projects.map((project, index) => projectCard({ project, index, theme })),
    ...cfg.links.map((link, index) => linkCard({ link, index, theme })),
    footer(ctx),
  ];
  for (const card of cards) {
    const svg = await card.svg(fonts);
    const problems = validateSvg(svg);
    if (problems.length) throw new Error(`${card.id}-${name}.svg is not valid: ${problems.join('; ')}`);
    await writeFile(join(cardsDir, `${card.id}-${name}.svg`), svg);
    alts[card.id] = card.alt;
    sizes.push([`${card.id}-${name}.svg`, Buffer.byteLength(svg)]);
    count++;
  }
}

// ---- README and preview ----
const layout = buildLayout(cfg);
await writeFile(join(root, 'README.md'), buildReadme(layout, alts));
await writeFile(join(profileDir, 'preview.html'), buildPreview(layout, alts));

for (const [file, bytes] of sizes) console.log(`  ${file.padEnd(32)} ${(bytes / 1024).toFixed(1)} KB`);
console.log(`[render] Wrote ${count} SVG cards, README.md and profile/preview.html`);

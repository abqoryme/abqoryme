import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tryImport, unwrapDefault } from './optional.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));

function findFont(weight) {
  const env = process.env[weight === 700 ? 'JB_FONT_BOLD' : 'JB_FONT_REGULAR'];
  if (env && existsSync(env)) return env;
  const f = join(ROOT, 'node_modules/@fontsource/jetbrains-mono/files', `jetbrains-mono-latin-${weight}-normal.woff`);
  return existsSync(f) ? f : null;
}

function pythonSubsetAvailable() {
  const r = spawnSync('python3', ['-I', '-c', 'import fontTools.subset'], { stdio: 'ignore' });
  return r.status === 0;
}

/**
 * JetBrains Mono, cut down to only the letters one card uses, as base64 for @font-face.
 * Normal route: the subset-font package. If it is not installed, falls back to Python fonttools
 * (when present). If neither works, cards use the system monospace font and a warning is printed.
 */
export async function loadFonts() {
  const subsetFont = unwrapDefault(await tryImport('subset-font'));
  const files = { 400: findFont(400), 700: findFont(700) };
  let mode = 'none';
  if (files[400] && typeof subsetFont === 'function') mode = 'subset-font';
  else if (files[400] && pythonSubsetAvailable()) mode = 'fonttools';

  const cache = new Map();

  async function subset(weight, chars) {
    const file = files[weight];
    if (!file) return null;
    const key = weight + ':' + chars;
    if (cache.has(key)) return cache.get(key);
    let out = null;
    if (mode === 'subset-font') {
      const buf = await subsetFont(await readFile(file), chars, { targetFormat: 'woff2' });
      out = { b64: Buffer.from(buf).toString('base64'), mime: 'font/woff2', fmt: 'woff2' };
    } else if (mode === 'fonttools') {
      const dir = await mkdtemp(join(tmpdir(), 'jbsub-'));
      try {
        const textFile = join(dir, 'chars.txt');
        const outFile = join(dir, 'out.woff');
        await writeFile(textFile, chars, 'utf8');
        const r = spawnSync(
          'python3',
          ['-I', '-m', 'fontTools.subset', file, `--text-file=${textFile}`, `--output-file=${outFile}`, '--flavor=woff', '--layout-features=', '--no-hinting'],
          { stdio: 'ignore' }
        );
        if (r.status === 0) out = { b64: (await readFile(outFile)).toString('base64'), mime: 'font/woff', fmt: 'woff' };
      } finally {
        await rm(dir, { recursive: true, force: true });
      }
    }
    cache.set(key, out);
    return out;
  }

  const uniq = (set) => [...new Set([' ', ...set])].sort().join('');

  return {
    mode,
    async css(regular, bold) {
      if (mode === 'none') return '';
      let css = '';
      const reg = await subset(400, uniq(regular));
      if (reg) css += `@font-face{font-family:'JB Mono';font-weight:400;src:url(data:${reg.mime};base64,${reg.b64}) format('${reg.fmt}')}`;
      if (bold.size) {
        const b = await subset(700, uniq(bold));
        if (b) css += `@font-face{font-family:'JB Mono';font-weight:700;src:url(data:${b.mime};base64,${b.b64}) format('${b.fmt}')}`;
      }
      return css;
    },
  };
}

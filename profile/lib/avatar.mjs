import { readFile } from 'node:fs/promises';
import { tryImport, unwrapDefault } from './optional.mjs';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Decode the photo to RGBA. Uses sharp when installed, otherwise pure-JavaScript decoders (jpeg-js, pngjs). */
async function loadRGBA(file) {
  const sharp = process.env.NO_SHARP === '1' ? null : unwrapDefault(await tryImport('sharp'));
  if (sharp) {
    try {
      const { data, info } = await sharp(file).rotate().ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      return { w: info.width, h: info.height, data };
    } catch {
      /* sharp is installed but broken on this device: fall through */
    }
  }
  const buf = await readFile(file);
  const isPng = buf[0] === 0x89 && buf[1] === 0x50;
  const isJpg = buf[0] === 0xff && buf[1] === 0xd8;
  if (isJpg) {
    const jpeg = unwrapDefault(await tryImport('jpeg-js'));
    if (!jpeg) throw new Error('Cannot read the photo: run "npm install" (needs jpeg-js, or sharp).');
    const img = jpeg.decode(buf, { useTArray: true, formatAsRGBA: true });
    return { w: img.width, h: img.height, data: img.data };
  }
  if (isPng) {
    const png = await tryImport('pngjs');
    const PNG = png?.PNG ?? png?.default?.PNG;
    if (!PNG) throw new Error('Cannot read the photo: run "npm install" (needs pngjs, or sharp).');
    const img = PNG.sync.read(buf);
    return { w: img.width, h: img.height, data: img.data };
  }
  throw new Error('The photo must be a JPG or PNG file (or install sharp to use other formats).');
}

/**
 * Turn the photo into an N x N grid: which squares are the person (fg) and how bright each one is (0..1).
 * The plain background is found by flood-filling from the top and side edges, so it becomes empty squares.
 */
export async function avatarGrid(file, cfg = {}, N = 40) {
  const { w, h, data: rgba } = await loadRGBA(file);

  const zoom = Math.max(1, cfg.zoom ?? 1);
  const side = Math.floor(Math.min(w, h) / zoom);
  const left = clamp(Math.round(w * (cfg.focusX ?? 0.5) - side / 2), 0, w - side);
  const top = clamp(Math.round(h * (cfg.focusY ?? 0.45) - side / 2), 0, h - side);

  // crop to a square and shrink to N x N by averaging every pixel inside each cell (white behind transparency)
  const data = new Uint8Array(N * N);
  for (let gy = 0; gy < N; gy++) {
    for (let gx = 0; gx < N; gx++) {
      const x0 = left + Math.floor((gx * side) / N);
      const x1 = Math.max(x0 + 1, left + Math.floor(((gx + 1) * side) / N));
      const y0 = top + Math.floor((gy * side) / N);
      const y1 = Math.max(y0 + 1, top + Math.floor(((gy + 1) * side) / N));
      let sum = 0;
      let n = 0;
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const i = (y * w + x) * 4;
          const a = rgba[i + 3] / 255;
          const r = rgba[i] * a + 255 * (1 - a);
          const g = rgba[i + 1] * a + 255 * (1 - a);
          const b = rgba[i + 2] * a + 255 * (1 - a);
          sum += 0.299 * r + 0.587 * g + 0.114 * b;
          n++;
        }
      }
      data[gy * N + gx] = Math.round(sum / n);
    }
  }

  const px = (x, y) => data[y * N + x];

  // background brightness: median of the top row and the side columns
  const edge = [];
  for (let x = 0; x < N; x++) edge.push(px(x, 0));
  for (let y = 0; y < N; y++) edge.push(px(0, y), px(N - 1, y));
  edge.sort((a, b) => a - b);
  const bg = edge[edge.length >> 1];
  const tol = cfg.bgTolerance ?? 24;

  const isBg = new Uint8Array(N * N);
  const queue = [];
  const seed = (x, y) => {
    const i = y * N + x;
    if (!isBg[i] && Math.abs(data[i] - bg) <= tol) {
      isBg[i] = 1;
      queue.push(i);
    }
  };
  for (let x = 0; x < N; x++) seed(x, 0);
  for (let y = 0; y < N; y++) {
    seed(0, y);
    seed(N - 1, y);
  }
  while (queue.length) {
    const i = queue.pop();
    const x = i % N;
    const y = (i / N) | 0;
    if (x > 0) seed(x - 1, y);
    if (x < N - 1) seed(x + 1, y);
    if (y > 0) seed(x, y - 1);
    if (y < N - 1) seed(x, y + 1);
  }

  // stretch the person's brightness to 0..1 (ignoring the extreme 3% at each end)
  const fgVals = [];
  for (let i = 0; i < N * N; i++) if (!isBg[i]) fgVals.push(data[i]);
  fgVals.sort((a, b) => a - b);
  const lo = fgVals[Math.floor(fgVals.length * 0.03)] ?? 0;
  const hi = fgVals[Math.floor(fgVals.length * 0.97)] ?? 255;
  const span = Math.max(1, hi - lo);

  const fg = new Uint8Array(N * N);
  const lum = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) {
    fg[i] = isBg[i] ? 0 : 1;
    lum[i] = clamp((data[i] - lo) / span, 0, 1);
  }
  return { N, fg, lum };
}

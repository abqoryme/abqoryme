import { tryImport, unwrapDefault } from './optional.mjs';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/**
 * Turn the photo into an N x N grid: which squares are the person (fg) and how bright each one is (0..1).
 * The plain background is found by flood-filling from the top and side edges, so it becomes empty squares.
 */
export async function avatarGrid(file, cfg = {}, N = 40) {
  const sharp = unwrapDefault(await tryImport('sharp'));
  if (!sharp) throw new Error('The "sharp" package is needed to read the photo. Run: npm install');

  const flat = await sharp(file).rotate().flatten({ background: '#ffffff' }).png().toBuffer();
  const { width: w, height: h } = await sharp(flat).metadata();

  const zoom = Math.max(1, cfg.zoom ?? 1);
  const side = Math.floor(Math.min(w, h) / zoom);
  const left = clamp(Math.round(w * (cfg.focusX ?? 0.5) - side / 2), 0, w - side);
  const top = clamp(Math.round(h * (cfg.focusY ?? 0.45) - side / 2), 0, h - side);

  const { data } = await sharp(flat)
    .extract({ left, top, width: side, height: side })
    .resize(N, N, { kernel: 'lanczos3' })
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });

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

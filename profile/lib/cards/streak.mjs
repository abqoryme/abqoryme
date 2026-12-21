import { Card } from '../card.mjs';
import { addDays, compact, daysBetween, fmtDate, fmtRange, monthName, parseYmd, tw } from '../util.mjs';

/** Longest run of days with contributions, and the current run (today may still be empty). */
export function analyzeStreaks(days) {
  let total = 0;
  let best = { len: 0, start: 0, end: -1 };
  let run = 0;
  let runStart = 0;
  days.forEach((d, i) => {
    total += d.count;
    if (d.count > 0) {
      if (run === 0) runStart = i;
      run++;
      if (run > best.len) best = { len: run, start: runStart, end: i };
    } else run = 0;
  });
  let end = days.length - 1;
  if (end >= 0 && days[end].count === 0) end--;
  let i = end;
  while (i >= 0 && days[i].count > 0) i--;
  const cur = end >= 0 && end > i ? { len: end - i, start: i + 1, end } : { len: 0, start: 0, end: -1 };
  return { total, best, cur };
}

/** Streak, full width: the whole year of contributions, then your longest streak lights up day by day. */
export function streak({ theme, data }) {
  const days = data.calendar.days;
  const W = 1280;
  const H = 352;
  const { total, best, cur } = analyzeStreaks(days);
  const first = days[0].date;
  const last = days[days.length - 1].date;

  const c = new Card({
    id: 'streak',
    w: W,
    h: H,
    theme,
    T: 14,
    sample: data.isSample,
    alt:
      `Contribution graph for the last year. ${total} contributions in total, ` +
      `current streak ${cur.len} days, longest streak ${best.len} days.${data.isSample ? ' Sample data.' : ''}`,
  });

  c.add(
    c.text(40, 52, '$', { size: 22, base: 'ac', weight: 700 }),
    c.text(40 + tw('$ ', 22), 52, 'git streak', { size: 22, base: 'tx', weight: 700 })
  );

  // contribution level of each day: quartiles of the days that have contributions
  const nz = days.map((d) => d.count).filter((n) => n > 0).sort((a, b) => a - b);
  const q = (p) => nz[Math.min(nz.length - 1, Math.floor(nz.length * p))] ?? 0;
  const [q1, q2, q3] = [q(0.25), q(0.5), q(0.75)];
  const level = (n) => (n === 0 ? 0 : n <= q1 ? 1 : n <= q2 ? 2 : n <= q3 ? 3 : 4);

  // grid: one column per week (Sunday first), one row per weekday
  const firstDate = parseYmd(first);
  const firstSun = addDays(firstDate, -firstDate.getUTCDay());
  const gx = 40;
  const gy = 128;
  const gp = 16;
  const gs = 13;
  const pos = days.map((d) => {
    const dt = parseYmd(d.date);
    return { col: Math.floor(daysBetween(firstSun, dt) / 7), row: dt.getUTCDay(), dt };
  });

  // month names above the graph
  let lastMonth = -1;
  let lastCol = -10;
  pos.forEach((p) => {
    const m = p.dt.getUTCMonth();
    if (m !== lastMonth && p.col - lastCol >= 3) {
      c.add(c.text(gx + p.col * gp, gy - 12, monthName(p.dt), { size: 12, base: 't2' }));
      lastCol = p.col;
    }
    lastMonth = m;
  });

  days.forEach((d, i) => {
    const { col, row } = pos[i];
    const x = gx + col * gp;
    const y = gy + row * gp;
    const lv = level(d.count);
    c.add(c.sq(x, y, gs, `r${lv}`, { rx: 2.5, anim: lv ? ['pop', col * 0.03 + row * 0.01] : null }));
  });

  // the longest streak lights up one day at a time
  if (best.len > 0) {
    const stepT = Math.min(0.14, 4 / best.len);
    for (let k = 0; k < best.len; k++) {
      const { col, row } = pos[best.start + k];
      c.add(c.sq(gx + col * gp, gy + row * gp, gs, 'hi', { rx: 2.5, anim: ['pop', 3.0 + k * stepT] }));
    }
  }

  // legend and caption under the graph
  let lx = 904;
  const ly = gy + 7 * gp + 22;
  c.add(c.text(lx, ly + 10, 'More', { size: 12, base: 't2', anchor: 'end' }));
  lx -= tw('More', 12) + 10;
  for (let k = 4; k >= 0; k--) {
    c.add(c.sq(lx - gs, ly, gs, `r${k}`, { rx: 2.5 }));
    lx -= gp;
  }
  c.add(c.text(lx - 2, ly + 10, 'Less', { size: 12, base: 't2', anchor: 'end' }));
  c.add(c.text(40, ly + 10, `${compact(total)} contributions in the last year`, { size: 13, base: 't2' }));

  // numbers on the right
  c.add(c.rect(922, 64, 2, H - 128, 'bd'));
  const px = 952;
  const blocks = [
    { label: 'Total contributions', num: total.toLocaleString('en-US'), unit: '', note: fmtRange(first, last) },
    {
      label: 'Current streak',
      num: String(cur.len),
      unit: cur.len === 1 ? ' day' : ' days',
      note: cur.len ? fmtRange(days[cur.start].date, days[cur.end].date) : 'No active streak',
    },
    {
      label: 'Longest streak',
      num: String(best.len),
      unit: best.len === 1 ? ' day' : ' days',
      note: best.len ? fmtRange(days[best.start].date, days[best.end].date) : '-',
    },
  ];
  blocks.forEach((b, i) => {
    const y = 84 + i * 92;
    const parts = [
      c.text(px, y, b.label, { size: 15, base: 't2' }),
      c.text(px, y + 40, b.num, { size: 40, base: 'ac', weight: 700 }),
    ];
    if (b.unit) parts.push(c.text(px + tw(b.num, 40) + 4, y + 40, b.unit, { size: 18, base: 'tx' }));
    parts.push(c.text(px, y + 62, b.note, { size: 13, base: 't2' }));
    c.add(c.g(parts, ['slide', 0.8 + i * 0.3]));
  });

  c.sampleBadge();
  return c;
}

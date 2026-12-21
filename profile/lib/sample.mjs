import { mulberry32, addDays, ymd } from './util.mjs';

/**
 * Made-up numbers, used only until real data is fetched.
 * Every card that uses them shows a small "Sample data" label.
 */
export function sampleData(now = new Date()) {
  const rng = mulberry32(20260101);
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const start = addDays(end, -(end.getUTCDay() + 52 * 7)); // a Sunday, 52 weeks back
  const n = Math.round((end - start) / 86400000) + 1;

  const weekday = [0.35, 0.78, 0.85, 0.9, 0.85, 0.75, 0.4];
  const days = [];
  for (let i = 0; i < n; i++) {
    const d = addDays(start, i);
    const wave = 0.5 + 0.5 * Math.sin(i / 21 + 1);
    const p = weekday[d.getUTCDay()] * (0.35 + 0.65 * wave);
    const count = rng() < p ? 1 + Math.floor(rng() ** 2 * 14) : 0;
    days.push({ date: ymd(d), count });
  }
  // a clear longest streak in the middle of the year, and a current streak at the end
  const s = Math.min(150, n - 60);
  for (let i = s; i < s + 31; i++) days[i].count = Math.max(days[i].count, 1 + Math.floor(rng() * 7));
  days[s - 1].count = 0;
  days[s + 31].count = 0;
  for (let i = n - 9; i < n; i++) days[i].count = Math.max(days[i].count, 1 + Math.floor(rng() * 5));
  days[n - 10].count = 0;

  return {
    isSample: true,
    login: 'sample',
    stats: { commits: 1842, prs: 236, issues: 87, stars: 312, repos: 48 },
    calendar: { days },
    languages: [
      { name: 'JavaScript', size: 412000 },
      { name: 'TypeScript', size: 268000 },
      { name: 'CSS', size: 131000 },
      { name: 'HTML', size: 92000 },
      { name: 'Python', size: 58000 },
      { name: 'Shell', size: 21000 },
      { name: 'Go', size: 18000 },
    ],
  };
}

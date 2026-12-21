// Reads your public GitHub numbers and saves them to profile/data/github.json.
// Needs a GITHUB_TOKEN. Inside GitHub Actions the built-in one is used automatically.
// With no token it prints a message and exits without an error, and the cards use sample data.
import { readFile, writeFile, mkdir } from 'node:fs/promises';

const cfg = JSON.parse(await readFile(new URL('./config.json', import.meta.url), 'utf8'));
const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;

if (!token) {
  console.log('[fetch] No GITHUB_TOKEN found, so nothing was fetched. The cards will use sample data.');
  console.log('[fetch] To fetch your real numbers on your own computer: GITHUB_TOKEN=<token> npm run fetch');
  process.exit(0);
}
if (!cfg.username || cfg.username === 'your-username') {
  console.log('[fetch] Set "username" in profile/config.json first. Nothing was fetched.');
  process.exit(0);
}

const login = cfg.username;

async function gql(query, variables) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'profile-cards',
    },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) throw new Error(`GitHub API answered ${res.status} ${res.statusText}`);
  const json = await res.json();
  if (json.errors?.length) throw new Error(json.errors.map((e) => e.message).join('; '));
  return json.data;
}

try {
  // profile, totals and the contribution calendar for the last year
  const base = await gql(
    `query($login:String!){
      user(login:$login){
        login name createdAt
        followers{ totalCount }
        pullRequests{ totalCount }
        issues{ totalCount }
        repositories(ownerAffiliations:OWNER, isFork:false){ totalCount }
        contributionsCollection{
          contributionCalendar{ totalContributions weeks{ contributionDays{ date contributionCount } } }
        }
      }
    }`,
    { login }
  );
  const u = base.user;

  // stars and language sizes across every repo you own (not forks)
  let stars = 0;
  const langs = new Map();
  let after = null;
  for (let page = 0; page < 10; page++) {
    const r = await gql(
      `query($login:String!,$after:String){
        user(login:$login){
          repositories(ownerAffiliations:OWNER, isFork:false, first:100, after:$after){
            pageInfo{ hasNextPage endCursor }
            nodes{ stargazerCount languages(first:10, orderBy:{field:SIZE, direction:DESC}){ edges{ size node{ name } } } }
          }
        }
      }`,
      { login, after }
    );
    const repos = r.user.repositories;
    for (const n of repos.nodes) {
      stars += n.stargazerCount;
      for (const e of n.languages.edges) langs.set(e.node.name, (langs.get(e.node.name) || 0) + e.size);
    }
    if (!repos.pageInfo.hasNextPage) break;
    after = repos.pageInfo.endCursor;
  }

  // commits: one request per calendar year since the account was created
  let commits = 0;
  const now = new Date();
  for (let y = new Date(u.createdAt).getUTCFullYear(); y <= now.getUTCFullYear(); y++) {
    const from = new Date(Date.UTC(y, 0, 1)).toISOString();
    const to = (y === now.getUTCFullYear() ? now : new Date(Date.UTC(y, 11, 31, 23, 59, 59))).toISOString();
    const r = await gql(
      `query($login:String!,$from:DateTime!,$to:DateTime!){
        user(login:$login){ contributionsCollection(from:$from, to:$to){ totalCommitContributions } }
      }`,
      { login, from, to }
    );
    commits += r.user.contributionsCollection.totalCommitContributions;
  }

  const days = u.contributionsCollection.contributionCalendar.weeks
    .flatMap((w) => w.contributionDays)
    .map((d) => ({ date: d.date, count: d.contributionCount }));

  const data = {
    isSample: false,
    fetchedAt: new Date().toISOString(),
    login: u.login,
    name: u.name,
    followers: u.followers.totalCount,
    stats: {
      commits,
      prs: u.pullRequests.totalCount,
      issues: u.issues.totalCount,
      stars,
      repos: u.repositories.totalCount,
    },
    calendar: { total: u.contributionsCollection.contributionCalendar.totalContributions, days },
    languages: [...langs].map(([name, size]) => ({ name, size })).sort((a, b) => b.size - a.size),
  };

  await mkdir(new URL('./data/', import.meta.url), { recursive: true });
  await writeFile(new URL('./data/github.json', import.meta.url), JSON.stringify(data, null, 2));
  console.log(`[fetch] Saved profile/data/github.json for ${u.login}: ${commits} commits, ${stars} stars, ${days.length} calendar days.`);
} catch (err) {
  console.error('[fetch] Failed:', err.message);
  process.exit(1);
}

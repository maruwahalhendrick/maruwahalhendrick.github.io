import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { validateAtelierManifest } from '../src/protocol/validator.ts';

const ATELIER_PROTOCOL_VERSION = 'maruwahal-atelier/v1';
const REPOS_PATH = 'src/generated/github-repos.json';
const SYNC_OUT_PATH = 'src/generated/atelier-sync.json';
const REPORT_OUT_PATH = 'src/generated/sync-report.json';
const SCHEMA_SRC = 'docs/protocol/atelier.schema.json';
const SCHEMA_PUBLIC = 'public/atelier.schema.json';

// Verified built-in Open R&D flagship repositories (live star/update sync only).
// Any OTHER repo MUST carry a valid root `atelier.json` with `portal: "maruwahal-open-rd"`,
// `publish: true`, and `shelfTier: 0 | 1` — client/unrelated repos are strictly excluded!
const FLAGSHIP_OPEN_RD_REPOS = new Set([
  'pi-tek-edge-agent',
  'edge-llm-thinkpad-benchmark',
  'nemotron-gemini-compare',
  'maruwahal-open-rd',
]);

const TIMEOUT_MS = 4000;
const CONCURRENCY = 6;

async function fetchRawAtelierJson(fullName, branches = ['main', 'master']) {
  for (const branch of branches) {
    const url = `https://raw.githubusercontent.com/${fullName}/${branch}/atelier.json`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'maruwahal-open-rd-protocol/1.0' },
        signal: controller.signal,
      });
      if (!res.ok) continue;
      return { raw: JSON.parse(await res.text()), url, branch };
    } catch {
      // try next branch or skip
    } finally {
      clearTimeout(timer);
    }
  }
  return null;
}

async function fetchRepoContributors(fullName) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const headers = { 'User-Agent': 'maruwahal-open-rd-protocol/1.0', Accept: 'application/vnd.github+json' };
    if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
    const res = await fetch(`https://api.github.com/repos/${fullName}/contributors?per_page=12`, { headers, signal: controller.signal });
    if (!res.ok) return null;
    const arr = await res.json();
    if (!Array.isArray(arr)) return null;
    return arr
      .filter((c) => c && c.login && c.type !== 'Bot')
      .map((c) => ({
        name: c.login,
        github: c.login,
        url: c.html_url || `https://github.com/${c.login}`,
        commits: typeof c.contributions === 'number' ? c.contributions : undefined,
        source: 'github-api',
      }));
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function mapWithConcurrency(items, limit, fn) {
  const results = new Array(items.length);
  let cursor = 0;
  async function worker() {
    while (cursor < items.length) {
      const idx = cursor++;
      results[idx] = await fn(items[idx], idx);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));
  return results;
}

async function main() {
  if (!existsSync(REPOS_PATH)) {
    throw new Error(`Missing ${REPOS_PATH}. Run scripts/sync-github.mjs first.`);
  }

  const repoPayload = JSON.parse(readFileSync(REPOS_PATH, 'utf8'));
  const repos = Array.isArray(repoPayload.repos) ? repoPayload.repos : [];

  const prevByFullName = new Map();
  if (existsSync(SYNC_OUT_PATH)) {
    try {
      const prev = JSON.parse(readFileSync(SYNC_OUT_PATH, 'utf8'));
      for (const e of prev?.entries || []) {
        if (e?.repo?.fullName) prevByFullName.set(e.repo.fullName, e);
      }
    } catch {
      // ignore corrupted cache
    }
  }

  const skipNetwork = process.env.ATELIER_OFFLINE === '1';
  const validationFailures = [];

  const scanned = await mapWithConcurrency(repos, CONCURRENCY, async (repo) => {
    const prevEntry = prevByFullName.get(repo.fullName);
    const resolveContribs = async () => {
      if (skipNetwork) return prevEntry?.githubContributors || [];
      const live = await fetchRepoContributors(repo.fullName);
      return live && live.length ? live : (prevEntry?.githubContributors || []);
    };

    if (!skipNetwork && repo.fullName) {
      const fetched = await fetchRawAtelierJson(repo.fullName);
      if (fetched) {
        const checked = validateAtelierManifest(fetched.raw);
        if (checked.valid && checked.manifest) {
          if (!checked.manifest.publish) return null; // explicit opt-out draft
          return {
            repo,
            manifest: checked.manifest,
            manifestSource: 'remote-raw',
            branch: fetched.branch,
            githubContributors: await resolveContribs(),
            validationErrors: [],
          };
        }
        validationFailures.push({ repo: repo.fullName, errors: checked.errors });
        if (FLAGSHIP_OPEN_RD_REPOS.has(repo.name)) {
          return { repo, manifest: null, manifestSource: 'flagship-builtin', githubContributors: await resolveContribs(), validationErrors: checked.errors };
        }
        return null;
      }
    }

    if (skipNetwork && prevEntry?.manifestSource === 'remote-raw' && prevEntry?.manifest?.publish) {
      return prevEntry;
    }

    if (FLAGSHIP_OPEN_RD_REPOS.has(repo.name)) {
      return { repo, manifest: null, manifestSource: 'flagship-builtin', githubContributors: await resolveContribs(), validationErrors: [] };
    }

    return null; // STRICT OPT-IN GATE: exclude repos without valid atelier.json!
  });

  const entries = scanned.filter(Boolean);

  const payload = {
    protocol: ATELIER_PROTOCOL_VERSION,
    syncedAt: new Date().toISOString(),
    username: repoPayload.username || 'maruwahalhendrick',
    source: repoPayload.source || 'github-api',
    entries,
  };

  mkdirSync(path.dirname(SYNC_OUT_PATH), { recursive: true });
  writeFileSync(SYNC_OUT_PATH, JSON.stringify(payload, null, 2) + '\n');

  const remoteCount = entries.filter((e) => e.manifestSource === 'remote-raw').length;
  const flagshipCount = entries.filter((e) => e.manifestSource === 'flagship-builtin').length;
  const excludedCount = repos.length - entries.length;

  const report = {
    protocol: ATELIER_PROTOCOL_VERSION,
    gateMode: 'strict-opt-in (portal="maruwahal-open-rd" && publish=true && shelfTier in [0,1])',
    syncedAt: payload.syncedAt,
    scannedGithubRepos: repos.length,
    includedEntries: entries.length,
    protocolManifestsLoaded: remoteCount,
    flagshipBuiltinsSynced: flagshipCount,
    excludedNonProtocolRepos: excludedCount,
    validationFailures,
  };
  writeFileSync(REPORT_OUT_PATH, JSON.stringify(report, null, 2) + '\n');

  if (existsSync(SCHEMA_SRC)) {
    mkdirSync(path.dirname(SCHEMA_PUBLIC), { recursive: true });
    copyFileSync(SCHEMA_SRC, SCHEMA_PUBLIC);
  }

  console.log(
    `atelier-sync (${ATELIER_PROTOCOL_VERSION}, strict-opt-in): ${entries.length} included (${remoteCount} atelier.json, ${flagshipCount} flagship), ${excludedCount} excluded -> ${SYNC_OUT_PATH}`
  );
}

main().catch((err) => {
  console.error(`fatal sync-atelier: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});

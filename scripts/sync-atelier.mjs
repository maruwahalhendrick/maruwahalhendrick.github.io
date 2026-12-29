import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { validateAtelierManifest } from '../src/protocol/validator.ts';

const ATELIER_PROTOCOL_VERSION = 'maruwahal-atelier/v1';

const REPOS_PATH = 'src/generated/github-repos.json';
const SYNC_OUT_PATH = 'src/generated/atelier-sync.json';
const REPORT_OUT_PATH = 'src/generated/sync-report.json';
const SCHEMA_SRC = 'docs/protocol/atelier.schema.json';
const SCHEMA_PUBLIC = 'public/atelier.schema.json';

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
      if (res.status === 404) continue;
      if (!res.ok) continue;
      const text = await res.text();
      return { raw: JSON.parse(text), url, branch };
    } catch {
      // network error or parse error -> try next branch or graceful fallback
    } finally {
      clearTimeout(timer);
    }
  }
  return null;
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

  const workers = Array.from({ length: Math.min(limit, items.length) }, () => worker());
  await Promise.all(workers);
  return results;
}

async function main() {
  if (!existsSync(REPOS_PATH)) {
    throw new Error(`Missing ${REPOS_PATH}. Run scripts/sync-github.mjs first.`);
  }

  const repoPayload = JSON.parse(readFileSync(REPOS_PATH, 'utf8'));
  const repos = Array.isArray(repoPayload.repos) ? repoPayload.repos : [];

  // Preserve any previously fetched remote manifests if offline/rate-limited
  const prevByFullName = new Map();
  if (existsSync(SYNC_OUT_PATH)) {
    try {
      const prev = JSON.parse(readFileSync(SYNC_OUT_PATH, 'utf8'));
      if (Array.isArray(prev?.entries)) {
        for (const e of prev.entries) {
          if (e?.repo?.fullName && e?.manifestSource === 'remote-raw' && e?.manifest) {
            prevByFullName.set(e.repo.fullName, e.manifest);
          }
        }
      }
    } catch {
      // ignore corrupted previous file
    }
  }

  const skipNetwork = process.env.ATELIER_OFFLINE === '1';

  const entries = await mapWithConcurrency(repos, CONCURRENCY, async (repo) => {
    if (!skipNetwork && repo.fullName) {
      const fetched = await fetchRawAtelierJson(repo.fullName);
      if (fetched) {
        const checked = validateAtelierManifest(fetched.raw);
        if (checked.valid && checked.manifest) {
          return {
            repo,
            manifest: checked.manifest,
            manifestSource: 'remote-raw',
            validationErrors: [],
          };
        }
        return {
          repo,
          manifest: null,
          manifestSource: 'github-fallback',
          validationErrors: checked.errors,
        };
      }
    }

    // Preserve previous validated remote manifest if offline
    if (skipNetwork && prevByFullName.has(repo.fullName)) {
      return {
        repo,
        manifest: prevByFullName.get(repo.fullName),
        manifestSource: 'remote-raw',
        validationErrors: [],
      };
    }

    return {
      repo,
      manifest: null,
      manifestSource: 'github-fallback',
      validationErrors: [],
    };
  });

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
  const invalidCount = entries.filter((e) => e.validationErrors.length > 0).length;

  const report = {
    protocol: ATELIER_PROTOCOL_VERSION,
    syncedAt: payload.syncedAt,
    totalRepos: entries.length,
    protocolManifestsLoaded: remoteCount,
    fallbackRepos: entries.length - remoteCount,
    validationFailures: entries
      .filter((e) => e.validationErrors.length > 0)
      .map((e) => ({ repo: e.repo.fullName, errors: e.validationErrors })),
  };
  writeFileSync(REPORT_OUT_PATH, JSON.stringify(report, null, 2) + '\n');

  if (existsSync(SCHEMA_SRC)) {
    mkdirSync(path.dirname(SCHEMA_PUBLIC), { recursive: true });
    copyFileSync(SCHEMA_SRC, SCHEMA_PUBLIC);
  }

  console.log(
    `atelier-sync (${ATELIER_PROTOCOL_VERSION}): ${entries.length} repos (${remoteCount} remote atelier.json, ${invalidCount} invalid) -> ${SYNC_OUT_PATH}`
  );
}

main().catch((err) => {
  console.error(`fatal sync-atelier: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});

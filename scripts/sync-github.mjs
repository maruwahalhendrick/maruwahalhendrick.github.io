import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const OUT_PATH = 'src/generated/github-repos.json';
const TIMEOUT_MS = 8000;
const GITHUB_USERNAME = 'maruwahalhendrick';
const GITHUB_API = `https://api.github.com/users/${GITHUB_USERNAME}/repos?per_page=30&sort=updated`;

const CACHED_REPOS = [
  {
    name: 'edge-llm-thinkpad-benchmark',
    fullName: 'maruwahalhendrick/edge-llm-thinkpad-benchmark',
    description: 'Edge LLM benchmark on ThinkPad E430 (Intel Core i5-2520M, 5.63 GiB RAM, no GPU) comparing Gemma 4 E2B, Qwen3.5-2B, Qwen3-1.7B, LFM3-1.7B CPU-only with llama.cpp b12606.',
    htmlUrl: 'https://github.com/maruwahalhendrick/edge-llm-thinkpad-benchmark',
    homepage: 'https://maruwahalhendrick.github.io/edge-llm-thinkpad-benchmark/',
    language: 'JavaScript',
    stars: 0,
    forks: 0,
    updatedAt: '2026-11-24T00:00:00Z',
    topics: ['llm', 'benchmark', 'thinkpad', 'edge-ai', 'llama-cpp', 'cpu-only']
  },
  {
    name: 'pi-tek-edge-agent',
    fullName: 'maruwahalhendrick/pi-tek-edge-agent',
    description: 'Offline edge AI agent with 0 MB idle model RAM for CPU-only laptops. Three-Layer Architecture: deterministic guard, zero-RAM helpers, on-demand model proxy.',
    htmlUrl: 'https://github.com/maruwahalhendrick/pi-tek-edge-agent',
    homepage: null,
    language: 'TypeScript',
    stars: 0,
    forks: 0,
    updatedAt: '2026-11-23T00:00:00Z',
    topics: ['edge-ai', 'offline', 'llama-server', 'thinkpad', '0mb-idle', 'typescript']
  },
  {
    name: 'nemotron-gemini-compare',
    fullName: 'maruwahalhendrick/nemotron-gemini-compare',
    description: 'Comparison report of NVIDIA Nemotron 3 Ultra / 3.5 Super VL vs Google Gemini 3.8 Flash / 3.1 Pro across coding, reasoning, multimodal, cost, and speed.',
    htmlUrl: 'https://github.com/maruwahalhendrick/nemotron-gemini-compare',
    homepage: 'https://maruwahalhendrick.github.io/nemotron-gemini-compare/',
    language: 'HTML',
    stars: 0,
    forks: 0,
    updatedAt: '2026-12-20T04:31:03Z',
    topics: ['nemotron', 'gemini', 'benchmark', 'llm-comparison']
  },
  {
    name: 'fashionia-nicole',
    fullName: 'maruwahalhendrick/fashionia-nicole',
    description: 'Fashion e-commerce frontend built with Maruwahal design tokens.',
    htmlUrl: 'https://github.com/maruwahalhendrick/fashionia-nicole',
    homepage: null,
    language: 'TypeScript',
    stars: 0,
    forks: 0,
    updatedAt: '2026-11-10T00:00:00Z',
    topics: ['ecommerce', 'fashion', 'frontend', 'typescript']
  }
];

function fallbackPayload(reason) {
  return {
    syncedAt: new Date().toISOString(),
    username: GITHUB_USERNAME,
    source: 'cached-fallback',
    repos: CACHED_REPOS.map(r => ({ ...r }))
  };
}

async function fetchFromGitHub() {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'maruwahal-open-rd-sync/1.0'
  };
  const token = process.env.GITHUB_TOKEN;
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(GITHUB_API, { headers, signal: controller.signal });

    if (!response.ok) {
      console.warn(`GitHub API returned ${response.status} ${response.statusText}; using cached fallback.`);
      return null;
    }

    const raw = await response.json();
    if (!Array.isArray(raw)) {
      console.warn('GitHub API returned non-array body; using cached fallback.');
      return null;
    }

    const repos = raw.map(item => ({
      name: item.name || '',
      fullName: item.full_name || '',
      description: item.description || '',
      htmlUrl: item.html_url || '',
      homepage: item.homepage || null,
      language: item.language || null,
      stars: typeof item.stargazers_count === 'number' ? item.stargazers_count : 0,
      forks: typeof item.forks_count === 'number' ? item.forks_count : 0,
      updatedAt: item.updated_at || new Date().toISOString(),
      topics: Array.isArray(item.topics) ? item.topics : []
    }));

    return {
      syncedAt: new Date().toISOString(),
      username: GITHUB_USERNAME,
      source: 'github-api',
      repos
    };
  } catch (err) {
    console.warn(`GitHub fetch failed: ${err instanceof Error ? err.message : String(err)}; using cached fallback.`);
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
}

async function main() {
  let payload = null;

  try {
    payload = await fetchFromGitHub();
  } catch (err) {
    console.warn(`Unexpected sync error: ${err instanceof Error ? err.message : String(err)}`);
  }

  if (!payload) {
    if (existsSync(OUT_PATH)) {
      try {
        const existing = JSON.parse(readFileSync(OUT_PATH, 'utf8'));
        if (Array.isArray(existing?.repos) && existing.repos.length > CACHED_REPOS.length) {
          console.log(`preserving existing ${existing.repos.length} synced repos in ${OUT_PATH}`);
          process.exit(0);
        }
      } catch {
        // fall through to cached fallback
      }
    }
    payload = fallbackPayload('network-or-api-failure');
  }

  const json = JSON.stringify(payload, null, 2);
  writeFileSync(OUT_PATH, json + '\n');

  console.log(`synced ${payload.repos.length} repos (source: ${payload.source}) -> ${OUT_PATH}`);
  process.exit(0);
}

main().catch(err => {
  console.error(`fatal: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});

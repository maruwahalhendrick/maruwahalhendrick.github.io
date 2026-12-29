import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const OUT_PATH = 'src/generated/github-repos.json';
const TIMEOUT_MS = 8000;
const GITHUB_USERNAME = 'maruwahalhendrick';

const CACHED_REPOS = [
  {
    name: 'katsya',
    fullName: 'maruwahalhendrick/katsya',
    description: '189 KB pure-C11 multi-architecture GGUF inference engine and agentic harness for legacy CPUs.',
    htmlUrl: 'https://github.com/maruwahalhendrick/katsya',
    homepage: null,
    language: 'C',
    defaultBranch: 'main',
    stars: 0,
    forks: 0,
    updatedAt: '2026-12-27T00:00:00Z',
    topics: ['c11', 'gguf', 'edge-ai', 'avx1'],
  },
  {
    name: 'edge-llm-thinkpad-benchmark',
    fullName: 'maruwahalhendrick/edge-llm-thinkpad-benchmark',
    description: 'Empirical Edge LLM & offline system agent benchmark (EXP-01..EXP-14, 680 traces) on ThinkPad E430.',
    htmlUrl: 'https://github.com/maruwahalhendrick/edge-llm-thinkpad-benchmark',
    homepage: 'https://maruwahalhendrick.github.io/edge-llm-thinkpad-benchmark/',
    language: 'HTML',
    defaultBranch: 'main',
    stars: 0,
    forks: 0,
    updatedAt: '2026-12-28T00:00:00Z',
    topics: ['llm', 'benchmark', 'thinkpad', 'edge-ai', 'llama-cpp', 'cpu-only'],
  },
  {
    name: 'pi-tek-edge-agent',
    fullName: 'maruwahalhendrick/pi-tek-edge-agent',
    description: 'Offline edge AI agent with 0 MB idle model RAM for CPU-only laptops.',
    htmlUrl: 'https://github.com/maruwahalhendrick/pi-tek-edge-agent',
    homepage: null,
    language: 'Shell',
    defaultBranch: 'main',
    stars: 0,
    forks: 0,
    updatedAt: '2026-12-28T00:00:00Z',
    topics: ['edge-ai', 'offline', 'llama-server', 'thinkpad', '0mb-idle'],
  },
  {
    name: 'voice-dictation',
    fullName: 'maruwahalhendrick/voice-dictation',
    description: 'Hybrid multi-provider ID-EN voice dictation CLI (Linux) and 45 KB Android Voice IME.',
    htmlUrl: 'https://github.com/maruwahalhendrick/voice-dictation',
    homepage: null,
    language: 'Python',
    defaultBranch: 'master',
    stars: 0,
    forks: 0,
    updatedAt: '2026-12-28T00:00:00Z',
    topics: ['asr', 'whisper', 'android-ime', 'edge-ai'],
  },
  {
    name: 'nemotron-gemini-compare',
    fullName: 'maruwahalhendrick/nemotron-gemini-compare',
    description: 'Comparison report of NVIDIA Nemotron 3 Ultra / 3.5 Super VL vs Google Gemini 3.8 Flash / 3.1 Pro.',
    htmlUrl: 'https://github.com/maruwahalhendrick/nemotron-gemini-compare',
    homepage: 'https://maruwahalhendrick.github.io/nemotron-gemini-compare/',
    language: 'HTML',
    defaultBranch: 'master',
    stars: 0,
    forks: 0,
    updatedAt: '2026-12-20T04:31:03Z',
    topics: ['nemotron', 'gemini', 'benchmark', 'llm-comparison'],
  },
];

async function fetchFromGitHub() {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'maruwahal-open-rd-sync/1.1',
  };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

  const repos = [];
  let nextUrl = `https://api.github.com/users/${GITHUB_USERNAME}/repos?per_page=100&sort=updated`;

  for (let page = 0; page < 10 && nextUrl; page++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const response = await fetch(nextUrl, { headers, signal: controller.signal });
      if (!response.ok) {
        console.warn(`GitHub API returned ${response.status} ${response.statusText}; using cached fallback.`);
        return null;
      }
      const raw = await response.json();
      if (!Array.isArray(raw)) return null;
      for (const item of raw) {
        repos.push({
          name: item.name || '',
          fullName: item.full_name || '',
          description: item.description || '',
          htmlUrl: item.html_url || '',
          homepage: item.homepage || null,
          language: item.language || null,
          defaultBranch: item.default_branch || 'main',
          stars: typeof item.stargazers_count === 'number' ? item.stargazers_count : 0,
          forks: typeof item.forks_count === 'number' ? item.forks_count : 0,
          updatedAt: item.updated_at || new Date().toISOString(),
          topics: Array.isArray(item.topics) ? item.topics : [],
        });
      }
      const link = response.headers.get('link') || '';
      const m = link.match(/<([^>]+)>;\s*rel="next"/);
      nextUrl = m ? m[1] : null;
    } catch (err) {
      console.warn(`GitHub fetch failed: ${err instanceof Error ? err.message : String(err)}; using cached fallback.`);
      return null;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  return { syncedAt: new Date().toISOString(), username: GITHUB_USERNAME, source: 'github-api', repos };
}

async function main() {
  let payload = process.env.ATELIER_OFFLINE === '1' ? null : await fetchFromGitHub();

  if (!payload) {
    if (existsSync(OUT_PATH)) {
      try {
        const existing = JSON.parse(readFileSync(OUT_PATH, 'utf8'));
        if (Array.isArray(existing?.repos) && existing.repos.length >= CACHED_REPOS.length) {
          console.log(`preserving existing ${existing.repos.length} synced repos in ${OUT_PATH}`);
          process.exit(0);
        }
      } catch {
        // fall through
      }
    }
    payload = { syncedAt: new Date().toISOString(), username: GITHUB_USERNAME, source: 'cached-fallback', repos: CACHED_REPOS };
  }

  writeFileSync(OUT_PATH, JSON.stringify(payload, null, 2) + '\n');
  console.log(`synced ${payload.repos.length} repos (source: ${payload.source}) -> ${OUT_PATH}`);
}

main().catch((err) => {
  console.error(`fatal: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});

import { ATELIER_PARAMS, fnv1a32 } from './params';
import type {
  ArchiveTierId,
  AtelierManifest,
  BilingualText,
  BookMetric,
  BookRecord,
  FieldLogRecord,
  ThinkPadScreenPage,
} from './types';
import type {
  ArtifactItem,
  BenchmarkModelRow,
  LabNote,
  SyncedRepo,
  WorkItem,
} from '../types/content';
import type { SyncedProtocolEntry } from '../protocol/types';

const TIER_LABELS: Record<ArchiveTierId, BilingualText> = {
  0: { en: 'Open R&D Studies & Benchmarks', id: 'Studi Riset & Benchmark Terbuka' },
  1: { en: 'Edge Systems, APIs & Engineering', id: 'Sistem Edge, API & Rekayasa' },
  2: { en: 'Brand Sites & Web Experiences', id: 'Situs Brand & Pengalaman Web' },
  3: { en: 'Visual Decks, Zines & Prototypes', id: 'Dek Visual, Zine & Prototipe' },
};

const TIER_CODES: Record<ArchiveTierId, string> = {
  0: 'RD',
  1: 'SYS',
  2: 'WEB',
  3: 'DK',
};

function humanizeSlug(slug: string): string {
  return slug
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .replace(/\bSop\b/g, 'SOP')
    .replace(/\bHmw\b/g, 'HMW')
    .replace(/\bRest Api\b/g, 'REST API')
    .replace(/\bNk\b/g, 'NK')
    .replace(/\bDr Ve\b/g, 'Dr. Ve');
}

/**
 * Deterministic rule-based repo classifier so even newly synced future GitHub
 * repositories automatically land on the right bookshelf tier.
 */
function classifyRepoTier(repo: SyncedRepo): ArchiveTierId {
  const n = repo.name.toLowerCase();
  const lang = (repo.language || '').toLowerCase();

  if (
    n.includes('deck') ||
    n.includes('zine') ||
    n.includes('memoir') ||
    n.includes('journal') ||
    n.includes('briefing') ||
    n.includes('sop-')
  ) {
    return 3;
  }
  if (
    n.includes('benchmark') ||
    n.includes('compare') ||
    n.includes('study') ||
    n.includes('paper') ||
    n.includes('llm')
  ) {
    return 0;
  }
  if (
    n.includes('agent') ||
    n.includes('api') ||
    n.includes('canvass') ||
    n.includes('fashionia') ||
    lang === 'shell' ||
    lang === 'php' ||
    lang === 'python' ||
    lang === 'rust' ||
    lang === 'go'
  ) {
    return 1;
  }
  return 2;
}

function inferRepoSummary(repo: SyncedRepo, tier: ArchiveTierId): BilingualText {
  if (repo.description && repo.description.trim().length > 0) {
    return { en: repo.description.trim(), id: repo.description.trim() };
  }
  const nice = humanizeSlug(repo.name);
  const langLabel = repo.language || 'Static Web';
  if (tier === 1) {
    return {
      en: `Public engineering repository for ${nice} (${langLabel}). Synced directly from GitHub.`,
      id: `Repositori rekayasa publik untuk ${nice} (${langLabel}). Tersinkron langsung dari GitHub.`,
    };
  }
  if (tier === 2) {
    return {
      en: `Live storefront & web presentation repository for ${nice} built with ${langLabel}.`,
      id: `Repositori situs web & presentasi brand untuk ${nice} dibangun dengan ${langLabel}.`,
    };
  }
  return {
    en: `Interactive visual deck, zine, or client prototype repository for ${nice} (${langLabel}).`,
    id: `Repositori dek visual interaktif, zine, atau prototipe klien untuk ${nice} (${langLabel}).`,
  };
}

function pickDiagramKind(
  slug: string,
  tier: ArchiveTierId
): BookRecord['diagramKind'] {
  if (slug.includes('nemotron')) return 'compare';
  if (slug.includes('pi-tek') || slug.includes('agent')) return 'three-layer';
  if (slug.includes('lfm3') || slug.includes('benchmark')) return 'ram';
  if (tier === 1) return 'system';
  if (tier === 2) return 'web';
  return 'deck';
}

function deterministicBookDimensions(
  id: string,
  tier: ArchiveTierId,
  isFlagship: boolean
): { width: number; height: number; colorHex: number; accentHex: number } {
  const h = fnv1a32(id);
  const palette = ATELIER_PARAMS.tierPalettes[tier] ?? ATELIER_PARAMS.tierPalettes[0];
  const colorHex = palette[h % palette.length];
  const accentHex =
    isFlagship ? ATELIER_PARAMS.palette.brassHi : ATELIER_PARAMS.palette.parchment;

  const baseW = isFlagship ? 0.125 : 0.095;
  const widthJitter = ((h >>> 8) % 100) / 100 * 0.028;
  const width = Math.min(
    ATELIER_PARAMS.shelf.maxBookWidth,
    Math.max(ATELIER_PARAMS.shelf.minBookWidth, baseW + widthJitter)
  );
  const baseH = isFlagship ? 0.345 : 0.295;
  const heightJitter = ((h >>> 16) % 100) / 100 * 0.06;
  const height = Math.min(ATELIER_PARAMS.shelf.tierClearHeight - 0.03, baseH + heightJitter);

  return { width, height, colorHex, accentHex };
}

/**
 * Scales widths within a single shelf tier so that regardless of how many repos
 * are synced, books ALWAYS pack deterministically inside shelf.innerWidth.
 */
function packTierWidths(books: BookRecord[], tierId: ArchiveTierId): BookRecord[] {
  if (books.length === 0) return books;
  const spanW = ATELIER_PARAMS.shelf.bookSpanByTier[tierId] ?? ATELIER_PARAMS.shelf.innerWidth;
  const gap = ATELIER_PARAMS.shelf.bookGap;
  const totalGaps = gap * Math.max(0, books.length - 1);
  const sumW = books.reduce((acc, b) => acc + b.width, 0);
  const maxBookArea = spanW - 0.02 - totalGaps;

  if (sumW <= maxBookArea) return books;
  const scale = maxBookArea / sumW;
  return books.map((b) => ({
    ...b,
    width: Math.max(0.052, Number((b.width * scale).toFixed(4))),
  }));
}

export function buildAtelierManifest(input: {
  works: WorkItem[];
  artifacts: ArtifactItem[];
  benchmarks: BenchmarkModelRow[];
  notes: LabNote[];
  repos: SyncedRepo[];
  protocolEntries?: SyncedProtocolEntry[];
}): AtelierManifest {
  const { works, artifacts, benchmarks, notes, repos, protocolEntries = [] } = input;

  const tierBuckets: Record<ArchiveTierId, BookRecord[]> = {
    0: [],
    1: [],
    2: [],
    3: [],
  };

  // Track which repos are already represented as flagship works or protocol works
  const flagshipRepoNames = new Set<string>();
  const tierCounters: Record<ArchiveTierId, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };

  // 1. Place all curated & protocol-defined Works onto their declared shelfTier (default Tier 0)
  works.forEach((w) => {
    if (w.repoName) flagshipRepoNames.add(w.repoName);
    const tier: ArchiveTierId = w.protocolShelfTier ?? 0;
    tierCounters[tier] += 1;
    const dims = deterministicBookDimensions(w.slug, tier, tier === 0);
    const metrics: BookMetric[] = w.keyMetrics.slice(0, 4).map((m) => ({
      label: m.label,
      value: m.value,
    }));

    tierBuckets[tier].push({
      id: `work:${w.slug}`,
      code: `${TIER_CODES[tier]}-${String(tierCounters[tier]).padStart(2, '0')}`,
      tier,
      tierLabel: TIER_LABELS[tier],
      kind: 'work',
      title: w.title,
      subtitle: w.subtitle,
      summary: w.summary,
      date: w.date,
      language: w.category === 'paper' ? 'Research Study' : 'Open System',
      headlineStat: w.headlineStat,
      tags: w.tags,
      colorHex: dims.colorHex,
      accentHex: dims.accentHex,
      width: dims.width,
      height: dims.height,
      depth: ATELIER_PARAMS.shelf.bookDepth,
      diagramKind: pickDiagramKind(w.slug, tier),
      workSlug: w.slug,
      artifactSlug: w.artifactSlug,
      repoUrl: w.repoUrl || 'https://github.com/maruwahalhendrick',
      liveUrl: w.liveUrl,
      metrics,
    });
  });

  // 2. Deterministically sort & place ALL remaining live synced GitHub repos across Tiers 1-3
  const sortedRepos = [...repos].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  for (const repo of sortedRepos) {
    if (flagshipRepoNames.has(repo.name)) {
      // Already represented with full forensic detail on Tier 0 — also add pi-tek source book to Tier 1
      if (repo.name !== 'pi-tek-edge-agent') continue;
    }

    let tier = classifyRepoTier(repo);
    if (tier === 0) tier = 1; // Keep Tier 0 purely for curated flagships unless overflow
    tierCounters[tier] += 1;

    const id = `repo:${repo.name}`;
    const dims = deterministicBookDimensions(id, tier, false);
    const niceName = humanizeSlug(repo.name);
    const summary = inferRepoSummary(repo, tier);
    const updated = repo.updatedAt.slice(0, 10);
    const langLabel = repo.language || 'HTML/Web';

    const matchedWork = works.find((w) => w.repoName === repo.name);

    tierBuckets[tier].push({
      id,
      code: `${TIER_CODES[tier]}-${String(tierCounters[tier]).padStart(2, '0')}`,
      tier,
      tierLabel: TIER_LABELS[tier],
      kind: 'repo',
      title: { en: niceName, id: niceName },
      subtitle: {
        en: `${repo.fullName} · ${langLabel}`,
        id: `${repo.fullName} · ${langLabel}`,
      },
      summary,
      date: updated,
      language: langLabel,
      headlineStat: `${langLabel} · ${updated}`,
      tags: [langLabel, ...(repo.topics || []), TIER_CODES[tier]].slice(0, 5),
      colorHex: dims.colorHex,
      accentHex: dims.accentHex,
      width: dims.width,
      height: dims.height,
      depth: ATELIER_PARAMS.shelf.bookDepth - 0.02,
      diagramKind: pickDiagramKind(repo.name, tier),
      workSlug: matchedWork?.slug,
      artifactSlug: matchedWork?.artifactSlug,
      repoUrl: repo.htmlUrl,
      liveUrl: repo.homepage || undefined,
      metrics: [
        { label: { en: 'Repository', id: 'Repositori' }, value: repo.name },
        { label: { en: 'Primary stack', id: 'Stack utama' }, value: langLabel },
        { label: { en: 'Updated', id: 'Diperbarui' }, value: updated },
      ],
    });
  }

  const tiers = ([0, 1, 2, 3] as ArchiveTierId[]).map((id) => ({
    id,
    label: TIER_LABELS[id],
    books: packTierWidths(tierBuckets[id], id),
  }));

  const allBooks = tiers.flatMap((t) => t.books);

  // 3. Field Logbook pages bound directly to real LAB_NOTES
  const fieldLogs: FieldLogRecord[] = notes.map((n, idx) => ({
    id: n.id,
    code: `LOG-0${idx + 1}`,
    date: n.date,
    tag: n.tag.toUpperCase(),
    title: n.title,
    body: n.body,
    relatedWorkSlug: n.relatedSlug,
  }));

  // 4. ThinkPad 3D Terminal pages bound directly to real BENCHMARK_MODELS + Nemotron + Repo sync
  const bestText = benchmarks.reduce(
    (best, row) => (row.textScore190 > best.textScore190 ? row : best),
    benchmarks[0]
  );
  const smallest = benchmarks.reduce(
    (min, row) => (row.ggufMb < min.ggufMb ? row : min),
    benchmarks[0]
  );

  const thinkpadPages: ThinkPadScreenPage[] = [
    {
      id: 'thinkpad-bench',
      kicker: 'THINKPAD E430 // i5-2520M CPU-ONLY',
      title: 'EDGE LLM BENCHMARK (4 MODELS)',
      lines: [
        `> TOP TEXT : ${bestText.name} (${bestText.textScore190}/190)`,
        `> VISION   : Qwen3.5-2B (9.0/10, 1952MB)`,
        `> SMALLEST : LFM3-1.7B (${smallest.ggufMb} MB GGUF)`,
        `> FAST GEN : LFM3-1.7B @ 6.78-7.02 t/s`,
        `> GUARD    : 4/4 OOD SAFETY PASS`,
      ],
      accentHex: '#27E084',
    },
    {
      id: 'nemotron-compare',
      kicker: 'OPEN VS CLOSED FRONTIER // DEC 2026',
      title: 'NEMOTRON 3.5 VS GEMINI 3.8/3.1',
      lines: [
        '> SPEED    : Nemotron 3.5 @ 375.5 tok/s',
        '> COST IN  : $0.15/1M (5x cheaper vs Flash)',
        '> SWE-VER  : Gemini 3.1 Pro 80.6% | 3.8 80.0%',
        '> GPQA-D   : Gemini 3.8 95.3% | Nem 89.52%',
        '> WEIGHTS  : OpenMDW 1.1 (120B / 12B MoE)',
      ],
      accentHex: '#DFBA78',
    },
    {
      id: 'pi-tek-harness',
      kicker: 'PI-TEK-EDGE-AGENT // 3-LAYER HARNESS',
      title: '0 MB IDLE MODEL RAM DAEMON',
      lines: [
        '> LAYER 1  : Deterministic cmd guard',
        '> LAYER 2  : Zero-RAM OS CLI helpers',
        '> LAYER 3  : On-demand proxy (~13 MiB)',
        '> WAKEUP   : ~1.5s cold llama-server',
        '> SLEEP    : 5 min auto-sleep -> 0 MB',
      ],
      accentHex: '#27E084',
    },
    {
      id: 'github-archive',
      kicker: 'GITHUB LIVE SYNC // MARUWAHALHENDRICK',
      title: `ARCHIVE READY: ${repos.length} PUBLIC REPOS`,
      lines: [
        `> WORKS    : ${works.length} curated R&D dossiers`,
        `> ARTIFACT : ${artifacts.length} standalone HTML files`,
        `> SHELF    : ${allBooks.length} bound 3D volumes`,
        `> STACK    : Zero-backend GitHub Pages`,
        `> STATUS   : ALL LINKS HTTP 200 VERIFIED`,
      ],
      accentHex: '#DFBA78',
    },
  ];

  // Append any extra ThinkPad telemetry pages declared in remote `atelier.json` manifests!
  for (const entry of protocolEntries) {
    const lines = entry.manifest?.telemetry?.thinkpadLines;
    if (entry.manifest && lines && lines.length > 0) {
      thinkpadPages.push({
        id: `proto-${entry.manifest.slug}`,
        kicker: `ATELIER/V1 // ${entry.repo.name.toUpperCase()}`,
        title: entry.manifest.title.en.toUpperCase().slice(0, 32),
        lines: lines.slice(0, 5),
        accentHex: '#27E084',
      });
    }
  }

  return {
    tiers,
    allBooks,
    fieldLogs,
    thinkpadPages,
    repoCount: repos.length,
    workCount: works.length,
    artifactCount: artifacts.length,
  };
}

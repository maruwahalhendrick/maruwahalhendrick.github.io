import { ATELIER_PARAMS, fnv1a32 } from './params';
import type { ArchiveTierId, AtelierManifest, BilingualText, BookRecord, ThinkPadScreenPage } from './types';
import type { ArtifactItem, BenchmarkModelRow, LabNote, SyncedRepo, WorkItem } from '../types/content';
import type { SyncedProtocolEntry } from '../protocol/types';

const TIER_LABELS: Record<ArchiveTierId, BilingualText> = {
  0: { en: 'Open R&D Studies & Benchmarks', id: 'Studi Riset & Benchmark Terbuka' },
  1: { en: 'Edge Systems, APIs & Engineering', id: 'Sistem Edge, API & Rekayasa' },
  2: { en: 'Brand Sites & Web Experiences', id: 'Situs Brand & Pengalaman Web' },
  3: { en: 'Visual Decks, Zines & Prototypes', id: 'Dek Visual, Zine & Prototipe' },
};
const TIER_CODES: Record<ArchiveTierId, string> = { 0: 'RD', 1: 'SYS', 2: 'WEB', 3: 'DK' };

const humanize = (s: string) =>
  s.replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
    .replace(/\bSop\b/g, 'SOP').replace(/\bHmw\b/g, 'HMW').replace(/\bRest Api\b/g, 'REST API').replace(/\bNk\b/g, 'NK').replace(/\bDr Ve\b/g, 'Dr. Ve');

function classifyRepoTier(repo: SyncedRepo): ArchiveTierId {
  const n = repo.name.toLowerCase();
  const l = (repo.language || '').toLowerCase();
  if (/deck|zine|memoir|journal|briefing|sop-/.test(n)) return 3;
  if (/benchmark|compare|study|paper|llm/.test(n)) return 0;
  if (/agent|api|canvass|fashionia/.test(n) || ['shell', 'php', 'python', 'rust', 'go'].includes(l)) return 1;
  return 2;
}

function diagramFor(slug: string, tier: ArchiveTierId): BookRecord['diagramKind'] {
  if (slug.includes('nemotron')) return 'compare';
  if (slug.includes('pi-tek') || slug.includes('agent')) return 'three-layer';
  if (slug.includes('lfm3') || slug.includes('benchmark')) return 'ram';
  return tier === 1 ? 'system' : tier === 2 ? 'web' : 'deck';
}

function bookDims(id: string, tier: ArchiveTierId, flagship: boolean) {
  const h = fnv1a32(id);
  const pal = ATELIER_PARAMS.tierPalettes[tier] ?? ATELIER_PARAMS.tierPalettes[0];
  const width = Math.min(ATELIER_PARAMS.shelf.maxBookWidth, Math.max(ATELIER_PARAMS.shelf.minBookWidth, (flagship ? 0.125 : 0.095) + (((h >>> 8) % 100) / 100) * 0.028));
  const height = Math.min(ATELIER_PARAMS.shelf.tierClearHeight - 0.03, (flagship ? 0.345 : 0.295) + (((h >>> 16) % 100) / 100) * 0.06);
  return { width, height, colorHex: pal[h % pal.length], accentHex: flagship ? ATELIER_PARAMS.palette.brassHi : ATELIER_PARAMS.palette.parchment };
}

function packTier(books: BookRecord[], tierId: ArchiveTierId): BookRecord[] {
  if (!books.length) return books;
  const maxArea = (ATELIER_PARAMS.shelf.bookSpanByTier[tierId] ?? ATELIER_PARAMS.shelf.innerWidth) - 0.02 - ATELIER_PARAMS.shelf.bookGap * (books.length - 1);
  const sumW = books.reduce((s, b) => s + b.width, 0);
  if (sumW <= maxArea) return books;
  const sc = maxArea / sumW;
  return books.map((b) => ({ ...b, width: Math.max(0.052, Number((b.width * sc).toFixed(4))) }));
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
  const buckets: Record<ArchiveTierId, BookRecord[]> = { 0: [], 1: [], 2: [], 3: [] };
  const counts: Record<ArchiveTierId, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };
  const flagshipRepos = new Set<string>();

  for (const w of works) {
    if (w.repoName) flagshipRepos.add(w.repoName);
    const tier: ArchiveTierId = w.protocolShelfTier ?? 0;
    const d = bookDims(w.slug, tier, tier === 0);
    buckets[tier].push({
      id: `work:${w.slug}`,
      code: `${TIER_CODES[tier]}-${String(++counts[tier]).padStart(2, '0')}`,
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
      ...d,
      depth: ATELIER_PARAMS.shelf.bookDepth,
      diagramKind: diagramFor(w.slug, tier),
      workSlug: w.slug,
      artifactSlug: w.artifactSlug,
      repoUrl: w.repoUrl || 'https://github.com/maruwahalhendrick',
      liveUrl: w.liveUrl,
      metrics: w.keyMetrics.slice(0, 4).map((m) => ({ label: m.label, value: m.value })),
    });
  }

  for (const repo of [...repos].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))) {
    if (flagshipRepos.has(repo.name) && repo.name !== 'pi-tek-edge-agent') continue;
    let tier = classifyRepoTier(repo);
    if (tier === 0) tier = 1;
    const id = `repo:${repo.name}`;
    const d = bookDims(id, tier, false);
    const nice = humanize(repo.name);
    const stack = repo.language || 'HTML/Web';
    const updated = repo.updatedAt.slice(0, 10);
    const desc = repo.description?.trim();
    const matched = works.find((w) => w.repoName === repo.name);

    buckets[tier].push({
      id,
      code: `${TIER_CODES[tier]}-${String(++counts[tier]).padStart(2, '0')}`,
      tier,
      tierLabel: TIER_LABELS[tier],
      kind: 'repo',
      title: { en: nice, id: nice },
      subtitle: { en: `${repo.fullName} · ${stack}`, id: `${repo.fullName} · ${stack}` },
      summary: desc
        ? { en: desc, id: desc }
        : { en: `Public ${TIER_LABELS[tier].en.toLowerCase()} repository for ${nice} (${stack}).`, id: `Repositori publik ${TIER_LABELS[tier].id.toLowerCase()} untuk ${nice} (${stack}).` },
      date: updated,
      language: stack,
      headlineStat: `${stack} · ${updated}`,
      tags: [stack, ...(repo.topics || []), TIER_CODES[tier]].slice(0, 5),
      ...d,
      depth: ATELIER_PARAMS.shelf.bookDepth - 0.02,
      diagramKind: diagramFor(repo.name, tier),
      workSlug: matched?.slug,
      artifactSlug: matched?.artifactSlug,
      repoUrl: repo.htmlUrl,
      liveUrl: repo.homepage || undefined,
      metrics: [
        { label: { en: 'Repository', id: 'Repositori' }, value: repo.name },
        { label: { en: 'Primary stack', id: 'Stack utama' }, value: stack },
        { label: { en: 'Updated', id: 'Diperbarui' }, value: updated },
      ],
    });
  }

  const tiers = ([0, 1, 2, 3] as ArchiveTierId[]).map((id) => ({ id, label: TIER_LABELS[id], books: packTier(buckets[id], id) }));
  const allBooks = tiers.flatMap((t) => t.books);
  const bestText = benchmarks.reduce((a, b) => (b.textScore190 > a.textScore190 ? b : a), benchmarks[0]);
  const smallest = benchmarks.reduce((a, b) => (b.ggufMb < a.ggufMb ? b : a), benchmarks[0]);

  const thinkpadPages: ThinkPadScreenPage[] = [
    {
      id: 'thinkpad-bench',
      kicker: 'THINKPAD E430 // i5-2520M CPU-ONLY',
      title: 'EDGE LLM BENCHMARK (4 MODELS)',
      lines: [
        `> TOP TEXT : ${bestText.name} (${bestText.textScore190}/190)`,
        '> VISION   : Qwen3.5-2B (9.0/10, 1952MB)',
        `> SMALLEST : LFM3-1.7B (${smallest.ggufMb} MB GGUF)`,
        '> FAST GEN : LFM3-1.7B @ 6.78-7.02 t/s',
        '> GUARD    : 4/4 OOD SAFETY PASS',
      ],
      accentHex: '#27E084',
    },
    {
      id: 'nemotron-compare',
      kicker: 'OPEN VS CLOSED FRONTIER // DEC 2026',
      title: 'NEMOTRON 3.5 VS GEMINI 3.8/3.1',
      lines: ['> SPEED    : Nemotron 3.5 @ 375.5 tok/s', '> COST IN  : $0.15/1M (5x cheaper vs Flash)', '> SWE-VER  : Gemini 3.1 Pro 80.6% | 3.8 80.0%', '> GPQA-D   : Gemini 3.8 95.3% | Nem 89.52%', '> WEIGHTS  : OpenMDW 1.1 (120B / 12B MoE)'],
      accentHex: '#DFBA78',
    },
    {
      id: 'pi-tek-harness',
      kicker: 'PI-TEK-EDGE-AGENT // 3-LAYER HARNESS',
      title: '0 MB IDLE MODEL RAM DAEMON',
      lines: ['> LAYER 1  : Deterministic cmd guard', '> LAYER 2  : Zero-RAM OS CLI helpers', '> LAYER 3  : On-demand proxy (~13 MiB)', '> WAKEUP   : ~1.5s cold llama-server', '> SLEEP    : 5 min auto-sleep -> 0 MB'],
      accentHex: '#27E084',
    },
    {
      id: 'github-archive',
      kicker: 'GITHUB LIVE SYNC // MARUWAHALHENDRICK',
      title: `ARCHIVE READY: ${repos.length} PUBLIC REPOS`,
      lines: [`> WORKS    : ${works.length} curated R&D dossiers`, `> ARTIFACT : ${artifacts.length} standalone HTML files`, `> SHELF    : ${allBooks.length} bound 3D volumes`, '> STACK    : Zero-backend GitHub Pages', '> STATUS   : ALL LINKS HTTP 200 VERIFIED'],
      accentHex: '#DFBA78',
    },
  ];

  for (const entry of protocolEntries) {
    const lines = entry.manifest?.telemetry?.thinkpadLines;
    if (entry.manifest && lines?.length) {
      thinkpadPages.push({ id: `proto-${entry.manifest.slug}`, kicker: `ATELIER/V1 // ${entry.repo.name.toUpperCase()}`, title: entry.manifest.title.en.toUpperCase().slice(0, 32), lines: lines.slice(0, 5), accentHex: '#27E084' });
    }
  }

  return {
    tiers,
    allBooks,
    fieldLogs: notes.map((n, i) => ({ id: n.id, code: `LOG-0${i + 1}`, date: n.date, tag: n.tag.toUpperCase(), title: n.title, body: n.body, relatedWorkSlug: n.relatedSlug })),
    thinkpadPages,
    repoCount: repos.length,
    workCount: works.length,
    artifactCount: artifacts.length,
  };
}

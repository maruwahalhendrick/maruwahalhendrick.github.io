import { ATELIER_PARAMS, fnv1a32 } from './params';
import type { ArchiveTierId, AtelierManifest, BilingualText, BookRecord, NotebookRecord, OscWaveformMode, ThinkPadScreenPage } from './types';
import type { ArtifactItem, BenchmarkModelRow, LabNote, SyncedRepo, WorkItem } from '../types/content';
import type { SyncedProtocolEntry } from '../protocol/types';

const TIER_LABELS: Record<ArchiveTierId, BilingualText> = {
  0: { en: 'Open R&D Studies & Benchmarks', id: 'Studi Riset & Benchmark Terbuka' },
  1: { en: 'Edge Systems, Harnesses & Engines', id: 'Sistem Edge, Harness & Engine' },
};
const TIER_CODES: Record<ArchiveTierId, string> = { 0: 'RD', 1: 'SYS' };

function diagramFor(slug: string, tier: ArchiveTierId): BookRecord['diagramKind'] {
  if (slug.includes('nemotron')) return 'compare';
  if (slug.includes('pi-tek') || slug.includes('agent')) return 'three-layer';
  if (slug.includes('lfm3') || slug.includes('benchmark')) return 'ram';
  return tier === 1 ? 'system' : 'ram';
}

function bookDims(id: string, tier: ArchiveTierId, flagship: boolean) {
  const h = fnv1a32(id);
  const pal = ATELIER_PARAMS.tierPalettes[tier] ?? ATELIER_PARAMS.tierPalettes[0];
  const width = Math.min(ATELIER_PARAMS.shelf.maxBookWidth, Math.max(ATELIER_PARAMS.shelf.minBookWidth, (flagship ? 0.125 : 0.105) + (((h >>> 8) % 100) / 100) * 0.024));
  const height = Math.min(ATELIER_PARAMS.shelf.tierClearHeight - 0.03, (flagship ? 0.345 : 0.315) + (((h >>> 16) % 100) / 100) * 0.045);
  return { width, height, colorHex: pal[h % pal.length], accentHex: tier === 0 ? ATELIER_PARAMS.palette.brassHi : ATELIER_PARAMS.palette.parchment };
}

function packTier(books: BookRecord[], tierId: ArchiveTierId): BookRecord[] {
  if (!books.length) return books;
  const maxArea = (ATELIER_PARAMS.shelf.bookSpanByTier[tierId] ?? ATELIER_PARAMS.shelf.innerWidth) - 0.02 - ATELIER_PARAMS.shelf.bookGap * (books.length - 1);
  const sumW = books.reduce((s, b) => s + b.width, 0);
  if (sumW <= maxArea) return books;
  const sc = maxArea / sumW;
  return books.map((b) => ({ ...b, width: Math.max(0.056, Number((b.width * sc).toFixed(4))) }));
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
  const buckets: Record<ArchiveTierId, BookRecord[]> = { 0: [], 1: [] };
  const counts: Record<ArchiveTierId, number> = { 0: 0, 1: 0 };

  // STRICT OPT-IN POLICY:
  // Only verified Open R&D works (flagships + repos carrying a valid published `atelier.json`
  // with `portal: "maruwahal-open-rd"`, `publish: true`, `shelfTier: 0 | 1`) appear on the shelf!
  // Unverified / client / commercial GitHub repos are NEVER placed on the shelf.
  for (const w of works) {
    const tier: ArchiveTierId = w.protocolShelfTier ?? (w.category === 'project' ? 1 : 0);
    const d = bookDims(w.slug, tier, true);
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
      language: w.category === 'paper' ? 'Research Study' : w.category === 'interactive' ? 'Interactive Guide' : 'Open System',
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
      contributors: w.contributors,
    });
  }

  const tiers = ([0, 1] as ArchiveTierId[]).map((id) => ({ id, label: TIER_LABELS[id], books: packTier(buckets[id], id) }));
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
      id: 'protocol-gate',
      kicker: 'MARUWAHAL-ATELIER/V1 // STRICT OPT-IN',
      title: `VERIFIED ARCHIVE: ${allBooks.length} VOLUMES`,
      lines: [
        `> PORTAL   : maruwahal-open-rd`,
        `> VOLUMES  : ${allBooks.length} verified (T1 & T2 only)`,
        `> REPOS    : ${repos.length} protocol-verified repos`,
        `> ARTIFACT : ${artifacts.length} standalone HTML files`,
        '> FILTER   : Zero client / unverified repos',
      ],
      accentHex: '#DFBA78',
    },
  ];

  const oscModes: OscWaveformMode[] = [];
  for (const entry of protocolEntries) {
    const m = entry.manifest;
    if (!m || !m.publish) continue;
    if (m.telemetry?.thinkpadLines?.length) {
      thinkpadPages.push({
        id: `proto-${m.slug}`,
        kicker: `ATELIER/V1 // ${entry.repo.name.toUpperCase()}`,
        title: m.title.en.toUpperCase().slice(0, 32),
        lines: m.telemetry.thinkpadLines.slice(0, 5),
        accentHex: '#27E084',
        workSlug: m.slug,
      });
    }
    if (m.telemetry?.crtWaveform) {
      const cw = m.telemetry.crtWaveform;
      oscModes.push({
        id: `crt-${m.slug}`,
        label: cw.label,
        stat: cw.stat,
        shape: cw.shape,
        color: cw.shape === 'spike' || cw.shape === 'burst' ? '#F4BE6C' : '#6EFFA8',
        workSlug: m.slug,
        title: m.title,
        summary: m.summary,
      });
    }
  }
  if (!oscModes.length) {
    oscModes.push(
      { id: 'avx1', label: 'AVX1 2-CORE', stat: '6.78 t/s | 0% SMT', shape: 'sine', color: '#6EFFA8', workSlug: 'lfm3-pi-tek-study' },
      { id: 'idle', label: '0 MB IDLE', stat: 'PROXY 13 MiB', shape: 'spike', color: '#F4BE6C', workSlug: 'pi-tek-edge-agent' }
    );
  }
  oscModes.push({
    id: 'nemotron-moe',
    label: 'NEMOTRON MoE',
    stat: '375.5 tok/s | 5x COST',
    shape: 'sine',
    color: '#F4BE6C',
    workSlug: 'nemotron-gemini-compare',
    title: { en: 'Nemotron 3.5 Super VL vs Gemini 3.8 / 3.1', id: 'Nemotron 3.5 Super VL vs Gemini 3.8 / 3.1' },
    summary: { en: 'Open-weights 120B/12B MoE throughput (375.5 tok/s) compared against Gemini 3.8 Flash and 3.1 Pro.', id: 'Perbandingan throughput open-weights 120B/12B MoE (375,5 tok/s) terhadap Gemini 3.8 Flash dan 3.1 Pro.' },
  });

  const notebooks: NotebookRecord[] = works.flatMap((w) =>
    (w.notebooks || []).map((nb, idx) => ({
      id: nb.id || `${w.slug}-nb-${idx + 1}`,
      workSlug: w.slug,
      repoFullName: nb.repoFullName || `maruwahalhendrick/${w.repoName || w.slug}`,
      title: nb.title,
      description: nb.description,
      path: nb.path,
      runtime: nb.runtime,
      gpu: nb.gpu,
      tunnel: nb.tunnel,
      connectCmd: nb.connectCmd,
      colabUrl: nb.colabUrl,
      kaggleUrl: nb.kaggleUrl,
      rawUrl: nb.rawUrl,
    }))
  );

  return {
    tiers,
    allBooks,
    fieldLogs: notes.map((n, i) => ({ id: n.id, code: `LOG-0${i + 1}`, date: n.date, tag: n.tag.toUpperCase(), title: n.title, body: n.body, relatedWorkSlug: n.relatedSlug })),
    thinkpadPages,
    oscModes,
    notebooks,
    repoCount: repos.length,
    workCount: works.length,
    artifactCount: artifacts.length,
  };
}

import { ATELIER_PARAMS, fnv1a32 } from './params';
import type { ArchiveTierId, AtelierManifest, BilingualText, BookRecord, NotebookRecord, OscWaveformMode, ThinkPadScreenPage } from './types';
import type { ArtifactItem, BenchmarkModelRow, LabNote, SyncedRepo, WorkItem } from '../types/content';
import type { SyncedProtocolEntry } from '../protocol/types';

const TIER_LABELS: Record<ArchiveTierId, BilingualText> = {
  0: { en: 'Open R&D Studies & Benchmarks', id: 'Studi Riset & Benchmark Terbuka' },
  1: { en: 'Edge Systems, Harnesses & Engines', id: 'Sistem Edge, Harness & Engine' },
};
const TIER_CODES: Record<ArchiveTierId, string> = { 0: 'RD', 1: 'SYS' };
const TELEMETRY_PRIORITY: Record<string, number> = {
  katsya: 1,
  'edge-llm-thinkpad-benchmark': 2,
  'pi-tek-edge-agent': 3,
  'voice-dictation': 4,
};

function diagramFor(slug: string, tier: ArchiveTierId): BookRecord['diagramKind'] {
  if (slug.includes('nemotron')) return 'compare';
  if (slug.includes('pi-tek') || slug.includes('agent')) return 'three-layer';
  if (slug.includes('lfm3') || slug.includes('benchmark') || slug.includes('katsya')) return 'ram';
  return tier === 1 ? 'system' : 'ram';
}

function bookDims(id: string, tier: ArchiveTierId) {
  const h = fnv1a32(id);
  const pal = ATELIER_PARAMS.tierPalettes[tier] ?? ATELIER_PARAMS.tierPalettes[0];
  const width = Math.min(ATELIER_PARAMS.shelf.maxBookWidth, Math.max(ATELIER_PARAMS.shelf.minBookWidth, 0.118 + (((h >>> 8) % 100) / 100) * 0.022));
  const height = Math.min(ATELIER_PARAMS.shelf.tierClearHeight - 0.03, 0.33 + (((h >>> 16) % 100) / 100) * 0.045);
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

  for (const w of works) {
    const tier: ArchiveTierId = w.protocolShelfTier ?? (w.category === 'project' ? 1 : 0);
    const d = bookDims(w.slug, tier);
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
      language: w.category === 'paper' ? 'Research Study' : w.category === 'interactive' ? 'Market Synthesis' : 'Open System',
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

  // Order live protocol telemetry so strongest hooks (katsya -> EXP-13/14 -> pi-tek -> voice-dictation) lead!
  const sortedEntries = [...protocolEntries].sort((a, b) => {
    const pa = TELEMETRY_PRIORITY[a.manifest?.slug ?? a.repo.name] ?? 99;
    const pb = TELEMETRY_PRIORITY[b.manifest?.slug ?? b.repo.name] ?? 99;
    return pa - pb;
  });

  const thinkpadPages: ThinkPadScreenPage[] = [];
  const oscModes: OscWaveformMode[] = [];

  for (const entry of sortedEntries) {
    const m = entry.manifest;
    if (!m || !m.publish) continue;
    if (m.telemetry?.thinkpadLines?.length) {
      thinkpadPages.push({
        id: `proto-${m.slug}`,
        kicker: `ATELIER/V1 // ${entry.repo.name.toUpperCase()}`,
        title: m.title.en.toUpperCase().slice(0, 32),
        lines: m.telemetry.thinkpadLines.slice(0, 5),
        accentHex: m.slug === 'katsya' ? '#DFBA78' : '#27E084',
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

  // Fallback only if zero remote manifests loaded
  if (!thinkpadPages.length) {
    const fastest = benchmarks.reduce((a, b) => (b.genTokSecOptimal > a.genTokSecOptimal ? b : a), benchmarks[0]);
    thinkpadPages.push({
      id: 'phase1-bench',
      kicker: 'THINKPAD E430 // i5-2520M CPU-ONLY',
      title: 'PHASE-1 EDGE LLM BENCHMARK',
      lines: [
        `> FAST GEN : ${fastest.name} @ ${fastest.genTokSecOptimal} t/s`,
        '> TOP TEXT : Gemma 4 E2B (170/190)',
        '> VISION   : Qwen3.5-2B (9.0/10)',
        '> GUARD    : 13/13 (100%) L1 SAFETY',
      ],
      accentHex: '#27E084',
      workSlug: 'edge-llm-thinkpad-benchmark',
    });
  }
  if (!oscModes.length) {
    oscModes.push({
      id: 'idle',
      label: '0 MB IDLE PROXY',
      stat: '100% L1 SAFE | ~1.5s WAKE',
      shape: 'square',
      color: '#6EFFA8',
      workSlug: 'pi-tek-edge-agent',
    });
  }

  // Deduplicate identical notebooks (e.g., same train_pi_tek_colab_t4.ipynb mirrored across 2 repos)
  const seenNbKeys = new Set<string>();
  const notebooks: NotebookRecord[] = [];
  for (const w of works) {
    for (let idx = 0; idx < (w.notebooks || []).length; idx++) {
      const nb = w.notebooks![idx];
      const baseFile = nb.path.split('/').pop()?.toLowerCase() || nb.path.toLowerCase();
      const dedupKey = `${baseFile}|${nb.runtime}|${nb.gpu || ''}`;
      if (seenNbKeys.has(dedupKey)) continue;
      seenNbKeys.add(dedupKey);
      notebooks.push({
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
      });
    }
  }

  return {
    tiers,
    allBooks,
    fieldLogs: notes.map((n, i) => ({
      id: n.id,
      code: `LOG-${String(i + 1).padStart(2, '0')}`,
      date: n.date,
      tag: n.tag.toUpperCase(),
      title: n.title,
      body: n.body,
      relatedWorkSlug: n.relatedSlug,
    })),
    thinkpadPages,
    oscModes,
    notebooks,
    repoCount: repos.length,
    workCount: works.length,
    artifactCount: artifacts.length,
  };
}

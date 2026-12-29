import type {
  ArtifactItem,
  LabNote,
  SyncedRepo,
  WorkCategory,
  WorkItem,
} from '../types/content';
import type {
  AtelierSyncPayload,
  ProtocolContributor,
  ProtocolNotebook,
  RepoAtelierManifest,
  SyncedProtocolEntry,
} from './types';

// Priority ordering so the strongest empirical Open R&D hooks lead immediately!
const WORK_PRIORITY: Record<string, number> = {
  katsya: 1,
  'edge-llm-thinkpad-benchmark': 2,
  'pi-tek-edge-agent': 3,
  'voice-dictation': 4,
  'nemotron-gemini-compare': 5,
};

function mergeContributors(
  declared?: ProtocolContributor[],
  gh?: ProtocolContributor[]
): ProtocolContributor[] | undefined {
  const map = new Map<string, ProtocolContributor>();
  for (const c of declared || []) {
    const k = (c.github || c.name).toLowerCase();
    map.set(k, { ...c, source: 'declared' });
  }
  for (const g of gh || []) {
    const k = (g.github || g.name).toLowerCase();
    const prev = map.get(k);
    if (prev) map.set(k, { ...prev, commits: g.commits ?? prev.commits, url: prev.url || g.url });
    else map.set(k, { ...g, source: 'github-api' });
  }
  const list = Array.from(map.values());
  return list.length ? list : undefined;
}

function hydrateNotebooks(
  notebooks: ProtocolNotebook[] | undefined,
  repoFullName: string,
  defaultBranch = 'main'
) {
  if (!notebooks?.length) return undefined;
  return notebooks.map((nb) => {
    const branch = nb.branch || defaultBranch;
    const isAbs = /^https:\/\//.test(nb.path);
    const ghBlob = isAbs ? nb.path : `https://github.com/${repoFullName}/blob/${branch}/${nb.path}`;
    const rawUrl = isAbs ? nb.path : `https://raw.githubusercontent.com/${repoFullName}/${branch}/${nb.path}`;
    const colabUrl =
      nb.runtime === 'kaggle'
        ? undefined
        : isAbs
          ? nb.path
          : `https://colab.research.google.com/github/${repoFullName}/blob/${branch}/${nb.path}`;
    const kaggleUrl =
      nb.runtime === 'colab'
        ? undefined
        : `https://www.kaggle.com/kernels/welcome?src=${encodeURIComponent(ghBlob)}`;
    return { ...nb, branch, repoFullName, colabUrl, kaggleUrl, rawUrl };
  });
}

function mapKindToCategory(kind: RepoAtelierManifest['kind']): WorkCategory {
  return kind;
}

function mapManifestToWork(
  manifest: RepoAtelierManifest,
  entry: SyncedProtocolEntry,
  indexNumber: number
): WorkItem {
  const { repo } = entry;
  const calloutViz = manifest.visualizations.find((v) => v.type === 'callout-cards');
  const sections =
    calloutViz && calloutViz.type === 'callout-cards'
      ? calloutViz.cards.map((c, idx) => ({
          id: `${manifest.slug}-sec-${idx + 1}`,
          heading: c.heading,
          eli5: c.eli5,
          forensic: c.forensic,
          codeSnippet: c.codeSnippet,
        }))
      : [
          {
            id: `${manifest.slug}-overview`,
            heading: { en: 'Overview', id: 'Ringkasan' },
            eli5: manifest.summary,
            forensic: manifest.summary,
          },
        ];

  return {
    slug: manifest.slug,
    number: String(indexNumber).padStart(2, '0'),
    category: mapKindToCategory(manifest.kind),
    hasInteractiveArtifact: Boolean(manifest.artifacts && manifest.artifacts.length > 0),
    artifactSlug: manifest.artifacts?.[0]?.slug,
    date: manifest.date,
    title: manifest.title,
    subtitle: manifest.subtitle,
    summary: manifest.summary,
    tags: manifest.tags,
    headlineStat: manifest.headlineStat,
    hardwareTarget: manifest.hardwareTarget || 'Linux / Open Source',
    repoName: repo.name,
    repoUrl: repo.htmlUrl,
    liveUrl: manifest.liveUrl || repo.homepage || undefined,
    bibtex: manifest.bibtex,
    installCmd: manifest.installCmd,
    keyMetrics: manifest.metrics.map((m) => ({
      label: m.label,
      value: m.value,
      note: m.note,
    })),
    visualKind:
      manifest.station === 'harness'
        ? 'three-layer'
        : manifest.station === 'thinkpad'
          ? 'latency-bars'
          : 'ram-curve',
    sections,
    protocolVisualizations: manifest.visualizations,
    protocolShelfTier: manifest.shelfTier,
    protocolStation: manifest.station,
    contributors: mergeContributors(manifest.contributors, entry.githubContributors),
    futureWork: manifest.futureWork,
    notebooks: hydrateNotebooks(manifest.notebooks, repo.fullName, entry.branch || 'main'),
  };
}

export interface HydratedAtelierData {
  works: WorkItem[];
  notes: LabNote[];
  artifacts: ArtifactItem[];
  repos: SyncedRepo[];
  protocolEntries: SyncedProtocolEntry[];
  protocolManifestCount: number;
  syncedAt: string;
  source: string;
}

export function hydrateAtelierFromSync(input: {
  syncPayload: AtelierSyncPayload;
  baseWorks: WorkItem[];
  baseNotes: LabNote[];
  baseArtifacts: ArtifactItem[];
}): HydratedAtelierData {
  const { syncPayload, baseWorks, baseNotes, baseArtifacts } = input;
  const entries = Array.isArray(syncPayload.entries) ? syncPayload.entries : [];

  const worksBySlug = new Map<string, WorkItem>();
  baseWorks.forEach((w) => worksBySlug.set(w.slug, w));

  const notesByKey = new Map<string, LabNote>();
  baseNotes.forEach((n) => notesByKey.set(n.id, n));

  const artifactsByUrl = new Map<string, ArtifactItem>();
  const artifactsBySlug = new Map<string, ArtifactItem>();
  const registerArtifact = (a: ArtifactItem) => {
    const normUrl = a.filePath.replace(/\/+$/, '').toLowerCase();
    // Avoid duplicating local standalone reports with remote GH Pages copies of the exact same ELI5/Forensic dossier
    const isDupEli5 = normUrl.includes('eli5.html') && artifactsBySlug.has('pi-tek-eli5-storybook');
    const isDupDossier = normUrl.endsWith('/pi-tek-lfm3') && artifactsBySlug.has('lfm3-forensic-report');
    if (artifactsBySlug.has(a.slug) || artifactsByUrl.has(normUrl) || isDupEli5 || isDupDossier) return;
    artifactsBySlug.set(a.slug, a);
    artifactsByUrl.set(normUrl, a);
  };
  baseArtifacts.forEach(registerArtifact);

  let nextNum = baseWorks.length + 1;
  let protocolManifestCount = 0;
  const baseWorkRepoNames = new Set(baseWorks.map((w) => w.repoName).filter(Boolean));

  for (const entry of entries) {
    if (!entry.manifest || !entry.manifest.publish) {
      if (entry.githubContributors?.length) {
        for (const [slug, w] of worksBySlug) {
          if (w.repoName === entry.repo.name) {
            worksBySlug.set(slug, { ...w, contributors: mergeContributors(w.contributors, entry.githubContributors) });
          }
        }
      }
      continue;
    }
    protocolManifestCount += 1;
    const m = entry.manifest;

    const existing = worksBySlug.get(m.slug);
    const converted = mapManifestToWork(
      m,
      entry,
      existing ? Number(existing.number) || nextNum : nextNum++
    );

    // Preserve defined curated fields (e.g. bibtex, artifactSlug, liveUrl, installCmd) when remote omits them
    const merged: WorkItem = {
      ...(existing ?? {}),
      ...converted,
      bibtex: converted.bibtex ?? existing?.bibtex,
      installCmd: converted.installCmd ?? existing?.installCmd,
      liveUrl: converted.liveUrl ?? existing?.liveUrl,
      artifactSlug: existing?.artifactSlug ?? converted.artifactSlug,
      hasInteractiveArtifact: Boolean(existing?.artifactSlug || converted.hasInteractiveArtifact),
    };
    worksBySlug.set(m.slug, merged);

    if (m.notes) {
      for (const note of m.notes) {
        notesByKey.set(note.id, {
          id: note.id,
          date: note.date,
          tag: note.tag,
          title: note.title,
          body: note.body,
          relatedSlug: m.slug,
        });
      }
    }

    if (m.artifacts) {
      for (const art of m.artifacts) {
        registerArtifact({
          slug: art.slug,
          title: art.title,
          description: art.description ?? m.summary,
          filePath: art.url,
          fileSizeLabel: art.sizeLabel ?? 'External',
          relatedWorkSlug: m.slug,
          date: m.date,
          formatLabel: art.format ?? 'HTML / Document',
        });
      }
    }
  }

  // Deterministic ranking: lead with strongest empirical Open R&D hooks, then renumber 01..NN cleanly
  const works = Array.from(worksBySlug.values())
    .sort((a, b) => {
      const pa = WORK_PRIORITY[a.slug] ?? 99;
      const pb = WORK_PRIORITY[b.slug] ?? 99;
      if (pa !== pb) return pa - pb;
      return b.date.localeCompare(a.date);
    })
    .map((w, idx) => ({ ...w, number: String(idx + 1).padStart(2, '0') }));

  const notes = Array.from(notesByKey.values()).sort((a, b) => b.date.localeCompare(a.date));
  const artifacts = Array.from(artifactsBySlug.values());
  const repos = entries
    .filter((e) => (e.manifest && e.manifest.publish) || baseWorkRepoNames.has(e.repo.name))
    .map((e) => e.repo);

  return {
    works,
    notes,
    artifacts,
    repos,
    protocolEntries: entries,
    protocolManifestCount,
    syncedAt: syncPayload.syncedAt,
    source: syncPayload.source,
  };
}

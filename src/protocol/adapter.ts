import type {
  ArtifactItem,
  LabNote,
  SyncedRepo,
  WorkCategory,
  WorkItem,
} from '../types/content';
import type {
  AtelierSyncPayload,
  RepoAtelierManifest,
  SyncedProtocolEntry,
} from './types';

function mapKindToCategory(kind: RepoAtelierManifest['kind']): WorkCategory {
  return kind;
}

function mapManifestToWork(
  manifest: RepoAtelierManifest,
  repo: SyncedRepo,
  indexNumber: number
): WorkItem {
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
    hardwareTarget: manifest.hardwareTarget || 'Static Web / Open Source',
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

/**
 * Single deterministic bridge merging remote `atelier.json` manifests (from `atelier-sync.json`)
 * with baseline curated works/notes/artifacts.
 * - Any repo with a valid `atelier.json` automatically upgrades/adds its WorkItem,
 *   3D shelf book, interactive `<ProtocolVisualizer />` charts, Field Notes, and ThinkPad telemetry.
 * - Zero AI tokens required after adding `atelier.json` to any repo!
 */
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

  const notesById = new Map<string, LabNote>();
  baseNotes.forEach((n) => notesById.set(n.id, n));

  const artifactsBySlug = new Map<string, ArtifactItem>();
  baseArtifacts.forEach((a) => artifactsBySlug.set(a.slug, a));

  let nextNum = baseWorks.length + 1;
  let protocolManifestCount = 0;

  const baseWorkRepoNames = new Set(baseWorks.map((w) => w.repoName).filter(Boolean));

  for (const entry of entries) {
    if (!entry.manifest || !entry.manifest.publish) continue;
    protocolManifestCount += 1;
    const m = entry.manifest;

    const existing = worksBySlug.get(m.slug);
    const converted = mapManifestToWork(
      m,
      entry.repo,
      existing ? Number(existing.number) || nextNum : nextNum++
    );

    // Merge cleanly: remote protocol manifest takes precedence while preserving local custom artifact routes if matched
    worksBySlug.set(m.slug, {
      ...(existing ?? {}),
      ...converted,
      artifactSlug: converted.artifactSlug ?? existing?.artifactSlug,
      hasInteractiveArtifact:
        converted.hasInteractiveArtifact || Boolean(existing?.hasInteractiveArtifact),
    });

    if (m.notes) {
      for (const note of m.notes) {
        notesById.set(note.id, {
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
        if (!artifactsBySlug.has(art.slug)) {
          artifactsBySlug.set(art.slug, {
            slug: art.slug,
            title: art.title,
            description: art.description ?? m.summary,
            filePath: art.url,
            fileSizeLabel: art.sizeLabel ?? 'Live HTML',
            relatedWorkSlug: m.slug,
            date: m.date,
            formatLabel: art.format ?? 'Standalone HTML',
          });
        }
      }
    }
  }

  const works = Array.from(worksBySlug.values()).sort((a, b) =>
    a.number.localeCompare(b.number)
  );
  const notes = Array.from(notesById.values()).sort((a, b) =>
    b.date.localeCompare(a.date)
  );
  const artifacts = Array.from(artifactsBySlug.values());
  // Strict opt-in filter: expose ONLY repos carrying a valid published atelier.json OR verified flagship Open R&D repos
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

import type { ProtocolBilingual, ProtocolContributor, ProtocolFutureWorkItem, ProtocolMetric, ProtocolNote, ProtocolNotebook, ProtocolTone, ProtocolVisualization, RepoAtelierManifest } from './types';
import type { ArchiveTierId, StudioZoneId } from '../voxel/types';

const PROTOCOL = 'maruwahal-atelier/v1' as const;
const PORTAL_ID = 'maruwahal-open-rd' as const;
const KINDS = new Set(['paper', 'project', 'interactive']);
const STATIONS = new Set<StudioZoneId>(['archive', 'papers', 'thinkpad', 'harness', 'notebooks']);
const TONES = new Set<ProtocolTone>(['emerald', 'forest', 'brass', 'terracotta', 'slate']);
const NOTE_TAGS = new Set(['finding', 'experiment', 'release', 'architecture']);
const RUNTIMES = new Set(['colab', 'kaggle', 'both']);
const FW_SCOPES = new Set(['exploratory', 'optimization', 'open-problem']);
const SLUG_RE = /^[a-z0-9][a-z0-9-_]{1,63}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const isRec = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown, max = 600): string | null => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const tone = (v: unknown): ProtocolTone | undefined => (typeof v === 'string' && TONES.has(v as ProtocolTone) ? (v as ProtocolTone) : undefined);
const safeUrl = (v: unknown): string | null => {
  const s = str(v, 500);
  return s && (/^https:\/\//.test(s) || /^\.\/(?!\/)/.test(s)) ? s : null;
};
const safeGithubHandle = (v: unknown): string | undefined => {
  const s = str(v, 60)?.replace(/^@+/, '');
  return s && /^[a-zA-Z0-9-]{1,39}$/.test(s) ? s : undefined;
};

function bi(v: unknown, field: string, errs: string[], max = 800): ProtocolBilingual | null {
  if (typeof v === 'string') { const s = str(v, max); if (!s) { errs.push(`${field}: empty`); return null; } return { en: s, id: s }; }
  if (!isRec(v)) { errs.push(`${field}: must be { en, id }`); return null; }
  const en = str(v.en, max);
  if (!en) { errs.push(`${field}.en: required`); return null; }
  return { en, id: str(v.id, max) ?? en };
}

function ceiling(v: unknown) {
  if (!isRec(v)) return undefined;
  const val = num(v.value), lbl = str(v.label, 80);
  return val !== null && lbl ? { value: val, label: lbl } : undefined;
}

function parseViz(raw: unknown, idx: number, errs: string[]): ProtocolVisualization | null {
  if (!isRec(raw)) { errs.push(`visualizations[${idx}]: object required`); return null; }
  const title = bi(raw.title, `visualizations[${idx}].title`, errs, 140);
  if (!title) return null;
  const subtitle = raw.subtitle ? bi(raw.subtitle, `visualizations[${idx}].subtitle`, errs, 260) ?? undefined : undefined;
  const id = str(raw.id, 64) ?? `viz-${idx + 1}`;
  const t = raw.type;

  if (t === 'bar-comparison' && Array.isArray(raw.items)) {
    const items = raw.items.flatMap((it, i) => {
      if (!isRec(it)) return [];
      const label = str(it.label, 80), value = num(it.value);
      if (!label || value === null) { errs.push(`visualizations[${idx}].items[${i}]: invalid`); return []; }
      return [{ label, value, tone: tone(it.tone), note: str(it.note, 80) ?? undefined }];
    });
    return items.length ? { id, type: 'bar-comparison', title, subtitle, unit: str(raw.unit, 24) ?? '', higherIsBetter: typeof raw.higherIsBetter === 'boolean' ? raw.higherIsBetter : true, ceiling: ceiling(raw.ceiling), items } : null;
  }
  if (t === 'metric-matrix' && Array.isArray(raw.columns) && Array.isArray(raw.rows)) {
    const columns = raw.columns.flatMap((c) => {
      if (!isRec(c)) return [];
      const key = str(c.key, 48), label = bi(c.label, `visualizations[${idx}].col`, errs, 60);
      return key && label ? [{ key, label, unit: str(c.unit, 20) ?? undefined, higherIsBetter: typeof c.higherIsBetter === 'boolean' ? c.higherIsBetter : undefined }] : [];
    });
    const rows = raw.rows.flatMap((r) => {
      if (!isRec(r) || !isRec(r.values)) return [];
      const label = str(r.label, 80);
      if (!label) return [];
      const values: Record<string, number | string> = {};
      for (const col of columns) {
        const val = r.values[col.key];
        if (typeof val === 'number' && Number.isFinite(val)) values[col.key] = val;
        else if (typeof val === 'string') values[col.key] = val.slice(0, 80);
      }
      return [{ label, tag: str(r.tag, 40) ?? undefined, values }];
    });
    return columns.length && rows.length ? { id, type: 'metric-matrix', title, subtitle, columns, rows } : null;
  }
  if (t === 'line-curve' && Array.isArray(raw.series)) {
    const series = raw.series.flatMap((s) => {
      if (!isRec(s) || !Array.isArray(s.points)) return [];
      const label = str(s.label, 80);
      const points = s.points.flatMap((p) => {
        if (!isRec(p)) return [];
        const y = num(p.y);
        const x = typeof p.x === 'number' && Number.isFinite(p.x) ? p.x : str(p.x, 32);
        return y !== null && x !== null ? [{ x, y }] : [];
      });
      return label && points.length >= 2 ? [{ label, tone: tone(s.tone), points }] : [];
    });
    return series.length ? { id, type: 'line-curve', title, subtitle, xLabel: str(raw.xLabel, 48) ?? 'X', yLabel: str(raw.yLabel, 48) ?? 'Y', yUnit: str(raw.yUnit, 20) ?? undefined, ceiling: ceiling(raw.ceiling), series } : null;
  }
  if (t === 'architecture-layers' && Array.isArray(raw.layers)) {
    const layers = raw.layers.flatMap((l, i) => {
      if (!isRec(l)) return [];
      const lTitle = bi(l.title, `viz[${idx}].layers[${i}].title`, errs, 100);
      const lDesc = bi(l.desc, `viz[${idx}].layers[${i}].desc`, errs, 320);
      return lTitle && lDesc ? [{ tag: str(l.tag, 24) ?? `L${i + 1}`, title: lTitle, desc: lDesc, tone: tone(l.tone) }] : [];
    });
    return layers.length ? { id, type: 'architecture-layers', title, subtitle, layers } : null;
  }
  if (t === 'callout-cards' && Array.isArray(raw.cards)) {
    const cards = raw.cards.flatMap((c, i) => {
      if (!isRec(c)) return [];
      // Support both { heading, eli5: {en,id}, forensic: {en,id} } AND { eli5: {title,body}, forensic: {title,body} }
      const rawHeading = c.heading ?? (isRec(c.eli5) ? c.eli5.title : undefined) ?? (isRec(c.forensic) ? c.forensic.title : undefined);
      const rawEli5 = isRec(c.eli5) && 'body' in c.eli5 ? c.eli5.body : c.eli5;
      const rawForensic = isRec(c.forensic) && 'body' in c.forensic ? c.forensic.body : c.forensic;
      const heading = bi(rawHeading, `viz[${idx}].cards[${i}].heading`, errs, 140);
      const eli5 = bi(rawEli5, `viz[${idx}].cards[${i}].eli5`, errs, 900);
      const forensic = bi(rawForensic, `viz[${idx}].cards[${i}].forensic`, errs, 1200);
      if (!heading || !eli5 || !forensic) return [];
      const cs = isRec(c.codeSnippet) && str(c.codeSnippet.label, 80) && str(c.codeSnippet.code, 600)
        ? { label: str(c.codeSnippet.label, 80)!, code: str(c.codeSnippet.code, 600)! } : undefined;
      return [{ heading, eli5, forensic, codeSnippet: cs }];
    });
    return cards.length ? { id, type: 'callout-cards', title, subtitle, cards } : null;
  }
  if (t === 'embed-html') {
    const url = safeUrl(raw.url);
    if (!url) { errs.push(`visualizations[${idx}].url: valid https:// or relative URL required`); return null; }
    const h = num(raw.height);
    const caption = raw.caption ? bi(raw.caption, `viz[${idx}].caption`, errs, 240) ?? undefined : undefined;
    return { id, type: 'embed-html', title, subtitle, url, height: h ? Math.min(960, Math.max(240, Math.round(h))) : 480, caption };
  }
  if (t === 'figure-media') {
    const src = safeUrl(raw.src);
    if (!src) { errs.push(`visualizations[${idx}].src: valid https:// or relative URL required`); return null; }
    const caption = raw.caption ? bi(raw.caption, `viz[${idx}].caption`, errs, 240) ?? undefined : undefined;
    return { id, type: 'figure-media', title, subtitle, src, alt: str(raw.alt, 180) ?? title.en, caption };
  }
  errs.push(`visualizations[${idx}]: unsupported or malformed type "${String(t)}"`);
  return null;
}

export function validateAtelierManifest(raw: unknown): { valid: boolean; manifest: RepoAtelierManifest | null; errors: string[] } {
  const errors: string[] = [];
  if (!isRec(raw)) return { valid: false, manifest: null, errors: ['Root must be a JSON object'] };
  if (raw.protocol !== PROTOCOL) errors.push(`protocol must equal "${PROTOCOL}"`);
  if (raw.portal !== undefined && raw.portal !== PORTAL_ID) errors.push(`portal identity must equal "${PORTAL_ID}"`);
  if (raw.publish !== undefined && typeof raw.publish !== 'boolean') errors.push('publish must be boolean');
  const publish = raw.publish === undefined ? true : Boolean(raw.publish);
  const slug = str(raw.slug, 64);
  if (!slug || !SLUG_RE.test(slug)) errors.push('slug invalid');
  const kind = str(raw.kind, 24);
  if (!kind || !KINDS.has(kind)) errors.push('kind must be "paper" | "project" | "interactive"');
  const tier = typeof raw.shelfTier === 'number' ? raw.shelfTier : -1;
  if (tier !== 0 && tier !== 1) errors.push('shelfTier must be 0 (Studies & Benchmarks) or 1 (Edge Systems & Engines)');
  const date = str(raw.date, 16);
  if (!date || !DATE_RE.test(date)) errors.push('date must be YYYY-MM-DD');

  const title = bi(raw.title, 'title', errors, 140);
  const subtitle = bi(raw.subtitle, 'subtitle', errors, 240);
  const summary = bi(raw.summary, 'summary', errors, 900);
  const headlineStat = str(raw.headlineStat, 90);
  if (!headlineStat) errors.push('headlineStat required');

  const stRaw = str(raw.station, 24);
  const station = stRaw && STATIONS.has(stRaw as StudioZoneId) ? (stRaw as StudioZoneId) : undefined;
  const tags = Array.isArray(raw.tags) ? raw.tags.map((t) => str(t, 36)).filter((x): x is string => Boolean(x)).slice(0, 8) : [];
  const metrics: ProtocolMetric[] = Array.isArray(raw.metrics)
    ? raw.metrics.flatMap((m, i) => {
        if (!isRec(m)) return [];
        const label = bi(m.label, `metrics[${i}].label`, errors, 80), value = str(m.value, 60);
        return label && value ? [{ label, value, note: m.note ? bi(m.note, `metrics[${i}].note`, errors, 200) ?? undefined : undefined }] : [];
      })
    : [];
  const visualizations = Array.isArray(raw.visualizations)
    ? raw.visualizations.map((v, i) => parseViz(v, i, errors)).filter((x): x is ProtocolVisualization => Boolean(x))
    : [];
  const notes: ProtocolNote[] = Array.isArray(raw.notes)
    ? raw.notes.flatMap((n, i) => {
        if (!isRec(n)) return [];
        const nt = bi(n.title, `notes[${i}].title`, errors, 140), nb = bi(n.body, `notes[${i}].body`, errors, 800);
        const nd = str(n.date, 16) ?? date ?? '2026-01-01';
        const tag = str(n.tag, 24);
        return nt && nb ? [{ id: str(n.id, 64) ?? `${slug}-n${i + 1}`, date: DATE_RE.test(nd) ? nd : '2026-01-01', tag: (tag && NOTE_TAGS.has(tag) ? tag : 'finding') as ProtocolNote['tag'], title: nt, body: nb }] : [];
      })
    : [];

  let telemetry: RepoAtelierManifest['telemetry'];
  if (isRec(raw.telemetry)) {
    const thinkpadLines = Array.isArray(raw.telemetry.thinkpadLines)
      ? raw.telemetry.thinkpadLines.map((l) => str(l, 48)).filter((x): x is string => Boolean(x)).slice(0, 5)
      : undefined;
    const cw = isRec(raw.telemetry.crtWaveform) ? raw.telemetry.crtWaveform : null;
    const crtWaveform = cw && str(cw.label, 24) && str(cw.stat, 32) && ['sine', 'spike', 'square', 'burst'].includes(String(cw.shape))
      ? { label: str(cw.label, 24)!, stat: str(cw.stat, 32)!, shape: cw.shape as 'sine' | 'spike' | 'square' | 'burst' }
      : undefined;
    if (thinkpadLines?.length || crtWaveform) telemetry = { thinkpadLines, crtWaveform };
  }

  const artifacts = Array.isArray(raw.artifacts)
    ? raw.artifacts.flatMap((a, i) => {
        if (!isRec(a)) return [];
        const aSlug = str(a.slug, 64), url = safeUrl(a.url), aTitle = bi(a.title, `artifacts[${i}].title`, errors, 120);
        return aSlug && url && aTitle
          ? [{ slug: aSlug, title: aTitle, description: a.description ? bi(a.description, `artifacts[${i}].desc`, errors, 400) ?? undefined : undefined, url, format: str(a.format, 40) ?? 'Standalone HTML', sizeLabel: str(a.sizeLabel, 24) ?? undefined }]
          : [];
      })
    : undefined;

  const notebooks: ProtocolNotebook[] | undefined = Array.isArray(raw.notebooks)
    ? raw.notebooks.flatMap((nb, i) => {
        if (!isRec(nb)) return [];
        const nTitle = bi(nb.title, `notebooks[${i}].title`, errors, 120);
        const nbPath = str(nb.path, 300)?.replace(/^\/+/, '');
        const rt = str(nb.runtime, 16);
        if (!nTitle || !nbPath || nbPath.includes('..') || /^\/\//.test(nbPath)) return [];
        return [{
          id: str(nb.id, 64) ?? `${slug}-nb-${i + 1}`,
          title: nTitle,
          description: nb.description ? bi(nb.description, `notebooks[${i}].description`, errors, 400) ?? undefined : undefined,
          path: nbPath,
          branch: str(nb.branch, 48) ?? undefined,
          runtime: (rt && RUNTIMES.has(rt) ? rt : 'both') as ProtocolNotebook['runtime'],
          gpu: str(nb.gpu, 60) ?? undefined,
          tunnel: str(nb.tunnel, 60) ?? undefined,
          connectCmd: str(nb.connectCmd, 320) ?? undefined,
        }];
      })
    : undefined;

  const futureWork: ProtocolFutureWorkItem[] | undefined = Array.isArray(raw.futureWork)
    ? raw.futureWork.flatMap((fw, i) => {
        if (!isRec(fw)) return [];
        const fTitle = bi(fw.title, `futureWork[${i}].title`, errors, 140);
        const detail = bi(fw.detail, `futureWork[${i}].detail`, errors, 600);
        if (!fTitle || !detail) return [];
        const sc = str(fw.scope, 24);
        return [{
          id: str(fw.id, 64) ?? `${slug}-fw-${i + 1}`,
          title: fTitle,
          detail,
          scope: (sc && FW_SCOPES.has(sc) ? sc : 'exploratory') as ProtocolFutureWorkItem['scope'],
          openForContributors: typeof fw.openForContributors === 'boolean' ? fw.openForContributors : true,
        }];
      })
    : undefined;

  const contributors: ProtocolContributor[] | undefined = Array.isArray(raw.contributors)
    ? raw.contributors.flatMap((c) => {
        if (!isRec(c)) return [];
        const name = str(c.name, 80);
        if (!name) return [];
        const gh = safeGithubHandle(c.github);
        return [{
          name,
          github: gh,
          url: safeUrl(c.url) ?? (gh ? `https://github.com/${gh}` : undefined),
          role: c.role ? bi(c.role, 'contributors.role', errors, 80) ?? undefined : undefined,
          source: 'declared' as const,
        }];
      })
    : undefined;

  if (!slug || !kind || !date || !title || !subtitle || !summary || !headlineStat || errors.length > 0) {
    return { valid: false, manifest: null, errors };
  }
  return {
    valid: true,
    manifest: {
      protocol: PROTOCOL, portal: PORTAL_ID, publish, slug, kind: kind as RepoAtelierManifest['kind'], shelfTier: tier as ArchiveTierId, station, date,
      title, subtitle, summary, headlineStat,
      hardwareTarget: str(raw.hardwareTarget, 140) ?? undefined,
      installCmd: str(raw.installCmd, 400) ?? undefined,
      bibtex: str(raw.bibtex, 600) ?? undefined,
      liveUrl: safeUrl(raw.liveUrl) ?? undefined,
      tags, metrics, visualizations,
      notes: notes.length ? notes : undefined,
      telemetry,
      artifacts: artifacts?.length ? artifacts : undefined,
      notebooks: notebooks?.length ? notebooks : undefined,
      futureWork: futureWork?.length ? futureWork : undefined,
      contributors: contributors?.length ? contributors : undefined,
    },
    errors: [],
  };
}

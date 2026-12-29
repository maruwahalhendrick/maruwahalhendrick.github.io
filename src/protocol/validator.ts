import type {
  ProtocolBilingual,
  ProtocolMetric,
  ProtocolNote,
  ProtocolTone,
  ProtocolVisualization,
  RepoAtelierManifest,
} from './types';
import type { ArchiveTierId, StudioZoneId } from '../voxel/types';

const ATELIER_PROTOCOL_VERSION = 'maruwahal-atelier/v1' as const;

const VALID_KINDS = new Set(['paper', 'project', 'interactive', 'deck', 'webapp']);
const VALID_STATIONS = new Set<StudioZoneId>(['archive', 'papers', 'thinkpad', 'harness']);
const VALID_TONES = new Set<ProtocolTone>(['emerald', 'forest', 'brass', 'terracotta', 'slate']);
const VALID_NOTE_TAGS = new Set(['finding', 'experiment', 'release', 'architecture']);
const SLUG_RE = /^[a-z0-9][a-z0-9-_]{1,63}$/;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function cleanStr(v: unknown, maxLen = 600): string | null {
  if (typeof v !== 'string') return null;
  const trimmed = v.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, maxLen);
}

function isSafeUrl(v: unknown): string | null {
  const s = cleanStr(v, 500);
  if (!s) return null;
  if (s.startsWith('https://') || s.startsWith('http://') || s.startsWith('./') || s.startsWith('/')) {
    return s;
  }
  return null;
}

function parseBilingual(v: unknown, field: string, errors: string[], maxLen = 800): ProtocolBilingual | null {
  if (typeof v === 'string') {
    const s = cleanStr(v, maxLen);
    if (!s) {
      errors.push(`${field}: empty string`);
      return null;
    }
    return { en: s, id: s };
  }
  if (!isRecord(v)) {
    errors.push(`${field}: must be { en, id } or string`);
    return null;
  }
  const en = cleanStr(v.en, maxLen);
  const id = cleanStr(v.id, maxLen) ?? en;
  if (!en) {
    errors.push(`${field}.en: required non-empty string`);
    return null;
  }
  return { en, id: id ?? en };
}

function parseTone(v: unknown): ProtocolTone | undefined {
  if (typeof v === 'string' && VALID_TONES.has(v as ProtocolTone)) {
    return v as ProtocolTone;
  }
  return undefined;
}

function parseFiniteNumber(v: unknown): number | null {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  return null;
}

function validateVisualization(
  raw: unknown,
  idx: number,
  errors: string[]
): ProtocolVisualization | null {
  if (!isRecord(raw)) {
    errors.push(`visualizations[${idx}]: must be an object`);
    return null;
  }
  const type = raw.type;
  const title = parseBilingual(raw.title, `visualizations[${idx}].title`, errors, 140);
  if (!title) return null;
  const subtitle = raw.subtitle
    ? parseBilingual(raw.subtitle, `visualizations[${idx}].subtitle`, errors, 260) ?? undefined
    : undefined;
  const id = cleanStr(raw.id, 64) ?? `viz-${idx + 1}`;

  if (type === 'bar-comparison') {
    const unit = cleanStr(raw.unit, 24) ?? '';
    if (!Array.isArray(raw.items) || raw.items.length === 0) {
      errors.push(`visualizations[${idx}].items: non-empty array required`);
      return null;
    }
    const items = [];
    for (let i = 0; i < raw.items.length; i++) {
      const it = raw.items[i];
      if (!isRecord(it)) continue;
      const label = cleanStr(it.label, 80);
      const value = parseFiniteNumber(it.value);
      if (!label || value === null) {
        errors.push(`visualizations[${idx}].items[${i}]: valid label and finite numeric value required`);
        continue;
      }
      items.push({
        label,
        value,
        tone: parseTone(it.tone),
        note: cleanStr(it.note, 80) ?? undefined,
      });
    }
    if (items.length === 0) return null;

    let ceiling: { value: number; label: string } | undefined;
    if (isRecord(raw.ceiling)) {
      const cv = parseFiniteNumber(raw.ceiling.value);
      const cl = cleanStr(raw.ceiling.label, 80);
      if (cv !== null && cl) ceiling = { value: cv, label: cl };
    }

    return {
      id,
      type: 'bar-comparison',
      title,
      subtitle,
      unit,
      higherIsBetter: typeof raw.higherIsBetter === 'boolean' ? raw.higherIsBetter : true,
      ceiling,
      items,
    };
  }

  if (type === 'metric-matrix') {
    if (!Array.isArray(raw.columns) || !Array.isArray(raw.rows) || raw.columns.length === 0 || raw.rows.length === 0) {
      errors.push(`visualizations[${idx}]: non-empty columns and rows required`);
      return null;
    }
    const columns = [];
    for (const c of raw.columns) {
      if (!isRecord(c)) continue;
      const key = cleanStr(c.key, 48);
      const label = parseBilingual(c.label, `visualizations[${idx}].column`, errors, 60);
      if (!key || !label) continue;
      columns.push({
        key,
        label,
        unit: cleanStr(c.unit, 20) ?? undefined,
        higherIsBetter: typeof c.higherIsBetter === 'boolean' ? c.higherIsBetter : undefined,
      });
    }
    const rows = [];
    for (const r of raw.rows) {
      if (!isRecord(r) || !isRecord(r.values)) continue;
      const label = cleanStr(r.label, 80);
      if (!label) continue;
      const values: Record<string, number | string> = {};
      for (const col of columns) {
        const val = r.values[col.key];
        if (typeof val === 'number' && Number.isFinite(val)) values[col.key] = val;
        else if (typeof val === 'string') values[col.key] = val.slice(0, 80);
      }
      rows.push({
        label,
        tag: cleanStr(r.tag, 40) ?? undefined,
        values,
      });
    }
    if (columns.length === 0 || rows.length === 0) return null;
    return { id, type: 'metric-matrix', title, subtitle, columns, rows };
  }

  if (type === 'line-curve') {
    if (!Array.isArray(raw.series) || raw.series.length === 0) {
      errors.push(`visualizations[${idx}].series: non-empty array required`);
      return null;
    }
    const series = [];
    for (const s of raw.series) {
      if (!isRecord(s) || !Array.isArray(s.points)) continue;
      const label = cleanStr(s.label, 80);
      if (!label) continue;
      const points = [];
      for (const pt of s.points) {
        if (!isRecord(pt)) continue;
        const y = parseFiniteNumber(pt.y);
        const x =
          typeof pt.x === 'number' && Number.isFinite(pt.x)
            ? pt.x
            : cleanStr(pt.x, 32);
        if (y !== null && x !== null) points.push({ x, y });
      }
      if (points.length >= 2) {
        series.push({ label, tone: parseTone(s.tone), points });
      }
    }
    if (series.length === 0) return null;

    let ceiling: { value: number; label: string } | undefined;
    if (isRecord(raw.ceiling)) {
      const cv = parseFiniteNumber(raw.ceiling.value);
      const cl = cleanStr(raw.ceiling.label, 80);
      if (cv !== null && cl) ceiling = { value: cv, label: cl };
    }

    return {
      id,
      type: 'line-curve',
      title,
      subtitle,
      xLabel: cleanStr(raw.xLabel, 48) ?? 'X',
      yLabel: cleanStr(raw.yLabel, 48) ?? 'Y',
      yUnit: cleanStr(raw.yUnit, 20) ?? undefined,
      ceiling,
      series,
    };
  }

  if (type === 'architecture-layers') {
    if (!Array.isArray(raw.layers) || raw.layers.length === 0) {
      errors.push(`visualizations[${idx}].layers: non-empty array required`);
      return null;
    }
    const layers = [];
    for (let i = 0; i < raw.layers.length; i++) {
      const l = raw.layers[i];
      if (!isRecord(l)) continue;
      const tag = cleanStr(l.tag, 24) ?? `L${i + 1}`;
      const lTitle = parseBilingual(l.title, `visualizations[${idx}].layers[${i}].title`, errors, 100);
      const lDesc = parseBilingual(l.desc, `visualizations[${idx}].layers[${i}].desc`, errors, 320);
      if (lTitle && lDesc) {
        layers.push({ tag, title: lTitle, desc: lDesc, tone: parseTone(l.tone) });
      }
    }
    if (layers.length === 0) return null;
    return { id, type: 'architecture-layers', title, subtitle, layers };
  }

  if (type === 'callout-cards') {
    if (!Array.isArray(raw.cards) || raw.cards.length === 0) {
      errors.push(`visualizations[${idx}].cards: non-empty array required`);
      return null;
    }
    const cards = [];
    for (let i = 0; i < raw.cards.length; i++) {
      const c = raw.cards[i];
      if (!isRecord(c)) continue;
      const heading = parseBilingual(c.heading, `visualizations[${idx}].cards[${i}].heading`, errors, 120);
      const eli5 = parseBilingual(c.eli5, `visualizations[${idx}].cards[${i}].eli5`, errors, 600);
      const forensic = parseBilingual(c.forensic, `visualizations[${idx}].cards[${i}].forensic`, errors, 900);
      if (!heading || !eli5 || !forensic) continue;
      let codeSnippet: { label: string; code: string } | undefined;
      if (isRecord(c.codeSnippet)) {
        const lbl = cleanStr(c.codeSnippet.label, 80);
        const code = cleanStr(c.codeSnippet.code, 600);
        if (lbl && code) codeSnippet = { label: lbl, code };
      }
      cards.push({ heading, eli5, forensic, codeSnippet });
    }
    if (cards.length === 0) return null;
    return { id, type: 'callout-cards', title, subtitle, cards };
  }

  errors.push(`visualizations[${idx}].type: unsupported visualization type "${String(type)}"`);
  return null;
}

/**
 * Strictly validates a raw `atelier.json` document against `maruwahal-atelier/v1`.
 * Guarantees zero hallucinated fields, finite numeric series, and safe URLs.
 */
export function validateAtelierManifest(raw: unknown): {
  valid: boolean;
  manifest: RepoAtelierManifest | null;
  errors: string[];
} {
  const errors: string[] = [];
  if (!isRecord(raw)) {
    return { valid: false, manifest: null, errors: ['Root document must be a JSON object'] };
  }

  if (raw.protocol !== ATELIER_PROTOCOL_VERSION) {
    errors.push(`protocol must equal "${ATELIER_PROTOCOL_VERSION}"`);
  }

  const slug = cleanStr(raw.slug, 64);
  if (!slug || !SLUG_RE.test(slug)) {
    errors.push('slug must match /^[a-z0-9][a-z0-9-_]{1,63}$/');
  }

  const kind = cleanStr(raw.kind, 24);
  if (!kind || !VALID_KINDS.has(kind)) {
    errors.push('kind must be one of: paper | project | interactive | deck | webapp');
  }

  const tierNum = typeof raw.shelfTier === 'number' ? raw.shelfTier : 2;
  if (![0, 1, 2, 3].includes(tierNum)) {
    errors.push('shelfTier must be 0, 1, 2, or 3');
  }

  const date = cleanStr(raw.date, 16);
  if (!date || !ISO_DATE_RE.test(date)) {
    errors.push('date must be ISO YYYY-MM-DD');
  }

  const title = parseBilingual(raw.title, 'title', errors, 140);
  const subtitle = parseBilingual(raw.subtitle, 'subtitle', errors, 240);
  const summary = parseBilingual(raw.summary, 'summary', errors, 900);
  const headlineStat = cleanStr(raw.headlineStat, 90);
  if (!headlineStat) errors.push('headlineStat: required non-empty string');

  const stationRaw = cleanStr(raw.station, 24);
  const station =
    stationRaw && VALID_STATIONS.has(stationRaw as StudioZoneId)
      ? (stationRaw as StudioZoneId)
      : undefined;

  const tags = Array.isArray(raw.tags)
    ? raw.tags
        .map((t) => cleanStr(t, 36))
        .filter((t): t is string => Boolean(t))
        .slice(0, 8)
    : [];

  const metrics: ProtocolMetric[] = [];
  if (Array.isArray(raw.metrics)) {
    for (let i = 0; i < raw.metrics.length; i++) {
      const m = raw.metrics[i];
      if (!isRecord(m)) continue;
      const label = parseBilingual(m.label, `metrics[${i}].label`, errors, 80);
      const value = cleanStr(m.value, 60);
      if (!label || !value) continue;
      const note = m.note ? parseBilingual(m.note, `metrics[${i}].note`, errors, 80) ?? undefined : undefined;
      metrics.push({ label, value, note });
    }
  }

  const visualizations: ProtocolVisualization[] = [];
  if (Array.isArray(raw.visualizations)) {
    raw.visualizations.forEach((v, idx) => {
      const parsed = validateVisualization(v, idx, errors);
      if (parsed) visualizations.push(parsed);
    });
  }

  const notes: ProtocolNote[] = [];
  if (Array.isArray(raw.notes)) {
    for (let i = 0; i < raw.notes.length; i++) {
      const n = raw.notes[i];
      if (!isRecord(n)) continue;
      const nId = cleanStr(n.id, 64) ?? `${slug}-note-${i + 1}`;
      const nDate = cleanStr(n.date, 16) ?? date ?? '2026-01-01';
      const nTag = cleanStr(n.tag, 24);
      const nTitle = parseBilingual(n.title, `notes[${i}].title`, errors, 140);
      const nBody = parseBilingual(n.body, `notes[${i}].body`, errors, 800);
      if (nTitle && nBody) {
        notes.push({
          id: nId,
          date: ISO_DATE_RE.test(nDate) ? nDate : '2026-01-01',
          tag:
            nTag && VALID_NOTE_TAGS.has(nTag)
              ? (nTag as ProtocolNote['tag'])
              : 'finding',
          title: nTitle,
          body: nBody,
        });
      }
    }
  }

  let telemetry: RepoAtelierManifest['telemetry'];
  if (isRecord(raw.telemetry)) {
    const thinkpadLines = Array.isArray(raw.telemetry.thinkpadLines)
      ? raw.telemetry.thinkpadLines
          .map((l) => cleanStr(l, 48))
          .filter((l): l is string => Boolean(l))
          .slice(0, 5)
      : undefined;
    let crtWaveform: NonNullable<RepoAtelierManifest['telemetry']>['crtWaveform'];
    if (isRecord(raw.telemetry.crtWaveform)) {
      const lbl = cleanStr(raw.telemetry.crtWaveform.label, 24);
      const stat = cleanStr(raw.telemetry.crtWaveform.stat, 32);
      const shape = cleanStr(raw.telemetry.crtWaveform.shape, 16);
      if (lbl && stat && (shape === 'sine' || shape === 'spike' || shape === 'square' || shape === 'burst')) {
        crtWaveform = { label: lbl, stat, shape };
      }
    }
    if (thinkpadLines?.length || crtWaveform) {
      telemetry = { thinkpadLines, crtWaveform };
    }
  }

  const artifacts = Array.isArray(raw.artifacts)
    ? raw.artifacts
        .map((a, idx) => {
          if (!isRecord(a)) return null;
          const aSlug = cleanStr(a.slug, 64);
          const aUrl = isSafeUrl(a.url);
          const aTitle = parseBilingual(a.title, `artifacts[${idx}].title`, errors, 120);
          if (!aSlug || !aUrl || !aTitle) return null;
          return {
            slug: aSlug,
            title: aTitle,
            description: a.description
              ? parseBilingual(a.description, `artifacts[${idx}].description`, errors, 400) ?? undefined
              : undefined,
            url: aUrl,
            format: cleanStr(a.format, 40) ?? 'Standalone HTML',
            sizeLabel: cleanStr(a.sizeLabel, 24) ?? undefined,
          };
        })
        .filter((x): x is NonNullable<typeof x> => Boolean(x))
    : undefined;

  if (!slug || !kind || !date || !title || !subtitle || !summary || !headlineStat || errors.length > 0) {
    return { valid: false, manifest: null, errors };
  }

  return {
    valid: true,
    manifest: {
      protocol: ATELIER_PROTOCOL_VERSION,
      slug,
      kind: kind as RepoAtelierManifest['kind'],
      shelfTier: tierNum as ArchiveTierId,
      station,
      date,
      title,
      subtitle,
      summary,
      headlineStat,
      hardwareTarget: cleanStr(raw.hardwareTarget, 140) ?? undefined,
      installCmd: cleanStr(raw.installCmd, 400) ?? undefined,
      bibtex: cleanStr(raw.bibtex, 600) ?? undefined,
      liveUrl: isSafeUrl(raw.liveUrl) ?? undefined,
      tags,
      metrics,
      visualizations,
      notes: notes.length ? notes : undefined,
      telemetry,
      artifacts: artifacts?.length ? artifacts : undefined,
    },
    errors: [],
  };
}

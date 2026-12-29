import type { SyncedRepo } from '../types/content';
import type { ArchiveTierId, StudioZoneId } from '../voxel/types';

export const ATELIER_PROTOCOL_VERSION = 'maruwahal-atelier/v1' as const;

export interface ProtocolBilingual {
  en: string;
  id: string;
}

export interface ProtocolMetric {
  label: ProtocolBilingual;
  value: string;
  note?: ProtocolBilingual;
}

export interface ProtocolArtifactLink {
  slug: string;
  title: ProtocolBilingual;
  description?: ProtocolBilingual;
  url: string;
  format?: string;
  sizeLabel?: string;
}

export interface ProtocolNote {
  id: string;
  date: string;
  tag: 'finding' | 'experiment' | 'release' | 'architecture';
  title: ProtocolBilingual;
  body: ProtocolBilingual;
}

export type ProtocolTone = 'emerald' | 'forest' | 'brass' | 'terracotta' | 'slate';

export interface ProtocolBarComparisonViz {
  id?: string;
  type: 'bar-comparison';
  title: ProtocolBilingual;
  subtitle?: ProtocolBilingual;
  unit: string;
  higherIsBetter?: boolean;
  ceiling?: { value: number; label: string };
  items: {
    label: string;
    value: number;
    tone?: ProtocolTone;
    note?: string;
  }[];
}

export interface ProtocolMetricMatrixViz {
  id?: string;
  type: 'metric-matrix';
  title: ProtocolBilingual;
  subtitle?: ProtocolBilingual;
  columns: {
    key: string;
    label: ProtocolBilingual;
    unit?: string;
    higherIsBetter?: boolean;
  }[];
  rows: {
    label: string;
    tag?: string;
    values: Record<string, number | string>;
  }[];
}

export interface ProtocolLineCurveViz {
  id?: string;
  type: 'line-curve';
  title: ProtocolBilingual;
  subtitle?: ProtocolBilingual;
  xLabel: string;
  yLabel: string;
  yUnit?: string;
  ceiling?: { value: number; label: string };
  series: {
    label: string;
    tone?: ProtocolTone;
    points: { x: string | number; y: number }[];
  }[];
}

export interface ProtocolArchitectureLayersViz {
  id?: string;
  type: 'architecture-layers';
  title: ProtocolBilingual;
  subtitle?: ProtocolBilingual;
  layers: {
    tag: string;
    title: ProtocolBilingual;
    desc: ProtocolBilingual;
    tone?: ProtocolTone;
  }[];
}

export interface ProtocolCalloutCardsViz {
  id?: string;
  type: 'callout-cards';
  title: ProtocolBilingual;
  subtitle?: ProtocolBilingual;
  cards: {
    heading: ProtocolBilingual;
    eli5: ProtocolBilingual;
    forensic: ProtocolBilingual;
    codeSnippet?: { label: string; code: string };
  }[];
}

export type ProtocolVisualization =
  | ProtocolBarComparisonViz
  | ProtocolMetricMatrixViz
  | ProtocolLineCurveViz
  | ProtocolArchitectureLayersViz
  | ProtocolCalloutCardsViz;

export interface ProtocolTelemetry {
  thinkpadLines?: string[];
  crtWaveform?: {
    label: string;
    stat: string;
    shape: 'sine' | 'spike' | 'square' | 'burst';
  };
}

/**
 * Canonical Repo-Side Manifest (`atelier.json` at repo root).
 * Strictly factual, zero-hallucination, versioned contract.
 */
export interface RepoAtelierManifest {
  protocol: typeof ATELIER_PROTOCOL_VERSION;
  slug: string;
  kind: 'paper' | 'project' | 'interactive' | 'deck' | 'webapp';
  shelfTier: ArchiveTierId;
  station?: StudioZoneId;
  date: string;
  title: ProtocolBilingual;
  subtitle: ProtocolBilingual;
  summary: ProtocolBilingual;
  headlineStat: string;
  hardwareTarget?: string;
  installCmd?: string;
  bibtex?: string;
  liveUrl?: string;
  tags: string[];
  metrics: ProtocolMetric[];
  visualizations: ProtocolVisualization[];
  notes?: ProtocolNote[];
  telemetry?: ProtocolTelemetry;
  artifacts?: ProtocolArtifactLink[];
}

export interface SyncedProtocolEntry {
  repo: SyncedRepo;
  manifest: RepoAtelierManifest | null;
  manifestSource: 'remote-raw' | 'local-seed' | 'github-fallback';
  validationErrors: string[];
}

export interface AtelierSyncPayload {
  protocol: typeof ATELIER_PROTOCOL_VERSION;
  syncedAt: string;
  username: string;
  source: string;
  entries: SyncedProtocolEntry[];
}

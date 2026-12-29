import type { SyncedRepo } from '../types/content';
import type { ArchiveTierId, StudioZoneId } from '../voxel/types';

export const ATELIER_PROTOCOL_VERSION = 'maruwahal-atelier/v1' as const;
export const ATELIER_PORTAL_ID = 'maruwahal-open-rd' as const;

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

export interface ProtocolEmbedHtmlViz {
  id?: string;
  type: 'embed-html';
  title: ProtocolBilingual;
  subtitle?: ProtocolBilingual;
  url: string;
  height?: number;
  caption?: ProtocolBilingual;
}

export interface ProtocolFigureMediaViz {
  id?: string;
  type: 'figure-media';
  title: ProtocolBilingual;
  subtitle?: ProtocolBilingual;
  src: string;
  alt: string;
  caption?: ProtocolBilingual;
}

export type ProtocolVisualization =
  | ProtocolBarComparisonViz
  | ProtocolMetricMatrixViz
  | ProtocolLineCurveViz
  | ProtocolArchitectureLayersViz
  | ProtocolCalloutCardsViz
  | ProtocolEmbedHtmlViz
  | ProtocolFigureMediaViz;

export interface ProtocolNotebook {
  id?: string;
  title: ProtocolBilingual;
  description?: ProtocolBilingual;
  path: string;
  branch?: string;
  runtime: 'colab' | 'kaggle' | 'both';
  gpu?: string;
  tunnel?: string;
  connectCmd?: string;
}

export interface ProtocolFutureWorkItem {
  id?: string;
  title: ProtocolBilingual;
  detail: ProtocolBilingual;
  scope?: 'exploratory' | 'optimization' | 'open-problem';
  openForContributors?: boolean;
}

export interface ProtocolContributor {
  name: string;
  github?: string;
  url?: string;
  role?: ProtocolBilingual;
  commits?: number;
  source?: 'declared' | 'github-api';
}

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
 * Acts as BOTH strict opt-in identity gate (`portal: "maruwahal-open-rd"`, `publish: true`)
 * AND zero-hallucination deterministic data connector (Tiers 0 & 1 only).
 */
export interface RepoAtelierManifest {
  protocol: typeof ATELIER_PROTOCOL_VERSION;
  portal: typeof ATELIER_PORTAL_ID;
  publish: boolean;
  slug: string;
  kind: 'paper' | 'project' | 'interactive';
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
  notebooks?: ProtocolNotebook[];
  futureWork?: ProtocolFutureWorkItem[];
  contributors?: ProtocolContributor[];
}

export interface SyncedProtocolEntry {
  repo: SyncedRepo;
  manifest: RepoAtelierManifest | null;
  manifestSource: 'remote-raw' | 'flagship-builtin';
  branch?: string;
  githubContributors?: ProtocolContributor[];
  validationErrors: string[];
}

export interface AtelierSyncPayload {
  protocol: typeof ATELIER_PROTOCOL_VERSION;
  syncedAt: string;
  username: string;
  source: string;
  entries: SyncedProtocolEntry[];
}

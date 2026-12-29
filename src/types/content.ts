import type {
  ProtocolContributor,
  ProtocolFutureWorkItem,
  ProtocolNotebook,
  ProtocolVisualization,
} from '../protocol/types';
import type { ArchiveTierId, StudioZoneId } from '../voxel/types';

export type Lang = 'en' | 'id';

export type WorkCategory = 'paper' | 'project' | 'interactive';

export interface LocalizedText {
  en: string;
  id: string;
}

export interface KeyMetric {
  label: LocalizedText;
  value: string;
  note?: LocalizedText;
}

export interface DepthSection {
  id: string;
  heading: LocalizedText;
  eli5: LocalizedText;
  forensic: LocalizedText;
  diagramType?:
    | 'ram-curve'
    | 'latency-bars'
    | 'three-layer'
    | 'avx-penalty'
    | 'motion-grid'
    | 'eli5-cards'
    | 'nemotron-gemini-accuracy'
    | 'nemotron-gemini-efficiency';
  codeSnippet?: {
    label: string;
    code: string;
  };
}

export interface WorkItem {
  slug: string;
  number: string;
  category: WorkCategory;
  hasInteractiveArtifact: boolean;
  artifactSlug?: string;
  date: string;
  title: LocalizedText;
  subtitle: LocalizedText;
  summary: LocalizedText;
  tags: string[];
  headlineStat: string;
  hardwareTarget: string;
  repoName?: string;
  repoUrl?: string;
  liveUrl?: string;
  bibtex?: string;
  installCmd?: string;
  keyMetrics: KeyMetric[];
  visualKind:
    | 'ram-curve'
    | 'latency-bars'
    | 'three-layer'
    | 'eli5-cards'
    | 'nemotron-gemini'
    | 'astrolabe-grid';
  sections: DepthSection[];
  protocolVisualizations?: ProtocolVisualization[];
  protocolShelfTier?: ArchiveTierId;
  protocolStation?: StudioZoneId;
  contributors?: ProtocolContributor[];
  futureWork?: ProtocolFutureWorkItem[];
  notebooks?: (ProtocolNotebook & { colabUrl?: string; kaggleUrl?: string; rawUrl?: string; repoFullName?: string })[];
}

export interface ArtifactItem {
  slug: string;
  title: LocalizedText;
  description: LocalizedText;
  filePath: string;
  filePathByLang?: LocalizedText;
  fileSizeLabel: string;
  relatedWorkSlug: string;
  date: string;
  formatLabel: string;
}

export interface BenchmarkModelRow {
  id: string;
  name: string;
  quant: string;
  ggufMb: number;
  peakRamDefaultMb: number;
  peakRamOptimalMb: number;
  genTokSecDefault: number;
  genTokSecOptimal: number;
  promptTokSec: number;
  textScore190: number;
  visionScore10: number | null;
  note: LocalizedText;
}

export interface SyncedRepo {
  name: string;
  fullName: string;
  description: string;
  htmlUrl: string;
  homepage: string | null;
  language: string | null;
  stars: number;
  forks: number;
  updatedAt: string;
  topics: string[];
}

export interface SyncedGithubPayload {
  syncedAt: string;
  username: string;
  source: 'github-api' | 'cached-fallback';
  repos: SyncedRepo[];
}

export interface LabNote {
  id: string;
  date: string;
  tag: string;
  title: LocalizedText;
  body: LocalizedText;
  relatedSlug?: string;
}

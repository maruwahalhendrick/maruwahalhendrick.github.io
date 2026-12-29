import type * as THREE from 'three';
import type { Lang } from '../types/content';

export type StudioZoneId = 'archive' | 'papers' | 'thinkpad' | 'harness' | 'notebooks';
export type CameraFocusId = 'overview' | StudioZoneId;
export type FpsCap = 24 | 30 | 60;
export type ArchiveTierId = 0 | 1;

export interface BilingualText {
  en: string;
  id: string;
}

export interface BookMetric {
  label: BilingualText;
  value: string;
}

export interface BookRecord {
  id: string;
  code: string;
  tier: ArchiveTierId;
  tierLabel: BilingualText;
  kind: 'work' | 'repo';
  title: BilingualText;
  subtitle: BilingualText;
  summary: BilingualText;
  date: string;
  language: string;
  headlineStat: string;
  tags: string[];
  colorHex: number;
  accentHex: number;
  width: number;
  height: number;
  depth: number;
  diagramKind: 'ram' | 'three-layer' | 'compare' | 'web' | 'deck' | 'system';
  workSlug?: string;
  artifactSlug?: string;
  repoUrl: string;
  liveUrl?: string;
  metrics: BookMetric[];
  contributors?: { name: string; github?: string; role?: BilingualText; commits?: number }[];
}

export interface FieldLogRecord {
  id: string;
  code: string;
  date: string;
  tag: string;
  title: BilingualText;
  body: BilingualText;
  relatedWorkSlug?: string;
}

export interface ThinkPadScreenPage {
  id: string;
  kicker: string;
  title: string;
  lines: string[];
  accentHex: string;
  workSlug?: string;
}

export interface OscWaveformMode {
  id: string;
  label: string;
  stat: string;
  shape: 'sine' | 'spike' | 'square' | 'burst';
  color: string;
  workSlug?: string;
  title?: BilingualText;
  summary?: BilingualText;
}

export interface NotebookRecord {
  id: string;
  workSlug: string;
  repoFullName: string;
  title: BilingualText;
  description?: BilingualText;
  path: string;
  runtime: 'colab' | 'kaggle' | 'both';
  gpu?: string;
  tunnel?: string;
  connectCmd?: string;
  colabUrl?: string;
  kaggleUrl?: string;
  rawUrl?: string;
}

export interface AtelierManifest {
  tiers: {
    id: ArchiveTierId;
    label: BilingualText;
    books: BookRecord[];
  }[];
  allBooks: BookRecord[];
  fieldLogs: FieldLogRecord[];
  thinkpadPages: ThinkPadScreenPage[];
  oscModes: OscWaveformMode[];
  notebooks: NotebookRecord[];
  repoCount: number;
  workCount: number;
  artifactCount: number;
}

export interface CameraAnchor {
  pos: THREE.Vector3;
  look: THREE.Vector3;
  fov: number;
}

export interface EntityUpdateContext {
  activeZone: CameraFocusId;
  activeBookId: string | null;
  logIndex: number;
  thinkpadPageIndex: number;
  oscModeIndex: number;
  lampOn: boolean;
  motionEnabled: boolean;
  textureTick: boolean;
  lang: Lang;
  // Shared live targets for IK character coordination
  keyboardTargetWorld?: THREE.Vector3;
  activeKeyIndex?: number;
}

export interface VoxelEntity {
  id: string;
  zoneId?: StudioZoneId;
  group: THREE.Group;
  hitMeshes: THREE.Object3D[];
  lights: THREE.Light[];
  getWorldBounds(): THREE.Box3;
  getCameraAnchor(): CameraAnchor;
  update?(dt: number, elapsed: number, ctx: EntityUpdateContext): void;
  dispose(): void;
}

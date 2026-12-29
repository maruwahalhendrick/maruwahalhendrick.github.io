import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLang } from '../context/LangContext';
import VoxelStudioHub from '../components/VoxelStudioHub';
import { BENCHMARK_MODELS } from '../data/benchmarks';
import type { SyncedProtocolEntry } from '../protocol/types';
import type { StudioZoneId } from '../voxel/types';
import type { ArtifactItem, LabNote, SyncedRepo, WorkItem } from '../types/content';

export default function HomePage({
  works,
  artifacts,
  notes,
  repos,
  protocolEntries,
  syncedAt,
  repoSource,
  activeZone,
  onChangeZone,
  cleanMode = false,
  onSetCleanMode,
  onQuickInspect,
  onOpenWork,
  onOpenArtifact,
}: {
  works: WorkItem[];
  artifacts: ArtifactItem[];
  notes: LabNote[];
  repos: SyncedRepo[];
  protocolEntries: SyncedProtocolEntry[];
  syncedAt: string;
  repoSource: string;
  activeZone: StudioZoneId | null;
  onChangeZone: (zone: StudioZoneId | null) => void;
  cleanMode?: boolean;
  onSetCleanMode?: (clean: boolean) => void;
  onQuickInspect?: (work: WorkItem) => void;
  onOpenWork?: (slug: string) => void;
  onOpenArtifact?: (artifactSlug: string) => void;
}) {
  const { lang } = useLang();
  const navigate = useNavigate();

  const handleOpenWork = useCallback(
    (slug: string) => {
      navigate(`/work/${slug}`);
    },
    [navigate]
  );

  const handleOpenArtifact = useCallback(
    (slug: string) => {
      navigate(`/artifacts/${slug}`);
    },
    [navigate]
  );

  return (
    <div className="mh-home-page">
      <VoxelStudioHub
        lang={lang}
        works={works}
        artifacts={artifacts}
        benchmarks={BENCHMARK_MODELS}
        notes={notes}
        repos={repos}
        protocolEntries={protocolEntries}
        syncedAt={syncedAt}
        repoSource={repoSource}
        activeZone={activeZone}
        onChangeZone={onChangeZone}
        cleanMode={cleanMode}
        onSetCleanMode={onSetCleanMode}
        onQuickInspect={onQuickInspect ?? (() => {})}
        onOpenWork={onOpenWork || handleOpenWork}
        onOpenArtifact={onOpenArtifact || handleOpenArtifact}
      />
    </div>
  );
}

import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLang } from '../context/LangContext';
import VoxelStudioHub from '../components/VoxelStudioHub';
import { WORKS } from '../data/works';
import { BENCHMARK_MODELS } from '../data/benchmarks';
import { ARTIFACTS } from '../data/artifacts';
import { LAB_NOTES } from '../data/notes';
import type { StudioZoneId } from '../voxel/types';
import type { SyncedRepo, WorkItem } from '../types/content';

export default function HomePage({
  repos,
  syncedAt,
  repoSource,
  activeZone,
  onChangeZone,
  onQuickInspect,
  onOpenWork,
  onOpenArtifact,
}: {
  repos: SyncedRepo[];
  syncedAt: string;
  repoSource: string;
  activeZone: StudioZoneId | null;
  onChangeZone: (zone: StudioZoneId | null) => void;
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
        works={WORKS}
        artifacts={ARTIFACTS}
        benchmarks={BENCHMARK_MODELS}
        notes={LAB_NOTES}
        repos={repos}
        syncedAt={syncedAt}
        repoSource={repoSource}
        activeZone={activeZone}
        onChangeZone={onChangeZone}
        onQuickInspect={onQuickInspect ?? (() => {})}
        onOpenWork={onOpenWork || handleOpenWork}
        onOpenArtifact={onOpenArtifact || handleOpenArtifact}
      />
    </div>
  );
}

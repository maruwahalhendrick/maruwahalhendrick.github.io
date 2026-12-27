import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLang } from '../context/LangContext';
import { SovereignHero } from '../components/SovereignHero';
import StickySpatialReader from '../components/StickySpatialReader';
import BenchmarkExplorer from '../components/BenchmarkExplorer';
import LabNotesStrip from '../components/LabNotesStrip';
import { WORKS } from '../data/works';
import { BENCHMARK_MODELS } from '../data/benchmarks';
import { ARTIFACTS } from '../data/artifacts';
import { LAB_NOTES } from '../data/notes';
import type { SyncedRepo, WorkItem } from '../types/content';

export default function HomePage({
  repos,
  syncedAt,
  repoSource,
  onQuickInspect,
  onOpenWork,
  onOpenArtifact,
}: {
  repos: SyncedRepo[];
  syncedAt: string;
  repoSource: string;
  onQuickInspect?: (work: WorkItem) => void;
  onOpenWork?: (slug: string) => void;
  onOpenArtifact?: (artifactSlug: string) => void;
}) {
  const { lang } = useLang();
  const navigate = useNavigate();

  const handleExplore = useCallback(() => {
    const el = document.querySelector('#work');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  }, []);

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
      <SovereignHero
        lang={lang}
        paperCount={WORKS.filter((w) => w.category === 'paper').length}
        repoCount={repos.length || WORKS.length}
        artifactCount={ARTIFACTS.length}
        onExploreClick={handleExplore}
      />

      <section id="work" className="mh-work-section">
        <StickySpatialReader
          works={WORKS}
          repos={repos}
          lang={lang}
          onQuickInspect={onQuickInspect ?? (() => {})}
          onOpenWork={onOpenWork || handleOpenWork}
          onOpenArtifact={onOpenArtifact || handleOpenArtifact}
        />
      </section>

      <section id="benchmarks" className="mh-bench-section">
        <BenchmarkExplorer models={BENCHMARK_MODELS} lang={lang} />
      </section>

      <LabNotesStrip
        notes={LAB_NOTES}
        lang={lang}
        syncedAt={syncedAt}
        repoSource={repoSource}
        onOpenWork={handleOpenWork}
      />

      <footer className="mh-footer">
        <p className="mh-footer-line">Maruwahal Hendrick &middot; Open Research &amp; Development</p>
        <div className="mh-footer-links">
          <a href="https://github.com/maruwahalhendrick" target="_blank" rel="noopener noreferrer">
            GitHub
          </a>
          <a href="./rss.xml" target="_blank" rel="noopener noreferrer">
            RSS Feed
          </a>
        </div>
      </footer>
    </div>
  );
}

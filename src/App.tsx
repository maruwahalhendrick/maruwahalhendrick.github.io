import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { HashRouter, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import './styles/theme.css';
import './styles/studio.css';
import './styles/pages.css';
import { LangProvider, useLang } from './context/LangContext';
import TopNav from './components/TopNav';
import CommandPalette from './components/CommandPalette';
import SpecimenDrawer from './components/SpecimenDrawer';
import { TextureOverlay } from './components/TextureOverlay';
import { WORKS } from './data/works';
import { ARTIFACTS } from './data/artifacts';
import { BENCHMARK_MODELS } from './data/benchmarks';
import { LAB_NOTES } from './data/notes';
import atelierSyncRaw from './generated/atelier-sync.json';
import { hydrateAtelierFromSync } from './protocol/adapter';
import type { AtelierSyncPayload } from './protocol/types';
import type { StudioZoneId } from './voxel/types';
import type { WorkItem } from './types/content';

const HomePage = lazy(() => import('./pages/HomePage'));
const WorkDetailPage = lazy(() => import('./pages/WorkDetailPage'));
const ArtifactViewerPage = lazy(() => import('./pages/ArtifactViewerPage'));
const AboutPage = lazy(() => import('./pages/AboutPage'));

const hydrated = hydrateAtelierFromSync({
  syncPayload: atelierSyncRaw as AtelierSyncPayload,
  baseWorks: WORKS,
  baseNotes: LAB_NOTES,
  baseArtifacts: ARTIFACTS,
});

function AppShell() {
  const { lang } = useLang();
  const [drawerWork, setDrawerWork] = useState<WorkItem | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [activeStudioZone, setActiveStudioZone] = useState<StudioZoneId | null>(null);
  const [cleanMode, setCleanMode] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  // Scroll to top & exit Clean Mode on route change
  useEffect(() => {
    window.scrollTo(0, 0);
    if (location.pathname !== '/') setCleanMode(false);
  }, [location.pathname]);

  useEffect(() => {
    if (paletteOpen || activeStudioZone !== null) setCleanMode(false);
  }, [paletteOpen, activeStudioZone]);

  // Global keyboard shortcuts: '/' or Cmd/Ctrl + K opens CommandPalette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      } else if (e.key === '/' && !isInput && !paletteOpen) {
        e.preventDefault();
        setPaletteOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [paletteOpen]);

  const handleOpenDrawer = useCallback((work: WorkItem) => {
    setDrawerWork(work);
  }, []);

  const handleCloseDrawer = useCallback(() => {
    setDrawerWork(null);
  }, []);

  const handleOpenWork = useCallback(
    (slug: string) => {
      setDrawerWork(null);
      navigate(`/work/${slug}`);
    },
    [navigate]
  );

  const handleOpenArtifact = useCallback(
    (slug: string) => {
      setDrawerWork(null);
      navigate(`/artifacts/${slug}`);
    },
    [navigate]
  );

  const handleTogglePalette = useCallback(() => {
    setPaletteOpen((p) => !p);
  }, []);

  const handleClosePalette = useCallback(() => {
    setPaletteOpen(false);
  }, []);

  const handleNavigate = useCallback(
    (path: string) => {
      setPaletteOpen(false);
      if (path === '#work') {
        if (location.pathname !== '/') navigate('/');
        setActiveStudioZone('archive');
        return;
      }
      if (path === '#benchmarks') {
        if (location.pathname !== '/') navigate('/');
        setActiveStudioZone('thinkpad');
        return;
      }
      if (path === '#harness') {
        if (location.pathname !== '/') navigate('/');
        setActiveStudioZone('harness');
        return;
      }
      if (path === '#notebooks') {
        if (location.pathname !== '/') navigate('/');
        setActiveStudioZone('notebooks');
        return;
      }
      if (path.startsWith('#')) {
        if (location.pathname !== '/') navigate('/');
        setActiveStudioZone('papers');
        return;
      }
      setActiveStudioZone(null);
      navigate(path);
    },
    [location.pathname, navigate]
  );

  const drawerRepo = drawerWork?.repoName
    ? hydrated.repos.find((r) => r.name === drawerWork.repoName)
    : undefined;

  return (
    <div className="mh-app">
      <a href="#main-content" className="mh-skip-link">
        {lang === 'id' ? 'Langsung ke konten utama' : 'Skip to main content'}
      </a>
      <TextureOverlay />
      <TopNav
        isPaletteOpen={paletteOpen}
        onTogglePalette={handleTogglePalette}
        activeStudioZone={activeStudioZone}
        onOpenStudioZone={setActiveStudioZone}
        hidden={cleanMode && location.pathname === '/'}
      />
      <CommandPalette
        isOpen={paletteOpen}
        onClose={handleClosePalette}
        works={hydrated.works}
        artifacts={hydrated.artifacts}
        lang={lang}
        onNavigate={handleNavigate}
      />
      <SpecimenDrawer
        work={drawerWork}
        syncedRepo={drawerRepo}
        lang={lang}
        onClose={handleCloseDrawer}
        onOpenWork={handleOpenWork}
        onOpenArtifact={handleOpenArtifact}
      />
      <main id="main-content" className="mh-route-wrap">
        <Suspense fallback={null}>
          <Routes location={location} key={location.pathname}>
          <Route
            path="/"
            element={
              <HomePage
                works={hydrated.works}
                artifacts={hydrated.artifacts}
                notes={hydrated.notes}
                repos={hydrated.repos}
                protocolEntries={hydrated.protocolEntries}
                syncedAt={hydrated.syncedAt}
                repoSource={hydrated.source}
                activeZone={activeStudioZone}
                onChangeZone={setActiveStudioZone}
                cleanMode={cleanMode}
                onSetCleanMode={setCleanMode}
                onQuickInspect={handleOpenDrawer}
                onOpenWork={handleOpenWork}
                onOpenArtifact={handleOpenArtifact}
              />
            }
          />
          <Route path="/work/lfm3-pi-tek-study" element={<Navigate to="/work/edge-llm-thinkpad-benchmark" replace />} />
          <Route path="/work/pi-tek-eli5-guide" element={<Navigate to="/artifacts/pi-tek-eli5-storybook" replace />} />
          <Route path="/benchmark" element={<Navigate to="/work/edge-llm-thinkpad-benchmark" replace />} />
          <Route
            path="/work/:slug"
            element={
              <WorkDetailPage
                lang={lang}
                works={hydrated.works}
                repos={hydrated.repos}
                benchmarks={BENCHMARK_MODELS}
              />
            }
          />
          <Route
            path="/artifacts/:slug"
            element={<ArtifactViewerPage lang={lang} artifacts={hydrated.artifacts} />}
          />
          <Route
            path="/about"
            element={
              <AboutPage
                lang={lang}
                repos={hydrated.repos}
                syncedAt={hydrated.syncedAt}
              />
            }
          />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <HashRouter>
      <LangProvider>
        <AppShell />
      </LangProvider>
    </HashRouter>
  );
}

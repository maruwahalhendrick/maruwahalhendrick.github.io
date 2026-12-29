import { useCallback, useEffect, useRef, useState } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { HashRouter, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Theme } from '@astryxdesign/core';
import { neutralTheme } from '@astryxdesign/theme-neutral/built';
import '@astryxdesign/core/astryx.css';
import '@astryxdesign/theme-neutral/theme.css';
import './styles/maruwahal-theme.css';
import './styles/shell.css';
import './styles/pages.css';
import './styles/spatial.css';
import './styles/studio.css';
import { LangProvider, useLang } from './context/LangContext';
import TopNav from './components/TopNav';
import CommandPalette from './components/CommandPalette';
import SpecimenDrawer from './components/SpecimenDrawer';
import { TextureOverlay } from './components/TextureOverlay';
import HomePage from './pages/HomePage';
import WorkDetailPage from './pages/WorkDetailPage';
import ArtifactViewerPage from './pages/ArtifactViewerPage';
import AboutPage from './pages/AboutPage';
import { WORKS } from './data/works';
import { ARTIFACTS } from './data/artifacts';
import { BENCHMARK_MODELS } from './data/benchmarks';
import { LAB_NOTES } from './data/notes';
import atelierSyncRaw from './generated/atelier-sync.json';
import { hydrateAtelierFromSync } from './protocol/adapter';
import type { AtelierSyncPayload } from './protocol/types';
import type { StudioZoneId } from './voxel/types';
import type { WorkItem } from './types/content';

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
  const location = useLocation();
  const navigate = useNavigate();
  const prevPathRef = useRef<string>(location.pathname);

  // Scroll to top on route change
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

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

  // Subtle GSAP route transition
  useGSAP(
    () => {
      if (prevPathRef.current === location.pathname) return;
      prevPathRef.current = location.pathname;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced) return;
      gsap.fromTo(
        '.mh-route-wrap',
        { opacity: 0.4, y: 12 },
        { opacity: 1, y: 0, duration: 0.32, ease: 'power2.out' }
      );
    },
    { dependencies: [location.pathname] }
  );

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
                onQuickInspect={handleOpenDrawer}
                onOpenWork={handleOpenWork}
                onOpenArtifact={handleOpenArtifact}
              />
            }
          />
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
      </main>
    </div>
  );
}

export default function App() {
  return (
    <Theme theme={neutralTheme} mode="light">
      <HashRouter>
        <LangProvider>
          <AppShell />
        </LangProvider>
      </HashRouter>
    </Theme>
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  mountStudioScene,
  STUDIO_HOTSPOTS,
  STUDIO_VIEW_H,
  STUDIO_VIEW_W,
  type IdleActivity,
  type StudioSceneHandle,
  type StudioZoneId,
} from '../pixelcore/studioScene';
import StudioBootCutIn from './StudioBootCutIn';
import StudioSectionModal from './StudioSectionModal';
import type {
  ArtifactItem,
  BenchmarkModelRow,
  LabNote,
  Lang,
  SyncedRepo,
  WorkItem,
} from '../types/content';

interface Props {
  lang: Lang;
  works: WorkItem[];
  artifacts: ArtifactItem[];
  benchmarks: BenchmarkModelRow[];
  notes: LabNote[];
  repos: SyncedRepo[];
  syncedAt: string;
  repoSource: string;
  activeZone: StudioZoneId | null;
  onChangeZone: (zone: StudioZoneId | null) => void;
  onQuickInspect: (work: WorkItem) => void;
  onOpenWork: (slug: string) => void;
  onOpenArtifact: (slug: string) => void;
}

const HOTSPOT_COPY: Record<
  StudioZoneId,
  {
    code: string;
    label: { en: string; id: string };
    desc: { en: string; id: string };
    tag: { en: string; id: string };
  }
> = {
  papers: {
    code: '01',
    label: { en: 'Research Papers & Notes', id: 'Paper & Catatan Riset' },
    desc: {
      en: 'LFM3 × pi-tek study, Nemotron vs Gemini report & lab log',
      id: 'Studi LFM3 × pi-tek, laporan Nemotron vs Gemini & catatan lab',
    },
    tag: { en: '2 Studies · 3 HTML Reports', id: '2 Studi · 3 Laporan HTML' },
  },
  thinkpad: {
    code: '02',
    label: { en: 'Models & Benchmarks', id: 'Model & Benchmark' },
    desc: {
      en: 'ThinkPad E430 CPU-only telemetry & 4-model frontier matrix',
      id: 'Telemetri CPU-only ThinkPad E430 & matriks 4 model frontier',
    },
    tag: { en: 'ThinkPad E430 · 8 Models', id: 'ThinkPad E430 · 8 Model' },
  },
  harness: {
    code: '03',
    label: { en: 'Agent Harness & Systems', id: 'Harness Agen & Sistem' },
    desc: {
      en: 'pi-tek-edge-agent 3-layer guard, zero-RAM CLI & 0 MB proxy',
      id: 'pi-tek-edge-agent 3 lapis: guard, CLI nol-RAM & proxy 0 MB',
    },
    tag: { en: '0 MB Idle · ~1.5s Wake', id: '0 MB Idle · Bangun ~1,5d' },
  },
  archive: {
    code: '04',
    label: { en: 'Works Index & Archive', id: 'Indeks Karya & Arsip' },
    desc: {
      en: 'All 5 verified works, diagram stage & 19 synced GitHub repos',
      id: '5 karya terverifikasi, panggung diagram & 19 repo GitHub',
    },
    tag: { en: '5 Works · 19 Live Repos', id: '5 Karya · 19 Repo Live' },
  },
};

const ACTIVITY_LABELS: Record<IdleActivity, { en: string; id: string }> = {
  typing: { en: 'TYPING · THINKPAD E430 TERMINAL', id: 'MENGETIK · TERMINAL THINKPAD E430' },
  writing: { en: 'SKETCHING · RESEARCH MANUSCRIPT', id: 'MENCORET · CATATAN RISET' },
  coffee: { en: 'COFFEE BREAK · 0 MB IDLE RAM', id: 'NGOPI SEJENAK · 0 MB RAM IDLE' },
  harness: { en: 'CALIBRATING · HARNESS SERVO ARM', id: 'KALIBRASI · LENGAN HARNESS' },
};

export default function StudioHub({
  lang,
  works,
  artifacts,
  benchmarks,
  notes,
  repos,
  syncedAt,
  repoSource,
  activeZone,
  onChangeZone,
  onQuickInspect,
  onOpenWork,
  onOpenArtifact,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cameraRigRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<StudioSceneHandle | null>(null);

  const [hoveredZone, setHoveredZone] = useState<StudioZoneId | null>(null);
  const [activity, setActivity] = useState<IdleActivity>('typing');
  const [webglReady, setWebglReady] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [bootReplayCount, setBootReplayCount] = useState(0);
  const [motionOn, setMotionOn] = useState(true);

  // Mount live xikhar/pixelcore WebGL2 studio scene once (explicit in-UI motion toggle instead of OS freeze)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let alive = true;

    mountStudioScene(canvas, {
      reducedMotion: false,
      onActivityChange: (act) => {
        if (alive) setActivity(act);
      },
    })
      .then((handle) => {
        if (!alive) {
          handle.destroy();
          return;
        }
        sceneRef.current = handle;
        setWebglReady(true);
      })
      .catch((err) => {
        console.error('[pixelcore] studio scene init failed:', err);
        if (alive) setWebglFailed(true);
      });

    return () => {
      alive = false;
      if (sceneRef.current) {
        sceneRef.current.destroy();
        sceneRef.current = null;
      }
    };
  }, []);

  // Sync hovered & active state into live Pixelcore deferred lighting bridge
  useEffect(() => {
    sceneRef.current?.setHovered(activeZone ? null : hoveredZone);
  }, [hoveredZone, activeZone]);

  useEffect(() => {
    sceneRef.current?.setActive(activeZone);
    sceneRef.current?.setPaused(activeZone !== null);
  }, [activeZone]);

  useEffect(() => {
    sceneRef.current?.setMotionEnabled(motionOn);
  }, [motionOn]);

  // Cinematic PlayStation camera zoom-in into clicked desk object -> opens modal
  const openZoneWithCameraCut = useCallback(
    (zone: StudioZoneId) => {
      if (isTransitioning) return;
      const rig = cameraRigRef.current;
      const spot = STUDIO_HOTSPOTS.find((s) => s.id === zone);

      if (!rig || !spot || !motionOn || activeZone !== null) {
        onChangeZone(zone);
        return;
      }

      setIsTransitioning(true);
      setHoveredZone(zone);

      // Compute pan offset to center the hovered desk object in viewport during zoom
      const tx = (0.5 - spot.anchor.x) * 100;
      const ty = (0.5 - spot.anchor.y) * 100;

      gsap.to(rig, {
        scale: 2.15,
        xPercent: tx * 0.9,
        yPercent: ty * 0.9,
        duration: 0.36,
        ease: 'power3.inOut',
        onComplete: () => {
          setIsTransitioning(false);
          onChangeZone(zone);
        },
      });
    },
    [activeZone, isTransitioning, onChangeZone]
  );

  // Cinematic zoom-out back to studio workbench
  const closeZoneToStudio = useCallback(() => {
    onChangeZone(null);
    const rig = cameraRigRef.current;
    if (!rig) return;
    if (!motionOn) {
      gsap.set(rig, { scale: 1, xPercent: 0, yPercent: 0 });
      return;
    }
    gsap.to(rig, {
      scale: 1,
      xPercent: 0,
      yPercent: 0,
      duration: 0.42,
      ease: 'power3.out',
    });
  }, [motionOn, onChangeZone]);

  // If external trigger (e.g. TopNav) opens a zone directly, ensure rig zooms smoothly
  useEffect(() => {
    const rig = cameraRigRef.current;
    if (!rig) return;
    if (!activeZone) {
      gsap.to(rig, { scale: 1, xPercent: 0, yPercent: 0, duration: 0.38, ease: 'power3.out', overwrite: 'auto' });
    }
  }, [activeZone]);

  // Keyboard shortcuts: 1-4 jump directly to stations, ESC returns to studio
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);
      if (isInput || e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === 'Escape' && activeZone) {
        e.preventDefault();
        closeZoneToStudio();
        return;
      }
      if (e.key === '1') openZoneWithCameraCut('papers');
      else if (e.key === '2') openZoneWithCameraCut('thinkpad');
      else if (e.key === '3') openZoneWithCameraCut('harness');
      else if (e.key === '4') openZoneWithCameraCut('archive');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeZone, closeZoneToStudio, openZoneWithCameraCut]);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (activeZone) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      sceneRef.current?.setPointer(nx, ny);
    },
    [activeZone]
  );

  const handlePointerLeave = useCallback(() => {
    sceneRef.current?.setPointer(0, 0);
    setHoveredZone(null);
  }, []);

  const handleBootComplete = useCallback(() => {
    // Boot completed — canvas is already live underneath
  }, []);

  return (
    <div
      className="mh-studio-viewport"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <StudioBootCutIn
        lang={lang}
        forceReplay={bootReplayCount}
        onComplete={handleBootComplete}
      />

      {/* Top Diegetic Status Strip (below fixed TopNav) */}
      <div className="mh-studio-hud-top">
        <div className="mh-studio-status-pill" aria-live="polite">
          <span className="mh-status-dot" />
          <span className="mh-status-text">{ACTIVITY_LABELS[activity][lang]}</span>
        </div>
        <div className="mh-studio-hint-pill">
          <span>
            {lang === 'id'
              ? 'ARAHKAN KURSOR KE OBJEK MEJA · KLIK ATAU TEKAN [1–4]'
              : 'HOVER DESK OBJECTS · CLICK OR PRESS [1–4]'}
          </span>
        </div>
      </div>

      {/* Aspect-Locked 16:9 Pixelcore WebGL2 Stage + Diegetic Hotspots */}
      <div className="mh-studio-stage-shell">
        <div ref={cameraRigRef} className="mh-studio-camera-rig">
          <canvas
            ref={canvasRef}
            width={STUDIO_VIEW_W}
            height={STUDIO_VIEW_H}
            className={`mh-pixelcore-canvas ${webglReady ? 'is-ready' : ''}`}
            aria-label={
              lang === 'id'
                ? 'Studio riset interaktif dengan peneliti bertopeng di meja kerja'
                : 'Interactive Open R&D studio diorama with masked researcher at workbench'
            }
          />

          {webglFailed && (
            <div className="mh-studio-fallback">
              <p>
                {lang === 'id'
                  ? 'WebGL2 tidak tersedia — pilih stasiun di bilah bawah untuk menjelajah.'
                  : 'WebGL2 unavailable — select any station below to explore.'}
              </p>
            </div>
          )}

          {/* World-Aligned Diegetic Interactive Hotspots */}
          <div className="mh-hotspot-layer" aria-label="Interactive studio objects">
            {STUDIO_HOTSPOTS.map((spot) => {
              const copy = HOTSPOT_COPY[spot.id];
              const isHot = hoveredZone === spot.id;
              return (
                <button
                  key={spot.id}
                  type="button"
                  className={`mh-hotspot ${isHot ? 'is-hovered' : ''} side-${spot.calloutSide}`}
                  style={{
                    left: `${spot.box.x * 100}%`,
                    top: `${spot.box.y * 100}%`,
                    width: `${spot.box.w * 100}%`,
                    height: `${spot.box.h * 100}%`,
                  }}
                  onMouseEnter={() => setHoveredZone(spot.id)}
                  onMouseLeave={() => setHoveredZone((prev) => (prev === spot.id ? null : prev))}
                  onFocus={() => setHoveredZone(spot.id)}
                  onBlur={() => setHoveredZone((prev) => (prev === spot.id ? null : prev))}
                  onClick={() => openZoneWithCameraCut(spot.id)}
                  aria-label={`${copy.code} ${copy.label[lang]} — ${copy.desc[lang]}`}
                >
                  {/* Subtle PS/Persona Target Reticle Corners */}
                  <span className="mh-reticle mh-reticle-tl" aria-hidden="true" />
                  <span className="mh-reticle mh-reticle-tr" aria-hidden="true" />
                  <span className="mh-reticle mh-reticle-bl" aria-hidden="true" />
                  <span className="mh-reticle mh-reticle-br" aria-hidden="true" />

                  {/* Ambient minimal floating beacon tag */}
                  <span className="mh-hotspot-beacon" aria-hidden="true">
                    <span className="mh-beacon-key">{spot.key}</span>
                    <span className="mh-beacon-name">{copy.label[lang]}</span>
                  </span>

                  {/* Persona-style Diegetic Callout Tooltip on Hover/Focus */}
                  <span className="mh-diegetic-callout" role="tooltip">
                    <span className="mh-callout-head">
                      <span className="mh-callout-code">[{copy.code}]</span>
                      <span className="mh-callout-tag">{copy.tag[lang]}</span>
                    </span>
                    <strong className="mh-callout-title mh-serif">{copy.label[lang]}</strong>
                    <span className="mh-callout-desc">{copy.desc[lang]}</span>
                    <span className="mh-callout-action">
                      {lang === 'id' ? `KLIK / TEKAN [${spot.key}] →` : `CLICK / PRESS [${spot.key}] →`}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom PlayStation Diegetic HUD Dock */}
      <nav className="mh-studio-dock" aria-label="Studio stations">
        <div className="mh-dock-stations">
          {STUDIO_HOTSPOTS.map((spot) => {
            const copy = HOTSPOT_COPY[spot.id];
            const isHot = hoveredZone === spot.id;
            return (
              <button
                key={spot.id}
                type="button"
                className={`mh-dock-btn ${isHot ? 'is-hovered' : ''}`}
                onMouseEnter={() => setHoveredZone(spot.id)}
                onMouseLeave={() => setHoveredZone((prev) => (prev === spot.id ? null : prev))}
                onClick={() => openZoneWithCameraCut(spot.id)}
              >
                <kbd className="mh-dock-key">{spot.key}</kbd>
                <span className="mh-dock-label">{copy.label[lang]}</span>
              </button>
            );
          })}
        </div>

        <div className="mh-dock-meta">
          <span className="mh-dock-stat mh-tabular">
            {works.length} {lang === 'id' ? 'Karya' : 'Works'} · {repos.length || 19}{' '}
            {lang === 'id' ? 'Repo' : 'Repos'} · {artifacts.length}{' '}
            {lang === 'id' ? 'Laporan' : 'Reports'}
          </span>
          <button
            type="button"
            className="mh-dock-replay"
            onClick={() => setMotionOn((m) => !m)}
            aria-pressed={motionOn}
          >
            {motionOn
              ? (lang === 'id' ? 'Animasi: Aktif' : 'Motion: On')
              : (lang === 'id' ? 'Animasi: Diam' : 'Motion: Still')}
          </button>
          <button
            type="button"
            className="mh-dock-replay"
            onClick={() => setBootReplayCount((c) => c + 1)}
            title={lang === 'id' ? 'Putar ulang efek pembuka' : 'Replay opening cut-in'}
          >
            {lang === 'id' ? 'Putar Intro' : 'Replay Cut-In'}
          </button>
        </div>
      </nav>

      {/* Full-Viewport Section Panel opened after Camera Zoom Cut */}
      {activeZone && (
        <StudioSectionModal
          zone={activeZone}
          lang={lang}
          works={works}
          artifacts={artifacts}
          benchmarks={benchmarks}
          notes={notes}
          repos={repos}
          syncedAt={syncedAt}
          repoSource={repoSource}
          onClose={closeZoneToStudio}
          onSwitchZone={(next) => onChangeZone(next)}
          onOpenWork={onOpenWork}
          onOpenArtifact={onOpenArtifact}
          onQuickInspect={onQuickInspect}
        />
      )}
    </div>
  );
}

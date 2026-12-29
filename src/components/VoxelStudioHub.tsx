import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ATELIER_PARAMS } from '../voxel/params';
import { buildAtelierManifest } from '../voxel/manifest';
import {
  VoxelAtelierEngine,
  type HoverTelemetry,
} from '../voxel/VoxelAtelierEngine';
import type {
  ArchiveTierId,
  BookRecord,
  CameraFocusId,
  FpsCap,
  RenderMode,
  StudioZoneId,
} from '../voxel/types';
import type {
  ArtifactItem,
  BenchmarkModelRow,
  LabNote,
  Lang,
  SyncedRepo,
  WorkItem,
} from '../types/content';
import type { SyncedProtocolEntry } from '../protocol/types';
import { icons } from './Icons';
import StudioSectionModal from './StudioSectionModal';

interface Props {
  lang: Lang;
  works: WorkItem[];
  artifacts: ArtifactItem[];
  benchmarks: BenchmarkModelRow[];
  notes: LabNote[];
  repos: SyncedRepo[];
  protocolEntries?: SyncedProtocolEntry[];
  syncedAt: string;
  repoSource: string;
  activeZone: StudioZoneId | null;
  onChangeZone: (zone: StudioZoneId | null) => void;
  onQuickInspect: (work: WorkItem) => void;
  onOpenWork: (slug: string) => void;
  onOpenArtifact: (slug: string) => void;
}

const STATION_META: Record<
  StudioZoneId,
  {
    keyNum: string;
    label: { en: string; id: string };
    short: { en: string; id: string };
    hint: { en: string; id: string };
  }
> = {
  archive: {
    keyNum: '1',
    label: { en: 'Archive Bookshelf', id: 'Rak Arsip Repo' },
    short: { en: 'Archive', id: 'Arsip' },
    hint: {
      en: 'Click any 3D volume to pull it out & inspect real repos',
      id: 'Klik buku 3D mana saja untuk menarik & membaca repo asli',
    },
  },
  papers: {
    keyNum: '2',
    label: { en: 'Field Notes & Papers', id: 'Logbook & Paper' },
    short: { en: 'Papers', id: 'Paper' },
    hint: {
      en: 'Flip 3D ledger pages or open full peer-reviewed studies',
      id: 'Balik halaman logbook 3D atau buka studi lengkap',
    },
  },
  thinkpad: {
    keyNum: '3',
    label: { en: 'ThinkPad E430 Lab', id: 'ThinkPad E430 Lab' },
    short: { en: 'Benchmarks', id: 'Benchmark' },
    hint: {
      en: 'Cycle live telemetry or open ThinkPad & Nemotron benchmarks',
      id: 'Ganti layar telemetri atau buka eksplorer benchmark',
    },
  },
  harness: {
    keyNum: '4',
    label: { en: 'Harness Arm & CRT', id: 'Harness & CRT' },
    short: { en: 'Harness', id: 'Harness' },
    hint: {
      en: 'Switch signal traces or inspect 3-layer pi-tek architecture',
      id: 'Ganti gelombang CRT atau inspeksi arsitektur 3-lapisan pi-tek',
    },
  },
};

const STATION_ORDER: StudioZoneId[] = ['archive', 'papers', 'thinkpad', 'harness'];
const RENDER_CYCLE: RenderMode[] = ['hd2d', 'retro', 'sharp'];
const FPS_CYCLE: FpsCap[] = [24, 30, 60];
const OSC_LABELS = ['AVX1 2-Core', '0 MB Idle Proxy', 'L1 Safety Guard', 'Nemotron 3.5 MoE'];

declare global {
  interface Window {
    __VOXEL_ATELIER__?: {
      focusCamera: (focus: CameraFocusId) => void;
      setOrbit: (
        yaw: number,
        pitch: number,
        dist?: number,
        target?: [number, number, number]
      ) => void;
      openBook: (id: string) => void;
      getBookIds: () => string[];
      getStats: () => { calls: number; triangles: number; geometries: number; textures: number } | null;
    };
  }
}

export default function VoxelStudioHub({
  lang,
  works,
  artifacts,
  benchmarks,
  notes,
  repos,
  protocolEntries = [],
  syncedAt,
  repoSource,
  activeZone,
  onChangeZone,
  onQuickInspect,
  onOpenWork,
  onOpenArtifact,
}: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<VoxelAtelierEngine | null>(null);

  const manifest = useMemo(
    () => buildAtelierManifest({ works, artifacts, benchmarks, notes, repos, protocolEntries }),
    [works, artifacts, benchmarks, notes, repos, protocolEntries]
  );

  // 3D Camera Focus (overview vs any of the 4 stations) — independent from full-screen modal!
  const [cameraFocus, setCameraFocus] = useState<CameraFocusId>('overview');
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);
  const [activeTierFilter, setActiveTierFilter] = useState<ArchiveTierId>(0);
  const [logIndex, setLogIndex] = useState(0);
  const [thinkpadPageIndex, setThinkpadPageIndex] = useState(0);
  const [oscModeIndex, setOscModeIndex] = useState(0);
  const [lampOn, setLampOn] = useState(ATELIER_PARAMS.defaults.lampOn);
  const [motionEnabled, setMotionEnabled] = useState(ATELIER_PARAMS.defaults.motionEnabled);
  const [freeOrbit, setFreeOrbit] = useState(false);
  const [renderMode, setRenderMode] = useState<RenderMode>(ATELIER_PARAMS.defaults.renderMode);
  const [fpsCap, setFpsCap] = useState<FpsCap>(ATELIER_PARAMS.defaults.fpsCap);
  const [hoverInfo, setHoverInfo] = useState<HoverTelemetry | null>(null);
  const [engineReady, setEngineReady] = useState(false);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [ribbonText, setRibbonText] = useState<string | null>(null);
  const ribbonTimerRef = useRef<number | null>(null);

  const selectedBook: BookRecord | null = useMemo(
    () => manifest.allBooks.find((b) => b.id === selectedBookId) ?? null,
    [manifest.allBooks, selectedBookId]
  );

  const triggerRibbon = useCallback((label: string) => {
    setRibbonText(label);
    if (ribbonTimerRef.current) window.clearTimeout(ribbonTimerRef.current);
    ribbonTimerRef.current = window.setTimeout(() => {
      setRibbonText(null);
    }, 1050);
  }, []);

  const focusStation = useCallback(
    (focus: CameraFocusId) => {
      setFreeOrbit(false);
      setCameraFocus(focus);
      if (focus !== 'archive') {
        setSelectedBookId(null);
      }
      if (focus === 'overview') {
        triggerRibbon(lang === 'id' ? 'ATELIER OVERVIEW' : 'ATELIER OVERVIEW');
      } else {
        triggerRibbon(`${STATION_META[focus].keyNum} // ${STATION_META[focus].label[lang].toUpperCase()}`);
      }
    },
    [lang, triggerRibbon]
  );

  const handleSelectBook = useCallback(
    (book: BookRecord) => {
      setFreeOrbit(false);
      setCameraFocus('archive');
      setActiveTierFilter(book.tier);
      setSelectedBookId((prev) => (prev === book.id ? null : book.id));
    },
    []
  );

  // Sync when TopNav opens a full-screen editorial modal directly
  useEffect(() => {
    if (activeZone) {
      setFreeOrbit(false);
      setCameraFocus(activeZone);
    }
  }, [activeZone]);

  // Mount Three.js VoxelAtelierEngine once cleanly & dispose on unmount
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    let engine: VoxelAtelierEngine | null = null;
    try {
      engine = new VoxelAtelierEngine(
        el,
        manifest,
        {
          activeZone: 'overview',
          activeBookId: null,
          logIndex: 0,
          thinkpadPageIndex: 0,
          oscModeIndex: 0,
          lampOn: ATELIER_PARAMS.defaults.lampOn,
          motionEnabled: ATELIER_PARAMS.defaults.motionEnabled,
          freeOrbit: false,
          renderMode: ATELIER_PARAMS.defaults.renderMode,
          fpsCap: ATELIER_PARAMS.defaults.fpsCap,
          lang,
        },
        {
          onHoverChange: (info) => setHoverInfo(info),
          onSelectZone: (zone) => {
            setFreeOrbit(false);
            setCameraFocus(zone);
            if (zone !== 'archive') setSelectedBookId(null);
          },
          onSelectBook: (book) => {
            setFreeOrbit(false);
            setCameraFocus('archive');
            setActiveTierFilter(book.tier);
            setSelectedBookId(book.id);
          },
          onReady: () => setEngineReady(true),
          onError: (msg) => setWebglError(msg),
        }
      );
      engineRef.current = engine;

      window.__VOXEL_ATELIER__ = {
        focusCamera: (f) => {
          setFreeOrbit(false);
          setCameraFocus(f);
          if (f !== 'archive') setSelectedBookId(null);
        },
        setOrbit: (yaw, pitch, dist, target) => {
          setFreeOrbit(true);
          engine?.setFreeOrbitAngles(yaw, pitch, dist, target);
        },
        openBook: (id) => {
          const found = manifest.allBooks.find((b) => b.id === id);
          if (found) {
            setFreeOrbit(false);
            setCameraFocus('archive');
            setActiveTierFilter(found.tier);
            setSelectedBookId(found.id);
          }
        },
        getBookIds: () => manifest.allBooks.map((b) => b.id),
        getStats: () => engine?.getRenderStats() ?? null,
      };
    } catch (err) {
      setWebglError(err instanceof Error ? err.message : 'WebGL initialization failed.');
    }

    return () => {
      if (ribbonTimerRef.current) window.clearTimeout(ribbonTimerRef.current);
      delete window.__VOXEL_ATELIER__;
      engine?.dispose();
      engineRef.current = null;
    };
  }, [manifest]);

  // Push reactive React controls down to Three.js engine
  useEffect(() => {
    engineRef.current?.syncState({
      activeZone: cameraFocus,
      activeBookId: selectedBookId,
      logIndex,
      thinkpadPageIndex,
      oscModeIndex,
      lampOn,
      motionEnabled,
      freeOrbit,
      renderMode,
      fpsCap,
      lang,
    });
  }, [
    cameraFocus,
    selectedBookId,
    logIndex,
    thinkpadPageIndex,
    oscModeIndex,
    lampOn,
    motionEnabled,
    freeOrbit,
    renderMode,
    fpsCap,
    lang,
  ]);

  // Keyboard navigation (0 overview, 1-4 stations, O orbit, L lamp, Esc unwind)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === 'Escape') {
        if (activeZone) {
          onChangeZone(null);
        } else if (selectedBookId) {
          setSelectedBookId(null);
        } else if (freeOrbit) {
          setFreeOrbit(false);
        } else if (cameraFocus !== 'overview') {
          focusStation('overview');
        }
        return;
      }

      if (activeZone) return;

      if (e.key === '0') {
        focusStation('overview');
      } else if (e.key === '1') {
        focusStation('archive');
      } else if (e.key === '2') {
        focusStation('papers');
      } else if (e.key === '3') {
        focusStation('thinkpad');
      } else if (e.key === '4') {
        focusStation('harness');
      } else if (e.key.toLowerCase() === 'o') {
        setFreeOrbit((v) => !v);
      } else if (e.key.toLowerCase() === 'l') {
        setLampOn((v) => !v);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeZone, cameraFocus, focusStation, freeOrbit, onChangeZone, selectedBookId]);

  const currentLog = manifest.fieldLogs[logIndex % Math.max(1, manifest.fieldLogs.length)];
  const currentThinkPad =
    manifest.thinkpadPages[thinkpadPageIndex % Math.max(1, manifest.thinkpadPages.length)];
  const activeTierObj =
    manifest.tiers.find((t) => t.id === activeTierFilter) ?? manifest.tiers[0];

  const cycleRenderMode = () => {
    const nextIdx = (RENDER_CYCLE.indexOf(renderMode) + 1) % RENDER_CYCLE.length;
    setRenderMode(RENDER_CYCLE[nextIdx]);
  };

  const cycleFpsCap = () => {
    const nextIdx = (FPS_CYCLE.indexOf(fpsCap) + 1) % FPS_CYCLE.length;
    setFpsCap(FPS_CYCLE[nextIdx]);
  };

  const handleDockClick = (zone: StudioZoneId) => {
    if (cameraFocus === zone && !freeOrbit) {
      // Second click on already focused station opens the full high-contrast editorial dossier modal
      onChangeZone(zone);
    } else {
      focusStation(zone);
    }
  };

  return (
    <section
      className="mh-voxel-viewport"
      aria-label={
        lang === 'id'
          ? 'Atelier 3D Voxel Open R&D Maruwahal Hendrick'
          : 'Maruwahal Hendrick 3D Voxel Open R&D Atelier'
      }
    >
      {/* Full-Bleed 3D WebGL Canvas Mount */}
      <div
        ref={mountRef}
        className={`mh-voxel-canvas-host ${engineReady ? 'is-ready' : ''}`}
      />

      {webglError && (
        <div className="mh-voxel-fallback">
          <div className="mh-voxel-fallback-card">
            <span className="mh-modal-kicker">WEBGL FALLBACK</span>
            <h2 className="mh-serif">Maruwahal Hendrick Open R&amp;D</h2>
            <p>{webglError}</p>
            <div className="mh-editorial-actions">
              {STATION_ORDER.map((z) => (
                <button
                  key={z}
                  type="button"
                  className="mh-btn-primary"
                  onClick={() => onChangeZone(z)}
                >
                  {STATION_META[z].label[lang]}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Subtle Diagonal Transition Ribbon */}
      {ribbonText && !activeZone && (
        <div className="mh-voxel-ribbon" aria-hidden="true">
          <span>{ribbonText}</span>
        </div>
      )}

      {/* Floating Raycast Hover Tooltip (Books & 3D Stations) */}
      {hoverInfo && !activeZone && !freeOrbit && (
        <div
          className="mh-voxel-tooltip"
          style={{
            left: `${Math.min(Math.max(16, hoverInfo.screenX + 16), window.innerWidth - 270)}px`,
            top: `${Math.max(16, hoverInfo.screenY - 12)}px`,
          }}
          role="status"
          aria-live="polite"
        >
          {hoverInfo.type === 'book' && hoverInfo.book ? (
            <>
              <div className="mh-tooltip-head">
                <span className="mh-tooltip-code">{hoverInfo.book.code}</span>
                <span className="mh-tooltip-meta">{hoverInfo.book.language}</span>
              </div>
              <strong className="mh-tooltip-title mh-serif">
                {hoverInfo.book.title[lang]}
              </strong>
              <span className="mh-tooltip-stat">{hoverInfo.book.headlineStat}</span>
              <span className="mh-tooltip-cta">
                {lang === 'id' ? 'KLIK UNTUK MEMBUKA BUKU 3D' : 'CLICK TO PULL & OPEN 3D BOOK'}
              </span>
            </>
          ) : (
            <>
              <div className="mh-tooltip-head">
                <span className="mh-tooltip-code">
                  STATION 0{STATION_META[hoverInfo.zoneId].keyNum}
                </span>
                <span className="mh-tooltip-meta">3D INTERACTIVE</span>
              </div>
              <strong className="mh-tooltip-title mh-serif">
                {STATION_META[hoverInfo.zoneId].label[lang]}
              </strong>
              <span className="mh-tooltip-stat">
                {STATION_META[hoverInfo.zoneId].hint[lang]}
              </span>
            </>
          )}
        </div>
      )}

      {/* Top HUD Bar: Telemetry Pill (Left) + Engine Controls (Right) */}
      <div className="mh-voxel-hud-top">
        <div className="mh-voxel-pill-group">
          <div className="mh-voxel-status-pill">
            <span className="mh-status-dot" aria-hidden="true" />
            <span>
              {cameraFocus === 'overview'
                ? `ATELIER 3D // ${manifest.repoCount} REPOS · ${manifest.allBooks.length} VOLUMES`
                : `STATION 0${STATION_META[cameraFocus].keyNum} // ${STATION_META[cameraFocus].label[lang]}`}
            </span>
          </div>
          {(cameraFocus !== 'overview' || freeOrbit) && (
            <button
              type="button"
              className="mh-voxel-ctrl-btn is-accent"
              onClick={() => focusStation('overview')}
            >
              {icons.back}
              <span>{lang === 'id' ? 'Overview' : 'Overview'}</span>
              <kbd className="mh-voxel-kbd">ESC</kbd>
            </button>
          )}
        </div>

        <div className="mh-voxel-pill-group">
          <button
            type="button"
            className={`mh-voxel-ctrl-btn ${freeOrbit ? 'is-active' : ''}`}
            onClick={() => setFreeOrbit((v) => !v)}
            aria-pressed={freeOrbit}
            title={lang === 'id' ? 'Kamera Bebas (Drag & Scroll)' : 'Free Orbit Camera (Drag & Scroll)'}
          >
            {icons.orbit}
            <span>{freeOrbit ? 'ORBIT ON' : 'ORBIT'}</span>
          </button>

          <button
            type="button"
            className={`mh-voxel-ctrl-btn ${lampOn ? 'is-active' : ''}`}
            onClick={() => setLampOn((v) => !v)}
            aria-pressed={lampOn}
          >
            {icons.lamp}
            <span>{lampOn ? 'LAMP' : 'LAMP OFF'}</span>
          </button>

          <button
            type="button"
            className="mh-voxel-ctrl-btn"
            onClick={cycleRenderMode}
            title="Switch 3D render resolution"
          >
            <span>{ATELIER_PARAMS.renderTargets[renderMode].label}</span>
          </button>

          <button
            type="button"
            className="mh-voxel-ctrl-btn"
            onClick={cycleFpsCap}
            title="Switch FPS cap"
          >
            <span className="mh-tabular">{fpsCap} FPS</span>
          </button>

          <button
            type="button"
            className={`mh-voxel-ctrl-btn ${motionEnabled ? 'is-active' : ''}`}
            onClick={() => setMotionEnabled((v) => !v)}
            aria-pressed={motionEnabled}
          >
            <span>{motionEnabled ? 'MOTION ON' : 'STILL'}</span>
          </button>
        </div>
      </div>

      {/* Free Orbit Helper Pill */}
      {freeOrbit && !activeZone && (
        <div className="mh-voxel-orbit-banner">
          {lang === 'id'
            ? 'MODE ORBIT BEBAS — Seret untuk memutar kamera 360° · Scroll untuk zoom · Tekan ESC kembali'
            : 'FREE ORBIT CAMERA — Drag to orbit 360° · Scroll to zoom · Press ESC to exit'}
        </div>
      )}

      {/* Contextual Station Inspector Panel (Bottom-Left when zoomed into a station) */}
      {cameraFocus !== 'overview' && !activeZone && (
        <aside className="mh-voxel-station-card" aria-label={STATION_META[cameraFocus].label[lang]}>
          {cameraFocus === 'archive' && (
            <>
              <div className="mh-station-card-head">
                <span className="mh-station-kicker">
                  {icons.book} {lang === 'id' ? 'RAK ARSIP 4-TINGKAT' : '4-TIER REPO BOOKSHELF'}
                </span>
                <button
                  type="button"
                  className="mh-station-open-btn"
                  onClick={() => onChangeZone('archive')}
                >
                  {lang === 'id' ? 'Indeks Lengkap' : 'Full Index'} {icons.external}
                </button>
              </div>

              <div className="mh-tier-tabs" role="tablist">
                {manifest.tiers.map((tier) => (
                  <button
                    key={tier.id}
                    type="button"
                    role="tab"
                    aria-selected={activeTierFilter === tier.id}
                    className={`mh-tier-tab ${activeTierFilter === tier.id ? 'active' : ''}`}
                    onClick={() => setActiveTierFilter(tier.id)}
                  >
                    T{tier.id + 1} ({tier.books.length})
                  </button>
                ))}
              </div>

              <p className="mh-station-tier-title">{activeTierObj.label[lang]}</p>

              <div className="mh-shelf-book-list">
                {activeTierObj.books.map((book) => (
                  <button
                    key={book.id}
                    type="button"
                    className={`mh-shelf-book-chip ${selectedBookId === book.id ? 'active' : ''}`}
                    onClick={() => handleSelectBook(book)}
                  >
                    <span
                      className="mh-book-swatch"
                      style={{ backgroundColor: `#${book.colorHex.toString(16).padStart(6, '0')}` }}
                    />
                    <span className="mh-book-chip-code">{book.code}</span>
                    <span className="mh-book-chip-name">{book.title[lang]}</span>
                  </button>
                ))}
              </div>
            </>
          )}

          {cameraFocus === 'papers' && currentLog && (
            <>
              <div className="mh-station-card-head">
                <span className="mh-station-kicker">
                  {currentLog.code} · {currentLog.date}
                </span>
                <span className="mh-station-badge">{currentLog.tag}</span>
              </div>
              <h3 className="mh-station-title mh-serif">{currentLog.title[lang]}</h3>
              <p className="mh-station-body">{currentLog.body[lang]}</p>
              <div className="mh-station-actions">
                <button
                  type="button"
                  className="mh-voxel-sm-btn"
                  onClick={() =>
                    setLogIndex((i) => (i - 1 + manifest.fieldLogs.length) % manifest.fieldLogs.length)
                  }
                >
                  {icons.chevronLeft} {lang === 'id' ? 'Hal. Seb.' : 'Prev Page'}
                </button>
                <button
                  type="button"
                  className="mh-voxel-sm-btn"
                  onClick={() => setLogIndex((i) => (i + 1) % manifest.fieldLogs.length)}
                >
                  {lang === 'id' ? 'Balik Halaman' : 'Flip Page'} {icons.chevronRight}
                </button>
                <button
                  type="button"
                  className="mh-voxel-sm-btn is-primary"
                  onClick={() => onChangeZone('papers')}
                >
                  {lang === 'id' ? 'Buka Paper & Artefak' : 'Open Papers & Reports'}
                </button>
              </div>
            </>
          )}

          {cameraFocus === 'thinkpad' && currentThinkPad && (
            <>
              <div className="mh-station-card-head">
                <span className="mh-station-kicker">
                  {icons.terminal} {currentThinkPad.kicker}
                </span>
              </div>
              <h3 className="mh-station-title mh-serif">{currentThinkPad.title}</h3>
              <ul className="mh-terminal-preview-list">
                {currentThinkPad.lines.slice(0, 3).map((ln) => (
                  <li key={ln}>{ln}</li>
                ))}
              </ul>
              <div className="mh-station-actions">
                <button
                  type="button"
                  className="mh-voxel-sm-btn"
                  onClick={() =>
                    setThinkpadPageIndex((i) => (i + 1) % manifest.thinkpadPages.length)
                  }
                >
                  {lang === 'id' ? 'Ganti Layar' : 'Cycle Screen'} ({thinkpadPageIndex + 1}/
                  {manifest.thinkpadPages.length})
                </button>
                <button
                  type="button"
                  className="mh-voxel-sm-btn is-primary"
                  onClick={() => onChangeZone('thinkpad')}
                >
                  {lang === 'id' ? 'Buka Benchmark Explorer' : 'Open Benchmark Explorer'}
                </button>
              </div>
            </>
          )}

          {cameraFocus === 'harness' && (
            <>
              <div className="mh-station-card-head">
                <span className="mh-station-kicker">
                  {icons.cpu} PI-TEK-EDGE-AGENT // CRT TRACE
                </span>
                <span className="mh-station-badge">
                  {OSC_LABELS[oscModeIndex % OSC_LABELS.length]}
                </span>
              </div>
              <h3 className="mh-station-title mh-serif">
                {lang === 'id'
                  ? 'Harness Agen 3-Lapisan (0 MB Idle RAM)'
                  : 'Three-Layer Offline Harness (0 MB Idle RAM)'}
              </h3>
              <p className="mh-station-body">
                {lang === 'id'
                  ? 'Layer 1 Guard deterministik, Layer 2 CLI OS nol-RAM, dan Layer 3 Proxy on-demand (~1,5s wake, auto-sleep 5 menit).'
                  : 'Layer 1 deterministic safety guard, Layer 2 zero-RAM OS CLI helpers, and Layer 3 on-demand proxy (~1.5s wake, 5 min sleep).'}
              </p>
              <div className="mh-station-actions">
                <button
                  type="button"
                  className="mh-voxel-sm-btn"
                  onClick={() => setOscModeIndex((i) => (i + 1) % OSC_LABELS.length)}
                >
                  {lang === 'id' ? 'Ganti Gelombang CRT' : 'Switch CRT Signal'}
                </button>
                <button
                  type="button"
                  className="mh-voxel-sm-btn is-primary"
                  onClick={() => onChangeZone('harness')}
                >
                  {lang === 'id' ? 'Buka Skema & CLI' : 'Open Harness & CLI'}
                </button>
              </div>
            </>
          )}
        </aside>
      )}

      {/* Right-Side Archival 3D Book Reader Drawer (synced with open 3D book on shelf!) */}
      {selectedBook && !activeZone && (
        <aside
          className="mh-book-drawer"
          role="dialog"
          aria-label={selectedBook.title[lang]}
        >
          <div className="mh-book-drawer-head">
            <div>
              <span className="mh-book-drawer-code">
                {selectedBook.code} // {selectedBook.tierLabel[lang]}
              </span>
              <h3 className="mh-book-drawer-title mh-serif">
                {selectedBook.title[lang]}
              </h3>
            </div>
            <button
              type="button"
              className="mh-book-drawer-close"
              onClick={() => setSelectedBookId(null)}
              aria-label={lang === 'id' ? 'Tutup buku' : 'Close book'}
            >
              {icons.close}
            </button>
          </div>

          <div className="mh-book-drawer-body">
            <div className="mh-book-stat-banner">
              <span>{selectedBook.headlineStat}</span>
              <span>{selectedBook.date}</span>
            </div>

            <p className="mh-book-drawer-sub">{selectedBook.subtitle[lang]}</p>
            <p className="mh-book-drawer-summary">{selectedBook.summary[lang]}</p>

            <div className="mh-book-metrics-grid">
              {selectedBook.metrics.map((m) => (
                <div key={m.label.en} className="mh-book-metric-cell">
                  <span>{m.label[lang]}</span>
                  <strong className="mh-tabular">{m.value}</strong>
                </div>
              ))}
            </div>

            <div className="mh-book-tags">
              {selectedBook.tags.map((tag) => (
                <span key={tag} className="mh-book-tag">
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <div className="mh-book-drawer-footer">
            <button
              type="button"
              className="mh-voxel-sm-btn"
              onClick={() => engineRef.current?.flipActiveBookPage()}
            >
              {icons.book} {lang === 'id' ? 'Balik Halaman 3D' : 'Flip 3D Page'}
            </button>

            {selectedBook.workSlug && (
              <button
                type="button"
                className="mh-voxel-sm-btn is-primary"
                onClick={() => onOpenWork(selectedBook.workSlug!)}
              >
                {lang === 'id' ? 'Baca Studi Lengkap' : 'Read Full Study'} {icons.external}
              </button>
            )}

            {selectedBook.artifactSlug && (
              <button
                type="button"
                className="mh-voxel-sm-btn"
                onClick={() => onOpenArtifact(selectedBook.artifactSlug!)}
              >
                {lang === 'id' ? 'Buka Artefak HTML' : 'Open HTML Artifact'}
              </button>
            )}

            <a
              href={selectedBook.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mh-voxel-sm-btn"
            >
              GitHub {icons.external}
            </a>
          </div>
        </aside>
      )}

      {/* Bottom Diegetic Station Navigation Dock */}
      <nav className="mh-voxel-dock" aria-label="Atelier 3D Stations">
        <div className="mh-dock-stations">
          <button
            type="button"
            className={`mh-dock-btn ${cameraFocus === 'overview' && !freeOrbit ? 'is-focused' : ''}`}
            onClick={() => focusStation('overview')}
          >
            <span className="mh-dock-key">0</span>
            <span>Overview</span>
          </button>

          {STATION_ORDER.map((zId) => {
            const meta = STATION_META[zId];
            const isFocused = cameraFocus === zId && !freeOrbit;
            return (
              <button
                key={zId}
                type="button"
                className={`mh-dock-btn ${isFocused ? 'is-focused' : ''} ${
                  hoverInfo?.zoneId === zId ? 'is-hovered' : ''
                }`}
                onClick={() => handleDockClick(zId)}
                title={
                  isFocused
                    ? lang === 'id'
                      ? 'Klik lagi untuk membuka halaman penuh'
                      : 'Click again to open full dossier modal'
                    : meta.hint[lang]
                }
              >
                <span className="mh-dock-key">{meta.keyNum}</span>
                <span>{meta.short[lang]}</span>
                {zId === 'archive' && (
                  <span className="mh-dock-count mh-tabular">{manifest.allBooks.length}</span>
                )}
              </button>
            );
          })}
        </div>

        <div className="mh-dock-meta">
          <span className="mh-dock-stat mh-tabular">
            {manifest.workCount} WORKS · {manifest.repoCount} REPOS · {manifest.artifactCount} HTML
          </span>
          {cameraFocus !== 'overview' && (
            <button
              type="button"
              className="mh-dock-expand-btn"
              onClick={() => onChangeZone(cameraFocus)}
            >
              {icons.layers}{' '}
              <span>{lang === 'id' ? 'Buka Panel Penuh' : 'Open Full Dossier'}</span>
            </button>
          )}
        </div>
      </nav>

      {/* Full-Screen High-Contrast Editorial Dossier Modal (Existing Verified Modules!) */}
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
          onClose={() => onChangeZone(null)}
          onSwitchZone={(z) => onChangeZone(z)}
          onOpenWork={onOpenWork}
          onOpenArtifact={onOpenArtifact}
          onQuickInspect={onQuickInspect}
        />
      )}
    </section>
  );
}

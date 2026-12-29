import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ATELIER_PARAMS } from '../voxel/params';
import { buildAtelierManifest } from '../voxel/manifest';
import { VoxelAtelierEngine, type HoverTelemetry } from '../voxel/VoxelAtelierEngine';
import type { ArchiveTierId, BookRecord, CameraFocusId, FpsCap, StudioZoneId } from '../voxel/types';
import type { ArtifactItem, BenchmarkModelRow, LabNote, Lang, SyncedRepo, WorkItem } from '../types/content';
import type { SyncedProtocolEntry } from '../protocol/types';
import { icons } from './Icons';

const StudioSectionModal = lazy(() => import('./StudioSectionModal'));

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

const STATIONS: Record<StudioZoneId, { keyNum: string; label: { en: string; id: string }; short: { en: string; id: string }; hint: { en: string; id: string } }> = {
  archive: { keyNum: '1', label: { en: 'Archive Bookshelf', id: 'Rak Arsip Repo' }, short: { en: 'Archive', id: 'Arsip' }, hint: { en: 'Click any 3D volume to pull & inspect real repos', id: 'Klik buku 3D mana saja untuk membaca repo asli' } },
  papers: { keyNum: '2', label: { en: 'Field Notes & Papers', id: 'Logbook & Paper' }, short: { en: 'Papers', id: 'Paper' }, hint: { en: 'Flip 3D ledger pages or open full studies', id: 'Balik halaman logbook 3D atau buka studi lengkap' } },
  thinkpad: { keyNum: '3', label: { en: 'ThinkPad E430 Lab', id: 'ThinkPad E430 Lab' }, short: { en: 'Benchmarks', id: 'Benchmark' }, hint: { en: 'Cycle telemetry or open ThinkPad & Nemotron benchmarks', id: 'Ganti layar telemetri atau buka eksplorer benchmark' } },
  harness: { keyNum: '4', label: { en: 'Harness Arm & CRT', id: 'Harness & CRT' }, short: { en: 'Harness', id: 'Harness' }, hint: { en: 'Switch CRT traces or inspect 3-layer pi-tek architecture', id: 'Ganti sinyal CRT atau inspeksi arsitektur 3-lapisan' } },
};
const STATION_ORDER: StudioZoneId[] = ['archive', 'papers', 'thinkpad', 'harness'];
const FPS_CYCLE: FpsCap[] = [24, 30, 60];
const OSC_LABELS = ['AVX1 2-Core', '0 MB Idle Proxy', 'L1 Safety Guard', 'Nemotron 3.5 MoE'];

declare global {
  interface Window {
    __VOXEL_ATELIER__?: {
      focusCamera: (focus: CameraFocusId) => void;
      setOrbit: (yaw: number, pitch: number, dist?: number, target?: [number, number, number]) => void;
      openBook: (id: string) => void;
      getBookIds: () => string[];
      getStats: () => { calls: number; triangles: number; geometries: number; textures: number } | null;
    };
  }
}

export default function VoxelStudioHub(props: Props) {
  const { lang, works, artifacts, benchmarks, notes, repos, protocolEntries = [], syncedAt, repoSource, activeZone, onChangeZone, onQuickInspect, onOpenWork, onOpenArtifact } = props;
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<VoxelAtelierEngine | null>(null);
  const ribbonTimer = useRef<number | null>(null);

  const manifest = useMemo(() => buildAtelierManifest({ works, artifacts, benchmarks, notes, repos, protocolEntries }), [works, artifacts, benchmarks, notes, repos, protocolEntries]);

  const [cameraFocus, setCameraFocus] = useState<CameraFocusId>('overview');
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);
  const [tierFilter, setTierFilter] = useState<ArchiveTierId>(0);
  const [logIndex, setLogIndex] = useState(0);
  const [tpPage, setTpPage] = useState(0);
  const [oscMode, setOscMode] = useState(0);
  const [lampOn, setLampOn] = useState(ATELIER_PARAMS.defaults.lampOn);
  const [motionOn, setMotionOn] = useState(ATELIER_PARAMS.defaults.motionEnabled);
  const [freeOrbit, setFreeOrbit] = useState(false);
  const [fpsCap, setFpsCap] = useState<FpsCap>(ATELIER_PARAMS.defaults.fpsCap);
  const [hoverInfo, setHoverInfo] = useState<HoverTelemetry | null>(null);
  const [ready, setReady] = useState(false);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [ribbon, setRibbon] = useState<string | null>(null);

  const selectedBook = useMemo(() => manifest.allBooks.find((b) => b.id === selectedBookId) ?? null, [manifest.allBooks, selectedBookId]);

  const focusStation = useCallback((focus: CameraFocusId) => {
    setFreeOrbit(false);
    setCameraFocus(focus);
    if (focus !== 'archive') setSelectedBookId(null);
    setRibbon(focus === 'overview' ? 'ATELIER OVERVIEW' : `${STATIONS[focus].keyNum} // ${STATIONS[focus].label[lang].toUpperCase()}`);
    if (ribbonTimer.current) window.clearTimeout(ribbonTimer.current);
    ribbonTimer.current = window.setTimeout(() => setRibbon(null), 1050);
  }, [lang]);

  useEffect(() => {
    if (activeZone) {
      setFreeOrbit(false);
      setCameraFocus(activeZone);
    }
  }, [activeZone]);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    let engine: VoxelAtelierEngine | null = null;
    try {
      engine = new VoxelAtelierEngine(el, manifest, { lang }, {
        onHoverChange: setHoverInfo,
        onSelectZone: (z) => { setFreeOrbit(false); setCameraFocus(z); if (z !== 'archive') setSelectedBookId(null); },
        onSelectBook: (b) => { setFreeOrbit(false); setCameraFocus('archive'); setTierFilter(b.tier); setSelectedBookId(b.id); },
        onReady: () => setReady(true),
        onError: setWebglError,
      });
      engineRef.current = engine;
      window.__VOXEL_ATELIER__ = {
        focusCamera: (f) => { setFreeOrbit(false); setCameraFocus(f); if (f !== 'archive') setSelectedBookId(null); },
        setOrbit: (y, p, d, t) => { setFreeOrbit(true); engine?.setFreeOrbitAngles(y, p, d, t); },
        openBook: (id) => {
          const found = manifest.allBooks.find((b) => b.id === id);
          if (found) { setFreeOrbit(false); setCameraFocus('archive'); setTierFilter(found.tier); setSelectedBookId(found.id); }
        },
        getBookIds: () => manifest.allBooks.map((b) => b.id),
        getStats: () => engine?.getRenderStats() ?? null,
      };
    } catch (err) {
      setWebglError(err instanceof Error ? err.message : 'WebGL initialization failed.');
    }
    return () => {
      if (ribbonTimer.current) window.clearTimeout(ribbonTimer.current);
      delete window.__VOXEL_ATELIER__;
      engine?.dispose();
      engineRef.current = null;
    };
  }, [manifest]);

  useEffect(() => {
    engineRef.current?.syncState({
      activeZone: cameraFocus,
      activeBookId: selectedBookId,
      logIndex,
      thinkpadPageIndex: tpPage,
      oscModeIndex: oscMode,
      lampOn,
      motionEnabled: motionOn,
      freeOrbit,
      fpsCap,
      lang,
    });
  }, [cameraFocus, selectedBookId, logIndex, tpPage, oscMode, lampOn, motionOn, freeOrbit, fpsCap, lang]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.metaKey || e.ctrlKey || e.altKey || (t && ['INPUT', 'TEXTAREA'].includes(t.tagName))) return;
      if (e.key === 'Escape') {
        if (activeZone) onChangeZone(null);
        else if (selectedBookId) setSelectedBookId(null);
        else if (freeOrbit) setFreeOrbit(false);
        else if (cameraFocus !== 'overview') focusStation('overview');
        return;
      }
      if (activeZone) return;
      const k = e.key.toLowerCase();
      if (k === '0') focusStation('overview');
      else if (k === '1') focusStation('archive');
      else if (k === '2') focusStation('papers');
      else if (k === '3') focusStation('thinkpad');
      else if (k === '4') focusStation('harness');
      else if (k === 'o') setFreeOrbit((v) => !v);
      else if (k === 'l') setLampOn((v) => !v);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeZone, cameraFocus, focusStation, freeOrbit, onChangeZone, selectedBookId]);

  const curLog = manifest.fieldLogs[logIndex % Math.max(1, manifest.fieldLogs.length)];
  const curTp = manifest.thinkpadPages[tpPage % Math.max(1, manifest.thinkpadPages.length)];
  const curTier = manifest.tiers.find((t) => t.id === tierFilter) ?? manifest.tiers[0];

  const handleBookChip = (b: BookRecord) => {
    setFreeOrbit(false);
    setCameraFocus('archive');
    setTierFilter(b.tier);
    setSelectedBookId((prev) => (prev === b.id ? null : b.id));
  };

  return (
    <section className="mh-voxel-viewport" aria-label="Maruwahal Hendrick 3D Voxel Open R&D Atelier">
      <div ref={mountRef} className={`mh-voxel-canvas-host ${ready ? 'is-ready' : ''}`} />

      {webglError && (
        <div className="mh-voxel-fallback">
          <div className="mh-voxel-fallback-card">
            <span className="mh-modal-kicker">WEBGL FALLBACK</span>
            <h2 className="mh-serif">Maruwahal Hendrick Open R&amp;D</h2>
            <p>{webglError}</p>
            <div className="mh-editorial-actions">
              {STATION_ORDER.map((z) => (
                <button key={z} type="button" className="mh-btn-primary" onClick={() => onChangeZone(z)}>
                  {STATIONS[z].label[lang]}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {ribbon && !activeZone && <div className="mh-voxel-ribbon" aria-hidden="true"><span>{ribbon}</span></div>}

      {hoverInfo && !activeZone && !freeOrbit && (
        <div className="mh-voxel-tooltip" style={{ left: `${Math.min(Math.max(16, hoverInfo.screenX + 16), window.innerWidth - 270)}px`, top: `${Math.max(16, hoverInfo.screenY - 12)}px` }}>
          {hoverInfo.type === 'book' && hoverInfo.book ? (
            <>
              <div className="mh-tooltip-head"><span className="mh-tooltip-code">{hoverInfo.book.code}</span><span className="mh-tooltip-meta">{hoverInfo.book.language}</span></div>
              <strong className="mh-tooltip-title mh-serif">{hoverInfo.book.title[lang]}</strong>
              <span className="mh-tooltip-stat">{hoverInfo.book.headlineStat}</span>
              <span className="mh-tooltip-cta">{lang === 'id' ? 'KLIK UNTUK MEMBUKA BUKU 3D' : 'CLICK TO PULL & OPEN 3D BOOK'}</span>
            </>
          ) : (
            <>
              <div className="mh-tooltip-head"><span className="mh-tooltip-code">STATION 0{STATIONS[hoverInfo.zoneId].keyNum}</span><span className="mh-tooltip-meta">3D INTERACTIVE</span></div>
              <strong className="mh-tooltip-title mh-serif">{STATIONS[hoverInfo.zoneId].label[lang]}</strong>
              <span className="mh-tooltip-stat">{STATIONS[hoverInfo.zoneId].hint[lang]}</span>
            </>
          )}
        </div>
      )}

      <div className="mh-voxel-hud-top">
        <div className="mh-voxel-pill-group">
          <div className="mh-voxel-status-pill">
            <span className="mh-status-dot" aria-hidden="true" />
            <span>{cameraFocus === 'overview' ? `ATELIER 3D // ${manifest.repoCount} REPOS · ${manifest.allBooks.length} VOLUMES` : `STATION 0${STATIONS[cameraFocus].keyNum} // ${STATIONS[cameraFocus].label[lang]}`}</span>
          </div>
          {(cameraFocus !== 'overview' || freeOrbit) && (
            <button type="button" className="mh-voxel-ctrl-btn is-accent" onClick={() => focusStation('overview')}>
              {icons.back} <span>Overview</span> <kbd className="mh-voxel-kbd">ESC</kbd>
            </button>
          )}
        </div>

        <div className="mh-voxel-pill-group">
          <button type="button" className={`mh-voxel-ctrl-btn ${freeOrbit ? 'is-active' : ''}`} onClick={() => setFreeOrbit((v) => !v)} aria-pressed={freeOrbit}>{icons.orbit} <span>{freeOrbit ? 'ORBIT ON' : 'ORBIT'}</span></button>
          <button type="button" className={`mh-voxel-ctrl-btn ${lampOn ? 'is-active' : ''}`} onClick={() => setLampOn((v) => !v)} aria-pressed={lampOn}>{icons.lamp} <span>{lampOn ? 'LAMP' : 'LAMP OFF'}</span></button>
          <button type="button" className="mh-voxel-ctrl-btn" onClick={() => setFpsCap(FPS_CYCLE[(FPS_CYCLE.indexOf(fpsCap) + 1) % FPS_CYCLE.length])}><span className="mh-tabular">{fpsCap} FPS</span></button>
          <button type="button" className={`mh-voxel-ctrl-btn ${motionOn ? 'is-active' : ''}`} onClick={() => setMotionOn((v) => !v)} aria-pressed={motionOn}><span>{motionOn ? 'MOTION ON' : 'STILL'}</span></button>
        </div>
      </div>

      {freeOrbit && !activeZone && (
        <div className="mh-voxel-orbit-banner">
          {lang === 'id' ? 'MODE ORBIT BEBAS — Seret 360° · Scroll untuk zoom · ESC kembali' : 'FREE ORBIT CAMERA — Drag to orbit 360° · Scroll to zoom · Press ESC to exit'}
        </div>
      )}

      {cameraFocus !== 'overview' && !activeZone && (
        <aside className="mh-voxel-station-card" aria-label={STATIONS[cameraFocus].label[lang]}>
          {cameraFocus === 'archive' && (
            <>
              <div className="mh-station-card-head">
                <span className="mh-station-kicker">{icons.book} {lang === 'id' ? 'RAK ARSIP 4-TINGKAT' : '4-TIER REPO BOOKSHELF'}</span>
                <button type="button" className="mh-station-open-btn" onClick={() => onChangeZone('archive')}>{lang === 'id' ? 'Indeks Lengkap' : 'Full Index'} {icons.external}</button>
              </div>
              <div className="mh-tier-tabs" role="tablist">
                {manifest.tiers.map((t) => (
                  <button key={t.id} type="button" role="tab" aria-selected={tierFilter === t.id} className={`mh-tier-tab ${tierFilter === t.id ? 'active' : ''}`} onClick={() => setTierFilter(t.id)}>
                    T{t.id + 1} ({t.books.length})
                  </button>
                ))}
              </div>
              <p className="mh-station-tier-title">{curTier.label[lang]}</p>
              <div className="mh-shelf-book-list">
                {curTier.books.map((b) => (
                  <button key={b.id} type="button" className={`mh-shelf-book-chip ${selectedBookId === b.id ? 'active' : ''}`} onClick={() => handleBookChip(b)}>
                    <span className="mh-book-swatch" style={{ backgroundColor: `#${b.colorHex.toString(16).padStart(6, '0')}` }} />
                    <span className="mh-book-chip-code">{b.code}</span>
                    <span className="mh-book-chip-name">{b.title[lang]}</span>
                  </button>
                ))}
              </div>
            </>
          )}
          {cameraFocus === 'papers' && curLog && (
            <>
              <div className="mh-station-card-head"><span className="mh-station-kicker">{curLog.code} · {curLog.date}</span><span className="mh-station-badge">{curLog.tag}</span></div>
              <h3 className="mh-station-title mh-serif">{curLog.title[lang]}</h3>
              <p className="mh-station-body">{curLog.body[lang]}</p>
              <div className="mh-station-actions">
                <button type="button" className="mh-voxel-sm-btn" onClick={() => setLogIndex((i) => (i - 1 + manifest.fieldLogs.length) % manifest.fieldLogs.length)}>{icons.chevronLeft} {lang === 'id' ? 'Hal. Seb.' : 'Prev Page'}</button>
                <button type="button" className="mh-voxel-sm-btn" onClick={() => setLogIndex((i) => (i + 1) % manifest.fieldLogs.length)}>{lang === 'id' ? 'Balik Halaman' : 'Flip Page'} {icons.chevronRight}</button>
                <button type="button" className="mh-voxel-sm-btn is-primary" onClick={() => onChangeZone('papers')}>{lang === 'id' ? 'Buka Paper & Artefak' : 'Open Papers & Reports'}</button>
              </div>
            </>
          )}
          {cameraFocus === 'thinkpad' && curTp && (
            <>
              <div className="mh-station-card-head"><span className="mh-station-kicker">{icons.terminal} {curTp.kicker}</span></div>
              <h3 className="mh-station-title mh-serif">{curTp.title}</h3>
              <ul className="mh-terminal-preview-list">{curTp.lines.slice(0, 3).map((ln) => <li key={ln}>{ln}</li>)}</ul>
              <div className="mh-station-actions">
                <button type="button" className="mh-voxel-sm-btn" onClick={() => setTpPage((i) => (i + 1) % manifest.thinkpadPages.length)}>{lang === 'id' ? 'Ganti Layar' : 'Cycle Screen'} ({tpPage + 1}/{manifest.thinkpadPages.length})</button>
                <button type="button" className="mh-voxel-sm-btn is-primary" onClick={() => onChangeZone('thinkpad')}>{lang === 'id' ? 'Buka Benchmark Explorer' : 'Open Benchmark Explorer'}</button>
              </div>
            </>
          )}
          {cameraFocus === 'harness' && (
            <>
              <div className="mh-station-card-head"><span className="mh-station-kicker">{icons.cpu} PI-TEK-EDGE-AGENT // CRT TRACE</span><span className="mh-station-badge">{OSC_LABELS[oscMode % OSC_LABELS.length]}</span></div>
              <h3 className="mh-station-title mh-serif">{lang === 'id' ? 'Harness Agen 3-Lapisan (0 MB Idle RAM)' : 'Three-Layer Offline Harness (0 MB Idle RAM)'}</h3>
              <p className="mh-station-body">{lang === 'id' ? 'Layer 1 Guard deterministik, Layer 2 CLI OS nol-RAM, dan Layer 3 Proxy on-demand (~1,5s wake, auto-sleep 5 menit).' : 'Layer 1 deterministic safety guard, Layer 2 zero-RAM OS CLI helpers, and Layer 3 on-demand proxy (~1.5s wake, 5 min sleep).'}</p>
              <div className="mh-station-actions">
                <button type="button" className="mh-voxel-sm-btn" onClick={() => setOscMode((i) => (i + 1) % OSC_LABELS.length)}>{lang === 'id' ? 'Ganti Gelombang CRT' : 'Switch CRT Signal'}</button>
                <button type="button" className="mh-voxel-sm-btn is-primary" onClick={() => onChangeZone('harness')}>{lang === 'id' ? 'Buka Skema & CLI' : 'Open Harness & CLI'}</button>
              </div>
            </>
          )}
        </aside>
      )}

      {selectedBook && !activeZone && (
        <aside className="mh-book-drawer" role="dialog" aria-label={selectedBook.title[lang]}>
          <div className="mh-book-drawer-head">
            <div><span className="mh-book-drawer-code">{selectedBook.code} // {selectedBook.tierLabel[lang]}</span><h3 className="mh-book-drawer-title mh-serif">{selectedBook.title[lang]}</h3></div>
            <button type="button" className="mh-book-drawer-close" onClick={() => setSelectedBookId(null)} aria-label="Close book">{icons.close}</button>
          </div>
          <div className="mh-book-drawer-body">
            <div className="mh-book-stat-banner"><span>{selectedBook.headlineStat}</span><span>{selectedBook.date}</span></div>
            <p className="mh-book-drawer-sub">{selectedBook.subtitle[lang]}</p>
            <p className="mh-book-drawer-summary">{selectedBook.summary[lang]}</p>
            <div className="mh-book-metrics-grid">
              {selectedBook.metrics.map((m) => (
                <div key={m.label.en} className="mh-book-metric-cell"><span>{m.label[lang]}</span><strong className="mh-tabular">{m.value}</strong></div>
              ))}
            </div>
            <div className="mh-book-tags">{selectedBook.tags.map((t) => <span key={t} className="mh-book-tag">{t}</span>)}</div>
          </div>
          <div className="mh-book-drawer-footer">
            <button type="button" className="mh-voxel-sm-btn" onClick={() => engineRef.current?.flipActiveBookPage()}>{icons.book} {lang === 'id' ? 'Balik Halaman 3D' : 'Flip 3D Page'}</button>
            {selectedBook.workSlug && <button type="button" className="mh-voxel-sm-btn is-primary" onClick={() => onOpenWork(selectedBook.workSlug!)}>{lang === 'id' ? 'Baca Studi Lengkap' : 'Read Full Study'} {icons.external}</button>}
            {selectedBook.artifactSlug && <button type="button" className="mh-voxel-sm-btn" onClick={() => onOpenArtifact(selectedBook.artifactSlug!)}>{lang === 'id' ? 'Buka Artefak HTML' : 'Open HTML Artifact'}</button>}
            <a href={selectedBook.repoUrl} target="_blank" rel="noopener noreferrer" className="mh-voxel-sm-btn">GitHub {icons.external}</a>
          </div>
        </aside>
      )}

      <nav className="mh-voxel-dock" aria-label="Atelier 3D Stations">
        <div className="mh-dock-stations">
          <button type="button" className={`mh-dock-btn ${cameraFocus === 'overview' && !freeOrbit ? 'is-focused' : ''}`} onClick={() => focusStation('overview')}><span className="mh-dock-key">0</span><span>Overview</span></button>
          {STATION_ORDER.map((z) => {
            const focused = cameraFocus === z && !freeOrbit;
            return (
              <button key={z} type="button" className={`mh-dock-btn ${focused ? 'is-focused' : ''} ${hoverInfo?.zoneId === z ? 'is-hovered' : ''}`} onClick={() => (focused ? onChangeZone(z) : focusStation(z))}>
                <span className="mh-dock-key">{STATIONS[z].keyNum}</span>
                <span>{STATIONS[z].short[lang]}</span>
                {z === 'archive' && <span className="mh-dock-count mh-tabular">{manifest.allBooks.length}</span>}
              </button>
            );
          })}
        </div>
        <div className="mh-dock-meta">
          <span className="mh-dock-stat mh-tabular">{manifest.workCount} WORKS · {manifest.repoCount} REPOS · {manifest.artifactCount} HTML</span>
          {cameraFocus !== 'overview' && (
            <button type="button" className="mh-dock-expand-btn" onClick={() => onChangeZone(cameraFocus)}>{icons.layers} <span>{lang === 'id' ? 'Buka Panel Penuh' : 'Open Full Dossier'}</span></button>
          )}
        </div>
      </nav>

      {activeZone && (
        <Suspense fallback={null}>
          <StudioSectionModal zone={activeZone} lang={lang} works={works} artifacts={artifacts} benchmarks={benchmarks} notes={notes} repos={repos} syncedAt={syncedAt} repoSource={repoSource} onClose={() => onChangeZone(null)} onSwitchZone={onChangeZone} onOpenWork={onOpenWork} onOpenArtifact={onOpenArtifact} onQuickInspect={onQuickInspect} />
        </Suspense>
      )}
    </section>
  );
}

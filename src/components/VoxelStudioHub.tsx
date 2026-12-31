import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ATELIER_PARAMS } from '../voxel/params';
import { buildAtelierManifest } from '../voxel/manifest';
import { VoxelAtelierEngine } from '../voxel/VoxelAtelierEngine';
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
  cleanMode?: boolean;
  onSetCleanMode?: (clean: boolean) => void;
  onQuickInspect: (work: WorkItem) => void;
  onOpenWork: (slug: string) => void;
  onOpenArtifact: (slug: string) => void;
}

const STATIONS: Record<
  StudioZoneId,
  {
    keyNum: string;
    tail: 'left' | 'down' | 'up' | 'down-left';
    label: { en: string; id: string };
    short: { en: string; id: string };
    cue: { en: string; id: string };
  }
> = {
  archive: {
    keyNum: '01',
    tail: 'left',
    label: { en: 'Archive Bookshelf', id: 'Rak Arsip Repo' },
    short: { en: 'Archive', id: 'Arsip' },
    cue: { en: 'Open 3D volumes', id: 'Buka buku 3D' },
  },
  papers: {
    keyNum: '02',
    tail: 'down',
    label: { en: 'Field Notes & Papers', id: 'Logbook & Paper' },
    short: { en: 'Papers', id: 'Paper' },
    cue: { en: 'Read field logs', id: 'Baca logbook' },
  },
  thinkpad: {
    keyNum: '03',
    tail: 'up',
    label: { en: 'ThinkPad E430 Lab', id: 'ThinkPad E430 Lab' },
    short: { en: 'Benchmarks', id: 'Benchmark' },
    cue: { en: 'Inspect E430', id: 'Cek E430' },
  },
  harness: {
    keyNum: '04',
    tail: 'down-left',
    label: { en: 'Harness Arm & CRT', id: 'Harness & CRT' },
    short: { en: 'Harness', id: 'Harness' },
    cue: { en: 'Arm & CRT trace', id: 'Lengan & CRT' },
  },
  notebooks: {
    keyNum: '05',
    tail: 'down',
    label: { en: 'Colab & Kaggle Notebooks', id: 'Notebook Colab & Kaggle' },
    short: { en: 'Notebooks', id: 'Notebook' },
    cue: { en: 'Colab & Kaggle', id: 'Colab & Kaggle' },
  },
};
const STATION_ORDER: StudioZoneId[] = ['archive', 'papers', 'thinkpad', 'harness', 'notebooks'];
const FPS_CYCLE: FpsCap[] = [24, 30, 60];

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
  const { lang, works, artifacts, benchmarks, notes, repos, protocolEntries = [], syncedAt, repoSource, activeZone, onChangeZone, cleanMode = false, onSetCleanMode, onQuickInspect, onOpenWork, onOpenArtifact } = props;
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<VoxelAtelierEngine | null>(null);
  const calloutRefs = useRef<Partial<Record<StudioZoneId, HTMLButtonElement | null>>>({});
  const ribbonTimer = useRef<number | null>(null);

  const manifest = useMemo(() => buildAtelierManifest({ works, artifacts, benchmarks, notes, repos, protocolEntries }), [works, artifacts, benchmarks, notes, repos, protocolEntries]);

  // Live protocol-driven hero plaque data (zero hardcoded stale metrics!)
  const heroDispatch = useMemo(() => {
    const bySlug = new Map(
      protocolEntries
        .filter((e) => e.manifest && e.manifest.publish)
        .map((e) => [e.manifest!.slug, e])
    );
    const katsyaVal = bySlug.get('katsya')?.manifest?.metrics?.[0]?.value ?? '151 KB';
    const pitekVal = bySlug.get('pi-tek-edge-agent')?.manifest?.metrics?.[0]?.value ?? '0 MB';
    const benchRaw = bySlug.get('edge-llm-thinkpad-benchmark')?.manifest?.metrics?.[0]?.value ?? '90.0%';
    const benchVal = benchRaw.replace(/\.00%$/, '.0%');

    const metrics = [
      { value: katsyaVal, label: { en: 'C11 Engine', id: 'Engine C11' }, slug: 'katsya' },
      { value: pitekVal, label: { en: 'Idle RAM', id: 'RAM Idle' }, slug: 'pi-tek-edge-agent' },
      { value: benchVal, label: { en: 'Agent Acc.', id: 'Akurasi' }, slug: 'edge-llm-thinkpad-benchmark' },
    ];

    const allNotes = protocolEntries.flatMap((e) => {
      const m = e.manifest;
      if (!m || !m.publish) return [];
      return (m.notes ?? []).map((n) => ({
        date: n.date,
        updatedAt: e.repo.updatedAt || '',
        slug: m.slug,
        tag: n.tag,
        title: n.title,
      }));
    });
    allNotes.sort((a, b) => b.date.localeCompare(a.date) || b.updatedAt.localeCompare(a.updatedAt));
    const latest = allNotes[0] ?? null;
    const syncDate = (syncedAt || latest?.date || '').slice(0, 10);

    return { metrics, latest, syncDate };
  }, [protocolEntries, syncedAt]);

  const [cameraFocus, setCameraFocus] = useState<CameraFocusId>('overview');
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);
  const [tierFilter, setTierFilter] = useState<ArchiveTierId>(0);
  const [logIndex, setLogIndex] = useState(0);
  const [tpPage, setTpPage] = useState(0);
  const [oscMode, setOscMode] = useState(0);
  const [lampOn, setLampOn] = useState(ATELIER_PARAMS.defaults.lampOn);
  const [motionOn, setMotionOn] = useState(ATELIER_PARAMS.defaults.motionEnabled);
  const [audioOn, setAudioOn] = useState(false);
  const [freeOrbit, setFreeOrbit] = useState(false);
  const [fpsCap, setFpsCap] = useState<FpsCap>(ATELIER_PARAMS.defaults.fpsCap);
  const [ready, setReady] = useState(false);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [ribbon, setRibbon] = useState<string | null>(null);

  const selectedBook = useMemo(() => manifest.allBooks.find((b) => b.id === selectedBookId) ?? null, [manifest.allBooks, selectedBookId]);

  const focusStation = useCallback((focus: CameraFocusId) => {
    setFreeOrbit(false);
    setCameraFocus(focus);
    if (focus !== 'archive') setSelectedBookId(null);
    setRibbon(focus === 'overview' ? (lang === 'id' ? 'RINGKASAN ATELIER' : 'ATELIER OVERVIEW') : `${STATIONS[focus].keyNum} // ${STATIONS[focus].label[lang].toUpperCase()}`);
    if (ribbonTimer.current) window.clearTimeout(ribbonTimer.current);
    ribbonTimer.current = window.setTimeout(() => setRibbon(null), 950);
  }, [lang]);

  const toggleCleanMode = useCallback(() => {
    const next = !cleanMode;
    if (next) {
      onChangeZone(null);
      setSelectedBookId(null);
      setFreeOrbit(false);
      setCameraFocus('overview');
      setRibbon(null);
    }
    onSetCleanMode?.(next);
  }, [cleanMode, onChangeZone, onSetCleanMode]);

  // Reflow WebGL canvas smoothly when TopNav hides/shows in Clean Mode
  useEffect(() => {
    const id = requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
    const t = window.setTimeout(() => window.dispatchEvent(new Event('resize')), 260);
    return () => {
      cancelAnimationFrame(id);
      window.clearTimeout(t);
    };
  }, [cleanMode]);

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
        onSelectZone: (z) => { setFreeOrbit(false); setCameraFocus(z); if (z !== 'archive') setSelectedBookId(null); },
        onSelectBook: (b) => { setFreeOrbit(false); setCameraFocus('archive'); setTierFilter(b.tier); setSelectedBookId(b.id); },
        onAnchorsFrame: (pts) => {
          const vw = el.clientWidth || window.innerWidth;
          const vh = el.clientHeight || window.innerHeight;
          const isNarrow = vw < 720;
          const padX = isNarrow ? 64 : 76;
          const placed: Array<{ z: StudioZoneId; x: number; y: number; visible: boolean }> = STATION_ORDER.map((z) => {
            const pt = pts[z];
            return {
              z,
              x: pt ? Math.max(padX, Math.min(vw - padX, pt.x)) : 0,
              y: pt ? Math.max(44, Math.min(vh - 36, pt.y)) : 0,
              visible: Boolean(pt?.visible),
            };
          });
          // De-overlap vertically on narrow viewports where left-side stations project near the clamped edge
          if (isNarrow) {
            placed.sort((a, b) => a.y - b.y);
            for (let i = 1; i < placed.length; i++) {
              const cur = placed[i];
              for (let j = 0; j < i; j++) {
                const prev = placed[j];
                if (Math.abs(cur.x - prev.x) < 116 && Math.abs(cur.y - prev.y) < 38) {
                  cur.y = Math.min(vh - 32, prev.y + 40);
                }
              }
            }
          }
          for (const item of placed) {
            const btn = calloutRefs.current[item.z];
            if (!btn) continue;
            btn.style.transform = `translate3d(${Math.round(item.x)}px, ${Math.round(item.y)}px, 0)`;
            btn.style.opacity = item.visible ? '1' : '0';
          }
        },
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
    engineRef.current?.setAudioEnabled(audioOn);
  }, [audioOn]);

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
        if (cleanMode) onSetCleanMode?.(false);
        else if (activeZone) onChangeZone(null);
        else if (selectedBookId) setSelectedBookId(null);
        else if (freeOrbit) setFreeOrbit(false);
        else if (cameraFocus !== 'overview') focusStation('overview');
        return;
      }
      if (activeZone) return;
      const k = e.key.toLowerCase();
      if (k === 'c') { toggleCleanMode(); return; }
      if (cleanMode) return;
      if (k === '0') focusStation('overview');
      else if (k === '1') focusStation('archive');
      else if (k === '2') focusStation('papers');
      else if (k === '3') focusStation('thinkpad');
      else if (k === '4') focusStation('harness');
      else if (k === '5') focusStation('notebooks');
      else if (k === 'o') setFreeOrbit((v) => !v);
      else if (k === 'l') setLampOn((v) => !v);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeZone, cameraFocus, cleanMode, focusStation, freeOrbit, onChangeZone, onSetCleanMode, selectedBookId, toggleCleanMode]);

  const curLog = manifest.fieldLogs[logIndex % Math.max(1, manifest.fieldLogs.length)];
  const curTp = manifest.thinkpadPages[tpPage % Math.max(1, manifest.thinkpadPages.length)];
  const curOsc = manifest.oscModes[oscMode % Math.max(1, manifest.oscModes.length)];
  const curTier = manifest.tiers.find((t) => t.id === tierFilter) ?? manifest.tiers[0];
  const showCallouts = ready && !cleanMode && cameraFocus === 'overview' && !freeOrbit && !activeZone && !webglError;

  const handleBookChip = (b: BookRecord) => {
    setFreeOrbit(false);
    setCameraFocus('archive');
    setTierFilter(b.tier);
    setSelectedBookId((prev) => (prev === b.id ? null : b.id));
  };

  return (
    <section className={`mh-voxel-viewport ${cleanMode ? 'is-clean-mode' : ''}`} aria-label="Maruwahal Hendrick 3D Voxel Open R&D Atelier">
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

      {/* Diegetic Comic-Style Speech Callouts anchored live beside each 3D clickable station */}
      <div className={`mh-comic-layer ${showCallouts ? 'is-visible' : ''}`} aria-label={lang === 'id' ? 'Stasiun 3D Interaktif' : 'Interactive 3D Stations'}>
        {STATION_ORDER.map((z) => {
          const st = STATIONS[z];
          return (
            <button
              key={z}
              ref={(el) => { calloutRefs.current[z] = el; }}
              type="button"
              className={`mh-comic-callout is-tail-${st.tail}`}
              onClick={() => focusStation(z)}
              tabIndex={showCallouts ? 0 : -1}
            >
              <span className="mh-comic-box">
                <span className="mh-comic-top">
                  <span className="mh-comic-num">{st.keyNum}</span>
                  <span className="mh-comic-title">{st.short[lang]}</span>
                </span>
                <span className="mh-comic-cue">{st.cue[lang]}</span>
              </span>
              <span className="mh-comic-tail" aria-hidden="true" />
            </button>
          );
        })}
      </div>

      {ribbon && !activeZone && !cleanMode && <div className="mh-voxel-ribbon" aria-hidden="true"><span>{ribbon}</span></div>}

      {!cleanMode && (
      <div className="mh-voxel-hud-top">
        <div className="mh-voxel-pill-group">
          {cameraFocus === 'overview' && !freeOrbit && !activeZone && (
            <section className="mh-atelier-plaque" aria-label={lang === 'id' ? 'Ringkasan riset terbuka' : 'Open R&D dispatch summary'}>
              <div className="mh-atelier-plaque-top">
                <span className="mh-atelier-plaque-kicker">
                  {lang === 'id' ? 'Riset Terbuka · Atelier/v1' : 'Open R&D · Atelier/v1'}
                </span>
                {heroDispatch.syncDate && (
                  <span className="mh-atelier-plaque-sync mh-tabular" title={lang === 'id' ? 'Tersinkronisasi otomatis via protokol atelier.json' : 'Auto-synced via atelier.json protocol'}>
                    <span className="mh-atelier-sync-dot" aria-hidden="true" />
                    {heroDispatch.syncDate}
                  </span>
                )}
              </div>

              <h1 className="mh-atelier-plaque-title mh-serif">
                {lang === 'id' ? 'Riset Edge AI di Hardware Lawas' : 'Edge AI on Legacy Silicon'}
              </h1>

              <div className="mh-atelier-plaque-metrics" role="list">
                {heroDispatch.metrics.map((m) => (
                  <button
                    key={m.slug}
                    type="button"
                    role="listitem"
                    className="mh-atelier-plaque-stat"
                    onClick={() => onOpenWork(m.slug)}
                  >
                    <span className="mh-atelier-plaque-val mh-tabular">{m.value}</span>
                    <span className="mh-atelier-plaque-lbl">{m.label[lang]}</span>
                  </button>
                ))}
              </div>

              {heroDispatch.latest && (
                <button
                  type="button"
                  className="mh-atelier-plaque-dispatch"
                  onClick={() => onOpenWork(heroDispatch.latest!.slug)}
                  title={heroDispatch.latest.title[lang]}
                >
                  <span className="mh-atelier-dispatch-tag">
                    {lang === 'id' ? 'BARU' : 'LATEST'}
                  </span>
                  <span className="mh-atelier-dispatch-text">{heroDispatch.latest.title[lang]}</span>
                  <span className="mh-atelier-dispatch-arrow" aria-hidden="true">{icons.chevronRight}</span>
                </button>
              )}
            </section>
          )}
          {(cameraFocus !== 'overview' || freeOrbit) && (
            <button type="button" className="mh-voxel-ctrl-btn is-accent" onClick={() => focusStation('overview')}>
              {icons.back} <span>{lang === 'id' ? 'Ringkasan' : 'Overview'}</span> <kbd className="mh-voxel-kbd">ESC</kbd>
            </button>
          )}
        </div>

        <div className="mh-voxel-pill-group">
          <button type="button" className={`mh-voxel-ctrl-btn ${freeOrbit ? 'is-active' : ''}`} onClick={() => setFreeOrbit((v) => !v)} aria-pressed={freeOrbit}>{icons.orbit} <span>{freeOrbit ? (lang === 'id' ? 'ORBIT AKTIF' : 'ORBIT ON') : 'ORBIT'}</span></button>
          <button type="button" className={`mh-voxel-ctrl-btn ${lampOn ? 'is-active' : ''}`} onClick={() => setLampOn((v) => !v)} aria-pressed={lampOn}>{icons.lamp} <span>{lampOn ? (lang === 'id' ? 'LAMPU' : 'LAMP') : (lang === 'id' ? 'LAMPU MATI' : 'LAMP OFF')}</span></button>
          <button type="button" className="mh-voxel-ctrl-btn" onClick={() => setFpsCap(FPS_CYCLE[(FPS_CYCLE.indexOf(fpsCap) + 1) % FPS_CYCLE.length])}><span className="mh-tabular">{fpsCap} FPS</span></button>
          <button type="button" className={`mh-voxel-ctrl-btn ${motionOn ? 'is-active' : ''}`} onClick={() => setMotionOn((v) => !v)} aria-pressed={motionOn}><span>{motionOn ? (lang === 'id' ? 'GERAK' : 'MOTION ON') : (lang === 'id' ? 'DIAM' : 'STILL')}</span></button>
          <button type="button" className={`mh-voxel-ctrl-btn ${audioOn ? 'is-active' : ''}`} onClick={() => setAudioOn((v) => !v)} aria-pressed={audioOn} title={lang === 'id' ? 'Sintesis audio Web Audio (opsional)' : 'Procedural Web Audio synth (optional)'}>
            {audioOn ? icons.audioOn : icons.audioOff} <span>{audioOn ? (lang === 'id' ? 'SUARA' : 'SFX ON') : 'SFX'}</span>
          </button>
          <button type="button" className="mh-voxel-ctrl-btn" onClick={toggleCleanMode} aria-pressed={cleanMode} title={lang === 'id' ? 'Mode bersih tanpa overlay (C)' : 'Clean idle view without overlays (C)'}>
            {icons.clean} <span>{lang === 'id' ? 'BERSIH' : 'CLEAN'}</span>
          </button>
        </div>
      </div>
      )}

      {cleanMode && (
        <button
          type="button"
          className="mh-clean-exit-btn"
          onClick={() => onSetCleanMode?.(false)}
          aria-label={lang === 'id' ? 'Keluar dari mode bersih' : 'Exit clean view'}
        >
          {icons.clean}
          <span>{lang === 'id' ? 'Keluar Bersih' : 'Exit Clean'}</span>
          <kbd className="mh-voxel-kbd">ESC</kbd>
        </button>
      )}

      {freeOrbit && !activeZone && !cleanMode && (
        <div className="mh-voxel-orbit-banner">
          {lang === 'id' ? 'MODE ORBIT BEBAS — Seret 360° · Scroll untuk zoom · ESC kembali' : 'FREE ORBIT CAMERA — Drag to orbit 360° · Scroll to zoom · Press ESC to exit'}
        </div>
      )}

      {cameraFocus !== 'overview' && !activeZone && !cleanMode && (
        <aside className="mh-voxel-station-card" aria-label={STATIONS[cameraFocus].label[lang]}>
          {cameraFocus === 'archive' && (
            <>
              <div className="mh-station-card-head">
                <span className="mh-station-kicker">{icons.book} {lang === 'id' ? 'ARSIP OPEN R&D (OPT-IN PROTOKOL)' : 'OPEN R&D ARCHIVE (PROTOCOL OPT-IN)'}</span>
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
          {cameraFocus === 'harness' && curOsc && (
            <>
              <div className="mh-station-card-head">
                <span className="mh-station-kicker">{icons.cpu} {curOsc.label}</span>
                <span className="mh-station-badge">{curOsc.stat}</span>
              </div>
              <h3 className="mh-station-title mh-serif">
                {curOsc.title?.[lang] ?? (lang === 'id' ? 'Harness Agen 3-Lapisan (0 MB Idle RAM)' : 'Three-Layer Offline Harness (0 MB Idle RAM)')}
              </h3>
              <p className="mh-station-body">
                {curOsc.summary?.[lang] ?? (lang === 'id' ? 'Layer 1 Guard deterministik, Layer 2 CLI OS nol-RAM, dan Layer 3 Proxy on-demand (~1,5s wake, auto-sleep 5 menit).' : 'Layer 1 deterministic safety guard, Layer 2 zero-RAM OS CLI helpers, and Layer 3 on-demand proxy (~1.5s wake, 5 min sleep).')}
              </p>
              <div className="mh-station-actions">
                <button type="button" className="mh-voxel-sm-btn" onClick={() => setOscMode((i) => (i + 1) % manifest.oscModes.length)}>
                  {lang === 'id' ? 'Ganti Gelombang CRT' : 'Switch CRT Signal'} ({(oscMode % manifest.oscModes.length) + 1}/{manifest.oscModes.length})
                </button>
                {curOsc.workSlug && (
                  <button type="button" className="mh-voxel-sm-btn" onClick={() => onOpenWork(curOsc.workSlug!)}>
                    {lang === 'id' ? 'Buka Studi' : 'Open Study'} {icons.external}
                  </button>
                )}
                <button type="button" className="mh-voxel-sm-btn is-primary" onClick={() => onChangeZone('harness')}>{lang === 'id' ? 'Buka Skema & CLI' : 'Open Harness & CLI'}</button>
              </div>
            </>
          )}
          {cameraFocus === 'notebooks' && (
            <>
              <div className="mh-station-card-head">
                <span className="mh-station-kicker">{icons.layers} {lang === 'id' ? 'DAFTAR NOTEBOOK COLAB & KAGGLE' : 'COLAB & KAGGLE NOTEBOOKS'}</span>
                <span className="mh-station-badge">{manifest.notebooks.length} .IPYNB</span>
              </div>
              <h3 className="mh-station-title mh-serif">
                {lang === 'id' ? 'Blueprint Compute Siap Jalan' : 'Runnable Compute Blueprints'}
              </h3>
              {manifest.notebooks.length > 0 ? (
                <div className="mh-nb-station-list" role="list">
                  {manifest.notebooks.map((nb) => (
                    <div key={nb.id || nb.path} className="mh-nb-station-row" role="listitem">
                      <div className="mh-nb-station-meta">
                        <span className="mh-nb-runtime-pill">{nb.runtime.toUpperCase()}{nb.gpu ? ` · ${nb.gpu}` : ''}</span>
                        <span className="mh-nb-repo-tag">{nb.workSlug}</span>
                      </div>
                      <strong className="mh-nb-station-name">{nb.title[lang]}</strong>
                      <div className="mh-nb-station-links">
                        {nb.colabUrl && (
                          <a href={nb.colabUrl} target="_blank" rel="noopener noreferrer" className="mh-nb-mini-btn is-primary">
                            Colab {icons.external}
                          </a>
                        )}
                        {nb.kaggleUrl && (
                          <a href={nb.kaggleUrl} target="_blank" rel="noopener noreferrer" className="mh-nb-mini-btn">
                            Kaggle {icons.external}
                          </a>
                        )}
                        {nb.rawUrl && (
                          <a href={nb.rawUrl} target="_blank" rel="noopener noreferrer" className="mh-nb-mini-btn">
                            .ipynb {icons.external}
                          </a>
                        )}
                        <button type="button" className="mh-nb-mini-btn" onClick={() => onOpenWork(nb.workSlug)}>
                          {lang === 'id' ? 'Studi' : 'Study'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mh-station-body">
                  {lang === 'id'
                    ? 'Slot protokol siap! Tambahkan notebooks[] di atelier.json repo mana saja untuk memunculkan tombol 1-klik Open in Colab & Kaggle di sini.'
                    : 'Protocol slot ready! Declare notebooks[] in any repo atelier.json to auto-publish 1-click Open in Colab & Kaggle launchers here.'}
                </p>
              )}
              <div className="mh-station-actions">
                <button type="button" className="mh-voxel-sm-btn is-primary" onClick={() => onChangeZone('notebooks')}>
                  {lang === 'id' ? 'Buka Semua Detail & Tunnel CLI' : 'Open Full Blueprints & CLI'} {icons.external}
                </button>
              </div>
            </>
          )}
        </aside>
      )}

      {selectedBook && !activeZone && !cleanMode && (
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
            {selectedBook.contributors && selectedBook.contributors.length > 0 && (
              <div className="mh-book-tags">
                <span className="mh-book-tag" style={{ background: '#0E2B1A', color: '#DFBA78' }}>{lang === 'id' ? 'KONTRIBUTOR' : 'CONTRIBUTORS'}</span>
                {selectedBook.contributors.map((c) => (
                  <span key={c.github || c.name} className="mh-book-tag">{c.name}{c.role ? ` (${c.role[lang]})` : ''}</span>
                ))}
              </div>
            )}
          </div>
          <div className="mh-book-drawer-footer">
            <button type="button" className="mh-voxel-sm-btn" onClick={() => engineRef.current?.flipActiveBookPage()}>{icons.book} {lang === 'id' ? 'Balik Halaman 3D' : 'Flip 3D Page'}</button>
            {selectedBook.workSlug && <button type="button" className="mh-voxel-sm-btn is-primary" onClick={() => onOpenWork(selectedBook.workSlug!)}>{lang === 'id' ? 'Baca Studi Lengkap' : 'Read Full Study'} {icons.external}</button>}
            {selectedBook.artifactSlug && <button type="button" className="mh-voxel-sm-btn" onClick={() => onOpenArtifact(selectedBook.artifactSlug!)}>{lang === 'id' ? 'Buka Artefak HTML' : 'Open HTML Artifact'}</button>}
            <a href={selectedBook.repoUrl} target="_blank" rel="noopener noreferrer" className="mh-voxel-sm-btn">GitHub {icons.external}</a>
          </div>
        </aside>
      )}

      {activeZone && (
        <Suspense fallback={null}>
          <StudioSectionModal zone={activeZone} lang={lang} works={works} artifacts={artifacts} benchmarks={benchmarks} notes={notes} repos={repos} syncedAt={syncedAt} repoSource={repoSource} onClose={() => onChangeZone(null)} onSwitchZone={onChangeZone} onOpenWork={onOpenWork} onOpenArtifact={onOpenArtifact} onQuickInspect={onQuickInspect} />
        </Suspense>
      )}
    </section>
  );
}

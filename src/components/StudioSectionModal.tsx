import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { icons } from './Icons';
import BenchmarkExplorer from './BenchmarkExplorer';
import NemotronCompareExplorer from './NemotronCompareExplorer';
import ProtocolVisualizer from './ProtocolVisualizer';
import StickySpatialReader from './StickySpatialReader';
import LabNotesStrip from './LabNotesStrip';
import type { StudioZoneId } from '../voxel/types';
import type { ArtifactItem, BenchmarkModelRow, LabNote, Lang, SyncedRepo, WorkItem } from '../types/content';

interface Props {
  zone: StudioZoneId;
  lang: Lang;
  works: WorkItem[];
  artifacts: ArtifactItem[];
  benchmarks: BenchmarkModelRow[];
  notes: LabNote[];
  repos: SyncedRepo[];
  syncedAt: string;
  repoSource: string;
  onClose: () => void;
  onSwitchZone: (zone: StudioZoneId) => void;
  onOpenWork: (slug: string) => void;
  onOpenArtifact: (slug: string) => void;
  onQuickInspect: (work: WorkItem) => void;
}

const META: Record<StudioZoneId, { num: string; title: { en: string; id: string }; sub: { en: string; id: string }; short: { en: string; id: string } }> = {
  archive: {
    num: '01',
    title: { en: 'Full Works Index & Verified Archive', id: 'Indeks Karya & Arsip Terverifikasi' },
    sub: { en: 'Protocol-verified Open R&D publications with interactive diagram stage and synced repositories.', id: 'Publikasi Open R&D terverifikasi protokol dengan panggung diagram interaktif dan repositori tersinkron.' },
    short: { en: 'Archive', id: 'Arsip' },
  },
  papers: {
    num: '02',
    title: { en: 'Research Papers & Technical Reports', id: 'Paper Riset & Laporan Teknis' },
    sub: { en: 'Empirical systems studies, standalone HTML dossiers, PDF preprints, and dated lab notes.', id: 'Studi sistem empiris, laporan HTML mandiri, preprint PDF, dan catatan lab bertanggal.' },
    short: { en: 'Papers', id: 'Paper' },
  },
  thinkpad: {
    num: '03',
    title: { en: 'Models & Benchmarks Explorer', id: 'Eksplorasi Model & Benchmark' },
    sub: { en: 'Interactive ThinkPad E430 CPU-only telemetry, market synthesis comparisons, and live protocol-synced benchmark suites.', id: 'Telemetri interaktif CPU-only ThinkPad E430, sintesis pasar, dan suite benchmark tersinkron protokol.' },
    short: { en: 'Benchmarks', id: 'Benchmark' },
  },
  harness: {
    num: '04',
    title: { en: 'Agent Harnesses & Edge Engines', id: 'Harness Agen & Engine Edge' },
    sub: { en: 'Deterministic offline agents, C11 inference engines, and local pipelines synced via maruwahal-atelier/v1.', id: 'Agen offline deterministik, engine inferensi C11, dan pipeline lokal tersinkron via maruwahal-atelier/v1.' },
    short: { en: 'Harness', id: 'Harness' },
  },
  notebooks: {
    num: '05',
    title: { en: 'Colab & Kaggle Compute Notebooks', id: 'Notebook Compute Colab & Kaggle' },
    sub: { en: 'Reproducible Colab & Kaggle training, fine-tuning, and compute blueprints (.ipynb) synced from Open R&D repos.', id: 'Blueprint training, fine-tuning, dan komputasi Colab & Kaggle (.ipynb) yang tersinkron dari repo Open R&D.' },
    short: { en: 'Notebooks', id: 'Notebook' },
  },
};

const ORDER: StudioZoneId[] = ['archive', 'papers', 'thinkpad', 'harness', 'notebooks'];
const QUANT_TYPES = new Set(['bar-comparison', 'metric-matrix', 'line-curve']);

function isNonFrameableUrl(url: string): boolean {
  return (
    /^https?:\/\/(github\.com|colab\.research\.google\.com|www\.kaggle\.com|kaggle\.com)\//i.test(url) ||
    /\.pdf(\?|$)/i.test(url)
  );
}

export default function StudioSectionModal({
  zone,
  lang,
  works,
  artifacts,
  benchmarks,
  notes,
  repos,
  syncedAt,
  repoSource,
  onClose,
  onSwitchZone,
  onOpenWork,
  onOpenArtifact,
  onQuickInspect,
}: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [benchTab, setBenchTab] = useState<string>('thinkpad');
  const [harnessSlug, setHarnessSlug] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const meta = META[zone];

  const papers = useMemo(
    () => works.filter((w) => w.category === 'paper' || w.protocolStation === 'papers'),
    [works]
  );

  const protoBenchWorks = useMemo(
    () =>
      works.filter(
        (w) =>
          w.slug !== 'edge-llm-thinkpad-benchmark' &&
          w.slug !== 'nemotron-gemini-compare' &&
          (w.protocolStation === 'thinkpad' ||
            w.protocolVisualizations?.some((v) => QUANT_TYPES.has(v.type)))
      ),
    [works]
  );

  const harnessWorks = useMemo(
    () =>
      works.filter(
        (w) =>
          w.protocolStation === 'harness' ||
          w.protocolVisualizations?.some((v) => v.type === 'architecture-layers') ||
          w.slug === 'pi-tek-edge-agent'
      ),
    [works]
  );

  const activeHarness = harnessWorks.find((w) => w.slug === harnessSlug) ?? harnessWorks[0];
  const activeBenchWork = protoBenchWorks.find((w) => w.slug === benchTab);
  const hasEli5Artifact = useMemo(() => artifacts.some((a) => a.slug === 'pi-tek-eli5-storybook'), [artifacts]);

  const allNotebooks = useMemo(() => {
    const seen = new Set<string>();
    const out: Array<NonNullable<WorkItem['notebooks']>[number] & { workSlug: string; workTitle: WorkItem['title'] }> = [];
    for (const w of works) {
      for (const nb of w.notebooks || []) {
        const baseFile = nb.path.split('/').pop() || nb.path;
        const dedupKey = `${baseFile}|${nb.runtime}|${nb.gpu || ''}`;
        if (seen.has(dedupKey)) continue;
        seen.add(dedupKey);
        out.push({ ...nb, workSlug: w.slug, workTitle: w.title });
      }
    }
    return out;
  }, [works]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [zone]);

  const copyText = (cmd: string | undefined, key: string) => {
    if (!cmd) return;
    navigator.clipboard?.writeText(cmd).then(() => {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1400);
    });
  };

  return (
    <div className="mh-studio-modal" role="dialog" aria-modal="true" aria-label={meta.title[lang]}>
      <header className="mh-modal-bar">
        <button type="button" className="mh-modal-back" onClick={onClose}>
          {icons.back} <span>{lang === 'id' ? 'Kembali ke Studio' : 'Return to Studio'}</span> <kbd className="mh-kbd">ESC</kbd>
        </button>
        <div className="mh-modal-zone-tabs" role="tablist" aria-label="Studio zones">
          {ORDER.map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={id === zone}
              className={`mh-modal-tab ${id === zone ? 'active' : ''}`}
              onClick={() => onSwitchZone(id)}
            >
              <span className="mh-modal-tab-num">{META[id].num}</span> <span>{META[id].short[lang]}</span>
            </button>
          ))}
        </div>
      </header>

      <div ref={scrollRef} className="mh-modal-scroll">
        <div className="mh-modal-inner">
          <div className="mh-modal-header">
            <span className="mh-modal-kicker">
              {lang === 'id' ? `Bagian ${meta.num} — ${meta.short.id}` : `Section ${meta.num} — ${meta.short.en}`}
            </span>
            <h2 className="mh-modal-title mh-serif">{meta.title[lang]}</h2>
            <p className="mh-modal-sub">{meta.sub[lang]}</p>
          </div>

          {zone === 'papers' && (
            <div className="mh-modal-stack">
              <div className="mh-card-grid-2">
                {papers.map((w) => (
                  <article key={w.slug} className="mh-editorial-card">
                    <div className="mh-editorial-card-top">
                      <span className="mh-editorial-num">{w.number} · {w.date}</span>
                      <span className="mh-editorial-stat">{w.headlineStat}</span>
                    </div>
                    <h3 className="mh-editorial-title mh-serif">{w.title[lang]}</h3>
                    <p className="mh-editorial-desc">{w.summary[lang]}</p>
                    <div className="mh-editorial-metrics">
                      {w.keyMetrics.slice(0, 3).map((m) => (
                        <div key={m.label.en} className="mh-editorial-metric">
                          <span>{m.label[lang]}</span>
                          <strong className="mh-tabular">{m.value}</strong>
                        </div>
                      ))}
                    </div>
                    <div className="mh-editorial-actions">
                      <button type="button" className="mh-btn-primary" onClick={() => onOpenWork(w.slug)}>
                        {lang === 'id' ? 'Baca Studi Lengkap' : 'Read Full Study'} {icons.jump}
                      </button>
                      {w.artifactSlug && (
                        <button type="button" className="mh-btn-secondary" onClick={() => onOpenArtifact(w.artifactSlug!)}>
                          {lang === 'id' ? 'Buka Laporan HTML' : 'Open HTML Report'}
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
              <div className="mh-subpanel-box">
                <span className="mh-subpanel-kicker">
                  {lang === 'id' ? 'Dossier HTML Mandiri & Dokumen Arsip' : 'Standalone HTML Dossiers & Archival Documents'}
                </span>
                <div className="mh-artifact-cards-row">
                  {artifacts.map((a) => {
                    const resolved = a.filePathByLang?.[lang] ?? a.filePath;
                    const directExternal = isNonFrameableUrl(resolved);
                    return directExternal ? (
                      <a
                        key={a.slug}
                        href={resolved}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mh-artifact-mini-card"
                      >
                        <span className="mh-artifact-mini-meta">
                          {a.fileSizeLabel} · {a.date} · {lang === 'id' ? 'EKSTERNAL ↗' : 'EXTERNAL ↗'}
                        </span>
                        <strong className="mh-artifact-mini-title">{a.title[lang]}</strong>
                        <span className="mh-artifact-mini-desc">{a.description[lang]}</span>
                      </a>
                    ) : (
                      <button key={a.slug} type="button" className="mh-artifact-mini-card" onClick={() => onOpenArtifact(a.slug)}>
                        <span className="mh-artifact-mini-meta">{a.fileSizeLabel} · {a.date}</span>
                        <strong className="mh-artifact-mini-title">{a.title[lang]}</strong>
                        <span className="mh-artifact-mini-desc">{a.description[lang]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <LabNotesStrip notes={notes} lang={lang} syncedAt={syncedAt} repoSource={repoSource} onOpenWork={onOpenWork} />
            </div>
          )}

          {zone === 'thinkpad' && (
            <div className="mh-modal-stack">
              <div className="mh-bench-switch-row">
                <button type="button" className={`mh-bench-switch-btn ${benchTab === 'thinkpad' ? 'active' : ''}`} onClick={() => setBenchTab('thinkpad')}>
                  {lang === 'id' ? 'ThinkPad E430 CPU-Only (4 Model Lokal)' : 'ThinkPad E430 CPU-Only (4 Local Models)'}
                </button>
                <button type="button" className={`mh-bench-switch-btn ${benchTab === 'nemotron' ? 'active' : ''}`} onClick={() => setBenchTab('nemotron')}>
                  Nemotron 3.5 / Ultra vs Gemini 3.8 / 3.1
                </button>
                {protoBenchWorks.map((w) => (
                  <button key={w.slug} type="button" className={`mh-bench-switch-btn ${benchTab === w.slug ? 'active' : ''}`} onClick={() => setBenchTab(w.slug)}>
                    {w.repoName || w.slug} · {w.headlineStat}
                  </button>
                ))}
              </div>
              {benchTab === 'thinkpad' ? (
                <>
                  <BenchmarkExplorer models={benchmarks} lang={lang} />
                  <div className="mh-modal-cta-strip">
                    <button type="button" className="mh-btn-primary" onClick={() => onOpenWork('edge-llm-thinkpad-benchmark')}>
                      {lang === 'id' ? 'Buka Studi Benchmark ThinkPad' : 'Open ThinkPad Benchmark Study'} {icons.jump}
                    </button>
                    <button type="button" className="mh-btn-secondary" onClick={() => onOpenArtifact('lfm3-forensic-report')}>
                      {lang === 'id' ? 'Buka Laporan Forensik HTML' : 'Open Forensic HTML Report'}
                    </button>
                  </div>
                </>
              ) : benchTab === 'nemotron' ? (
                <>
                  <NemotronCompareExplorer lang={lang} />
                  <div className="mh-modal-cta-strip">
                    <button type="button" className="mh-btn-primary" onClick={() => onOpenWork('nemotron-gemini-compare')}>
                      {lang === 'id' ? 'Buka Analisis & Grafik Lengkap' : 'Open Full Analysis & Charts'} {icons.jump}
                    </button>
                    <button type="button" className="mh-btn-secondary" onClick={() => onOpenArtifact('nemotron-gemini-compare')}>
                      {lang === 'id' ? 'Lihat Laporan HTML Mandiri' : 'View Standalone HTML Report'}
                    </button>
                  </div>
                </>
              ) : activeBenchWork ? (
                <div className="mh-harness-hero-card">
                  <span className="mh-subpanel-kicker">
                    {lang === 'id' ? `Monograf Telemetri · ${activeBenchWork.date}` : `Telemetry Monograph · ${activeBenchWork.date}`}
                  </span>
                  <h3 className="mh-editorial-title mh-serif">{activeBenchWork.title[lang]}</h3>
                  <p className="mh-editorial-desc">{activeBenchWork.summary[lang]}</p>
                  <ProtocolVisualizer
                    visualizations={(activeBenchWork.protocolVisualizations || []).filter((v) => QUANT_TYPES.has(v.type))}
                    lang={lang}
                  />
                  <div className="mh-modal-cta-strip">
                    <button type="button" className="mh-btn-primary" onClick={() => onOpenWork(activeBenchWork.slug)}>
                      {lang === 'id' ? 'Baca Studi Lengkap' : 'Read Full Study'} {icons.jump}
                    </button>
                    {activeBenchWork.repoUrl && (
                      <a href={activeBenchWork.repoUrl} target="_blank" rel="noopener noreferrer" className="mh-btn-secondary">
                        {lang === 'id' ? 'Repo GitHub' : 'GitHub Repo'} {icons.external}
                      </a>
                    )}
                  </div>
                </div>
              ) : null}
            </div>
          )}

          {zone === 'harness' && activeHarness && (
            <div className="mh-modal-stack">
              {harnessWorks.length > 1 && (
                <div className="mh-bench-switch-row">
                  {harnessWorks.map((w) => (
                    <button
                      key={w.slug}
                      type="button"
                      className={`mh-bench-switch-btn ${activeHarness.slug === w.slug ? 'active' : ''}`}
                      onClick={() => {
                        setHarnessSlug(w.slug);
                        setCopiedKey(null);
                      }}
                    >
                      {w.repoName || w.slug} · {w.headlineStat}
                    </button>
                  ))}
                </div>
              )}
              <div className="mh-harness-hero-card">
                <span className="mh-subpanel-kicker">
                  {(activeHarness.repoName || activeHarness.slug)} · {activeHarness.hardwareTarget}
                </span>
                <h3 className="mh-editorial-title mh-serif">{activeHarness.title[lang]}</h3>
                <p className="mh-editorial-desc">{activeHarness.summary[lang]}</p>
                {activeHarness.keyMetrics.length > 0 && (
                  <div className="mh-editorial-metrics">
                    {activeHarness.keyMetrics.slice(0, 3).map((m) => (
                      <div key={m.label.en} className="mh-editorial-metric">
                        <span>{m.label[lang]}</span>
                        <strong className="mh-tabular">{m.value}</strong>
                      </div>
                    ))}
                  </div>
                )}
                {activeHarness.protocolVisualizations?.some((v) => v.type === 'architecture-layers') ? (
                  <ProtocolVisualizer
                    visualizations={activeHarness.protocolVisualizations.filter((v) => v.type === 'architecture-layers')}
                    lang={lang}
                  />
                ) : (
                  <div className="mh-harness-layers">
                    <div className="mh-layer-box is-green"><span className="mh-layer-tag">LAYER 1</span><strong>Deterministic Safety Guard</strong><p>{lang === 'id' ? 'Memblokir rm -rf, dd, curl|bash & flood output sebelum eksekusi (4/4 tes OOD).' : 'Pre-execution blocker stopping rm -rf, dd, curl|bash & context floods (4/4 OOD pass).'}</p></div>
                    <div className="mh-layer-arrow" aria-hidden="true">→</div>
                    <div className="mh-layer-box is-brass"><span className="mh-layer-tag">LAYER 2</span><strong>Zero-RAM OS CLI</strong><p>{lang === 'id' ? 'Helper native (~0.1s) untuk find-file, sys-diag, disk-top & safe-trash nol RAM model.' : 'Instant OS-native helpers (~0.1s) for find-file, sys-diag, disk-top & safe-trash with zero model RAM.'}</p></div>
                    <div className="mh-layer-arrow" aria-hidden="true">→</div>
                    <div className="mh-layer-box is-green"><span className="mh-layer-tag">LAYER 3</span><strong>On-Demand Proxy</strong><p>{lang === 'id' ? 'Membangunkan llama-server ~1,5 detik saat dibutuhkan lalu tidur kembali ke 0 MB setelah 5 menit.' : 'Wakes llama-server in ~1.5s on demand, auto-pins physical cores, sleeps back to 0 MB after 5 min.'}</p></div>
                  </div>
                )}
                {activeHarness.installCmd && (
                  <div className="mh-harness-cli">
                    <code>{activeHarness.installCmd}</code>
                    <button type="button" className="mh-copy-btn" onClick={() => copyText(activeHarness.installCmd, activeHarness.slug)}>
                      {copiedKey === activeHarness.slug ? icons.check : icons.copy}
                      <span>{copiedKey === activeHarness.slug ? (lang === 'id' ? 'Tersalin' : 'Copied') : (lang === 'id' ? 'Salin CLI' : 'Copy CLI')}</span>
                    </button>
                  </div>
                )}
                <div className="mh-editorial-actions">
                  <button type="button" className="mh-btn-primary" onClick={() => onOpenWork(activeHarness.slug)}>
                    {lang === 'id' ? 'Baca Dokumentasi & Grafik' : 'Read Documentation & Charts'} {icons.jump}
                  </button>
                  {activeHarness.slug === 'pi-tek-edge-agent' && hasEli5Artifact && (
                    <button type="button" className="mh-btn-secondary" onClick={() => onOpenArtifact('pi-tek-eli5-storybook')}>
                      {lang === 'id' ? 'Buka Panduan Visual ELI5 (74 KB)' : 'Open ELI5 Visual Guide (28 KB EN)'}
                    </button>
                  )}
                  {activeHarness.repoUrl && (
                    <a href={activeHarness.repoUrl} target="_blank" rel="noopener noreferrer" className="mh-btn-secondary">
                      {lang === 'id' ? 'Repo GitHub' : 'GitHub Repo'} {icons.external}
                    </a>
                  )}
                </div>
              </div>
            </div>
          )}

          {zone === 'archive' && (
            <div className="mh-modal-stack">
              <StickySpatialReader works={works} repos={repos} lang={lang} onQuickInspect={onQuickInspect} onOpenWork={onOpenWork} onOpenArtifact={onOpenArtifact} />
              <div className="mh-subpanel-box">
                <div className="mh-archive-repo-head">
                  <div>
                    <span className="mh-subpanel-kicker">
                      {lang === 'id'
                        ? `Indeks Repositori Terverifikasi · ${repos.length} Repo`
                        : `Verified Repository Ledger · ${repos.length} Repositories`}
                    </span>
                    <p className="mh-archive-repo-sub">
                      {lang === 'id'
                        ? `Protokol opt-in maruwahal-atelier/v1 · Terakhir sinkron ${syncedAt.slice(0, 10)} UTC`
                        : `Opt-in protocol maruwahal-atelier/v1 · Last synced ${syncedAt.slice(0, 10)} UTC`}
                    </p>
                  </div>
                  <div className="mh-editorial-actions">
                    <Link to="/about" className="mh-btn-secondary" onClick={onClose}>
                      {lang === 'id' ? 'Halaman Tentang & Daftar Repo' : 'About & Full Repo List'}
                    </Link>
                    <a href="./rss.xml" target="_blank" rel="noopener noreferrer" className="mh-btn-secondary">
                      {icons.rss} RSS
                    </a>
                  </div>
                </div>
              </div>
            </div>
          )}

          {zone === 'notebooks' && (
            <div className="mh-modal-stack">
              {allNotebooks.length > 0 ? (
                <div className="mh-card-grid-2">
                  {allNotebooks.map((nb) => {
                    const nbKey = nb.id || nb.path;
                    return (
                      <article key={nbKey} className="mh-editorial-card">
                        <div className="mh-editorial-card-top">
                          <span className="mh-editorial-num">{nb.runtime.toUpperCase()}{nb.gpu ? ` · ${nb.gpu}` : ''}</span>
                          <span className="mh-editorial-stat">{nb.tunnel || nb.workSlug}</span>
                        </div>
                        <h3 className="mh-editorial-title mh-serif">{nb.title[lang]}</h3>
                        {nb.description && <p className="mh-editorial-desc">{nb.description[lang]}</p>}
                        {nb.connectCmd && (
                          <div className="mh-harness-cli">
                            <code>{nb.connectCmd}</code>
                            <button type="button" className="mh-copy-btn" onClick={() => copyText(nb.connectCmd, nbKey)}>
                              {copiedKey === nbKey ? icons.check : icons.copy}
                              <span>{copiedKey === nbKey ? (lang === 'id' ? 'Tersalin' : 'Copied') : (lang === 'id' ? 'Salin' : 'Copy')}</span>
                            </button>
                          </div>
                        )}
                        <div className="mh-editorial-actions">
                          {nb.colabUrl && <a href={nb.colabUrl} target="_blank" rel="noopener noreferrer" className="mh-btn-primary">{lang === 'id' ? 'Buka di Colab' : 'Open in Colab'} {icons.external}</a>}
                          {nb.kaggleUrl && <a href={nb.kaggleUrl} target="_blank" rel="noopener noreferrer" className="mh-btn-secondary">{lang === 'id' ? 'Buka di Kaggle' : 'Open in Kaggle'} {icons.external}</a>}
                          {nb.rawUrl && <a href={nb.rawUrl} target="_blank" rel="noopener noreferrer" className="mh-btn-secondary">.ipynb {icons.external}</a>}
                          <button type="button" className="mh-btn-secondary" onClick={() => onOpenWork(nb.workSlug)}>
                            {lang === 'id' ? 'Repo Terkait' : 'Related Study'}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="mh-harness-hero-card">
                  <span className="mh-subpanel-kicker">COLAB &amp; KAGGLE COMPUTE BLUEPRINTS · PROTOCOL READY</span>
                  <h3 className="mh-editorial-title mh-serif">
                    {lang === 'id' ? 'Siap Menerima Blueprint Jupyter Notebook (.ipynb)' : 'Ready for Reproducible Jupyter Notebook Blueprints (.ipynb)'}
                  </h3>
                  <p className="mh-editorial-desc">
                    {lang === 'id'
                      ? 'Setiap repo Open R&D yang menyertakan field notebooks[] di atelier.json (path .ipynb, runtime colab/kaggle, spesifikasi GPU, dan perintah tunnel/run) akan otomatis muncul di sini lengkap dengan tombol 1-klik Open in Colab & Open in Kaggle.'
                      : 'Any Open R&D repository declaring notebooks[] inside its atelier.json (.ipynb path, colab/kaggle runtime, GPU target, and optional tunnel/run command) automatically appears here with 1-click Open in Colab & Open in Kaggle launchers.'}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

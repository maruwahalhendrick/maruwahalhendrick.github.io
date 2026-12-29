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
  papers: { num: '01', title: { en: 'Research Papers & Technical Reports', id: 'Paper Riset & Laporan Teknis' }, sub: { en: 'Peer-reviewed systems studies, model benchmarks, standalone HTML dossiers, and dated lab notes.', id: 'Studi sistem peer-reviewed, perbandingan model, laporan HTML mandiri, dan catatan lab.' }, short: { en: 'Papers', id: 'Paper' } },
  thinkpad: { num: '02', title: { en: 'Models & Benchmarks Explorer', id: 'Eksplorasi Model & Benchmark' }, sub: { en: 'Interactive ThinkPad E430 telemetry, frontier comparisons, and live protocol-synced benchmark suites.', id: 'Telemetri interaktif ThinkPad E430, perbandingan frontier, dan benchmark tersinkron protokol.' }, short: { en: 'Benchmarks', id: 'Benchmark' } },
  harness: { num: '03', title: { en: 'Agent Harnesses & Edge Engines', id: 'Harness Agen & Engine Edge' }, sub: { en: 'Deterministic offline agents, C11 inference engines, and local pipelines synced via maruwahal-atelier/v1.', id: 'Agen offline deterministik, engine inferensi C11, dan pipeline lokal tersinkron via maruwahal-atelier/v1.' }, short: { en: 'Harness', id: 'Harness' } },
  archive: { num: '04', title: { en: 'Full Works Index & Verified Archive', id: 'Indeks Karya & Arsip Terverifikasi' }, sub: { en: 'Protocol-verified Open R&D publications with interactive diagram stage and synced repositories.', id: 'Publikasi Open R&D terverifikasi protokol dengan panggung diagram interaktif dan repositori tersinkron.' }, short: { en: 'Archive', id: 'Arsip' } },
  notebooks: { num: '05', title: { en: 'Colab & Kaggle Compute Notebooks', id: 'Notebook Compute Colab & Kaggle' }, sub: { en: 'Runnable .ipynb blueprints for hosting open models on Colab/Kaggle and tunneling endpoints directly into your local harness.', id: 'Blueprint .ipynb siap jalan untuk menghosting model terbuka di Colab/Kaggle dan menghubungkan endpoint-nya ke harness lokal.' }, short: { en: 'Notebooks', id: 'Notebook' } },
};
const ORDER: StudioZoneId[] = ['papers', 'thinkpad', 'harness', 'archive', 'notebooks'];
const QUANT_TYPES = new Set(['bar-comparison', 'metric-matrix', 'line-curve']);

export default function StudioSectionModal({ zone, lang, works, artifacts, benchmarks, notes, repos, syncedAt, repoSource, onClose, onSwitchZone, onOpenWork, onOpenArtifact, onQuickInspect }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [benchTab, setBenchTab] = useState<string>('thinkpad');
  const [harnessSlug, setHarnessSlug] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const meta = META[zone];

  // Deterministic zero-hardcode routing from `works` & `atelier.json`:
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
  const eli5 = works.find((w) => w.slug === 'pi-tek-eli5-guide');
  const allNotebooks = useMemo(
    () => works.flatMap((w) => (w.notebooks || []).map((nb) => ({ ...nb, workSlug: w.slug, workTitle: w.title }))),
    [works]
  );

  useEffect(() => { if (scrollRef.current) scrollRef.current.scrollTop = 0; }, [zone]);

  const copyInstall = (cmd?: string) => {
    if (!cmd) return;
    navigator.clipboard?.writeText(cmd).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1400); });
  };

  return (
    <div className="mh-studio-modal" role="dialog" aria-modal="true" aria-label={meta.title[lang]}>
      <header className="mh-modal-bar">
        <button type="button" className="mh-modal-back" onClick={onClose}>
          {icons.back} <span>{lang === 'id' ? 'Kembali ke Studio' : 'Return to Studio'}</span> <kbd className="mh-kbd">ESC</kbd>
        </button>
        <div className="mh-modal-zone-tabs" role="tablist" aria-label="Studio zones">
          {ORDER.map((id, i) => (
            <button key={id} type="button" role="tab" aria-selected={id === zone} className={`mh-modal-tab ${id === zone ? 'active' : ''}`} onClick={() => onSwitchZone(id)}>
              <span className="mh-modal-tab-num">0{i + 1}</span> <span>{META[id].short[lang]}</span>
            </button>
          ))}
        </div>
      </header>

      <div ref={scrollRef} className="mh-modal-scroll">
        <div className="mh-modal-inner">
          <div className="mh-modal-header">
            <span className="mh-modal-kicker">STATION {meta.num} // MARUWAHAL HENDRICK OPEN R&amp;D</span>
            <h2 className="mh-modal-title mh-serif">{meta.title[lang]}</h2>
            <p className="mh-modal-sub">{meta.sub[lang]}</p>
          </div>

          {zone === 'papers' && (
            <div className="mh-modal-stack">
              <div className="mh-card-grid-2">
                {papers.map((w) => (
                  <article key={w.slug} className="mh-editorial-card">
                    <div className="mh-editorial-card-top"><span className="mh-editorial-num">{w.number} · {w.date}</span><span className="mh-editorial-stat">{w.headlineStat}</span></div>
                    <h3 className="mh-editorial-title mh-serif">{w.title[lang]}</h3>
                    <p className="mh-editorial-desc">{w.summary[lang]}</p>
                    <div className="mh-editorial-metrics">{w.keyMetrics.slice(0, 3).map((m) => <div key={m.label.en} className="mh-editorial-metric"><span>{m.label[lang]}</span><strong className="mh-tabular">{m.value}</strong></div>)}</div>
                    <div className="mh-editorial-actions">
                      <button type="button" className="mh-btn-primary" onClick={() => onOpenWork(w.slug)}>{lang === 'id' ? 'Baca Studi Lengkap' : 'Read Full Study'} {icons.external}</button>
                      {w.artifactSlug && <button type="button" className="mh-btn-secondary" onClick={() => onOpenArtifact(w.artifactSlug!)}>{lang === 'id' ? 'Buka Laporan HTML' : 'Open HTML Report'}</button>}
                    </div>
                  </article>
                ))}
              </div>
              <div className="mh-subpanel-box">
                <span className="mh-subpanel-kicker">{lang === 'id' ? 'ARTEFAK HTML MANDIRI' : 'STANDALONE INTERACTIVE HTML ARTIFACTS'}</span>
                <div className="mh-artifact-cards-row">
                  {artifacts.map((a) => (
                    <button key={a.slug} type="button" className="mh-artifact-mini-card" onClick={() => onOpenArtifact(a.slug)}>
                      <span className="mh-artifact-mini-meta">{a.fileSizeLabel} · {a.date}</span>
                      <strong className="mh-artifact-mini-title">{a.title[lang]}</strong>
                      <span className="mh-artifact-mini-desc">{a.description[lang]}</span>
                    </button>
                  ))}
                </div>
              </div>
              <LabNotesStrip notes={notes} lang={lang} syncedAt={syncedAt} repoSource={repoSource} onOpenWork={onOpenWork} />
            </div>
          )}

          {zone === 'thinkpad' && (
            <div className="mh-modal-stack">
              <div className="mh-bench-switch-row">
                <button type="button" className={`mh-bench-switch-btn ${benchTab === 'thinkpad' ? 'active' : ''}`} onClick={() => setBenchTab('thinkpad')}>{lang === 'id' ? 'ThinkPad E430 CPU-Only (4 Model Lokal)' : 'ThinkPad E430 CPU-Only (4 Local Models)'}</button>
                <button type="button" className={`mh-bench-switch-btn ${benchTab === 'nemotron' ? 'active' : ''}`} onClick={() => setBenchTab('nemotron')}>Nemotron 3.5 / Ultra vs Gemini 3.8 / 3.1</button>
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
                    <button type="button" className="mh-btn-primary" onClick={() => onOpenWork('edge-llm-thinkpad-benchmark')}>{lang === 'id' ? 'Buka Halaman Benchmark ThinkPad' : 'Open ThinkPad Benchmark Page'} {icons.external}</button>
                    <button type="button" className="mh-btn-secondary" onClick={() => onOpenWork('lfm3-pi-tek-study')}>{lang === 'id' ? 'Baca Studi LFM3-1.7B' : 'Read LFM3-1.7B Study'}</button>
                  </div>
                </>
              ) : benchTab === 'nemotron' ? (
                <>
                  <NemotronCompareExplorer lang={lang} />
                  <div className="mh-modal-cta-strip">
                    <button type="button" className="mh-btn-primary" onClick={() => onOpenWork('nemotron-gemini-compare')}>{lang === 'id' ? 'Buka Analisis & Grafik Lengkap' : 'Open Full Analysis & Charts'} {icons.external}</button>
                    <button type="button" className="mh-btn-secondary" onClick={() => onOpenArtifact('nemotron-gemini-compare')}>{lang === 'id' ? 'Lihat Laporan HTML Asli' : 'View Original HTML Report'}</button>
                  </div>
                </>
              ) : activeBenchWork ? (
                <div className="mh-harness-hero-card">
                  <span className="mh-subpanel-kicker">ATELIER/V1 PROTOCOL BENCHMARK · {activeBenchWork.date}</span>
                  <h3 className="mh-editorial-title mh-serif">{activeBenchWork.title[lang]}</h3>
                  <p className="mh-editorial-desc">{activeBenchWork.summary[lang]}</p>
                  <ProtocolVisualizer
                    visualizations={(activeBenchWork.protocolVisualizations || []).filter((v) => QUANT_TYPES.has(v.type))}
                    lang={lang}
                  />
                  <div className="mh-modal-cta-strip">
                    <button type="button" className="mh-btn-primary" onClick={() => onOpenWork(activeBenchWork.slug)}>{lang === 'id' ? 'Baca Studi Lengkap' : 'Read Full Study'} {icons.external}</button>
                    {activeBenchWork.repoUrl && <a href={activeBenchWork.repoUrl} target="_blank" rel="noopener noreferrer" className="mh-btn-secondary">GitHub Repo {icons.external}</a>}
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
                    <button key={w.slug} type="button" className={`mh-bench-switch-btn ${activeHarness.slug === w.slug ? 'active' : ''}`} onClick={() => { setHarnessSlug(w.slug); setCopied(false); }}>
                      {w.repoName || w.slug} · {w.headlineStat}
                    </button>
                  ))}
                </div>
              )}
              <div className="mh-harness-hero-card">
                <span className="mh-subpanel-kicker">{(activeHarness.repoName || activeHarness.slug).toUpperCase()} // {activeHarness.hardwareTarget}</span>
                <h3 className="mh-editorial-title mh-serif">{activeHarness.title[lang]}</h3>
                <p className="mh-editorial-desc">{activeHarness.summary[lang]}</p>
                {activeHarness.keyMetrics.length > 0 && (
                  <div className="mh-editorial-metrics">
                    {activeHarness.keyMetrics.slice(0, 3).map((m) => (
                      <div key={m.label.en} className="mh-editorial-metric"><span>{m.label[lang]}</span><strong className="mh-tabular">{m.value}</strong></div>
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
                    <button type="button" className="mh-copy-btn" onClick={() => copyInstall(activeHarness.installCmd)}>{copied ? icons.check : icons.copy} <span>{copied ? (lang === 'id' ? 'Tersalin' : 'Copied') : 'Copy CLI'}</span></button>
                  </div>
                )}
                <div className="mh-editorial-actions">
                  <button type="button" className="mh-btn-primary" onClick={() => onOpenWork(activeHarness.slug)}>{lang === 'id' ? 'Baca Dokumentasi & Grafik' : 'Read Documentation & Charts'} {icons.external}</button>
                  {activeHarness.slug === 'pi-tek-edge-agent' && eli5 && (
                    <button type="button" className="mh-btn-secondary" onClick={() => onOpenArtifact('pi-tek-eli5-storybook')}>{lang === 'id' ? 'Buka Panduan Visual ELI5 (74 KB)' : 'Open ELI5 Visual Guide (74 KB)'}</button>
                  )}
                  {activeHarness.repoUrl && <a href={activeHarness.repoUrl} target="_blank" rel="noopener noreferrer" className="mh-btn-secondary">GitHub Repo {icons.external}</a>}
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
                    <span className="mh-subpanel-kicker">PROTOCOL GATE: MARUWAHAL-ATELIER/V1 · {repos.length} VERIFIED OPEN R&amp;D REPOS</span>
                    <p className="mh-archive-repo-sub">
                      {lang === 'id'
                        ? `Opt-in ketat (portal: "maruwahal-open-rd", publish: true) · Sinkron: ${syncedAt.slice(0, 10)} UTC`
                        : `Strict opt-in (portal: "maruwahal-open-rd", publish: true) · Synced: ${syncedAt.slice(0, 10)} UTC`}
                    </p>
                  </div>
                  <div className="mh-editorial-actions">
                    <Link to="/about" className="mh-btn-secondary" onClick={onClose}>{lang === 'id' ? 'Halaman Tentang & Daftar Repo' : 'About & Full Repo List'}</Link>
                    <a href="./rss.xml" target="_blank" rel="noopener noreferrer" className="mh-btn-secondary">{icons.rss} RSS</a>
                  </div>
                </div>
              </div>
            </div>
          )}

          {zone === 'notebooks' && (
            <div className="mh-modal-stack">
              {allNotebooks.length > 0 ? (
                <div className="mh-card-grid-2">
                  {allNotebooks.map((nb) => (
                    <article key={nb.id || nb.path} className="mh-editorial-card">
                      <div className="mh-editorial-card-top">
                        <span className="mh-editorial-num">{nb.runtime.toUpperCase()}{nb.gpu ? ` · ${nb.gpu}` : ''}</span>
                        <span className="mh-editorial-stat">{nb.tunnel || 'Tunnel Endpoint'}</span>
                      </div>
                      <h3 className="mh-editorial-title mh-serif">{nb.title[lang]}</h3>
                      {nb.description && <p className="mh-editorial-desc">{nb.description[lang]}</p>}
                      {nb.connectCmd && (
                        <div className="mh-harness-cli">
                          <code>{nb.connectCmd}</code>
                          <button type="button" className="mh-copy-btn" onClick={() => copyInstall(nb.connectCmd)}>{copied ? icons.check : icons.copy} <span>{copied ? (lang === 'id' ? 'Tersalin' : 'Copied') : 'Copy'}</span></button>
                        </div>
                      )}
                      <div className="mh-editorial-actions">
                        {nb.colabUrl && <a href={nb.colabUrl} target="_blank" rel="noopener noreferrer" className="mh-btn-primary">Open in Colab {icons.external}</a>}
                        {nb.kaggleUrl && <a href={nb.kaggleUrl} target="_blank" rel="noopener noreferrer" className="mh-btn-secondary">Open in Kaggle {icons.external}</a>}
                        {nb.rawUrl && <a href={nb.rawUrl} target="_blank" rel="noopener noreferrer" className="mh-btn-secondary">.ipynb {icons.external}</a>}
                        <button type="button" className="mh-btn-secondary" onClick={() => onOpenWork(nb.workSlug)}>{lang === 'id' ? 'Repo Terkait' : 'Related Study'}</button>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="mh-harness-hero-card">
                  <span className="mh-subpanel-kicker">COLAB / KAGGLE → LOCAL HARNESS TUNNEL · PROTOCOL READY</span>
                  <h3 className="mh-editorial-title mh-serif">
                    {lang === 'id' ? 'Siap Menerima Blueprint Jupyter Notebook (.ipynb)' : 'Ready for Self-Hosted Jupyter Notebook Blueprints (.ipynb)'}
                  </h3>
                  <p className="mh-editorial-desc">
                    {lang === 'id'
                      ? 'Setiap repo Open R&D yang menyertakan field notebooks[] di atelier.json (path .ipynb, runtime colab/kaggle, spesifikasi GPU, dan perintah tunnel ke harness lokal) akan otomatis muncul di sini lengkap dengan tombol 1-klik Open in Colab & Open in Kaggle.'
                      : 'Any Open R&D repository declaring notebooks[] inside its atelier.json (.ipynb path, colab/kaggle runtime, GPU target, and local harness tunnel command) automatically appears here with 1-click Open in Colab & Open in Kaggle launchers.'}
                  </p>
                  <div className="mh-harness-cli">
                    <code>{`"notebooks": [{ "title": { "en": "Host Model on Kaggle 2xT4", "id": "..." }, "path": "notebooks/serve.ipynb", "runtime": "both", "gpu": "2x T4 30GB", "tunnel": "cloudflared" }]`}</code>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

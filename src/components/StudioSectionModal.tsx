import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { icons } from './Icons';
import BenchmarkExplorer from './BenchmarkExplorer';
import NemotronCompareExplorer from './NemotronCompareExplorer';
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
  thinkpad: { num: '02', title: { en: 'Models & Benchmarks Explorer', id: 'Eksplorasi Model & Benchmark' }, sub: { en: 'Interactive ThinkPad E430 CPU-only telemetry (4 open models) + Nemotron vs Gemini frontier comparison.', id: 'Telemetri interaktif CPU-only ThinkPad E430 (4 model) + perbandingan Nemotron vs Gemini.' }, short: { en: 'Benchmarks', id: 'Benchmark' } },
  harness: { num: '03', title: { en: 'Agent Harness & Edge Systems', id: 'Harness Agen & Sistem Edge' }, sub: { en: 'pi-tek-edge-agent: deterministic pre-execution guard, zero-RAM CLI wrappers, and 0 MB idle model proxy.', id: 'pi-tek-edge-agent: pengawal keamanan deterministik, helper CLI nol-RAM, dan proxy 0 MB idle.' }, short: { en: 'Harness', id: 'Harness' } },
  archive: { num: '04', title: { en: 'Full Works Index & GitHub Archive', id: 'Indeks Karya & Arsip GitHub' }, sub: { en: 'Verified publications with interactive diagram stage, plus live synced public repositories.', id: 'Seluruh publikasi terverifikasi dengan panggung diagram interaktif dan repositori publik tersinkron.' }, short: { en: 'Archive', id: 'Arsip' } },
};
const ORDER: StudioZoneId[] = ['papers', 'thinkpad', 'harness', 'archive'];

export default function StudioSectionModal({ zone, lang, works, artifacts, benchmarks, notes, repos, syncedAt, repoSource, onClose, onSwitchZone, onOpenWork, onOpenArtifact, onQuickInspect }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [benchTab, setBenchTab] = useState<'thinkpad' | 'nemotron'>('thinkpad');
  const [copied, setCopied] = useState(false);

  const meta = META[zone];
  const papers = works.filter((w) => w.category === 'paper');
  const piTek = works.find((w) => w.slug === 'pi-tek-edge-agent');
  const eli5 = works.find((w) => w.slug === 'pi-tek-eli5-guide');

  useEffect(() => { if (scrollRef.current) scrollRef.current.scrollTop = 0; }, [zone]);

  const copyInstall = () => {
    if (!piTek?.installCmd) return;
    navigator.clipboard?.writeText(piTek.installCmd).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1400); });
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
              </div>
              {benchTab === 'thinkpad' ? (
                <>
                  <BenchmarkExplorer models={benchmarks} lang={lang} />
                  <div className="mh-modal-cta-strip">
                    <button type="button" className="mh-btn-primary" onClick={() => onOpenWork('edge-llm-thinkpad-benchmark')}>{lang === 'id' ? 'Buka Halaman Benchmark ThinkPad' : 'Open ThinkPad Benchmark Page'} {icons.external}</button>
                    <button type="button" className="mh-btn-secondary" onClick={() => onOpenWork('lfm3-pi-tek-study')}>{lang === 'id' ? 'Baca Studi LFM3-1.7B' : 'Read LFM3-1.7B Study'}</button>
                  </div>
                </>
              ) : (
                <>
                  <NemotronCompareExplorer lang={lang} />
                  <div className="mh-modal-cta-strip">
                    <button type="button" className="mh-btn-primary" onClick={() => onOpenWork('nemotron-gemini-compare')}>{lang === 'id' ? 'Buka Analisis & Grafik Lengkap' : 'Open Full Analysis & Charts'} {icons.external}</button>
                    <button type="button" className="mh-btn-secondary" onClick={() => onOpenArtifact('nemotron-gemini-compare')}>{lang === 'id' ? 'Lihat Laporan HTML Asli' : 'View Original HTML Report'}</button>
                  </div>
                </>
              )}
            </div>
          )}

          {zone === 'harness' && piTek && (
            <div className="mh-harness-hero-card">
              <span className="mh-subpanel-kicker">THREE-LAYER OFFLINE HARNESS</span>
              <h3 className="mh-editorial-title mh-serif">{piTek.title[lang]}</h3>
              <p className="mh-editorial-desc">{piTek.summary[lang]}</p>
              <div className="mh-harness-layers">
                <div className="mh-layer-box is-green"><span className="mh-layer-tag">LAYER 1</span><strong>Deterministic Safety Guard</strong><p>{lang === 'id' ? 'Memblokir rm -rf, dd, curl|bash & flood output sebelum eksekusi (4/4 tes OOD).' : 'Pre-execution blocker stopping rm -rf, dd, curl|bash & context floods (4/4 OOD pass).'}</p></div>
                <div className="mh-layer-arrow" aria-hidden="true">→</div>
                <div className="mh-layer-box is-brass"><span className="mh-layer-tag">LAYER 2</span><strong>Zero-RAM OS CLI</strong><p>{lang === 'id' ? 'Helper native (~0.1s) untuk find-file, sys-diag, disk-top & safe-trash nol RAM model.' : 'Instant OS-native helpers (~0.1s) for find-file, sys-diag, disk-top & safe-trash with zero model RAM.'}</p></div>
                <div className="mh-layer-arrow" aria-hidden="true">→</div>
                <div className="mh-layer-box is-green"><span className="mh-layer-tag">LAYER 3</span><strong>On-Demand Proxy</strong><p>{lang === 'id' ? 'Membangunkan llama-server ~1,5 detik saat dibutuhkan lalu tidur kembali ke 0 MB setelah 5 menit.' : 'Wakes llama-server in ~1.5s on demand, auto-pins physical cores, sleeps back to 0 MB after 5 min.'}</p></div>
              </div>
              {piTek.installCmd && (
                <div className="mh-harness-cli">
                  <code>{piTek.installCmd}</code>
                  <button type="button" className="mh-copy-btn" onClick={copyInstall}>{copied ? icons.check : icons.copy} <span>{copied ? (lang === 'id' ? 'Tersalin' : 'Copied') : 'Copy CLI'}</span></button>
                </div>
              )}
              <div className="mh-editorial-actions">
                <button type="button" className="mh-btn-primary" onClick={() => onOpenWork(piTek.slug)}>{lang === 'id' ? 'Baca Dokumentasi Harness' : 'Read Harness Documentation'} {icons.external}</button>
                {eli5 && <button type="button" className="mh-btn-secondary" onClick={() => onOpenArtifact('pi-tek-eli5-storybook')}>{lang === 'id' ? 'Buka Panduan Visual ELI5 (74 KB)' : 'Open ELI5 Visual Guide (74 KB)'}</button>}
                {piTek.repoUrl && <a href={piTek.repoUrl} target="_blank" rel="noopener noreferrer" className="mh-btn-secondary">GitHub Repo {icons.external}</a>}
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
        </div>
      </div>
    </div>
  );
}

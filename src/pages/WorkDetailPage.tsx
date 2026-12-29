import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ReadingScrubber from '../components/ReadingScrubber';
import BenchmarkExplorer from '../components/BenchmarkExplorer';
import NemotronCompareExplorer from '../components/NemotronCompareExplorer';
import ProtocolVisualizer from '../components/ProtocolVisualizer';
import { DIAGRAM_CAPTIONS, WorkDiagram } from '../components/WorkDiagrams';
import { icons } from '../components/Icons';
import type { BenchmarkModelRow, Lang, SyncedRepo, WorkItem } from '../types/content';

const LABELS: Record<string, { en: string; id: string }> = {
  backToArchive: { en: 'Back to Archive', id: 'Kembali ke Arsip' },
  nextPublication: { en: 'Next Publication', id: 'Terbitan Berikutnya' },
  openRepo: { en: 'Open Repository', id: 'Buka Repositori' },
  openLive: { en: 'Open Live Site', id: 'Buka Situs Langsung' },
  viewArtifact: { en: 'View Artifact', id: 'Lihat Artefak' },
  copyBibtex: { en: 'Copy BibTeX', id: 'Salin BibTeX' },
  copyCli: { en: 'Copy CLI', id: 'Salin CLI' },
  copied: { en: 'Copied', id: 'Tersalin' },
  forensic: { en: 'Forensic', id: 'Forensik' },
};

export default function WorkDetailPage({
  lang,
  works,
  benchmarks,
}: {
  lang: Lang;
  works: WorkItem[];
  repos: SyncedRepo[];
  benchmarks: BenchmarkModelRow[];
}) {
  const { slug } = useParams<{ slug: string }>();
  const [depth, setDepth] = useState<'eli5' | 'forensic'>('eli5');
  const [activeSectionId, setActiveSectionId] = useState('');
  const [progress, setProgress] = useState(0);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const workIndex = works.findIndex((w) => w.slug === slug);
  const work = works[workIndex] ?? works[0];
  const nextWork = works[(workIndex + 1) % works.length];

  useEffect(() => {
    setDepth('eli5');
    setActiveSectionId(work?.sections[0]?.id ?? '');
  }, [work?.slug]);

  useEffect(() => {
    if (!work) return;
    const onScroll = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setProgress(Math.min(100, Math.max(0, (window.scrollY / max) * 100)));
      let current = work.sections[0]?.id ?? '';
      for (const s of work.sections) {
        const el = document.getElementById(`section-${s.id}`);
        if (el && el.getBoundingClientRect().top <= 180) current = s.id;
      }
      setActiveSectionId(current);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [work]);

  const copyText = useCallback((text: string, key: string) => {
    navigator.clipboard?.writeText(text).then(() => {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1400);
    });
  }, []);

  if (!work) return null;

  return (
    <div className="mh-work-shell">
      <header className="mh-work-title-strip">
        <span className="mh-work-number">No. {work.number} · {work.date} · {work.hardwareTarget}</span>
        <h1 className="mh-work-title">{work.title[lang]}</h1>
        <p className="mh-work-subtitle">{work.subtitle[lang]}</p>
        {work.contributors && work.contributors.length > 0 && (
          <div className="mh-contrib-strip" aria-label={lang === 'id' ? 'Kontributor' : 'Contributors'}>
            <span className="mh-contrib-label">{lang === 'id' ? 'Kontributor' : 'Contributors'}:</span>
            {work.contributors.map((c) =>
              c.url ? (
                <a key={c.github || c.name} href={c.url} target="_blank" rel="noopener noreferrer" className="mh-contrib-chip">
                  <strong>{c.name}</strong>
                  {c.role && <span>· {c.role[lang]}</span>}
                  {c.commits ? <span>({c.commits})</span> : null}
                </a>
              ) : (
                <span key={c.name} className="mh-contrib-chip">
                  <strong>{c.name}</strong>
                  {c.role && <span>· {c.role[lang]}</span>}
                </span>
              )
            )}
          </div>
        )}
        <div className="mh-key-metrics">
          {work.keyMetrics.map((m) => (
            <div key={m.label.en} className="mh-key-metric">
              <span className="mh-key-metric-label">{m.label[lang]}</span>
              <span className="mh-key-metric-value mh-tabular">{m.value}</span>
              {m.note && <span className="mh-key-metric-note">{m.note[lang]}</span>}
            </div>
          ))}
        </div>
      </header>

      <div className="mh-work-controls-bar">
        {work.sections.length > 1 && (
          <ReadingScrubber
            sections={work.sections.map((s) => ({ id: s.id, label: s.heading[lang] }))}
            activeSectionId={activeSectionId}
            progress={progress}
            onJump={(id) => document.getElementById(`section-${id}`)?.scrollIntoView({ behavior: 'smooth' })}
          />
        )}
        <div className="mh-depth-toggle-shell">
          <span className="mh-depth-label">{lang === 'id' ? 'Kedalaman' : 'Depth'}</span>
          <div className="mh-depth-toggle" role="group" aria-label="Reading depth">
            <button type="button" className={`mh-depth-btn ${depth === 'eli5' ? 'active' : ''}`} onClick={() => setDepth('eli5')}>
              ELI5
            </button>
            <button type="button" className={`mh-depth-btn ${depth === 'forensic' ? 'active' : ''}`} onClick={() => setDepth('forensic')}>
              {LABELS.forensic[lang]}
            </button>
          </div>
        </div>
      </div>

      <div className="mh-sections">
        {work.sections.map((section) => (
          <section key={section.id} id={`section-${section.id}`} className="mh-section">
            <h2 className="mh-section-heading">{section.heading[lang]}</h2>
            <p className="mh-section-body mh-depth-panel">
              {depth === 'eli5' ? section.eli5[lang] : section.forensic[lang]}
            </p>
            {section.diagramType && (
              <div className="mh-diagram-wrap">
                <div className="mh-diagram-caption">
                  {DIAGRAM_CAPTIONS[section.diagramType]?.[lang] || section.diagramType}
                </div>
                <WorkDiagram kind={section.diagramType} lang={lang} />
              </div>
            )}
            {section.codeSnippet && (
              <div className="mh-code-wrap">
                <div className="mh-code-label">
                  <span>{section.codeSnippet.label}</span>
                  <button
                    type="button"
                    className="mh-copy-btn"
                    onClick={() => copyText(section.codeSnippet!.code, section.id)}
                  >
                    {copiedKey === section.id ? icons.check : icons.copy}
                    <span>{copiedKey === section.id ? LABELS.copied[lang] : LABELS.copyCli[lang]}</span>
                  </button>
                </div>
                <pre className="mh-code-block"><code>{section.codeSnippet.code}</code></pre>
              </div>
            )}
          </section>
        ))}

        {work.protocolVisualizations && work.protocolVisualizations.some((v) => v.type !== 'callout-cards') && (
          <ProtocolVisualizer
            visualizations={work.protocolVisualizations.filter((v) => v.type !== 'callout-cards')}
            lang={lang}
          />
        )}

        {work.slug === 'edge-llm-thinkpad-benchmark' && (
          <BenchmarkExplorer models={benchmarks} lang={lang} />
        )}
        {work.slug === 'nemotron-gemini-compare' && <NemotronCompareExplorer lang={lang} />}

        {work.notebooks && work.notebooks.length > 0 && (
          <section className="mh-section mh-proto-extra">
            <span className="mh-proto-kicker">{lang === 'id' ? 'Lampiran Komputasi' : 'Compute Appendix'}</span>
            <h2 className="mh-section-heading">{lang === 'id' ? 'Notebook Siap Jalan (.ipynb)' : 'Runnable Compute Notebooks (.ipynb)'}</h2>
            <div className="mh-nb-list">
              {work.notebooks.map((nb) => (
                <div key={nb.id || nb.path} className="mh-nb-card">
                  <div className="mh-nb-head">
                    <strong>{nb.title[lang]}</strong>
                    <span className="mh-nb-meta">{nb.runtime.toUpperCase()}{nb.gpu ? ` · ${nb.gpu}` : ''}{nb.tunnel ? ` · ${nb.tunnel}` : ''}</span>
                  </div>
                  {nb.description && <p className="mh-section-body">{nb.description[lang]}</p>}
                  {nb.connectCmd && (
                    <div className="mh-code-label" style={{ marginTop: 8 }}>
                      <code>{nb.connectCmd}</code>
                      <button type="button" className="mh-copy-btn" onClick={() => copyText(nb.connectCmd!, nb.path)}>
                        {copiedKey === nb.path ? icons.check : icons.copy} {copiedKey === nb.path ? LABELS.copied[lang] : LABELS.copyCli[lang]}
                      </button>
                    </div>
                  )}
                  <div className="mh-editorial-actions" style={{ marginTop: 10 }}>
                    {nb.colabUrl && <a href={nb.colabUrl} target="_blank" rel="noopener noreferrer" className="mh-btn-primary">{lang === 'id' ? 'Buka di Colab' : 'Open in Colab'} {icons.external}</a>}
                    {nb.kaggleUrl && <a href={nb.kaggleUrl} target="_blank" rel="noopener noreferrer" className="mh-btn-secondary">{lang === 'id' ? 'Buka di Kaggle' : 'Open in Kaggle'} {icons.external}</a>}
                    {nb.rawUrl && <a href={nb.rawUrl} target="_blank" rel="noopener noreferrer" className="mh-btn-secondary">.ipynb {icons.external}</a>}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {work.futureWork && work.futureWork.length > 0 && (
          <section className="mh-section mh-proto-extra">
            <span className="mh-proto-kicker">{lang === 'id' ? 'Agenda Riset Lanjutan' : 'Open Research Directions'}</span>
            <h2 className="mh-section-heading">{lang === 'id' ? 'Pengembangan Lanjutan (Future Work)' : 'Future Work & Open Directions'}</h2>
            <div className="mh-future-list">
              {work.futureWork.map((fw, idx) => (
                <article key={fw.id || idx} className="mh-future-card">
                  <div className="mh-nb-head">
                    <h3 className="mh-serif">
                      <span className="mh-folio-num">{String(idx + 1).padStart(2, '0')}</span> {fw.title[lang]}
                    </h3>
                    <span className="mh-nb-meta">
                      {({
                        exploratory: lang === 'id' ? 'EKSPLORATIF' : 'EXPLORATORY',
                        optimization: lang === 'id' ? 'OPTIMASI' : 'OPTIMIZATION',
                        'open-problem': lang === 'id' ? 'MASALAH TERBUKA' : 'OPEN PROBLEM',
                        replication: lang === 'id' ? 'REPLIKASI' : 'REPLICATION',
                        extension: lang === 'id' ? 'EKSTENSI' : 'EXTENSION',
                      } as Record<string, string>)[fw.scope || 'exploratory'] || (fw.scope || 'exploratory').toUpperCase()}
                      {fw.openForContributors ? (lang === 'id' ? ' · TERBUKA UNTUK KONTRIBUTOR' : ' · OPEN FOR CONTRIBUTORS') : ''}
                    </span>
                  </div>
                  <p className="mh-section-body">{fw.detail[lang]}</p>
                </article>
              ))}
            </div>
          </section>
        )}
      </div>

      <div className="mh-utility-bar">
        {work.repoUrl && (
          <a href={work.repoUrl} target="_blank" rel="noopener noreferrer" className="mh-util-link">
            {icons.external} {LABELS.openRepo[lang]}
          </a>
        )}
        {work.liveUrl && (
          <a href={work.liveUrl} target="_blank" rel="noopener noreferrer" className="mh-util-link">
            {icons.external} {LABELS.openLive[lang]}
          </a>
        )}
        {work.artifactSlug && (
          <Link to={`/artifacts/${work.artifactSlug}`} className="mh-util-link">
            {icons.external} {LABELS.viewArtifact[lang]}
          </Link>
        )}
        {work.bibtex && (
          <button type="button" className="mh-copy-btn" onClick={() => copyText(work.bibtex!, 'bib')}>
            {copiedKey === 'bib' ? icons.check : icons.copy} {copiedKey === 'bib' ? LABELS.copied[lang] : LABELS.copyBibtex[lang]}
          </button>
        )}
        {work.installCmd && (
          <button type="button" className="mh-copy-btn" onClick={() => copyText(work.installCmd!, 'cli')}>
            {copiedKey === 'cli' ? icons.check : icons.copy} {copiedKey === 'cli' ? LABELS.copied[lang] : LABELS.copyCli[lang]}
          </button>
        )}
      </div>

      <nav className="mh-bottom-nav">
        <Link to="/" className="mh-nav-link">{icons.back} {LABELS.backToArchive[lang]}</Link>
        {nextWork && (
          <Link to={`/work/${nextWork.slug}`} className="mh-nav-link">
            {LABELS.nextPublication[lang]}: {nextWork.title[lang]} {icons.external}
          </Link>
        )}
      </nav>
    </div>
  );
}

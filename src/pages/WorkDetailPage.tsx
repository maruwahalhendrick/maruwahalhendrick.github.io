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
      <ReadingScrubber
        sections={work.sections.map((s) => ({ id: s.id, label: s.heading[lang] }))}
        activeSectionId={activeSectionId}
        progress={progress}
        onJump={(id) => document.getElementById(`section-${id}`)?.scrollIntoView({ behavior: 'smooth' })}
      />

      <header className="mh-work-title-strip">
        <span className="mh-work-number">{work.number} · {work.date}</span>
        <h1 className="mh-work-title">{work.title[lang]}</h1>
        <p className="mh-work-subtitle">{work.subtitle[lang]}</p>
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

      <div className="mh-depth-toggle-shell">
        <span className="mh-depth-label">DEPTH</span>
        <div className="mh-depth-toggle" role="group" aria-label="Reading depth">
          <button type="button" className={`mh-depth-btn ${depth === 'eli5' ? 'active' : ''}`} onClick={() => setDepth('eli5')}>
            ELI5
          </button>
          <button type="button" className={`mh-depth-btn ${depth === 'forensic' ? 'active' : ''}`} onClick={() => setDepth('forensic')}>
            {LABELS.forensic[lang]}
          </button>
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

        {work.protocolVisualizations && work.protocolVisualizations.length > 0 && (
          <ProtocolVisualizer visualizations={work.protocolVisualizations} lang={lang} />
        )}

        {(work.slug === 'edge-llm-thinkpad-benchmark' || work.slug === 'lfm3-pi-tek-study') && (
          <BenchmarkExplorer models={benchmarks} lang={lang} />
        )}
        {work.slug === 'nemotron-gemini-compare' && <NemotronCompareExplorer lang={lang} />}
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

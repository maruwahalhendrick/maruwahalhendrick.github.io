import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { Flip } from 'gsap/Flip';
import ReadingScrubber from '../components/ReadingScrubber';
import BenchmarkExplorer from '../components/BenchmarkExplorer';
import {
  BenchmarkModelRow,
  Lang,
  SyncedRepo,
  WorkItem,
} from '../types/content';

gsap.registerPlugin(Flip);

const t = (lang: Lang, key: string) => {
  const dict: Record<string, { en: string; id: string }> = {
    backToArchive: { en: 'Back to Archive', id: 'Kembali ke Arsip' },
    nextPublication: { en: 'Next Publication', id: 'Terbitan Berikutnya' },
    openRepo: { en: 'Open Repository', id: 'Buka Repositori' },
    openLive: { en: 'Open Live Site', id: 'Buka Situs Langsung' },
    viewArtifact: { en: 'View Artifact', id: 'Lihat Artefak' },
    copyBibtex: { en: 'Copy BibTeX', id: 'Salin BibTeX' },
    copyCli: { en: 'Copy CLI', id: 'Salin CLI' },
    copied: { en: 'Copied', id: 'Tersalin' },
    eli5Label: { en: 'ELI5', id: 'ELI5' },
    forensicLabel: { en: 'Forensic', id: 'Forensik' },
    relatedArtifact: { en: 'Related artifact', id: 'Artefak terkait' },
  };
  return dict[key]?.[lang] || key;
};

import { icons } from '../components/Icons';

// Inline SVG diagrams (crisp, no emojis)
const DiagramRamCurve = () => (
  <svg width="100%" height="140" viewBox="0 0 400 140" role="img" aria-label="RAM curve diagram">
    <polyline points="20,120 90,100 180,60 260,45 340,50 380,65" fill="none" stroke="var(--mh-brass)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="20" cy="120" r="3" fill="var(--mh-brass)" />
    <circle cx="380" cy="65" r="3" fill="var(--mh-brass)" />
    <text x="10" y="135" fontFamily="var(--mh-font-mono)" fontSize="10" fill="var(--mh-ink-muted)">Idle</text>
    <text x="365" y="135" fontFamily="var(--mh-font-mono)" fontSize="10" fill="var(--mh-ink-muted)">Peak</text>
  </svg>
);

const DiagramLatencyBars = () => (
  <svg width="100%" height="140" viewBox="0 0 400 140" role="img" aria-label="Latency bars diagram">
    <rect x="60" y="110" width="40" height="25" fill="var(--mh-emerald)" />
    <rect x="140" y="90" width="40" height="45" fill="var(--mh-emerald)" />
    <rect x="220" y="70" width="40" height="65" fill="var(--mh-brass)" />
    <rect x="300" y="80" width="40" height="55" fill="var(--mh-emerald)" />
    <text x="80" y="130" fontFamily="var(--mh-font-mono)" fontSize="10" fill="var(--mh-ink-muted)" textAnchor="middle">LFM3</text>
    <text x="160" y="130" fontFamily="var(--mh-font-mono)" fontSize="10" fill="var(--mh-ink-muted)" textAnchor="middle">Qwen3</text>
    <text x="240" y="130" fontFamily="var(--mh-font-mono)" fontSize="10" fill="var(--mh-ink-muted)" textAnchor="middle">Gemma</text>
    <text x="320" y="130" fontFamily="var(--mh-font-mono)" fontSize="10" fill="var(--mh-ink-muted)" textAnchor="middle">Qwen3.5</text>
  </svg>
);

const DiagramThreeLayer = () => (
  <svg width="100%" height="140" viewBox="0 0 400 140" role="img" aria-label="Three-layer architecture diagram">
    <rect x="120" y="25" width="160" height="55" fill="none" stroke="var(--mh-ink-border)" strokeWidth="1" rx="3" />
    <text x="200" y="55" fontFamily="var(--mh-font-mono)" fontSize="11" fill="var(--mh-ink)" textAnchor="middle">Layer 3 — On-demand Model Proxy</text>
    <rect x="120" y="90" width="160" height="35" fill="none" stroke="var(--mh-emerald)" strokeWidth="1" rx="3" />
    <text x="200" y="112" fontFamily="var(--mh-font-mono)" fontSize="11" fill="var(--mh-emerald)" textAnchor="middle">Layer 2 — Zero-RAM Helpers</text>
    <text x="200" y="15" fontFamily="var(--mh-font-mono)" fontSize="10" fill="var(--mh-ink-muted)" textAnchor="middle">Layer 1 — Deterministic Guard</text>
    <path d="M200 80 L200 92" stroke="var(--mh-emerald)" strokeWidth="2" />
    <path d="M200 15 L200 27" stroke="var(--mh-ink-border)" strokeWidth="2" />
  </svg>
);

const DiagramAvxPenalty = () => (
  <svg width="100%" height="140" viewBox="0 0 400 140" role="img" aria-label="AVX penalty diagram">
    <rect x="60" y="100" width="60" height="25" fill="var(--mh-emerald)" />
    <text x="90" y="132" fontFamily="var(--mh-font-mono)" fontSize="10" fill="var(--mh-ink-muted)" textAnchor="middle">Physical cores</text>
    <rect x="170" y="75" width="60" height="50" fill="var(--mh-brass)" />
    <text x="200" y="132" fontFamily="var(--mh-font-mono)" fontSize="10" fill="var(--mh-ink-muted)" textAnchor="middle">SMT / HT on</text>
    <rect x="280" y="60" width="60" height="65" fill="var(--mh-brass)" />
    <text x="310" y="132" fontFamily="var(--mh-font-mono)" fontSize="10" fill="var(--mh-ink-muted)" textAnchor="middle">Prefill HT</text>
    <text x="200" y="35" fontFamily="var(--mh-font-mono)" fontSize="11" fill="var(--mh-ink-muted)" textAnchor="middle">Slowdown: +13% to +67%</text>
  </svg>
);

const DiagramMotionGrid = () => (
  <svg width="100%" height="140" viewBox="0 0 400 140" role="img" aria-label="Motion grid diagram">
    <g>
      {[0, 1, 2, 3, 4].map((i) => (
        <rect key={i} x={40 + i * 70} y={40} width="10" height="10" fill="var(--mh-brass)" />
      ))}
      {[0, 1, 2, 3, 4].map((i) => (
        <rect key={`r${i}`} x={40 + i * 70} y={90} width="10" height="10" fill="var(--mh-emerald)" />
      ))}
    </g>
    <text x="200" y="125" fontFamily="var(--mh-font-mono)" fontSize="10" fill="var(--mh-ink-muted)" textAnchor="middle">Astrolabe grid — deterministic seed placement</text>
  </svg>
);

const DIAGRAM_COMPONENTS: Record<string, React.ComponentType<{}>> = {
  'ram-curve': DiagramRamCurve,
  'latency-bars': DiagramLatencyBars,
  'three-layer': DiagramThreeLayer,
  'avx-penalty': DiagramAvxPenalty,
  'motion-grid': DiagramMotionGrid,
};

type Props = {
  lang: Lang;
  works: WorkItem[];
  repos: SyncedRepo[];
  benchmarks: BenchmarkModelRow[];
};

export default function WorkDetailPage({
  lang,
  works,
  repos,
  benchmarks,
}: Props) {
  const { slug } = useParams<{ slug: string }>();
  const work = works.find((w) => w.slug === slug);
  const workIndex = works.findIndex((w) => w.slug === slug);
  const nextWork = workIndex >= 0 && workIndex + 1 < works.length ? works[workIndex + 1] : null;

  const [depth, setDepth] = useState<'eli5' | 'forensic'>('eli5');
  const [copyIcon, setCopyIcon] = useState<'copy' | 'check'>('copy');
  const [copyLabel, setCopyLabel] = useState<string>(t(lang, 'copyCli'));
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeSectionId, setActiveSectionId] = useState<string>(
    work?.sections[0]?.id || ''
  );

  const containerRef = useRef<HTMLDivElement>(null);
  const sectionRefs = useRef<Map<string, HTMLElement>>(new Map());

  // Scroll progress + active section tracking
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onScroll = () => {
      const scrollTop = el.scrollTop;
      const scrollHeight = el.scrollHeight;
      const clientHeight = el.clientHeight;
      const progress = scrollHeight > clientHeight ? (scrollTop / (scrollHeight - clientHeight)) * 100 : 0;
      setScrollProgress(progress);

      let nearestId: string | null = null;
      let nearestTop = 300;
      sectionRefs.current.forEach((refEl, sectionId) => {
        const rect = refEl.getBoundingClientRect();
        const containerRect = el.getBoundingClientRect();
        const offsetTop = rect.top - containerRect.top;
        if (offsetTop >= -100 && offsetTop < nearestTop) {
          nearestId = sectionId;
          nearestTop = offsetTop;
        }
      });
      if (nearestId) setActiveSectionId(nearestId);
    };
    onScroll();
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, [work]);

  // Smooth depth transition without absolute-positioning overlap
  useGSAP(
    () => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced) return;
      gsap.fromTo(
        '.mh-depth-panel',
        { opacity: 0, y: 8 },
        { opacity: 1, y: 0, duration: 0.3, stagger: 0.04, ease: 'power2.out' }
      );
    },
    { scope: containerRef, dependencies: [depth] }
  );

  // Camera Entry Reveal on title strip (always settles visibly at opacity 1)
  useGSAP(
    () => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced) return;
      gsap.fromTo(
        '.mh-work-title-strip',
        { opacity: 0, y: 18 },
        { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' }
      );
    },
    { scope: containerRef, dependencies: [slug] }
  );

  const handleDepthToggle = useCallback(() => {
    setDepth((d) => (d === 'eli5' ? 'forensic' : 'eli5'));
  }, []);

  const handleCopyText = useCallback(
    (text: string, labelKey: 'copyCli' | 'copyBibtex') => {
      if (!text) return;
      navigator.clipboard.writeText(text).then(() => {
        setCopyIcon('check');
        setCopyLabel(t(lang, 'copied'));
        setTimeout(() => {
          setCopyIcon('copy');
          setCopyLabel(t(lang, labelKey));
        }, 1200);
      });
    },
    [lang, t]
  );

  if (!work) {
    return (
      <div className="mh-page-shell mh-work-shell">
        <p>{lang === 'id' ? 'Karya tidak ditemukan.' : 'Work not found.'}</p>
      </div>
    );
  }

  const sectionsForScrubber = work.sections.map((s) => ({
    id: s.id,
    label: s.heading[lang],
  }));

  const DiagramComp = DIAGRAM_COMPONENTS[work.visualKind || ''];

  return (
    <div className="mh-page-shell mh-work-shell" ref={containerRef}>
      <ReadingScrubber
        sections={sectionsForScrubber}
        activeSectionId={activeSectionId}
        progress={scrollProgress}
        onJump={(id) => {
          const refEl = sectionRefs.current.get(id);
          if (refEl && containerRef.current) {
            const offset = refEl.getBoundingClientRect().top + containerRef.current.scrollTop;
            containerRef.current.scrollTo({ top: offset - 80, behavior: 'smooth' });
          }
        }}
      />

      <header className="mh-work-title-strip">
        <span className="mh-work-number">{work.number}</span>
        <h1 className="mh-work-title">{work.title[lang]}</h1>
        <p className="mh-work-subtitle">{work.subtitle[lang]}</p>
        <div className="mh-key-metrics">
          {work.keyMetrics.map((m) => (
            <div key={m.label.en} className="mh-key-metric">
              <span className="mh-key-metric-label">{m.label[lang]}</span>
              <span className="mh-key-metric-value">{m.value}</span>
              {m.note && <span className="mh-key-metric-note">{m.note[lang]}</span>}
            </div>
          ))}
        </div>
      </header>

      {/* Dual-Depth Toggle */}
      <div className="mh-depth-toggle-shell">
        <div className="mh-depth-toggle" role="group" aria-label={t(lang, 'eli5Label') + ' / ' + t(lang, 'forensicLabel')}>
          <span className="mh-depth-label">{lang === 'id' ? 'Kedalaman' : 'Depth'}</span>
          <div className="mh-depth-switch">
            <div className="mh-depth-track" />
            <div className={`mh-depth-slide ${depth === 'forensic' ? 'forensic' : ''}`} />
            <button
              type="button"
              className={`mh-depth-btn ${depth === 'eli5' ? 'active' : ''}`}
              onClick={() => setDepth('eli5')}
              aria-pressed={depth === 'eli5'}
            >
              {t(lang, 'eli5Label')}
            </button>
            <button
              type="button"
              className={`mh-depth-btn ${depth === 'forensic' ? 'active' : ''}`}
              onClick={() => setDepth('forensic')}
              aria-pressed={depth === 'forensic'}
            >
              {t(lang, 'forensicLabel')}
            </button>
          </div>
        </div>
      </div>

      {/* Scrollytelling sections */}
      <div className="mh-sections">
        {work.sections.map((section) => {
          const snippet = section.codeSnippet;
          const SectionDiagram = section.diagramType ? DIAGRAM_COMPONENTS[section.diagramType] : undefined;
          return (
          <section
            key={section.id}
            className="mh-section"
            ref={(el) => {
              if (el) sectionRefs.current.set(section.id, el);
            }}
          >
            <h2 className="mh-section-heading">{section.heading[lang]}</h2>
            <div
              className="mh-depth-panel mh-section-body"
              key={`${section.id}-${depth}`}
            >
              {depth === 'eli5' ? section.eli5[lang] : section.forensic[lang]}
            </div>
            {section.diagramType && SectionDiagram && (
              <div className="mh-diagram-wrap">
                <div className="mh-diagram-caption">{section.diagramType}</div>
                <SectionDiagram />
              </div>
            )}
            {snippet ? (
              <div className="mh-code-wrap">
                <div className="mh-code-label">
                  {snippet.label}
                  <button
                    type="button"
                    className="mh-copy-btn"
                    onClick={() =>
                      handleCopyText(snippet.code, 'copyCli')
                    }
                    aria-label={
                      copyIcon === 'copy' ? t(lang, 'copyCli') : t(lang, 'copied')
                    }
                  >
                    {copyIcon === 'copy' ? icons.copy : icons.check}
                  </button>
                </div>
                <pre className="mh-code-block"><code>{snippet.code}</code></pre>
              </div>
            ) : null}
          </section>
          );
        })}

        {/* Benchmark Explorer for specific works */}
        {(work.slug === 'edge-llm-thinkpad-benchmark' || work.slug === 'lfm3-pi-tek-study') && (
          <BenchmarkExplorer models={benchmarks} lang={lang} />
        )}
      </div>

      {/* Utility Bar */}
      <div className="mh-utility-bar">
        {work.repoUrl && (
          <a href={work.repoUrl} target="_blank" rel="noopener noreferrer" className="mh-util-link">
            {icons.external} {t(lang, 'openRepo')}
          </a>
        )}
        {work.liveUrl && (
          <a href={work.liveUrl} target="_blank" rel="noopener noreferrer" className="mh-util-link">
            {icons.external} {t(lang, 'openLive')}
          </a>
        )}
        {work.artifactSlug && (
          <Link to={`/artifacts/${work.artifactSlug}`} className="mh-util-link">
            {icons.external} {t(lang, 'viewArtifact')}
          </Link>
        )}
        {work.bibtex && (
          <button
            type="button"
            className="mh-copy-btn"
            onClick={() => {
              const bib = work.bibtex;
              if (bib) handleCopyText(bib, 'copyBibtex');
            }}
            aria-label={
              copyIcon === 'check' ? t(lang, 'copied') : t(lang, 'copyBibtex')
            }
          >
            {copyIcon === 'check' ? icons.check : icons.copy} {t(lang, 'copyBibtex')}
          </button>
        )}
        {work.installCmd && (
          <button
            type="button"
            className="mh-copy-btn"
            onClick={() => {
              const cmd = work.installCmd;
              if (cmd) handleCopyText(cmd, 'copyCli');
            }}
            aria-label={copyIcon === 'check' ? t(lang, 'copied') : t(lang, 'copyCli')}
          >
            {copyIcon === 'check' ? icons.check : icons.copy} {t(lang, 'copyCli')}
          </button>
        )}
      </div>

      {/* Bottom navigation */}
      <nav className="mh-bottom-nav">
        <Link to="/" className="mh-nav-link">
          {icons.back} {t(lang, 'backToArchive')}
        </Link>
        {nextWork && (
          <Link to={`/work/${nextWork.slug}`} className="mh-nav-link">
            {t(lang, 'nextPublication')}: {nextWork.title[lang]} {icons.external}
          </Link>
        )}
      </nav>
    </div>
  );
}

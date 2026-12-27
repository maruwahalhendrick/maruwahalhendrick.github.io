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

// High-contrast crisp white SVG diagrams for WorkDetailPage (zero text-over-line overlap)
const DiagramRamCurve = () => (
  <svg width="100%" viewBox="0 0 560 190" role="img" aria-label="RAM curve diagram">
    <rect width="560" height="190" fill="#FFFFFF" rx="3" />
    <g stroke="#E6E4DD" strokeWidth="1">
      <line x1="60" y1="36" x2="530" y2="36" />
      <line x1="60" y1="86" x2="530" y2="86" />
      <line x1="60" y1="136" x2="530" y2="136" />
    </g>
    <line x1="60" y1="28" x2="60" y2="148" stroke="#0A180F" strokeWidth="1.4" />
    <line x1="60" y1="148" x2="530" y2="148" stroke="#0A180F" strokeWidth="1.4" />
    <text x="52" y="40" fontFamily="JetBrains Mono, monospace" fontSize="10" fill="#475569" textAnchor="end">4.0 GB</text>
    <text x="52" y="90" fontFamily="JetBrains Mono, monospace" fontSize="10" fill="#475569" textAnchor="end">2.5 GB</text>
    <text x="52" y="140" fontFamily="JetBrains Mono, monospace" fontSize="10" fill="#475569" textAnchor="end">1.0 GB</text>
    <path d="M 80 126 C 180 112, 290 74, 410 56 L 510 44" fill="none" stroke="#8A6229" strokeWidth="2.4" strokeDasharray="5 4" />
    <path d="M 80 132 C 180 124, 290 112, 410 108 L 510 105" fill="none" stroke="#086B3E" strokeWidth="2.8" />
    <circle cx="410" cy="56" r="4.5" fill="#8A6229" />
    <circle cx="410" cy="108" r="5" fill="#086B3E" />
    <text x="315" y="44" fontFamily="JetBrains Mono, monospace" fontSize="10.5" fontWeight="600" fill="#6B4815">Default -c 4096: 3.23 GB</text>
    <text x="295" y="128" fontFamily="JetBrains Mono, monospace" fontSize="10.5" fontWeight="700" fill="#086B3E">Optimal --cache-ram 0: 1.95 GB</text>
    <text x="80" y="170" fontFamily="JetBrains Mono, monospace" fontSize="10" fill="#475569">Idle</text>
    <text x="510" y="170" fontFamily="JetBrains Mono, monospace" fontSize="10" fill="#475569" textAnchor="end">20-Prompt Session Peak</text>
  </svg>
);

const DiagramLatencyBars = () => (
  <svg width="100%" viewBox="0 0 560 190" role="img" aria-label="CPU throughput bars diagram">
    <rect width="560" height="190" fill="#FFFFFF" rx="3" />
    <line x1="44" y1="146" x2="520" y2="146" stroke="#0A180F" strokeWidth="1.4" />
    {[
      { name: 'Qwen3-1.7B', val: '7.61 t/s', h: 102, x: 76, color: '#086B3E' },
      { name: 'LFM3-1.7B', val: '7.02 t/s', h: 94, x: 192, color: '#086B3E' },
      { name: 'Qwen3.5-2B', val: '5.82 t/s', h: 78, x: 308, color: '#1E5B3D' },
      { name: 'Gemma 4 E2B', val: '4.44 t/s', h: 60, x: 424, color: '#8A6229' },
    ].map((b) => (
      <g key={b.name}>
        <rect x={b.x} y={146 - b.h} width="72" height={b.h} rx="2" fill={b.color} />
        <text x={b.x + 36} y={146 - b.h - 8} fontFamily="JetBrains Mono, monospace" fontSize="10.5" fontWeight="700" fill="#0A180F" textAnchor="middle">{b.val}</text>
        <text x={b.x + 36} y={168} fontFamily="JetBrains Mono, monospace" fontSize="10.5" fontWeight="600" fill="#0A180F" textAnchor="middle">{b.name}</text>
      </g>
    ))}
  </svg>
);

const DiagramThreeLayer = () => (
  <svg width="100%" viewBox="0 0 560 190" role="img" aria-label="Three-layer architecture diagram">
    <rect width="560" height="190" fill="#FFFFFF" rx="3" />
    <rect x="24" y="42" width="150" height="104" rx="4" fill="#EEF7F2" stroke="#086B3E" strokeWidth="1.6" />
    <text x="99" y="74" fontFamily="JetBrains Mono, monospace" fontSize="10" fontWeight="700" fill="#086B3E" textAnchor="middle">LAYER 1</text>
    <text x="99" y="98" fontFamily="JetBrains Mono, monospace" fontSize="11.5" fontWeight="700" fill="#0A180F" textAnchor="middle">Safety Guard</text>
    <text x="99" y="120" fontFamily="JetBrains Mono, monospace" fontSize="9.5" fill="#334155" textAnchor="middle">Pre-exec blocker</text>

    <line x1="174" y1="94" x2="202" y2="94" stroke="#0A180F" strokeWidth="1.6" />
    <polygon points="202,90 210,94 202,98" fill="#0A180F" />

    <rect x="210" y="42" width="140" height="104" rx="4" fill="#FAF6EE" stroke="#8A6229" strokeWidth="1.6" />
    <text x="280" y="74" fontFamily="JetBrains Mono, monospace" fontSize="10" fontWeight="700" fill="#6B4815" textAnchor="middle">LAYER 2</text>
    <text x="280" y="98" fontFamily="JetBrains Mono, monospace" fontSize="11.5" fontWeight="700" fill="#0A180F" textAnchor="middle">Zero-RAM CLI</text>
    <text x="280" y="120" fontFamily="JetBrains Mono, monospace" fontSize="9.5" fill="#334155" textAnchor="middle">OS-native tools</text>

    <line x1="350" y1="94" x2="378" y2="94" stroke="#0A180F" strokeWidth="1.6" />
    <polygon points="378,90 386,94 378,98" fill="#0A180F" />

    <rect x="386" y="42" width="150" height="104" rx="4" fill="#EEF7F2" stroke="#086B3E" strokeWidth="1.6" />
    <text x="461" y="74" fontFamily="JetBrains Mono, monospace" fontSize="10" fontWeight="700" fill="#086B3E" textAnchor="middle">LAYER 3</text>
    <text x="461" y="98" fontFamily="JetBrains Mono, monospace" fontSize="11.5" fontWeight="700" fill="#0A180F" textAnchor="middle">On-Demand Proxy</text>
    <text x="461" y="120" fontFamily="JetBrains Mono, monospace" fontSize="9.5" fill="#334155" textAnchor="middle">0 MB idle RAM</text>
  </svg>
);

const DiagramAvxPenalty = () => (
  <svg width="100%" viewBox="0 0 560 196" role="img" aria-label="Sandy Bridge AVX1 slowdown comparison">
    <rect width="560" height="196" fill="#FFFFFF" rx="3" />
    <text x="280" y="22" fontFamily="JetBrains Mono, monospace" fontSize="11.5" fontWeight="700" fill="#0A180F" textAnchor="middle">Latency Impact on Sandy Bridge AVX1 (Lower is Faster)</text>
    <line x1="48" y1="152" x2="512" y2="152" stroke="#0A180F" strokeWidth="1.4" />
    {[
      { label: 'Physical Cores (2t)', val: 'Baseline', h: 46, x: 86, color: '#086B3E' },
      { label: 'HT Prefill (-tb 4)', val: '+13% slower', h: 66, x: 236, color: '#8A6229' },
      { label: 'Speculative Decode', val: '+67% slower', h: 86, x: 386, color: '#6B4815' },
    ].map((b) => (
      <g key={b.label}>
        <rect x={b.x} y={152 - b.h} width="88" height={b.h} rx="2" fill={b.color} />
        <text x={b.x + 44} y={152 - b.h - 10} fontFamily="JetBrains Mono, monospace" fontSize="10" fontWeight="700" fill="#0A180F" textAnchor="middle">{b.val}</text>
        <text x={b.x + 44} y={174} fontFamily="JetBrains Mono, monospace" fontSize="10" fontWeight="600" fill="#0A180F" textAnchor="middle">{b.label}</text>
      </g>
    ))}
  </svg>
);

const DiagramMotionGrid = () => (
  <svg width="100%" viewBox="0 0 560 190" role="img" aria-label="Deterministic motion grid diagram">
    <rect width="560" height="190" fill="#FFFFFF" rx="3" />
    <g>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <circle key={i} cx={80 + i * 80} cy={62} r="10" fill="#EEF7F2" stroke="#086B3E" strokeWidth="1.8" />
      ))}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect key={`r${i}`} x={72 + i * 80} y={106} width="16" height="16" rx="2" fill="#FAF6EE" stroke="#8A6229" strokeWidth="1.8" />
      ))}
    </g>
    <text x="280" y="162" fontFamily="JetBrains Mono, monospace" fontSize="10.5" fontWeight="600" fill="#0A180F" textAnchor="middle">Seeded deterministic placement — identical frames on every seek</text>
  </svg>
);

const DIAGRAM_COMPONENTS: Record<string, React.ComponentType<{}>> = {
  'ram-curve': DiagramRamCurve,
  'latency-bars': DiagramLatencyBars,
  'three-layer': DiagramThreeLayer,
  'avx-penalty': DiagramAvxPenalty,
  'motion-grid': DiagramMotionGrid,
  'eli5-cards': DiagramThreeLayer,
  'lora-curve': DiagramRamCurve,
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

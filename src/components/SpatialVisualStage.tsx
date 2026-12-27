import { useEffect, useRef, useCallback } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { Flip } from 'gsap/Flip';
import {
  WorkItem,
  SyncedRepo,
  Lang,
} from '../types/content';

gsap.registerPlugin(Flip);

const t = (lang: Lang, key: string) => {
  const dict: Record<string, { en: string; id: string }> = {
    expand: { en: 'Expand Stage / Center Focus', id: 'Perbesar Panggung / Fokus Tengah' },
    close: { en: 'Close Stage', id: 'Tutup Panggung' },
    readPaper: { en: 'Read paper', id: 'Baca paper' },
    openReport: { en: 'Open interactive report', id: 'Buka laporan interaktif' },
    syncedRepo: { en: 'Synced repo stars', id: 'Bintang repo sinkron' },
  };
  return dict[key][lang];
};

import { icons } from './Icons';

type Props = {
  work: WorkItem;
  syncedRepo?: SyncedRepo;
  lang: Lang;
  expanded: boolean;
  onToggleExpand: () => void;
  onOpenWork: (slug: string) => void;
  onOpenArtifact?: (artifactSlug: string) => void;
};

const getDiagramSvg = (kind: string) => {
  switch (kind) {
    case 'ram-curve':
      return ramCurveSvg();
    case 'three-layer':
      return threeLayerSvg();
    case 'latency-bars':
      return latencyBarsSvg();
    case 'eli5-cards':
      return eli5CardsSvg();
    case 'lora-curve':
      return loraCurveSvg();
    case 'astrolabe-grid':
      return astrolabeGridSvg();
    default:
      return ramCurveSvg();
  }
};

// RAM curve diagram (ThinkPad E430 RAM vs quantization)
const ramCurveSvg = () => `
<svg width="640" height="340" viewBox="0 0 640 340" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="ThinkPad E430 RAM vs quantization curve">
  <defs>
    <linearGradient id="ramGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#B78946" stop-opacity="0.9"/>
      <stop offset="100%" stop-color="#086B3E" stop-opacity="0.85"/>
    </linearGradient>
    <filter id="ramGlow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="3" result="blur"/>
      <feComposite in="SourceGraphic" in2="blur" operator="over"/>
    </filter>
  </defs>
  <rect width="640" height="340" fill="#0E2B1A" rx="4"/>
  <text x="20" y="30" fill="#EBE4D2" font-family="JetBrains Mono, monospace" font-size="12" font-weight="600" letter-spacing="0.06em">ThinkPad E430 — RAM vs quantization curve</text>
  <text x="20" y="46" fill="#B78946" font-family="JetBrains Mono, monospace" font-size="11">Q4_K_M curve · 5.63 GiB ceiling · i5-2520M Sandy Bridge</text>
  <!-- axes -->
  <line x1="60" y1="280" x2="600" y2="280" stroke="#B78946" stroke-width="1.5"/>
  <line x1="60" y1="280" x2="60" y2="60" stroke="#B78946" stroke-width="1.5"/>
  <text x="580" y="310" fill="#EBE4D2" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="end">Model size (GB)</text>
  <text x="30" y="70" fill="#EBE4D2" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="end">RAM (GB)</text>
  <!-- quantization curve -->
  <path d="M 60 260 Q 200 200 340 140 T 600 90" fill="none" stroke="url(#ramGrad)" stroke-width="3" filter="url(#ramGlow)"/>
  <circle cx="340" cy="140" r="6" fill="#EBE4D2"/>
  <!-- Q4_K_M callout -->
  <text x="360" y="130" fill="#EBE4D2" font-family="JetBrains Mono, monospace" font-size="11">Q4_K_M</text>
  <text x="360" y="148" fill="#B78946" font-family="JetBrains Mono, monospace" font-size="11">3.1 GB</text>
  <line x1="340" y1="140" x2="360" y2="140" stroke="#EBE4D2" stroke-width="1"/>
  <!-- Optimal callout -->
  <text x="200" y="220" fill="#EBE4D2" font-family="JetBrains Mono, monospace" font-size="11">Optimal</text>
  <text x="200" y="238" fill="#086B3E" font-family="JetBrains Mono, monospace" font-size="11">1.95 GB</text>
  <line x1="200" y1="200" x2="200" y2="238" stroke="#086B3E" stroke-width="1"/>
</svg>
`;

// Three-layer architecture schematic
const threeLayerSvg = () => `
<svg width="640" height="340" viewBox="0 0 640 340" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Pi-Tek Three-Layer Architecture schematic">
  <defs>
    <linearGradient id="layerGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#086B3E" stop-opacity="0.9"/>
      <stop offset="50%" stop-color="#B78946" stop-opacity="0.85"/>
      <stop offset="100%" stop-color="#086B3E" stop-opacity="0.9"/>
    </linearGradient>
    <filter id="layerGlow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="2" result="blur"/>
      <feComposite in="SourceGraphic" in2="blur" operator="over"/>
    </filter>
  </defs>
  <rect width="640" height="340" fill="#0E2B1A" rx="4"/>
  <text x="20" y="30" fill="#EBE4D2" font-family="JetBrains Mono, monospace" font-size="12" font-weight="600" letter-spacing="0.06em">Pi-Tek Three-Layer Architecture</text>
  <text x="20" y="46" fill="#B78946" font-family="JetBrains Mono, monospace" font-size="11">Guard · Zero-RAM Helpers · On-Demand Proxy · 0 MB idle</text>
  <!-- Layer 1 Guard -->
  <rect x="60" y="120" width="160" height="120" rx="4" fill="#086B3E" filter="url(#layerGlow)"/>
  <text x="140" y="165" fill="#EBE4D2" font-family="JetBrains Mono, monospace" font-size="12" text-anchor="middle" font-weight="600">Layer 1</text>
  <text x="140" y="188" fill="#EBE4D2" font-family="JetBrains Mono, monospace" font-size="11" text-anchor="middle">Deterministic Guard</text>
  <text x="140" y="208" fill="#EBE4D2" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="middle">~1.5s wake</text>
  <!-- Layer 2 Zero-RAM Helpers -->
  <rect x="240" y="80" width="160" height="200" rx="4" fill="#B78946" filter="url(#layerGlow)"/>
  <text x="320" y="170" fill="#EBE4D2" font-family="JetBrains Mono, monospace" font-size="12" text-anchor="middle" font-weight="600">Layer 2</text>
  <text x="320" y="195" fill="#EBE4D2" font-family="JetBrains Mono, monospace" font-size="11" text-anchor="middle">Zero-RAM Helpers</text>
  <text x="320" y="215" fill="#EBE4D2" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="middle">~0 MB idle</text>
  <!-- Layer 3 On-Demand Proxy -->
  <rect x="420" y="140" width="160" height="60" rx="4" fill="#086B3E" filter="url(#layerGlow)"/>
  <text x="500" y="165" fill="#EBE4D2" font-family="JetBrains Mono, monospace" font-size="12" text-anchor="middle" font-weight="600">Layer 3</text>
  <text x="500" y="188" fill="#EBE4D2" font-family="JetBrains Mono, monospace" font-size="11" text-anchor="middle">On-Demand Proxy</text>
  <!-- Arrows -->
  <line x1="220" y1="180" x2="240" y2="180" stroke="#EBE4D2" stroke-width="2" stroke-linecap="round"/>
  <polygon points="230 174 230 186 242 180" fill="#EBE4D2"/>
  <line x1="400" y1="180" x2="420" y2="180" stroke="#EBE4D2" stroke-width="2" stroke-linecap="round"/>
  <polygon points="410 174 410 186 422 180" fill="#EBE4D2"/>
</svg>
`;

// Latency bars chart
const latencyBarsSvg = () => `
<svg width="640" height="340" viewBox="0 0 640 340" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="4-model CPU throughput bar chart">
  <defs>
    <linearGradient id="barGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#086B3E"/>
      <stop offset="100%" stop-color="#B78946"/>
    </linearGradient>
  </defs>
  <rect width="640" height="340" fill="#0E2B1A" rx="4"/>
  <text x="20" y="30" fill="#EBE4D2" font-family="JetBrains Mono, monospace" font-size="12" font-weight="600" letter-spacing="0.06em">CPU throughput — 4 models (t/s)</text>
  <text x="20" y="46" fill="#B78946" font-family="JetBrains Mono, monospace" font-size="11">ThinkPad E430 · i5-2520M · llama.cpp b12606</text>
  <g transform="translate(60, 60)">
    <text x="0" y="-10" fill="#EBE4D2" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="end">t/s</text>
    <line x1="0" y1="0" x2="0" y2="220" stroke="#B78946" stroke-width="1.5"/>
    <line x1="0" y1="220" x2="560" y2="220" stroke="#B78946" stroke-width="1.5"/>
    <!-- bars -->
    <g transform="translate(60, 0)">
      <rect x="0" y="180" width="70" height="40" fill="url(#barGrad)" rx="2"/>
      <text x="35" y="200" fill="#EBE4D2" font-family="JetBrains Mono, monospace" font-size="11" text-anchor="middle">LFM3</text>
      <text x="35" y="216" fill="#B78946" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="middle">7.02</text>
    </g>
    <g transform="translate(170, 0)">
      <rect x="0" y="164" width="70" height="56" fill="url(#barGrad)" rx="2"/>
      <text x="35" y="184" fill="#EBE4D2" font-family="JetBrains Mono, monospace" font-size="11" text-anchor="middle">Qwen3</text>
      <text x="35" y="200" fill="#B78946" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="middle">7.61</text>
    </g>
    <g transform="translate(280, 0)">
      <rect x="0" y="195" width="70" height="25" fill="url(#barGrad)" rx="2"/>
      <text x="35" y="215" fill="#EBE4D2" font-family="JetBrains Mono, monospace" font-size="11" text-anchor="middle">Qwen3.5</text>
      <text x="35" y="231" fill="#B78946" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="middle">5.82</text>
    </g>
    <g transform="translate(390, 0)">
      <rect x="0" y="208" width="70" height="12" fill="url(#barGrad)" rx="2"/>
      <text x="35" y="228" fill="#EBE4D2" font-family="JetBrains Mono, monospace" font-size="11" text-anchor="middle">Gemma4</text>
      <text x="35" y="244" fill="#B78946" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="middle">4.44</text>
    </g>
  </g>
</svg>
`;

// ELI5 cards flow
const eli5CardsSvg = () => `
<svg width="640" height="340" viewBox="0 0 640 340" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="3-panel Query -> Local Tool -> Verified Answer card flow">
  <defs>
    <linearGradient id="cardGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#086B3E" stop-opacity="0.9"/>
      <stop offset="100%" stop-color="#06150C" stop-opacity="0.95"/>
    </linearGradient>
    <filter id="cardGlow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="2" result="blur"/>
      <feComposite in="SourceGraphic" in2="blur" operator="over"/>
    </filter>
  </defs>
  <rect width="640" height="340" fill="#0E2B1A" rx="4"/>
  <text x="20" y="30" fill="#EBE4D2" font-family="JetBrains Mono, monospace" font-size="12" font-weight="600" letter-spacing="0.06em">ELI5 flow — Query → Local Tool → Verified Answer</text>
  <g transform="translate(60, 100)">
    <!-- Card 1 -->
    <rect x="0" y="0" width="150" height="160" rx="4" fill="url(#cardGrad)" stroke="#B78946" stroke-width="1.5" filter="url(#cardGlow)"/>
    <text x="75" y="40" fill="#EBE4D2" font-family="JetBrains Mono, monospace" font-size="12" font-weight="600" text-anchor="middle">1. Query</text>
    <text x="75" y="70" fill="#EBE4D2" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="middle">User asks</text>
    <text x="75" y="90" fill="#B78946" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="middle">a local question</text>
    <!-- Arrow 1 -->
    <line x1="150" y1="80" x2="170" y2="80" stroke="#EBE4D2" stroke-width="2" stroke-linecap="round"/>
    <polygon points="160 74 160 86 172 80" fill="#EBE4D2"/>
    <!-- Card 2 -->
    <rect x="170" y="0" width="150" height="160" rx="4" fill="url(#cardGrad)" stroke="#B78946" stroke-width="1.5" filter="url(#cardGlow)"/>
    <text x="245" y="40" fill="#EBE4D2" font-family="JetBrains Mono, monospace" font-size="12" font-weight="600" text-anchor="middle">2. Local Tool</text>
    <text x="245" y="70" fill="#EBE4D2" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="middle">Runs on-device</text>
    <text x="245" y="90" fill="#B78946" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="middle">ThinkPad E430</text>
    <!-- Arrow 2 -->
    <line x1="320" y1="80" x2="340" y2="80" stroke="#EBE4D2" stroke-width="2" stroke-linecap="round"/>
    <polygon points="330 74 330 86 342 80" fill="#EBE4D2"/>
    <!-- Card 3 -->
    <rect x="340" y="0" width="150" height="160" rx="4" fill="url(#cardGrad)" stroke="#B78946" stroke-width="1.5" filter="url(#cardGlow)"/>
    <text x="415" y="40" fill="#EBE4D2" font-family="JetBrains Mono, monospace" font-size="12" font-weight="600" text-anchor="middle">3. Verified Answer</text>
    <text x="415" y="70" fill="#EBE4D2" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="middle">Grounded answer</text>
    <text x="415" y="90" fill="#086B3E" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="middle">no hallucination</text>
  </g>
</svg>
`;

// LoRA curve
const loraCurveSvg = () => `
<svg width="640" height="340" viewBox="0 0 640 340" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="SFT training/eval accuracy curve">
  <defs>
    <linearGradient id="loraGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#B78946" stop-opacity="0.9"/>
      <stop offset="100%" stop-color="#086B3E" stop-opacity="0.85"/>
    </linearGradient>
    <filter id="loraGlow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="3" result="blur"/>
      <feComposite in="SourceGraphic" in2="blur" operator="over"/>
    </filter>
  </defs>
  <rect width="640" height="340" fill="#0E2B1A" rx="4"/>
  <text x="20" y="30" fill="#EBE4D2" font-family="JetBrains Mono, monospace" font-size="12" font-weight="600" letter-spacing="0.06em">SFT training / eval accuracy curve</text>
  <text x="20" y="46" fill="#B78946" font-family="JetBrains Mono, monospace" font-size="11">qwen35-hermes-finetune · deterministic checkpointing</text>
  <line x1="60" y1="280" x2="600" y2="280" stroke="#B78946" stroke-width="1.5"/>
  <line x1="60" y1="280" x2="60" y2="60" stroke="#B78946" stroke-width="1.5"/>
  <text x="580" y="310" fill="#EBE4D2" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="end">Step</text>
  <text x="30" y="70" fill="#EBE4D2" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="end">Accuracy</text>
  <path d="M 60 260 Q 220 180 440 100 T 600 95" fill="none" stroke="url(#loraGrad)" stroke-width="3" filter="url(#loraGlow)"/>
  <circle cx="440" cy="100" r="6" fill="#EBE4D2"/>
  <text x="460" y="95" fill="#EBE4D2" font-family="JetBrains Mono, monospace" font-size="11">Eval peak</text>
</svg>
`;

// Astrolabe grid
const astrolabeGridSvg = () => `
<svg width="640" height="340" viewBox="0 0 640 340" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Procedural geometric astrolabe & deterministic grid schematic">
  <defs>
    <filter id="astroGlow" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="2" result="blur"/>
      <feComposite in="SourceGraphic" in2="blur" operator="over"/>
    </filter>
  </defs>
  <rect width="640" height="340" fill="#0E2B1A" rx="4"/>
  <text x="20" y="30" fill="#EBE4D2" font-family="JetBrains Mono, monospace" font-size="12" font-weight="600" letter-spacing="0.06em">Procedural astrolabe & deterministic grid</text>
  <text x="20" y="46" fill="#B78946" font-family="JetBrains Mono, monospace" font-size="11">Brass hardware geometry · fixed-point grid</text>
  <g transform="translate(320, 190)">
    <circle cx="0" cy="0" r="110" fill="none" stroke="#B78946" stroke-width="2" filter="url(#astroGlow)"/>
    <circle cx="0" cy="0" r="80" fill="none" stroke="#086B3E" stroke-width="1" stroke-dasharray="6 4"/>
    <circle cx="0" cy="0" r="40" fill="none" stroke="#B78946" stroke-width="1.5"/>
    <line x1="-110" y1="0" x2="110" y2="0" stroke="#086B3E" stroke-width="1"/>
    <line x1="0" y1="-110" x2="0" y2="110" stroke="#086B3E" stroke-width="1"/>
    <text x="0" y="-125" fill="#EBE4D2" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="middle">N</text>
    <text x="0" y="135" fill="#EBE4D2" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="middle">S</text>
    <text x="135" y="4" fill="#EBE4D2" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="middle">E</text>
    <text x="-135" y="4" fill="#EBE4D2" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="middle">W</text>
    <!-- determinstic grid spokes -->
    {${
      [0, 45, 90, 135, 180, 225, 270, 315]
        .map((deg) => {
          const rad = (deg * Math.PI) / 180;
          const x = Math.cos(rad) * 110;
          const y = Math.sin(rad) * 110;
          return `<line x1="0" y1="0" x2="${x}" y2="${y}" stroke="#086B3E" stroke-width="0.8" opacity="0.4"/>`;
        })
        .join('')
    }}
  </g>
</svg>
`;

export default function SpatialVisualStage({
  work,
  syncedRepo,
  lang,
  expanded,
  onToggleExpand,
  onOpenWork,
  onOpenArtifact,
}: Props) {
  const stageRef = useRef<HTMLDivElement>(null);
  const diagramRef = useRef<HTMLDivElement>(null);
  const prevSlugRef = useRef<string | undefined>(undefined);

  useGSAP(
    () => {
      const ctx = gsap.context(() => {
        const apertureTL = gsap.timeline({ paused: true });
        apertureTL
          .to('.mh-aperture', { scale: 0.6, opacity: 0.9, duration: 0.35, ease: 'power2.out' })
          .to('.mh-aperture', { scale: 1, opacity: 0, duration: 0.35, ease: 'power2.in' }, '<0.15');

        const strokeTL = gsap.timeline({ paused: true });
        strokeTL
          .to('.mh-visual-diagram svg path', { scaleX: 1.02, opacity: 0.9, duration: 0.5, ease: 'power2.out' })
          .to('.mh-visual-diagram svg circle', { scale: 1.2, duration: 0.3, ease: 'back.out(1.7)' }, '<0.2');

        const triggerAperture = () => {
          apertureTL.restart();
          strokeTL.restart();
        };

        // On slug change, run aperture + stroke transition
        if (prevSlugRef.current !== undefined && prevSlugRef.current !== work.slug) {
          triggerAperture();
        }
        prevSlugRef.current = work.slug;
      }, stageRef);
      return () => ctx.revert();
    },
    [work.slug, expanded]
  );

  const handleToggleExpand = useCallback(() => {
    onToggleExpand();
  }, [onToggleExpand]);

  const handleOpenWork = useCallback(() => {
    onOpenWork(work.slug);
  }, [onOpenWork, work.slug]);

  const handleOpenArtifact = useCallback(() => {
    if (work.artifactSlug && onOpenArtifact) {
      onOpenArtifact(work.artifactSlug);
    }
  }, [work.artifactSlug, onOpenArtifact]);

  const diagramSvg = getDiagramSvg(work.visualKind);

  return (
    <section ref={stageRef} className={`mh-stage-shell ${expanded ? 'mh-stage-expanded' : ''}`}>
      <div className="mh-forest-halftone" style={{ position: 'absolute', inset: 0, zIndex: 0 }} />
      <div className="mh-edition-watermark" aria-hidden="true">{work.number}</div>
      <div className="mh-crop-mark tl" />
      <div className="mh-crop-mark tr" />
      <div className="mh-crop-mark bl" />
      <div className="mh-crop-mark br" />
      <div className="mh-aperture" aria-hidden="true" />
      <div className="mh-stage-surface">
        <button
          type="button"
          className="mh-expand-btn"
          onClick={handleToggleExpand}
          aria-expanded={expanded}
        >
          {expanded ? icons.close : icons.expand}
          <span className="mh-mono" style={{ fontSize: '10px', marginLeft: 6 }}>
            {expanded ? t(lang, 'close') : t(lang, 'expand')}
          </span>
        </button>
        <div ref={diagramRef} className="mh-visual-diagram" dangerouslySetInnerHTML={{ __html: diagramSvg }} />
        <div className="mh-metrics-strip">
          {work.keyMetrics.map((m) => (
            <div key={m.label.en} className="mh-metric">
              <span className="mh-metric-label">{m.label[lang]}</span>
              <span className="mh-metric-value">{m.value}</span>
              {m.note && <span className="mh-metric-note">{m.note[lang]}</span>}
            </div>
          ))}
        </div>
        {syncedRepo && (
          <div className="mh-repo-row">
            <span className="mh-repo-label">{t(lang, 'syncedRepo')}</span>
            <span className="mh-repo-value" title={syncedRepo.fullName}>{syncedRepo.stars}</span>
          </div>
        )}
        <div className="mh-cta-group">
          {work.artifactSlug && onOpenArtifact && (
            <button type="button" className="mh-btn-secondary" onClick={handleOpenArtifact}>
              {t(lang, 'openReport')} {icons.external}
            </button>
          )}
          <button type="button" className="mh-btn-primary" onClick={handleOpenWork}>
            {t(lang, 'readPaper')} {icons.external}
          </button>
        </div>
      </div>
    </section>
  );
}

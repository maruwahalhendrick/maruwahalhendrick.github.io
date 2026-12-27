import { useRef, useCallback } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { icons } from './Icons';
import type { WorkItem, SyncedRepo, Lang } from '../types/content';

const t = (lang: Lang, key: string) => {
  const dict: Record<string, { en: string; id: string }> = {
    expand: { en: 'Center Focus', id: 'Fokus Tengah' },
    close: { en: 'Split View', id: 'Tampilan Belah' },
    readPaper: { en: 'Read publication', id: 'Baca publikasi' },
    openReport: { en: 'Open interactive report', id: 'Buka laporan interaktif' },
  };
  return dict[key]?.[lang] || key;
};

// 1. RAM Curve (White canvas, Jet Black text, Brunswick Green + Brass accents)
const ramCurveSvg = () => `
<svg viewBox="0 0 600 280" width="100%" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="ThinkPad E430 RAM ceiling comparison">
  <rect width="600" height="280" fill="#FFFFFF" rx="4"/>
  <text x="24" y="28" fill="#0A180F" font-family="JetBrains Mono, monospace" font-size="13" font-weight="700">Peak RAM vs Context Budget (ThinkPad E430)</text>
  <text x="24" y="46" fill="#086B3E" font-family="JetBrains Mono, monospace" font-size="11">5.63 GiB System RAM · CPU-only · llama.cpp b12606</text>

  <!-- Gridlines -->
  <g stroke="#E6E4DD" stroke-width="1">
    <line x1="68" y1="80" x2="564" y2="80"/>
    <line x1="68" y1="130" x2="564" y2="130"/>
    <line x1="68" y1="180" x2="564" y2="180"/>
    <line x1="68" y1="230" x2="564" y2="230"/>
  </g>
  <!-- Y-axis ticks -->
  <g fill="#475569" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="end">
    <text x="60" y="84">4.5 GB</text>
    <text x="60" y="134">3.0 GB</text>
    <text x="60" y="184">2.0 GB</text>
    <text x="60" y="234">0.0 GB</text>
  </g>
  <!-- Axes -->
  <line x1="68" y1="70" x2="68" y2="230" stroke="#0A180F" stroke-width="1.5"/>
  <line x1="68" y1="230" x2="564" y2="230" stroke="#0A180F" stroke-width="1.5"/>

  <!-- Default -c 4096 curve (warm brass dashed) -->
  <path d="M 96 196 C 190 175, 290 142, 396 122 C 455 111, 505 98, 540 88" fill="none" stroke="#8A6229" stroke-width="2.5" stroke-dasharray="6 4"/>
  <!-- Optimal -c 2048 q8_0 --cache-ram 0 curve (Brunswick green solid) -->
  <path d="M 96 205 C 190 192, 290 183, 396 181 C 455 180, 505 178, 540 176" fill="none" stroke="#086B3E" stroke-width="3"/>

  <!-- Highlight dots -->
  <circle cx="396" cy="122" r="5" fill="#8A6229" stroke="#FFFFFF" stroke-width="2"/>
  <circle cx="396" cy="181" r="5.5" fill="#086B3E" stroke="#FFFFFF" stroke-width="2"/>

  <!-- Clean non-overlapping callout labels -->
  <rect x="278" y="88" width="218" height="22" rx="3" fill="#FAF6EE" stroke="#8A6229" stroke-width="1"/>
  <text x="288" y="103" fill="#6B4815" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="600">Default (-c 4096): 3.23 GB</text>

  <rect x="278" y="194" width="246" height="22" rx="3" fill="#EEF7F2" stroke="#086B3E" stroke-width="1"/>
  <text x="288" y="209" fill="#086B3E" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="700">Optimal (--cache-ram 0): 1.95 GB</text>

  <text x="96" y="254" fill="#475569" font-family="JetBrains Mono, monospace" font-size="10">Prompt 1</text>
  <text x="316" y="254" fill="#475569" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="middle">Multi-turn session</text>
  <text x="540" y="254" fill="#475569" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="end">Prompt 20</text>
</svg>
`;

// 2. Pi-Tek Three-Layer Architecture (Clean white blocks, zero line-over-text overlap)
const threeLayerSvg = () => `
<svg viewBox="0 0 600 280" width="100%" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Pi-Tek Three-Layer Architecture">
  <rect width="600" height="280" fill="#FFFFFF" rx="4"/>
  <text x="24" y="28" fill="#0A180F" font-family="JetBrains Mono, monospace" font-size="13" font-weight="700">Pi-Tek Three-Layer Offline Architecture</text>
  <text x="24" y="46" fill="#086B3E" font-family="JetBrains Mono, monospace" font-size="11">0 MB Idle Model RAM · ~1.5s Cold Wake · Deterministic Safety</text>

  <!-- Layer 1 -->
  <rect x="24" y="76" width="164" height="148" rx="4" fill="#EEF7F2" stroke="#086B3E" stroke-width="1.8"/>
  <text x="106" y="102" fill="#086B3E" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700" text-anchor="middle">LAYER 1</text>
  <text x="106" y="128" fill="#0A180F" font-family="JetBrains Mono, monospace" font-size="12" font-weight="700" text-anchor="middle">Safety Guard</text>
  <text x="106" y="152" fill="#334155" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="middle">Pre-exec blocker</text>
  <text x="106" y="170" fill="#334155" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="middle">Blocks rm -rf, dd</text>
  <text x="106" y="196" fill="#086B3E" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700" text-anchor="middle">4/4 OOD Safety</text>

  <!-- Arrow 1->2 -->
  <line x1="188" y1="150" x2="216" y2="150" stroke="#0A180F" stroke-width="1.8"/>
  <polygon points="216,145 224,150 216,155" fill="#0A180F"/>

  <!-- Layer 2 -->
  <rect x="224" y="76" width="152" height="148" rx="4" fill="#FAF6EE" stroke="#8A6229" stroke-width="1.8"/>
  <text x="300" y="102" fill="#6B4815" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700" text-anchor="middle">LAYER 2</text>
  <text x="300" y="128" fill="#0A180F" font-family="JetBrains Mono, monospace" font-size="12" font-weight="700" text-anchor="middle">Zero-RAM CLI</text>
  <text x="300" y="152" fill="#334155" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="middle">find-file, sys-diag</text>
  <text x="300" y="170" fill="#334155" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="middle">safe-trash, disk-top</text>
  <text x="300" y="196" fill="#6B4815" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700" text-anchor="middle">~0.1s OS-Native</text>

  <!-- Arrow 2->3 -->
  <line x1="376" y1="150" x2="404" y2="150" stroke="#0A180F" stroke-width="1.8"/>
  <polygon points="404,145 412,150 404,155" fill="#0A180F"/>

  <!-- Layer 3 -->
  <rect x="412" y="76" width="164" height="148" rx="4" fill="#EEF7F2" stroke="#086B3E" stroke-width="1.8"/>
  <text x="494" y="102" fill="#086B3E" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700" text-anchor="middle">LAYER 3</text>
  <text x="494" y="128" fill="#0A180F" font-family="JetBrains Mono, monospace" font-size="12" font-weight="700" text-anchor="middle">On-Demand Proxy</text>
  <text x="494" y="152" fill="#334155" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="middle">Wakes llama-server</text>
  <text x="494" y="170" fill="#334155" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="middle">Sleeps after 5m</text>
  <text x="494" y="196" fill="#086B3E" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700" text-anchor="middle">0 MB Idle RAM</text>

  <text x="300" y="256" fill="#475569" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="middle">No Vector RAG · No Resident Daemon · Physical-Core Pinning</text>
</svg>
`;

// 3. CPU Throughput Bar Chart (Crisp white background, clear value labels above bars)
const latencyBarsSvg = () => `
<svg viewBox="0 0 600 280" width="100%" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="CPU throughput benchmark across 4 open-weight models">
  <rect width="600" height="280" fill="#FFFFFF" rx="4"/>
  <text x="24" y="28" fill="#0A180F" font-family="JetBrains Mono, monospace" font-size="13" font-weight="700">CPU Generation Speed — 4 Open-Weight Models (t/s)</text>
  <text x="24" y="46" fill="#086B3E" font-family="JetBrains Mono, monospace" font-size="11">ThinkPad E430 · 2 Physical Cores · Optimal Q4 + q8_0 KV Cache</text>

  <g stroke="#E6E4DD" stroke-width="1">
    <line x1="64" y1="84" x2="568" y2="84"/>
    <line x1="64" y1="132" x2="568" y2="132"/>
    <line x1="64" y1="180" x2="568" y2="180"/>
  </g>
  <g fill="#475569" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="end">
    <text x="56" y="88">8.0</text>
    <text x="56" y="136">5.0</text>
    <text x="56" y="184">2.5</text>
    <text x="56" y="232">0</text>
  </g>
  <line x1="64" y1="74" x2="64" y2="228" stroke="#0A180F" stroke-width="1.5"/>
  <line x1="64" y1="228" x2="568" y2="228" stroke="#0A180F" stroke-width="1.5"/>

  <!-- Bars -->
  <g>
    <rect x="96" y="88" width="84" height="140" rx="3" fill="#086B3E"/>
    <text x="138" y="79" fill="#0A180F" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="700" text-anchor="middle">7.61 t/s</text>
    <text x="138" y="248" fill="#0A180F" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="600" text-anchor="middle">Qwen3-1.7B</text>
  </g>
  <g>
    <rect x="218" y="99" width="84" height="129" rx="3" fill="#086B3E"/>
    <text x="260" y="90" fill="#0A180F" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="700" text-anchor="middle">7.02 t/s</text>
    <text x="260" y="248" fill="#0A180F" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="600" text-anchor="middle">LFM3-1.7B</text>
  </g>
  <g>
    <rect x="340" y="121" width="84" height="107" rx="3" fill="#1E5B3D"/>
    <text x="382" y="112" fill="#0A180F" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="700" text-anchor="middle">5.82 t/s</text>
    <text x="382" y="248" fill="#0A180F" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="600" text-anchor="middle">Qwen3.5-2B</text>
  </g>
  <g>
    <rect x="462" y="146" width="84" height="82" rx="3" fill="#8A6229"/>
    <text x="504" y="137" fill="#0A180F" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="700" text-anchor="middle">4.44 t/s</text>
    <text x="504" y="248" fill="#0A180F" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="600" text-anchor="middle">Gemma 4 E2B</text>
  </g>
</svg>
`;

// 4. ELI5 Cards Flow (Crisp white cards, zero overlap)
const eli5CardsSvg = () => `
<svg viewBox="0 0 600 280" width="100%" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="ELI5 Offline Agent Flow">
  <rect width="600" height="280" fill="#FFFFFF" rx="4"/>
  <text x="24" y="28" fill="#0A180F" font-family="JetBrains Mono, monospace" font-size="13" font-weight="700">How an Offline Edge Agent Works (Plain Language)</text>
  <text x="24" y="46" fill="#086B3E" font-family="JetBrains Mono, monospace" font-size="11">Standalone 74 KB Interactive HTML Storybook</text>

  <rect x="24" y="80" width="160" height="136" rx="4" fill="#F8F7F4" stroke="#0A180F" stroke-width="1.5"/>
  <text x="104" y="108" fill="#086B3E" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700" text-anchor="middle">STEP 1</text>
  <text x="104" y="134" fill="#0A180F" font-family="JetBrains Mono, monospace" font-size="12" font-weight="700" text-anchor="middle">User Question</text>
  <text x="104" y="160" fill="#334155" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="middle">"Find my PDF</text>
  <text x="104" y="176" fill="#334155" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="middle">or check disk"</text>

  <line x1="184" y1="148" x2="212" y2="148" stroke="#086B3E" stroke-width="2"/>
  <polygon points="212,143 220,148 212,153" fill="#086B3E"/>

  <rect x="220" y="80" width="160" height="136" rx="4" fill="#EEF7F2" stroke="#086B3E" stroke-width="1.8"/>
  <text x="300" y="108" fill="#086B3E" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700" text-anchor="middle">STEP 2</text>
  <text x="300" y="134" fill="#0A180F" font-family="JetBrains Mono, monospace" font-size="12" font-weight="700" text-anchor="middle">Safe Local Tool</text>
  <text x="300" y="160" fill="#334155" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="middle">Guard checks cmd,</text>
  <text x="300" y="176" fill="#334155" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="middle">runs offline CLI</text>

  <line x1="380" y1="148" x2="408" y2="148" stroke="#086B3E" stroke-width="2"/>
  <polygon points="408,143 416,148 408,153" fill="#086B3E"/>

  <rect x="416" y="80" width="160" height="136" rx="4" fill="#FAF6EE" stroke="#8A6229" stroke-width="1.5"/>
  <text x="496" y="108" fill="#6B4815" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700" text-anchor="middle">STEP 3</text>
  <text x="496" y="134" fill="#0A180F" font-family="JetBrains Mono, monospace" font-size="12" font-weight="700" text-anchor="middle">Answer &amp; Sleep</text>
  <text x="496" y="160" fill="#334155" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="middle">Returns result,</text>
  <text x="496" y="176" fill="#334155" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="middle">frees RAM to 0 MB</text>

  <text x="300" y="252" fill="#475569" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="middle">Designed for both engineers and non-technical readers</text>
</svg>
`;

// 5. Nemotron vs Gemini Side-by-Side Comparison (Crisp white background, real numbers)
const nemotronGeminiSvg = () => `
<svg viewBox="0 0 600 280" width="100%" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Nemotron 3.5 Super VL vs Gemini 3.8 Flash and 3.1 Pro comparison">
  <rect width="600" height="280" fill="#FFFFFF" rx="4"/>
  <text x="24" y="28" fill="#0A180F" font-family="JetBrains Mono, monospace" font-size="13" font-weight="700">Nemotron 3.5 Super VL vs Gemini 3.8 Flash / 3.1 Pro</text>
  <text x="24" y="46" fill="#086B3E" font-family="JetBrains Mono, monospace" font-size="11">Open Weights Speed &amp; Cost vs Closed Frontier Accuracy</text>

  <!-- Metric 1: SWE-bench Verified -->
  <text x="24" y="84" fill="#0A180F" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700">SWE-bench Verified</text>
  <rect x="210" y="72" width="234" height="16" rx="2" fill="#086B3E"/>
  <text x="454" y="84" fill="#0A180F" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="700">80.6% Gemini 3.1 Pro</text>
  <rect x="210" y="92" width="206" height="16" rx="2" fill="#8A6229"/>
  <text x="426" y="104" fill="#6B4815" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="600">71.1% Nemotron 3.5</text>

  <!-- Metric 2: GPQA Diamond -->
  <text x="24" y="144" fill="#0A180F" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700">GPQA Diamond</text>
  <rect x="210" y="132" width="276" height="16" rx="2" fill="#086B3E"/>
  <text x="494" y="144" fill="#0A180F" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="700">95.3% Flash</text>
  <rect x="210" y="152" width="259" height="16" rx="2" fill="#8A6229"/>
  <text x="477" y="164" fill="#6B4815" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="600">89.5% Nemotron</text>

  <!-- Metric 3: Inference Speed (tok/s) -->
  <text x="24" y="204" fill="#0A180F" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700">Inference Speed</text>
  <rect x="210" y="192" width="290" height="16" rx="2" fill="#086B3E"/>
  <text x="508" y="204" fill="#086B3E" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="700">375.5 t/s</text>
  <rect x="210" y="212" width="66" height="16" rx="2" fill="#475569"/>
  <text x="284" y="224" fill="#334155" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="600">84 t/s Gemini 3.8 Flash</text>

  <text x="24" y="260" fill="#475569" font-family="JetBrains Mono, monospace" font-size="10">Input price / 1M: Nemotron 3.5 $0.15 · Gemini 3.8 Flash $0.75 · Gemini 3.1 Pro $2.00</text>
</svg>
`;

// 6. Astrolabe / Deterministic Grid (Crisp white background, dark ink & green/brass precision)
const astrolabeGridSvg = () => `
<svg viewBox="0 0 600 280" width="100%" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Deterministic procedural motion and painting geometry">
  <rect width="600" height="280" fill="#FFFFFF" rx="4"/>
  <text x="24" y="28" fill="#0A180F" font-family="JetBrains Mono, monospace" font-size="13" font-weight="700">Deterministic Procedural Motion &amp; Brush Systems</text>
  <text x="24" y="46" fill="#086B3E" font-family="JetBrains Mono, monospace" font-size="11">Seeded PRNG · 267 HyperFrames Assets · 534 p5.brush Paintings</text>

  <!-- Left geometric astrolabe schematic -->
  <g transform="translate(185, 162)">
    <circle cx="0" cy="0" r="76" fill="none" stroke="#086B3E" stroke-width="1.8"/>
    <circle cx="0" cy="0" r="54" fill="none" stroke="#8A6229" stroke-width="1.4" stroke-dasharray="4 3"/>
    <circle cx="0" cy="0" r="24" fill="#EEF7F2" stroke="#086B3E" stroke-width="1.5"/>
    <ellipse cx="0" cy="0" rx="74" ry="26" fill="none" stroke="#0A180F" stroke-width="1.1" transform="rotate(-24)"/>
    <ellipse cx="0" cy="0" rx="74" ry="26" fill="none" stroke="#0A180F" stroke-width="1.1" transform="rotate(24)"/>
    <circle cx="0" cy="0" r="6" fill="#086B3E"/>
  </g>

  <!-- Right crisp technical spec list (zero overlap with circles) -->
  <g transform="translate(310, 96)" font-family="JetBrains Mono, monospace">
    <rect x="0" y="0" width="256" height="36" rx="3" fill="#F8F7F4" stroke="#E2E0D8"/>
    <text x="14" y="22" fill="#0A180F" font-size="11" font-weight="600">PRNG: Seeded Mulberry32</text>

    <rect x="0" y="48" width="256" height="36" rx="3" fill="#EEF7F2" stroke="#086B3E"/>
    <text x="14" y="70" fill="#086B3E" font-size="11" font-weight="600">Frame-Exact Timeline Seek</text>

    <rect x="0" y="96" width="256" height="36" rx="3" fill="#FAF6EE" stroke="#8A6229"/>
    <text x="14" y="118" fill="#6B4815" font-size="11" font-weight="600">Zero Cloud / Zero Randomness</text>
  </g>
</svg>
`;

const getDiagramSvg = (kind: WorkItem['visualKind']): string => {
  switch (kind) {
    case 'ram-curve':
      return ramCurveSvg();
    case 'three-layer':
      return threeLayerSvg();
    case 'latency-bars':
      return latencyBarsSvg();
    case 'eli5-cards':
      return eli5CardsSvg();
    case 'nemotron-gemini':
      return nemotronGeminiSvg();
    case 'astrolabe-grid':
    default:
      return astrolabeGridSvg();
  }
};

type Props = {
  work: WorkItem;
  syncedRepo?: SyncedRepo;
  lang: Lang;
  expanded: boolean;
  onToggleExpand: () => void;
  onOpenWork: (slug: string) => void;
  onOpenArtifact?: (artifactSlug: string) => void;
};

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
  const headerRef = useRef<HTMLDivElement>(null);
  const prevSlugRef = useRef<string | undefined>(undefined);

  useGSAP(
    () => {
      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prevSlugRef.current !== undefined && prevSlugRef.current !== work.slug && !reduced) {
        // Emil Kowalski clean blur-bridged opacity settle (no spatial shifting into sibling elements!)
        gsap.fromTo(
          diagramRef.current,
          { opacity: 0.35, filter: 'blur(3px)' },
          { opacity: 1, filter: 'blur(0px)', duration: 0.2, ease: 'power3.out', overwrite: 'auto' }
        );
        gsap.fromTo(
          headerRef.current,
          { opacity: 0.45 },
          { opacity: 1, duration: 0.18, ease: 'power3.out', overwrite: 'auto' }
        );
      }
      prevSlugRef.current = work.slug;
    },
    { scope: stageRef, dependencies: [work.slug] }
  );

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
    <section
      ref={stageRef}
      className={`mh-stage-card ${expanded ? 'is-expanded' : ''}`}
      aria-label={work.title[lang]}
    >
      <div className="mh-stage-surface">
        {/* 1. Clean Top Header + Center Focus Toggle */}
        <div className="mh-stage-topbar">
          <div ref={headerRef} className="mh-stage-live-header">
            <span className="mh-stage-kicker mh-tabular">
              {work.number} · {work.category.toUpperCase()} · {work.date}
            </span>
            <h3 className="mh-stage-title mh-serif">{work.title[lang]}</h3>
            <p className="mh-stage-summary">{work.summary[lang]}</p>
          </div>
          <button
            type="button"
            className="mh-expand-btn"
            onClick={onToggleExpand}
            aria-expanded={expanded}
          >
            {expanded ? icons.close : icons.expand}
            <span className="mh-mono" style={{ fontSize: '10px', marginLeft: 6 }}>
              {expanded ? t(lang, 'close') : t(lang, 'expand')}
            </span>
          </button>
        </div>

        {/* 2. Pure White Crisp Diagram Plate (Zero overlap, high contrast) */}
        <div
          ref={diagramRef}
          className="mh-visual-diagram"
          dangerouslySetInnerHTML={{ __html: diagramSvg }}
        />

        {/* 3. Key Metrics Grid (Clean white cards with dark ink) */}
        <div className="mh-metrics-strip">
          {work.keyMetrics.map((m) => (
            <div key={m.label.en} className="mh-metric">
              <span className="mh-metric-label">{m.label[lang]}</span>
              <span className="mh-metric-value mh-tabular">{m.value}</span>
              {m.note && <span className="mh-metric-note">{m.note[lang]}</span>}
            </div>
          ))}
        </div>

        {/* 4. Synced Repo Row + Action Buttons */}
        <div className="mh-stage-footer">
          {syncedRepo && (
            <div className="mh-repo-row">
              <span className="mh-repo-label">{syncedRepo.fullName}</span>
              <span className="mh-repo-value mh-tabular">
                {syncedRepo.language || 'Open Source'}
                {syncedRepo.stars > 0 ? ` · ${syncedRepo.stars} stars` : ''}
              </span>
            </div>
          )}

          <div className="mh-cta-group">
            <button type="button" className="mh-btn-primary" onClick={handleOpenWork}>
              {t(lang, 'readPaper')} {icons.external}
            </button>
            {work.artifactSlug && onOpenArtifact && (
              <button type="button" className="mh-btn-secondary" onClick={handleOpenArtifact}>
                {t(lang, 'openReport')} {icons.external}
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

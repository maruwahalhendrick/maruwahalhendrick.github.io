import type { Lang } from '../types/content';

export type DiagramKind =
  | 'ram-curve'
  | 'latency-bars'
  | 'three-layer'
  | 'avx-penalty'
  | 'eli5-cards'
  | 'nemotron-gemini'
  | 'nemotron-gemini-accuracy'
  | 'nemotron-gemini-efficiency'
  | 'motion-grid'
  | 'astrolabe-grid';

export const DIAGRAM_CAPTIONS: Record<string, { en: string; id: string }> = {
  'ram-curve': { en: 'FIG · PEAK RAM BUDGET CURVE (THINKPAD E430)', id: 'GBR · KURVA ANGGARAN RAM PUNCAK (THINKPAD E430)' },
  'latency-bars': { en: 'FIG · CPU-ONLY GENERATION THROUGHPUT (TOK/S)', id: 'GBR · KECEPATAN GENERASI CPU-ONLY (TOK/S)' },
  'three-layer': { en: 'FIG · THREE-LAYER OFFLINE AGENT ARCHITECTURE', id: 'GBR · ARSITEKTUR AGEN OFFLINE TIGA LAPISAN' },
  'avx-penalty': { en: 'FIG · SANDY BRIDGE AVX1 SLOWDOWN FACTORS', id: 'GBR · FAKTOR PERLAMBATAN SANDY BRIDGE AVX1' },
  'eli5-cards': { en: 'FIG · ZERO-JARGON THREE-LAYER WORKFLOW', id: 'GBR · ALUR TIGA LAPISAN BAHASA SEDERHANA' },
  'nemotron-gemini': { en: 'FIG · NEMOTRON 3.5 VS GEMINI 3.8 / 3.1 OVERVIEW', id: 'GBR · RINGKASAN NEMOTRON 3.5 VS GEMINI 3.8 / 3.1' },
  'nemotron-gemini-accuracy': { en: 'FIG · FRONTIER CODING & REASONING ACCURACY (%)', id: 'GBR · AKURASI CODING & REASONING FRONTIER (%)' },
  'nemotron-gemini-efficiency': { en: 'FIG · INFERENCE SPEED & INPUT COST EFFICIENCY', id: 'GBR · KECEPATAN INFERENSI & EFISIENSI BIAYA INPUT' },
};

const M = 'JetBrains Mono, monospace';

function BarPlate({ title, bars, maxH = 104 }: { title: string; bars: { label: string; val: string; pct: number; color: string }[]; maxH?: number }) {
  const step = 460 / Math.max(1, bars.length);
  return (
    <svg width="100%" viewBox="0 0 560 192" role="img" aria-label={title}>
      <rect width="560" height="192" fill="#FFFFFF" rx="3" />
      <text x="280" y="20" fontFamily={M} fontSize="11" fontWeight="700" fill="#0A180F" textAnchor="middle">{title}</text>
      <line x1="44" y1="150" x2="516" y2="150" stroke="#0A180F" strokeWidth="1.4" />
      {bars.map((b, i) => {
        const bw = Math.min(84, step * 0.62);
        const x = 50 + i * step + (step - bw) / 2;
        const h = Math.max(12, Math.round(b.pct * maxH));
        return (
          <g key={b.label}>
            <rect x={x} y={150 - h} width={bw} height={h} rx="2" fill={b.color} />
            <text x={x + bw / 2} y={150 - h - 8} fontFamily={M} fontSize="10" fontWeight="700" fill="#0A180F" textAnchor="middle">{b.val}</text>
            <text x={x + bw / 2} y="172" fontFamily={M} fontSize="10" fontWeight="600" fill="#0A180F" textAnchor="middle">{b.label}</text>
          </g>
        );
      })}
    </svg>
  );
}

export function WorkDiagram({ kind }: { kind: DiagramKind | string; lang?: Lang }) {
  if (kind === 'ram-curve') {
    return (
      <svg width="100%" viewBox="0 0 560 190" role="img" aria-label="RAM curve diagram">
        <rect width="560" height="190" fill="#FFFFFF" rx="3" />
        {[36, 86, 136].map((y) => <line key={y} x1="60" y1={y} x2="530" y2={y} stroke="#E6E4DD" />)}
        <line x1="60" y1="28" x2="60" y2="148" stroke="#0A180F" strokeWidth="1.4" />
        <line x1="60" y1="148" x2="530" y2="148" stroke="#0A180F" strokeWidth="1.4" />
        {[['4.0 GB', 40], ['2.5 GB', 90], ['1.0 GB', 140]].map(([t, y]) => (
          <text key={String(t)} x="52" y={Number(y)} fontFamily={M} fontSize="10" fill="#475569" textAnchor="end">{t}</text>
        ))}
        <path d="M 80 126 C 180 112, 290 74, 410 56 L 510 44" fill="none" stroke="#8A6229" strokeWidth="2.4" strokeDasharray="5 4" />
        <path d="M 80 132 C 180 124, 290 112, 410 108 L 510 105" fill="none" stroke="#086B3E" strokeWidth="2.8" />
        <circle cx="410" cy="56" r="4.5" fill="#8A6229" />
        <circle cx="410" cy="108" r="5" fill="#086B3E" />
        <text x="315" y="44" fontFamily={M} fontSize="10.5" fontWeight="600" fill="#6B4815">Default -c 4096: 3.23 GB</text>
        <text x="295" y="128" fontFamily={M} fontSize="10.5" fontWeight="700" fill="#086B3E">Optimal --cache-ram 0: 1.95 GB</text>
        <text x="80" y="170" fontFamily={M} fontSize="10" fill="#475569">Idle</text>
        <text x="510" y="170" fontFamily={M} fontSize="10" fill="#475569" textAnchor="end">20-Prompt Session Peak</text>
      </svg>
    );
  }
  if (kind === 'latency-bars') {
    return (
      <BarPlate
        title="ThinkPad E430 CPU-Only Generation Speed (Optimal Flags)"
        bars={[
          { label: 'Qwen3-1.7B', val: '7.61 t/s', pct: 1.0, color: '#086B3E' },
          { label: 'LFM3-1.7B', val: '7.02 t/s', pct: 0.92, color: '#086B3E' },
          { label: 'Qwen3.5-2B', val: '5.82 t/s', pct: 0.76, color: '#1E5B3D' },
          { label: 'Gemma 4 E2B', val: '4.44 t/s', pct: 0.58, color: '#8A6229' },
        ]}
      />
    );
  }
  if (kind === 'avx-penalty') {
    return (
      <BarPlate
        title="Latency Impact on Sandy Bridge AVX1 (Lower is Faster)"
        bars={[
          { label: 'Physical Cores (2t)', val: 'Baseline', pct: 0.45, color: '#086B3E' },
          { label: 'HT Prefill (-tb 4)', val: '+13% slower', pct: 0.65, color: '#8A6229' },
          { label: 'Speculative Decode', val: '+67% slower', pct: 0.88, color: '#6B4815' },
        ]}
      />
    );
  }
  if (kind === 'three-layer' || kind === 'eli5-cards') {
    const cards =
      kind === 'eli5-cards'
        ? [
            { x: 24, tag: 'STEP 1', title: 'Safety Check', sub: 'Blocks risky cmds', fill: '#EEF7F2', stroke: '#086B3E', tc: '#086B3E' },
            { x: 210, tag: 'STEP 2', title: 'Instant Tools', sub: '0 MB RAM helpers', fill: '#FAF6EE', stroke: '#8A6229', tc: '#6B4815' },
            { x: 386, tag: 'STEP 3', title: 'Wake & Sleep', sub: '1.5s on, 0 MB off', fill: '#EEF7F2', stroke: '#086B3E', tc: '#086B3E' },
          ]
        : [
            { x: 24, tag: 'LAYER 1', title: 'Safety Guard', sub: 'Pre-exec blocker', fill: '#EEF7F2', stroke: '#086B3E', tc: '#086B3E' },
            { x: 210, tag: 'LAYER 2', title: 'Zero-RAM CLI', sub: 'OS-native tools', fill: '#FAF6EE', stroke: '#8A6229', tc: '#6B4815' },
            { x: 386, tag: 'LAYER 3', title: 'On-Demand Proxy', sub: '0 MB idle RAM', fill: '#EEF7F2', stroke: '#086B3E', tc: '#086B3E' },
          ];
    return (
      <svg width="100%" viewBox="0 0 560 190" role="img" aria-label="Three-layer architecture">
        <rect width="560" height="190" fill="#FFFFFF" rx="3" />
        {cards.map((c, i) => (
          <g key={c.tag}>
            <rect x={c.x} y="42" width={i === 1 ? 140 : 150} height="104" rx="4" fill={c.fill} stroke={c.stroke} strokeWidth="1.6" />
            <text x={c.x + (i === 1 ? 70 : 75)} y="74" fontFamily={M} fontSize="10" fontWeight="700" fill={c.tc} textAnchor="middle">{c.tag}</text>
            <text x={c.x + (i === 1 ? 70 : 75)} y="98" fontFamily={M} fontSize="11.5" fontWeight="700" fill="#0A180F" textAnchor="middle">{c.title}</text>
            <text x={c.x + (i === 1 ? 70 : 75)} y="120" fontFamily={M} fontSize="9.5" fill="#334155" textAnchor="middle">{c.sub}</text>
          </g>
        ))}
        <line x1="174" y1="94" x2="202" y2="94" stroke="#0A180F" strokeWidth="1.6" />
        <polygon points="202,90 210,94 202,98" fill="#0A180F" />
        <line x1="350" y1="94" x2="378" y2="94" stroke="#0A180F" strokeWidth="1.6" />
        <polygon points="378,90 386,94 378,98" fill="#0A180F" />
      </svg>
    );
  }
  if (kind === 'nemotron-gemini-accuracy' || kind === 'nemotron-gemini') {
    return (
      <BarPlate
        title="Coding & Science Reasoning: Gemini 3.1/3.8 vs Nemotron 3.5"
        bars={[
          { label: 'Gemini 3.8 GPQA', val: '95.3%', pct: 0.95, color: '#086B3E' },
          { label: 'Nemotron GPQA', val: '89.5%', pct: 0.90, color: '#8A6229' },
          { label: 'Gemini 3.1 SWE', val: '80.6%', pct: 0.81, color: '#0E2B1A' },
          { label: 'Nemotron SWE', val: '71.1%', pct: 0.71, color: '#B78946' },
        ]}
      />
    );
  }
  return (
    <BarPlate
      title="Throughput & Input Cost Efficiency (Nemotron 3.5 vs Gemini)"
      bars={[
        { label: 'Nemotron 3.5', val: '375.5 t/s · $0.15', pct: 1.0, color: '#086B3E' },
        { label: 'Gemini 3.8 Flash', val: '84.0 t/s · $0.75', pct: 0.34, color: '#8A6229' },
        { label: 'Gemini 3.1 Pro', val: 'Pro · $2.00/1M', pct: 0.22, color: '#0E2B1A' },
      ]}
    />
  );
}

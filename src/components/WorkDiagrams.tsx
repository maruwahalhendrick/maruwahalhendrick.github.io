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
  'ram-curve': { en: 'Figure · Peak RAM Budget Curve (ThinkPad E430)', id: 'Gambar · Kurva Anggaran RAM Puncak (ThinkPad E430)' },
  'latency-bars': { en: 'Figure · CPU-Only Generation Throughput (tok/s)', id: 'Gambar · Kecepatan Generasi CPU-Only (tok/s)' },
  'three-layer': { en: 'Schematic · Three-Layer Offline Agent Architecture', id: 'Skema · Arsitektur Agen Offline Tiga Lapisan' },
  'avx-penalty': { en: 'Figure · Sandy Bridge AVX1 Slowdown Factors', id: 'Gambar · Faktor Perlambatan Sandy Bridge AVX1' },
  'eli5-cards': { en: 'Schematic · Zero-Jargon Three-Layer Workflow', id: 'Skema · Alur Tiga Lapisan Bahasa Sederhana' },
  'nemotron-gemini': { en: 'Figure · Nemotron 3.5 vs Gemini 3.8 / 3.1 Synthesis', id: 'Gambar · Sintesis Nemotron 3.5 vs Gemini 3.8 / 3.1' },
  'nemotron-gemini-accuracy': { en: 'Figure · Frontier Coding & Reasoning Accuracy (%)', id: 'Gambar · Akurasi Coding & Reasoning Frontier (%)' },
  'nemotron-gemini-efficiency': { en: 'Figure · Inference Speed & Input Cost Efficiency', id: 'Gambar · Kecepatan Inferensi & Efisiensi Biaya Input' },
};

const M = 'JetBrains Mono, monospace';

function BarPlate({ title, bars, maxH = 102 }: { title: string; bars: { label: string; val: string; pct: number; color: string }[]; maxH?: number }) {
  const step = 460 / Math.max(1, bars.length);
  return (
    <svg width="100%" viewBox="0 0 560 192" role="img" aria-label={title}>
      <rect width="560" height="192" fill="#FCF9F2" />
      <text x="280" y="22" fontFamily={M} fontSize="10.5" fontWeight="700" fill="#0B1910" textAnchor="middle">{title}</text>
      <line x1="44" y1="150" x2="516" y2="150" stroke="#0B1910" strokeWidth="1.3" />
      {bars.map((b, i) => {
        const bw = Math.min(84, step * 0.6);
        const x = 50 + i * step + (step - bw) / 2;
        const h = Math.max(12, Math.round(b.pct * maxH));
        return (
          <g key={b.label}>
            <rect x={x} y={150 - h} width={bw} height={h} fill={b.color} />
            <text x={x + bw / 2} y={150 - h - 8} fontFamily={M} fontSize="10" fontWeight="700" fill="#0B1910" textAnchor="middle">{b.val}</text>
            <text x={x + bw / 2} y="172" fontFamily={M} fontSize="9.5" fontWeight="600" fill="#2E3F34" textAnchor="middle">{b.label}</text>
          </g>
        );
      })}
    </svg>
  );
}

export function WorkDiagram({ kind, slug, lang = 'en' }: { kind: DiagramKind | string; slug?: string; lang?: Lang }) {
  const id = lang === 'id';
  if (slug === 'katsya') {
    return (
      <BarPlate
        title={id ? 'katsya v4.2 C11 Murni vs llama.cpp b12606 · Prefill Q4_0 (Sandy Bridge)' : 'katsya v4.2 Pure-C11 vs llama.cpp b12606 · Q4_0 Prefill (Sandy Bridge)'}
        bars={[
          { label: 'katsya 4T', val: '10.11 t/s (+49%)', pct: 1.0, color: '#086B3E' },
          { label: 'katsya 2T', val: '8.84 t/s (+35%)', pct: 0.87, color: '#143B25' },
          { label: 'llama.cpp 4T', val: '6.78 t/s', pct: 0.67, color: '#8A6229' },
          { label: 'llama.cpp 2T', val: '6.55 t/s', pct: 0.65, color: '#6B4815' },
        ]}
      />
    );
  }
  if (slug === 'voice-dictation') {
    return (
      <BarPlate
        title={id ? 'voice-dictation · Telemetri Latensi Fail-Fast 333 Sesi (Detik)' : 'voice-dictation · 333-Session Fail-Fast Latency Telemetry (Seconds)'}
        bars={[
          { label: id ? 'Median P50' : 'P50 Median', val: '2.53 s', pct: 0.25, color: '#086B3E' },
          { label: id ? 'P95 Sesudah' : 'P95 After Fix', val: '7.86 s (-46%)', pct: 0.54, color: '#143B25' },
          { label: id ? 'P95 Sebelum' : 'P95 Before', val: '14.57 s', pct: 0.86, color: '#8A6229' },
          { label: 'Android APK', val: '45 KB IME', pct: 0.36, color: '#0E2B1A' },
        ]}
      />
    );
  }
  if (kind === 'ram-curve') {
    return (
      <svg width="100%" viewBox="0 0 560 190" role="img" aria-label={id ? 'Diagram kurva RAM' : 'RAM curve diagram'}>
        <rect width="560" height="190" fill="#FCF9F2" />
        {[36, 86, 136].map((y) => <line key={y} x1="60" y1={y} x2="530" y2={y} stroke="#DFD7C3" />)}
        <line x1="60" y1="28" x2="60" y2="148" stroke="#0B1910" strokeWidth="1.3" />
        <line x1="60" y1="148" x2="530" y2="148" stroke="#0B1910" strokeWidth="1.3" />
        {[['4.0 GB', 40], ['2.5 GB', 90], ['1.0 GB', 140]].map(([t, y]) => (
          <text key={String(t)} x="52" y={Number(y)} fontFamily={M} fontSize="10" fill="#4A5A4E" textAnchor="end">{t}</text>
        ))}
        <path d="M 80 126 C 180 112, 290 74, 410 56 L 510 44" fill="none" stroke="#8A6229" strokeWidth="2.3" strokeDasharray="5 4" />
        <path d="M 80 132 C 180 124, 290 112, 410 108 L 510 105" fill="none" stroke="#086B3E" strokeWidth="2.6" />
        <circle cx="410" cy="56" r="4" fill="#8A6229" />
        <circle cx="410" cy="108" r="4.5" fill="#086B3E" />
        <text x="315" y="44" fontFamily={M} fontSize="10" fontWeight="600" fill="#6B4815">Default -c 4096: 3.23 GB</text>
        <text x="295" y="128" fontFamily={M} fontSize="10" fontWeight="700" fill="#086B3E">Optimal --cache-ram 0: 1.95 GB</text>
        <text x="80" y="170" fontFamily={M} fontSize="9.5" fill="#4A5A4E">{id ? 'Diam (Idle)' : 'Idle'}</text>
        <text x="510" y="170" fontFamily={M} fontSize="9.5" fill="#4A5A4E" textAnchor="end">{id ? 'Puncak Sesi 20 Prompt' : '20-Prompt Session Peak'}</text>
      </svg>
    );
  }
  if (kind === 'latency-bars') {
    return (
      <BarPlate
        title={id ? 'Kecepatan Generasi CPU-Only ThinkPad E430 (Flag Optimal)' : 'ThinkPad E430 CPU-Only Generation Speed (Optimal Flags)'}
        bars={[
          { label: 'Qwen3-1.7B', val: '7.61 t/s', pct: 1.0, color: '#086B3E' },
          { label: 'LFM3-1.7B', val: '7.02 t/s', pct: 0.92, color: '#086B3E' },
          { label: 'Qwen3.5-2B', val: '5.82 t/s', pct: 0.76, color: '#143B25' },
          { label: 'Gemma 4 E2B', val: '4.44 t/s', pct: 0.58, color: '#8A6229' },
        ]}
      />
    );
  }
  if (kind === 'avx-penalty') {
    return (
      <BarPlate
        title={id ? 'Dampak Latensi di Sandy Bridge AVX1 (Lebih Rendah = Lebih Cepat)' : 'Latency Impact on Sandy Bridge AVX1 (Lower is Faster)'}
        bars={[
          { label: id ? 'Core Fisik (2t)' : 'Physical Cores (2t)', val: 'Baseline', pct: 0.45, color: '#086B3E' },
          { label: 'HT Prefill (-tb 4)', val: id ? '+13% lambat' : '+13% slower', pct: 0.65, color: '#8A6229' },
          { label: 'Speculative Decode', val: id ? '+67% lambat' : '+67% slower', pct: 0.88, color: '#9E472A' },
        ]}
      />
    );
  }
  if (kind === 'three-layer' || kind === 'eli5-cards') {
    const cards =
      kind === 'eli5-cards'
        ? [
            { x: 24, tag: id ? 'TAHAP 1' : 'STEP 1', title: id ? 'Cek Keamanan' : 'Safety Check', sub: id ? 'Blokir perintah bahaya' : 'Blocks risky cmds', fill: '#EAF2EC', stroke: '#086B3E', tc: '#086B3E' },
            { x: 210, tag: id ? 'TAHAP 2' : 'STEP 2', title: id ? 'Alat Instan' : 'Instant Tools', sub: id ? 'Helper 0 MB RAM' : '0 MB RAM helpers', fill: '#F5EFE0', stroke: '#8A6229', tc: '#6B4815' },
            { x: 386, tag: id ? 'TAHAP 3' : 'STEP 3', title: id ? 'Bangun & Tidur' : 'Wake & Sleep', sub: id ? '1,5d aktif, 0 MB tidur' : '1.5s on, 0 MB off', fill: '#EAF2EC', stroke: '#086B3E', tc: '#086B3E' },
          ]
        : [
            { x: 24, tag: id ? 'LAPISAN 1' : 'LAYER 1', title: id ? 'Guard Keamanan' : 'Safety Guard', sub: id ? 'Blokir pra-eksekusi' : 'Pre-exec blocker', fill: '#EAF2EC', stroke: '#086B3E', tc: '#086B3E' },
            { x: 210, tag: id ? 'LAPISAN 2' : 'LAYER 2', title: 'Zero-RAM CLI', sub: id ? 'Helper OS native' : 'OS-native tools', fill: '#F5EFE0', stroke: '#8A6229', tc: '#6B4815' },
            { x: 386, tag: id ? 'LAPISAN 3' : 'LAYER 3', title: 'On-Demand Proxy', sub: id ? '0 MB RAM saat idle' : '0 MB idle RAM', fill: '#EAF2EC', stroke: '#086B3E', tc: '#086B3E' },
          ];
    return (
      <svg width="100%" viewBox="0 0 560 190" role="img" aria-label={id ? 'Arsitektur tiga lapisan' : 'Three-layer architecture'}>
        <rect width="560" height="190" fill="#FCF9F2" />
        {cards.map((c, i) => (
          <g key={c.tag}>
            <rect x={c.x} y="42" width={i === 1 ? 140 : 150} height="104" fill={c.fill} stroke={c.stroke} strokeWidth="1.4" />
            <text x={c.x + (i === 1 ? 70 : 75)} y="74" fontFamily={M} fontSize="9.5" fontWeight="700" fill={c.tc} textAnchor="middle">{c.tag}</text>
            <text x={c.x + (i === 1 ? 70 : 75)} y="98" fontFamily={M} fontSize="11.5" fontWeight="700" fill="#0B1910" textAnchor="middle">{c.title}</text>
            <text x={c.x + (i === 1 ? 70 : 75)} y="120" fontFamily={M} fontSize="9.5" fill="#2E3F34" textAnchor="middle">{c.sub}</text>
          </g>
        ))}
        <line x1="174" y1="94" x2="202" y2="94" stroke="#0B1910" strokeWidth="1.4" />
        <polygon points="202,90 210,94 202,98" fill="#0B1910" />
        <line x1="350" y1="94" x2="378" y2="94" stroke="#0B1910" strokeWidth="1.4" />
        <polygon points="378,90 386,94 378,98" fill="#0B1910" />
      </svg>
    );
  }
  if (kind === 'nemotron-gemini-accuracy' || kind === 'nemotron-gemini') {
    return (
      <BarPlate
        title={id ? 'Akurasi Coding & Sains: Gemini 3.1/3.8 vs Nemotron 3.5' : 'Coding & Science Reasoning: Gemini 3.1/3.8 vs Nemotron 3.5'}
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
      title={id ? 'Kecepatan & Efisiensi Biaya Input (Nemotron 3.5 vs Gemini)' : 'Throughput & Input Cost Efficiency (Nemotron 3.5 vs Gemini)'}
      bars={[
        { label: 'Nemotron 3.5', val: '375.5 t/s · $0.15', pct: 1.0, color: '#086B3E' },
        { label: 'Gemini 3.8 Flash', val: '84.0 t/s · $0.75', pct: 0.34, color: '#8A6229' },
        { label: 'Gemini 3.1 Pro', val: 'Pro · $2.00/1M', pct: 0.22, color: '#0E2B1A' },
      ]}
    />
  );
}

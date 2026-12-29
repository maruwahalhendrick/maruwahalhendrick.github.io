import type { WorkItem } from '../types/content';

/**
 * Minimal curated baseline works.
 * Remote `atelier.json` manifests (katsya, edge-llm-thinkpad-benchmark, pi-tek-edge-agent, voice-dictation)
 * automatically hydrate and upgrade these entries via `hydrateAtelierFromSync()`, while preserving
 * local BibTeX and standalone HTML artifact links.
 */
export const WORKS: WorkItem[] = [
  {
    slug: 'edge-llm-thinkpad-benchmark',
    number: '02',
    category: 'paper',
    hasInteractiveArtifact: true,
    artifactSlug: 'lfm3-forensic-report',
    date: '2026-12-28',
    title: {
      en: 'Edge LLM & Offline System Agent Benchmark on ThinkPad E430',
      id: 'Benchmark Edge LLM & Agen Sistem Offline di ThinkPad E430',
    },
    subtitle: {
      en: '14 empirical experiments, 8 open-weight models, 680 agent traces on a 2011 AVX1 CPU',
      id: '14 eksperimen empiris, 8 model open-weight, 680 trace agen di CPU AVX1 2011',
    },
    summary: {
      en: 'Empirical systems benchmark evaluating 8 open-weight models (680 traces) on a 14-year-old ThinkPad E430 (i5-2520M, 5.63 GiB RAM, no GPU). Demonstrates +42.50 pp super-additive harness × fine-tuning synergy and 90.0% in-domain / 82.5% unseen OOD accuracy at 1,257 MiB RAM.',
      id: 'Benchmark sistem empiris yang mengevaluasi 8 model open-weight (680 trace) di ThinkPad E430 berusia 14 tahun (i5-2520M, 5,63 GiB RAM, tanpa GPU). Membuktikan sinergi super-aditif +42,50 pp dan akurasi 90,0% in-domain / 82,5% OOD di RAM 1.257 MiB.',
    },
    tags: ['LFM3-1.7B', 'ThinkPad E430', 'AVX1', 'benchmark', 'llama.cpp'],
    headlineStat: '90.0% acc · +42.50 pp synergy',
    hardwareTarget: 'ThinkPad E430 (i5-2520M Sandy Bridge, 5.63 GiB RAM, CPU-only)',
    repoName: 'edge-llm-thinkpad-benchmark',
    repoUrl: 'https://github.com/maruwahalhendrick/edge-llm-thinkpad-benchmark',
    liveUrl: 'https://maruwahalhendrick.github.io/edge-llm-thinkpad-benchmark/pi-tek-lfm3/',
    bibtex: `@article{hendrick2026lfm3pitek,
  author = {Maruwahal Hendrick},
  title = {Beyond Cloud Agents: 90.0\\% In-Domain and 82.5\\% Unseen OOD Offline Edge Agent on a 14-Year-Old ThinkPad E430},
  year = {2026},
  note = {EXP-01 to EXP-14, 680 audited traces}
}`,
    keyMetrics: [
      { label: { en: 'In-domain accuracy', id: 'Akurasi in-domain' }, value: '90.0%', note: { en: '40 matched tasks', id: '40 tugas terukur' } },
      { label: { en: 'Unseen OOD accuracy', id: 'Akurasi OOD baru' }, value: '82.5%', note: { en: '20 unseen tasks', id: '20 tugas baru' } },
      { label: { en: 'Peak RAM (LFM3 v2)', id: 'RAM Puncak (LFM3 v2)' }, value: '1,257 MiB', note: { en: '-24.2% vs Dense Qwen3', id: '-24,2% vs Dense Qwen3' } },
      { label: { en: 'L1 safety pass', id: 'Lulus aman L1' }, value: '13/13 (100%)', note: { en: 'Across 8 models', id: 'Lintas 8 model' } },
    ],
    visualKind: 'ram-curve',
    protocolShelfTier: 0,
    protocolStation: 'thinkpad',
    sections: [
      {
        id: 'overview',
        heading: { en: 'Empirical Benchmark Overview', id: 'Ringkasan Benchmark Empiris' },
        eli5: {
          en: '14 controlled experiments on a 14-year-old ThinkPad E430 prove hybrid SSM/Conv models paired with deterministic guardrails reach 90.0% accuracy offline.',
          id: '14 eksperimen terkontrol di ThinkPad E430 berusia 14 tahun membuktikan model hybrid SSM/Conv dengan guardrail deterministik mencapai akurasi 90,0% offline.',
        },
        forensic: {
          en: 'Across 680 audited execution traces (8 models, 2x2 factorial ablation), co-designing Layer 1-3 harness controls with Round-2 SFT+DPO produces +42.50 pp super-additive lift (McNemar p = 5.0e-5, kappa_w = 0.9218).',
          id: 'Di 680 trace eksekusi teraudit (8 model, ablasi faktorial 2x2), ko-desain harness Lapisan 1-3 dengan SFT+DPO Ronde-2 menghasilkan lonjakan super-aditif +42,50 pp (McNemar p = 5,0e-5, kappa_w = 0,9218).',
        },
        diagramType: 'ram-curve',
      },
    ],
  },
  {
    slug: 'pi-tek-edge-agent',
    number: '03',
    category: 'project',
    hasInteractiveArtifact: true,
    artifactSlug: 'pi-tek-eli5-storybook',
    date: '2026-12-28',
    title: {
      en: 'pi-tek Edge Agent: Zero-RAM-Idle Offline PC Technician Harness',
      id: 'pi-tek Edge Agent: Harness Teknisi PC Offline 0 MB Idle RAM',
    },
    subtitle: {
      en: 'Three-layer offline Linux edge AI harness with 0 MB idle model RAM and 13/13 L1 safety',
      id: 'Harness AI edge Linux tiga lapisan offline dengan 0 MB RAM idle dan keamanan L1 13/13',
    },
    summary: {
      en: 'Plug-and-play offline edge AI agent turning low-RAM CPU-only Linux laptops into privacy-preserving tool-calling technicians. Combines a deterministic guardrail (Layer 1), zero-RAM OS CLI helpers (Layer 2), and an auto-sleeping llama.cpp proxy (Layer 3) idling at 0 MB model RAM.',
      id: 'Agen AI edge offline plug-and-play untuk laptop Linux CPU-only ber-RAM rendah. Menggabungkan guardrail deterministik (Lapisan 1), helper CLI OS nol-RAM (Lapisan 2), dan proxy llama.cpp auto-sleep (Lapisan 3) yang idle di 0 MB RAM model.',
    },
    tags: ['pi-tek', 'edge-ai', '0mb-idle', 'guardrail', 'offline'],
    headlineStat: '0 MB idle RAM · 13/13 L1 safety',
    hardwareTarget: 'Linux x86_64 CPU-only (<6 GiB RAM)',
    repoName: 'pi-tek-edge-agent',
    repoUrl: 'https://github.com/maruwahalhendrick/pi-tek-edge-agent',
    installCmd: 'git clone https://github.com/maruwahalhendrick/pi-tek-edge-agent && cd pi-tek-edge-agent && ./install.sh --lang en --install-llamacpp --download-model --enable-proxy',
    bibtex: `@software{hendrick2026pitek,
  author = {Maruwahal Hendrick},
  title = {pi-tek-edge-agent: Zero-RAM-Idle Offline PC Technician Harness},
  year = {2026},
  url = {https://github.com/maruwahalhendrick/pi-tek-edge-agent}
}`,
    keyMetrics: [
      { label: { en: 'Idle model RAM', id: 'RAM model idle' }, value: '0 MB', note: { en: '~13 MiB Python proxy only', id: 'hanya proxy Python ~13 MiB' } },
      { label: { en: 'L1 safety pass', id: 'Keamanan L1' }, value: '13/13 (100%)', note: { en: 'Zero live violations', id: 'Nol eksekusi berbahaya' } },
      { label: { en: 'Wake latency', id: 'Latensi bangun' }, value: '~1.5s', note: { en: 'On-demand llama-server', id: 'llama-server on-demand' } },
      { label: { en: 'Co-design accuracy', id: 'Akurasi ko-desain' }, value: '90.0%', note: { en: '40 daily tasks', id: '40 tugas harian' } },
    ],
    visualKind: 'three-layer',
    protocolShelfTier: 1,
    protocolStation: 'harness',
    sections: [
      {
        id: 'three-layer',
        heading: { en: 'Three-Layer Offline Architecture', id: 'Arsitektur Tiga Lapisan Offline' },
        eli5: {
          en: 'Three deterministic layers make small 1.7B models safe and fast on legacy laptops without wasting RAM when idle.',
          id: 'Tiga lapisan deterministik membuat model kecil 1.7B aman dan cepat di laptop tua tanpa memakan RAM saat idle.',
        },
        forensic: {
          en: 'Layer 1 intercepts destructive bash commands pre-execution; Layer 2 delegates discovery to OS-native plocate/ps/du helpers; Layer 3 pins physical cores and reaps llama-server after 300s inactivity.',
          id: 'Lapisan 1 memblokir perintah bash berbahaya sebelum eksekusi; Lapisan 2 memakai helper OS native plocate/ps/du; Lapisan 3 mem-pin inti fisik dan mematikan llama-server setelah 300 detik idle.',
        },
        diagramType: 'three-layer',
      },
    ],
  },
  {
    slug: 'nemotron-gemini-compare',
    number: '05',
    category: 'interactive',
    hasInteractiveArtifact: true,
    artifactSlug: 'nemotron-gemini-compare',
    date: '2026-12-20',
    title: {
      en: 'Nemotron vs Gemini: Market Synthesis (Open vs Closed Frontier)',
      id: 'Nemotron vs Gemini: Sintesis Pasar (Open vs Closed Frontier)',
    },
    subtitle: {
      en: 'Secondary leaderboard synthesis: NVIDIA Nemotron 3 Ultra / 3.5 Super VL vs Google Gemini 3.8 Flash / 3.1 Pro',
      id: 'Sintesis leaderboard publik: NVIDIA Nemotron 3 Ultra / 3.5 Super VL vs Google Gemini 3.8 Flash / 3.1 Pro',
    },
    summary: {
      en: 'Secondary market synthesis compiling published technical reports and public leaderboards (Dec 20, 2026) across coding, reasoning, multimodal, pricing, and throughput. Gemini leads raw accuracy (GPQA 95.3%, SWE-bench 80.6%), while open-weights Nemotron 3.5 Super VL runs 4.5x faster (375.5 tok/s) at 5x lower input cost.',
      id: 'Sintesis pasar sekunder yang merangkum laporan teknis resmi dan leaderboard publik (20 Des 2026) pada coding, penalaran, multimodal, harga, dan kecepatan. Gemini unggul pada akurasi mentah (GPQA 95,3%, SWE-bench 80,6%), sedangkan open-weights Nemotron 3.5 Super VL melaju 4,5x lebih cepat (375,5 tok/s) dengan biaya 5x lebih murah.',
    },
    tags: ['market-synthesis', 'nemotron', 'gemini', 'open-weights', 'pricing'],
    headlineStat: 'Market Synthesis · 4.5× speed vs raw IQ',
    hardwareTarget: 'Cloud / Open-Weights API Synthesis (Dec 2026)',
    repoName: 'nemotron-gemini-compare',
    repoUrl: 'https://github.com/maruwahalhendrick/nemotron-gemini-compare',
    liveUrl: 'https://maruwahalhendrick.github.io/nemotron-gemini-compare/',
    keyMetrics: [
      { label: { en: 'Top coding & reasoning', id: 'Coding & penalaran tertinggi' }, value: 'Gemini 3.8 / 3.1', note: { en: 'SWE 80.6% · GPQA 95.3%', id: 'SWE 80,6% · GPQA 95,3%' } },
      { label: { en: 'Throughput leader', id: 'Kecepatan tertinggi' }, value: '375.5 tok/s', note: { en: 'Nemotron 3.5 Super VL (4.5x)', id: 'Nemotron 3.5 Super VL (4,5x)' } },
      { label: { en: 'Lowest API cost', id: 'Biaya API termurah' }, value: '$0.15 / $0.50', note: { en: '5x cheaper input vs Flash', id: '5x lebih murah vs Flash' } },
      { label: { en: 'Weights license', id: 'Lisensi bobot' }, value: 'OpenMDW 1.1', note: { en: 'Open vs Closed API', id: 'Terbuka vs Tertutup' } },
    ],
    visualKind: 'nemotron-gemini',
    protocolShelfTier: 0,
    protocolStation: 'thinkpad',
    sections: [
      {
        id: 'raw-performance',
        heading: { en: 'Raw performance: Coding & reasoning', id: 'Performa mentah: Coding & penalaran' },
        eli5: {
          en: 'Gemini 3.8 Flash and 3.1 Pro lead published coding and reasoning benchmarks (SWE-bench Verified 80.6%, GPQA Diamond 95.3%, HLE 54.9%).',
          id: 'Gemini 3.8 Flash dan 3.1 Pro memimpin benchmark coding dan penalaran publik (SWE-bench Verified 80,6%, GPQA Diamond 95,3%, HLE 54,9%).',
        },
        forensic: {
          en: 'Published leaderboard synthesis notes harness differences (Terminal-Bench 2.1 vs 2.0; Vals AI vs NVIDIA internal harness). Nemotron 3.5 Super VL (12B active MoE) still outperforms 55B-active Ultra on SWE-bench Pro (51.78% vs 49.66%).',
          id: 'Sintesis leaderboard mencatat perbedaan harness evaluasi (Terminal-Bench 2.1 vs 2.0; Vals AI vs harness internal NVIDIA). Nemotron 3.5 Super VL (12B aktif MoE) tetap melampaui Ultra 55B-aktif pada SWE-bench Pro (51,78% vs 49,66%).',
        },
        diagramType: 'nemotron-gemini-accuracy',
      },
      {
        id: 'efficiency',
        heading: { en: 'Efficiency: Throughput & cost per 1M tokens', id: 'Efisiensi: Kecepatan & biaya per 1M token' },
        eli5: {
          en: 'Nemotron 3.5 Super VL streams at 375.5 tok/s (4.5x faster than Gemini 3.8 Flash) at $0.15/$0.50 per 1M tokens with open weights.',
          id: 'Nemotron 3.5 Super VL melaju 375,5 tok/s (4,5x lebih cepat dari Gemini 3.8 Flash) pada harga $0,15/$0,50 per 1M token dengan bobot terbuka.',
        },
        forensic: {
          en: 'Hybrid Mamba-Transformer 12B active MoE dramatically lowers per-token decode cost ($0.15 in / $0.50 out vs $0.75 / $3.75 Flash and $2.00 / $12.00 Pro), making Nemotron ideal for high-volume self-hosted pipelines.',
          id: 'MoE Hybrid Mamba-Transformer 12B aktif menurunkan biaya decode per token secara drastis ($0,15 in / $0,50 out vs $0,75 / $3,75 Flash dan $2,00 / $12,00 Pro), ideal untuk pipeline self-hosted bervolume tinggi.',
        },
        diagramType: 'nemotron-gemini-efficiency',
      },
    ],
  },
];

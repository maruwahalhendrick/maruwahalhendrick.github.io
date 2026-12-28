import type { LabNote } from '../types/content';

export const LAB_NOTES: LabNote[] = [
  {
    id: 'deltanet-cache-ram-0',
    date: '2026-11-24',
    tag: 'finding',
    title: {
      en: 'DeltaNet `--cache-ram 0` fixes Qwen3.5-2B RAM bloat',
      id: 'DeltaNet `--cache-ram 0` memperbaiki pembengkak RAM Qwen3.5-2B'
    },
    body: {
      en: 'Qwen3.5-2B at `-c 4096` starts at 1,942.9 MB idle but `llama-server` default `--cache-ram 8192` accumulates ~61 MB per prompt of Gated DeltaNet recurrent checkpoints, peaking at 3,229.8 MB. Adding `--cache-ram 0` with `-c 2048 -ctk q8_0 -ctv q8_0 -fa on` locks peak RAM to ~1,952 MB, safely inside the 5.6 GiB ThinkPad E430 budget with browser tabs open.',
      id: 'Qwen3.5-2B pada `-c 4096` dimulai di 1,942.9 MB idle, tapi `llama-server` default `--cache-ram 8192` menumpuk ~61 MB per prompt dari ceklis rekuren DeltaNet, puncaknya 3,229.8 MB. Menambah `--cache-ram 0` dengan `-c 2048 -ctk q8_0 -ctv q8_0 -fa on` mengunci peak RAM sekitar 1,952 MB, aman dalam anggaran 5.6 GiB ThinkPad E430 dengan tab browser masih terbuka.'
    },
    relatedSlug: 'edge-llm-thinkpad-benchmark'
  },
  {
    id: 'sandy-bridge-avx1-ht-penalty',
    date: '2026-11-23',
    tag: 'finding',
    title: {
      en: 'Sandy Bridge AVX1 HyperThreading prefill slows generation',
      id: 'Prefill HyperThreading Sandy Bridge AVX1 memperlambat generasi'
    },
    body: {
      en: 'Thermally normalized benchmarks (EXP-07A/B, EXP-12) proved that HyperThreading prefill (`-tb 4`), Q4_0 quantization, runtime `--lora`, and speculative decoding slow down Sandy Bridge AVX1 CPUs by +13% to +67%. Physical-core pinning wins on legacy silicon.',
      id: 'Benchmark ternormalisasi termal (EXP-07A/B, EXP-12) membuktikan bahwa prefill HyperThreading (`-tb 4`), quantisasi Q4_0, `--lora` runtime, dan speculative decoding memperlambat CPU Sandy Bridge AVX1 sebesar +13% hingga +67%. Pemintalan inti fisik menang pada silikon lama.'
    },
    relatedSlug: 'pi-tek-edge-agent'
  },
  {
    id: 'on-demand-zero-mb-idle',
    date: '2026-11-22',
    tag: 'finding',
    title: {
      en: 'On-demand proxy keeps 0 MB model RAM idle',
      id: 'Proxy on-demand mempertahankan 0 MB model RAM idle'
    },
    body: {
      en: 'pi-tek-edge-agent Layer 3 (`bin/pi-tek-ondemand-proxy.py`) wakes `llama-server` in ~1.5s, serves requests via an OpenAI-compatible local API, then auto-sleeps after 5 minutes back to 0 MB model RAM (~13 MiB Python proxy). No resident model daemon eating RAM when idle.',
      id: 'Layer 3 pi-tek-edge-agent (`bin/pi-tek-ondemand-proxy.py`) membangun `llama-server` dalam ~1.5s, melayani permintaan via API lokal kompatibel OpenAI, lalu auto-sleep setelah 5 menit kembali ke 0 MB model RAM (~13 MiB proxy Python). Tidak ada model daemon resident yang mengonsumsi RAM saat idle.'
    },
    relatedSlug: 'pi-tek-edge-agent'
  },
  {
    id: 'static-github-pages-launch',
    date: '2026-11-25',
    tag: 'launch',
    title: {
      en: 'Open R&D static GitHub Pages site launched',
      id: 'Situs Open R&D static GitHub Pages diluncurkan'
    },
    body: {
      en: 'Zero-backend static site deployed to GitHub Pages. Build-time scripts sync GitHub repos, generate RSS feed, and write `.nojekyll` + `404.html` for clean client-side routing with HashRouter.',
      id: 'Situs statis tanpa backend yang di-deploy ke GitHub Pages. Skrip build-time sinkronisasi repositori GitHub, generate feed RSS, dan menulis `.nojekyll` + `404.html` untuk routing sisi klien yang bersih dengan HashRouter.'
    },
    relatedSlug: undefined
  }
];

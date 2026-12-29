import type { BenchmarkModelRow } from '../types/content';

export const BENCHMARK_MODELS: BenchmarkModelRow[] = [
  {
    id: 'gemma-4-e2b-q4-0',
    name: 'Gemma 4 E2B (Q4_0)',
    quant: 'Q4_0',
    ggufMb: 2710,
    peakRamDefaultMb: 4126.5,
    peakRamOptimalMb: 3850.5,
    genTokSecDefault: 4.44,
    genTokSecOptimal: 4.44,
    promptTokSec: 35.32,
    textScore190: 170.0,
    visionScore10: 6.5,
    note: {
      en: 'ThinkPad E430 CPU-only (llama.cpp b12606). Best text score (170/190), but highest RAM; optimal 3,850.5 MB required -c 1024.',
      id: 'ThinkPad E430 CPU-only (llama.cpp b12606). Skor teks tertinggi (170/190), tapi RAM tertinggi; optimal 3.850,5 MB butuh -c 1024.'
    }
  },
  {
    id: 'qwen35-2b-q4-k-m',
    name: 'Qwen3.5-2B (Q4_K_M)',
    quant: 'Q4_K_M',
    ggufMb: 1222,
    peakRamDefaultMb: 3229.8,
    peakRamOptimalMb: 1952.1,
    genTokSecDefault: 4.87,
    genTokSecOptimal: 5.82,
    promptTokSec: 14.94,
    textScore190: 146.5,
    visionScore10: 9.0,
    note: {
      en: 'ThinkPad E430 CPU-only (Intel Core i5-2520M, 5.63 GiB RAM, llama.cpp b12606). Best vision score. Default `-c 4096` bloats to 3,229.8 MB due to DeltaNet prompt-cache; adding `--cache-ram 0` locks peak RAM to ~1,952 MB.',
      id: 'ThinkPad E430 CPU-only (Intel Core i5-2520M, 5.63 GiB RAM, llama.cpp b12606). Skor vision terbaik. Default `-c 4096` membesar ke 3,229.8 MB karena DeltaNet prompt-cache; menambahkan `--cache-ram 0` mengunci peak RAM sekitar 1,952 MB.'
    }
  },
  {
    id: 'qwen3-1-7b-q4-k-m',
    name: 'Qwen3-1.7B (Q4_K_M)',
    quant: 'Q4_K_M',
    ggufMb: 1056,
    peakRamDefaultMb: 2816.9,
    peakRamOptimalMb: 1890.3,
    genTokSecDefault: 6.24,
    genTokSecOptimal: 7.61,
    promptTokSec: 17.81,
    textScore190: 127.0,
    visionScore10: null,
    note: {
      en: 'ThinkPad E430 CPU-only (Intel Core i5-2520M, 5.63 GiB RAM, llama.cpp b12606). No vision capability tested. Optimal config improves generation speed from 6.24 to 7.61 tokens/sec.',
      id: 'ThinkPad E430 CPU-only (Intel Core i5-2520M, 5.63 GiB RAM, llama.cpp b12606). Tidak ada kemampuan vision yang diuji. Konfigurasi optimal meningkatkan kecepatan generasi dari 6.24 ke 7.61 token/detik.'
    }
  },
  {
    id: 'lfm3-1-7b-qad-q4-0',
    name: 'LFM3-1.7B (QAD-Q4_0)',
    quant: 'QAD-Q4_0',
    ggufMb: 1001,
    peakRamDefaultMb: 2184.4,
    peakRamOptimalMb: 2184.4,
    genTokSecDefault: 6.78,
    genTokSecOptimal: 7.02,
    promptTokSec: 16.67,
    textScore190: 109.0,
    visionScore10: null,
    note: {
      en: 'Phase-1 untuned QAD-Q4_0 (1,001 MB GGUF): 2,184.4 MB at -c 4096 (7.02 t/s physical E430 calibration). Phase-2 pi-tek Q4_K_M runs at 1,257 MiB VmRSS.',
      id: 'Fase-1 untuned QAD-Q4_0 (GGUF 1.001 MB): 2.184,4 MB pada -c 4096 (kalibrasi fisik E430 7,02 t/s). Fase-2 pi-tek Q4_K_M berjalan di 1.257 MiB VmRSS.'
    }
  }
];

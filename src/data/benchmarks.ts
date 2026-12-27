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
      en: 'ThinkPad E430 CPU-only (Intel Core i5-2520M, 5.63 GiB RAM, llama.cpp b12606). Best text score and fastest prompt processing, but highest peak RAM at default context.',
      id: 'ThinkPad E430 CPU-only (Intel Core i5-2520M, 5.63 GiB RAM, llama.cpp b12606). Skor teks tertinggi dan pemrosesan prompt tercepat, tapi peak RAM paling tinggi pada konteks default.'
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
      en: 'ThinkPad E430 CPU-only (Intel Core i5-2520M, 5.63 GiB RAM, llama.cpp b12606). Smallest GGUF at 1,001 MB and lowest peak RAM at 2,184.4 MB. No vision capability tested.',
      id: 'ThinkPad E430 CPU-only (Intel Core i5-2520M, 5.63 GiB RAM, llama.cpp b12606). GGUF terkecil 1,001 MB dan peak RAM terendah 2,184.4 MB. Tidak ada kemampuan vision yang diuji.'
    }
  }
];

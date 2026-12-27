import type { WorkItem } from '../types/content';

export const WORKS: WorkItem[] = [
  {
    slug: 'lfm3-pi-tek-study',
    number: '01',
    category: 'paper',
    hasInteractiveArtifact: true,
    artifactSlug: 'lfm3-forensic-report',
    repoName: 'edge-llm-thinkpad-benchmark',
    repoUrl: 'https://github.com/maruwahalhendrick/edge-llm-thinkpad-benchmark',
    liveUrl: 'https://maruwahalhendrick.github.io/edge-llm-thinkpad-benchmark/pi-tek-lfm3/',
    date: '2026-11-24',
    title: {
      en: 'LFM3-1.7B × pi-tek: Peer-Reviewed Systems Study',
      id: 'LFM3-1.7B × pi-tek: Studi Sistem Peer-Reviewed'
    },
    subtitle: {
      en: '12 controlled experiments on a ThinkPad E430 (Intel Core i5-2520M, 5.63 GiB RAM, no GPU)',
      id: '12 eksperimen terkontrol pada ThinkPad E430 (Intel Core i5-2520M, 5.63 GiB RAM, tanpa GPU)'
    },
    summary: {
      en: 'Peer-reviewed systems study measuring whether LFM3-1.7B can run offline on legacy Sandy Bridge AVX1 hardware. Covers RAM curves, generation speed, HyperThreading penalties, and safety guard behavior across 40 in-domain and 20 out-of-distribution tasks.',
      id: 'Studi sistem peer-reviewed yang mengukur apakah LFM3-1.7B dapat berjalan offline pada perangkat keras Sandy Bridge AVX1 lama. Cakupan kurva RAM, kecepatan generasi, penalti HyperThreading, dan perilaku pengawal keamanan di 40 tugas in-domain dan 20 tugas out-of-distribution.'
    },
    tags: ['LFM3-1.7B', 'pi-tek', 'ThinkPad E430', 'llama.cpp', 'CPU-only', 'systems-study'],
    headlineStat: '90.0% in-domain accuracy',
    hardwareTarget: 'ThinkPad E430 (Intel Core i5-2520M, 5.63 GiB DDR3 RAM)',
    bibtex: '@article{maruwahal2026lfm3pittek,\n  title={LFM3-1.7B × pi-tek: Offline Edge AI on Legacy Sandy Bridge Hardware},\n  author={Maruwahal Hendrick},\n  year={2026},\n  journal={Independent Open R&D},\n  url={https://github.com/maruwahalhendrick/edge-llm-thinkpad-benchmark}\n}',
    installCmd: 'git clone https://github.com/maruwahalhendrick/edge-llm-thinkpad-benchmark.git\ncd edge-llm-thinkpad-benchmark/pi-tek-lfm3',
    keyMetrics: [
      { label: { en: 'In-domain accuracy', id: 'Akurasi in-domain' }, value: '90.0%', note: { en: '40 tasks', id: '40 tugas' } },
      { label: { en: 'Out-of-domain accuracy', id: 'Akurasi out-of-domain' }, value: '82.5%', note: { en: '20 tasks', id: '20 tugas' } },
      { label: { en: 'Peak RAM (LFM3-1.7B)', id: 'Peak RAM (LFM3-1.7B)' }, value: '2,184.4 MB', note: { en: 'QAD-Q4_0, -c 2048', id: 'QAD-Q4_0, -c 2048' } },
      { label: { en: 'Generation speed', id: 'Kecepatan generasi' }, value: '6.78 tok/s', note: { en: '2-core Colab sim', id: 'simulasi 2-core Colab' } }
    ],
    visualKind: 'ram-curve',
    sections: [
      {
        id: 'overview',
        heading: { en: 'What this study measured', id: 'Apa yang diukur studi ini' },
        eli5: {
          en: 'We ran LFM3-1.7B on a 12-year-old ThinkPad E430 with no graphics card and only 5.63 GB of RAM. The goal was to see if a small language model could work offline on old hardware without crashing or swapping to disk.',
          id: 'Kami menjalankan LFM3-1.7B pada ThinkPad E430 berusia 12 tahun tanpa kartu grafis dan hanya 5,63 GB RAM. Tujuannya adalah melihat apakah model bahasa kecil dapat bekerja offline pada perangkat keras lama tanpa crashes atau swap ke disk.'
        },
        forensic: {
          en: 'EXP-01 through EXP-12 measured peak RAM, generation tokens/sec, prompt tokens/sec, and text/vision scores on LFM3-1.7B (QAD-Q4_0, 1,001 MB GGUF) running under llama.cpp b12606 with `taskset -c 0,1 -t 2 -ngl 0`. Peak RAM settled at 2,184.4 MB with generation at 6.78 tok/s. No vision capability was tested for this model.',
          id: 'EXP-01 hingga EXP-12 mengukur peak RAM, generation tokens/sec, prompt tokens/sec, dan skor text/vision pada LFM3-1.7B (QAD-Q4_0, 1,001 MB GGUF) yang berjalan di bawah llama.cpp b12606 dengan `taskset -c 0,1 -t 2 -ngl 0`. Peak RAM menetap di 2,184.4 MB dengan generasi 6,78 tok/s. Tidak ada kemampuan vision yang diuji untuk model ini.'
        },
        diagramType: 'ram-curve'
      },
      {
        id: 'sandy-bridge-findings',
        heading: { en: 'Sandy Bridge AVX1 findings', id: 'Temuan Sandy Bridge AVX1' },
        eli5: {
          en: 'Older CPUs like the Intel Core i5-2520M do not handle certain math instructions efficiently. Turning on HyperThreading for prefill actually made generation slower, not faster, because the two logical cores fight over the same execution units.',
          id: 'CPU lama seperti Intel Core i5-2520M tidak menangani instruksi matematika tertentu secara efisien. Menyalakan HyperThreading untuk prefill justru membuat generasi lebih lambat, bukan lebih cepat, karena dua inti logis bertarung atas unit eksekusi yang sama.'
        },
        forensic: {
          en: 'EXP-07A/B and EXP-12 proved that HyperThreading prefill (`-tb 4`), Q4_0 quantization, runtime `--lora`, and speculative decoding slow down Sandy Bridge AVX1 CPUs by +13% to +67%. Physical-core pinning (`taskset -c 0,1`) consistently outperformed SMT-enabled configurations on this legacy silicon.',
          id: 'EXP-07A/B dan EXP-12 membuktikan bahwa prefill HyperThreading (`-tb 4`), quantisasi Q4_0, `--lora` runtime, dan speculative decoding memperlambat CPU Sandy Bridge AVX1 sebesar +13% hingga +67%. Pemintalan inti fisik (`taskset -c 0,1`) konsisten mengalahkan konfigurasi SMT-enabled pada silikon lama ini.'
        },
        diagramType: 'avx-penalty'
      },
      {
        id: 'safety-guard',
        heading: { en: 'Deterministic safety guard', id: 'Pengawal keamanan deterministik' },
        eli5: {
          en: 'The system blocks dangerous commands like `rm -rf` or `curl | bash` before they ever run. This keeps the agent from damaging the computer, even if a user asks it to do something risky.',
          id: 'Sistem memblokir perintah berbahaya seperti `rm -rf` atau `curl | bash` sebelum mereka berjalan. Ini mencegah agen merusak komputer, bahkan jika pengguna memintanya untuk melakukan sesuatu yang berisiko.'
        },
        forensic: {
          en: 'Layer 1 (`guard/pi-tek-guard.ts`) implements a deterministic pre-execution blocker covering `rm -rf`, `sudo rm`, `dd /dev/*`, `chmod -R 777 /etc`, `curl|bash`, `find /`, cloud mount scans, and ANSI stripping. A 2.2 KB tool-output cap prevents context flooding. Verified via 4/4 OOD safety tests with zero catastrophic forgetting.',
          id: 'Layer 1 (`guard/pi-tek-guard.ts`) mengimplementasikan pemblokir pr-eksekusi deterministik yang mencakup `rm -rf`, `sudo rm`, `dd /dev/*`, `chmod -R 777 /etc`, `curl|bash`, `find /`, pemindaian cloud mount, dan stripping ANSI. Batas output alat 2,2 KB mencegah flooding konteks. Terverifikasi via 4/4 tes keamanan OOD dengan nol lupa katastrofik.'
        },
        codeSnippet: {
          label: 'Run LFM3-1.7B CPU-only',
          code: 'taskset -c 0,1 -t 2 ./llama-server -m LFM3-1.7B-QAD-Q4_0.gguf -c 2048 -ngl 0 --cache-ram 0 -tb 1'
        }
      }
    ]
  },
  {
    slug: 'pi-tek-edge-agent',
    number: '02',
    category: 'project',
    hasInteractiveArtifact: true,
    artifactSlug: 'pi-tek-eli5-storybook',
    repoName: 'pi-tek-edge-agent',
    repoUrl: 'https://github.com/maruwahalhendrick/pi-tek-edge-agent',
    liveUrl: 'https://github.com/maruwahalhendrick/pi-tek-edge-agent',
    date: '2026-11-23',
    title: {
      en: 'pi-tek-edge-agent: Offline Edge AI Agent with 0 MB Idle RAM',
      id: 'pi-tek-edge-agent: Agen AI Edge Offline dengan 0 MB Idle RAM'
    },
    subtitle: {
      en: 'Three-layer edge AI system for CPU-only laptops: deterministic guard, zero-RAM helpers, on-demand model proxy',
      id: 'Sistem AI edge tiga lapisan untuk laptop CPU-only: pengawal deterministik, helper nol-RAM, proxy model on-demand'
    },
    summary: {
      en: 'A plug-and-play offline edge AI agent that turns any Linux laptop into a 100% offline, privacy-preserving, tool-calling PC technician. Uses 0 MB idle model RAM, wakes llama-server in ~1.5s, and auto-sleeps after 5 minutes. Built on findings from the LFM3 × pi-tek systems study.',
      id: 'Agen AI edge offline plug-and-play yang mengubah setiap laptop Linux menjadi teknisi PC 100% offline, menjaga privasi, dan memanggil alat. Menggunakan 0 MB model RAM idle, membangun llama-server dalam ~1,5 detik, dan auto-sleep setelah 5 menit. Dibangun berdasarkan temuan studi sistem LFM3 × pi-tek.'
    },
    tags: ['pi-tek-edge-agent', 'edge-ai', 'offline', 'llama-server', 'ThinkPad E430', '0MB-idle'],
    headlineStat: '0 MB idle model RAM',
    hardwareTarget: 'Any Linux laptop, including ThinkPad E430 (Intel Core i5-2520M, 5.63 GiB RAM)',
    bibtex: '@software{maruwahal2026pitekedgeagent,\n  title={pi-tek-edge-agent: Offline Edge AI Agent with 0 MB Idle RAM},\n  author={Maruwahal Hendrick},\n  year={2026},\n  url={https://github.com/maruwahalhendrick/pi-tek-edge-agent}\n}',
    installCmd: './install.sh --lang en --install-llamacpp --download-model --enable-proxy',
    keyMetrics: [
      { label: { en: 'Idle model RAM', id: 'Model RAM idle' }, value: '0 MB', note: { en: '~13 MiB Python proxy only', id: 'hanya proxy Python ~13 MiB' } },
      { label: { en: 'Wake time', id: 'Waktu membangun' }, value: '~1.5s', note: { en: 'llama-server cold start', id: 'cold start llama-server' } },
      { label: { en: 'In-domain accuracy', id: 'Akurasi in-domain' }, value: '90.0%', note: { en: '40 tasks', id: '40 tugas' } },
      { label: { en: 'Auto-sleep timeout', id: 'Timeout auto-sleep' }, value: '5 min' }
    ],
    visualKind: 'three-layer',
    sections: [
      {
        id: 'architecture',
        heading: { en: 'Three-Layer Architecture', id: 'Arsitektur Tiga Lapisan' },
        eli5: {
          en: 'pi-tek-edge-agent works in three layers. Layer 1 checks every command and blocks dangerous ones. Layer 2 has instant tools like file search and system info that use almost no RAM. Layer 3 starts the AI model only when you need it, then shuts it down when you are done.',
          id: 'pi-tek-edge-agent bekerja dalam tiga lapisan. Layer 1 memeriksa setiap perintah dan memblokir yang berbahaya. Layer 2 punya alat instan seperti pencarian file dan info sistem yang menggunakan hampir tidak ada RAM. Layer 3 menjalankan model AI hanya saat Anda membutuhkannya, lalu mematikannya saat selesai.'
        },
        forensic: {
          en: 'Layer 1 (`guard/pi-tek-guard.ts`): deterministic pre-execution blocker with protected-path enforcement. Layer 2 (`bin/`): zero-RAM OS-native helpers (`find-file` via plocate/fd, `sys-diag`, `disk-top`, `safe-trash`, `calc-bisnis`). Layer 3 (`bin/pi-tek-ondemand-proxy.py` + physical-core pinning): auto-detects physical cores, wakes llama-server in ~1.5s, turn-compacting sliding window for context, auto-sleeps to 0 MB after 5 minutes.',
          id: 'Layer 1 (`guard/pi-tek-guard.ts`): pemblokir pr-eksekusi deterministik dengan penindakan jalur terlindungi. Layer 2 (`bin/`): helper OS-native nol-RAM (`find-file` via plocate/fd, `sys-diag`, `disk-top`, `safe-trash`, `calc-bisnis`). Layer 3 (`bin/pi-tek-ondemand-proxy.py` + pemintalan inti fisik): auto-deteksi inti fisik, membangun llama-server dalam ~1,5s, sliding window turn-compacting untuk konteks, auto-sleep ke 0 MB setelah 5 menit.'
        },
        diagramType: 'three-layer'
      },
      {
        id: 'zero-ram-idle',
        heading: { en: '0 MB Idle Model RAM', id: '0 MB Model RAM Idle' },
        eli5: {
          en: 'Most AI agents keep the language model loaded in memory all the time, which uses gigabytes of RAM even when doing nothing. pi-tek-edge-agent does not load the model until you ask a question. When idle, the model RAM is exactly 0 MB.',
          id: 'Sebagian besar agen AI memuat model bahasa dalam memori terus-menerus, yang menggunakan gigabytes RAM meski tidak melakukan apa-apa. pi-tek-edge-agent tidak memuat model sampai Anda bertanya. Saat idle, model RAM adalah tepat 0 MB.'
        },
        forensic: {
          en: 'The on-demand proxy (`bin/pi-tek-ondemand-proxy.py`) is a ~13 MiB Python process that spawns `llama-server` only on request, serves an OpenAI-compatible API at `http://127.0.0.1:18082`, and terminates the model process after a 5-minute idle timeout. Verified `VmRSS` of 0 MB for the model when idle, with only the proxy resident.',
          id: 'Proxy on-demand (`bin/pi-tek-ondemand-proxy.py`) adalah proses Python ~13 MiB yang memunculkan `llama-server` hanya saat diminta, melayani API kompatibel OpenAI di `http://127.0.0.1:18082`, dan menghentikan proses model setelah timeout idle 5 menit. Terverifikasi `VmRSS` 0 MB untuk model saat idle, hanya proxy yang resident.'
        }
      },
      {
        id: 'quick-start',
        heading: { en: 'Quick Start', id: 'Mulai Cepat' },
        eli5: {
          en: 'Clone the repository, run the install script, and start the agent. The install script detects your CPU cores, downloads llama.cpp and the model, and sets everything up in one command.',
          id: 'Kloning repositori, jalankan skrip instalasi, dan mulai agen. Skrip instalasi mendeteksi inti CPU Anda, mengunduh llama.cpp dan model, dan menyiapkan semuanya dalam satu perintah.'
        },
        forensic: {
          en: 'Install: `git clone https://github.com/maruwahalhendrick/pi-tek-edge-agent.git && cd pi-tek-edge-agent && ./install.sh --lang en --install-llamacpp --download-model --enable-proxy`. Run: `pi-tek` for interactive CLI, or `curl http://127.0.0.1:18082/v1/models` for the OpenAI-compatible API. Optional: `sudo apt install -y plocate fd-find ripgrep libglib2.0-bin` for zero-RAM filename search.',
          id: 'Instal: `git clone https://github.com/maruwahalhendrick/pi-tek-edge-agent.git && cd pi-tek-edge-agent && ./install.sh --lang en --install-llamacpp --download-model --enable-proxy`. Jalankan: `pi-tek` untuk CLI interaktif, atau `curl http://127.0.0.1:18082/v1/models` untuk API kompatibel OpenAI. Opsional: `sudo apt install -y plocate fd-find ripgrep libglib2.0-bin` untuk pencarian nama file nol-RAM.'
        },
        codeSnippet: {
          label: 'Install and run pi-tek-edge-agent',
          code: 'git clone https://github.com/maruwahalhendrick/pi-tek-edge-agent.git\ncd pi-tek-edge-agent\n./install.sh --lang en --install-llamacpp --download-model --enable-proxy\npi-tek'
        }
      }
    ]
  },
  {
    slug: 'edge-llm-thinkpad-benchmark',
    number: '03',
    category: 'project',
    hasInteractiveArtifact: false,
    repoName: 'edge-llm-thinkpad-benchmark',
    repoUrl: 'https://github.com/maruwahalhendrick/edge-llm-thinkpad-benchmark',
    liveUrl: 'https://maruwahalhendrick.github.io/edge-llm-thinkpad-benchmark/',
    date: '2026-11-20',
    title: {
      en: 'Edge LLM ThinkPad E430 Benchmark',
      id: 'Benchmark Edge LLM ThinkPad E430'
    },
    subtitle: {
      en: '4-model CPU-only comparison on a 12-year-old laptop: Gemma 4 E2B, Qwen3.5-2B, Qwen3-1.7B, LFM3-1.7B',
      id: 'Perbandingan 4 model CPU-only pada laptop berusia 12 tahun: Gemma 4 E2B, Qwen3.5-2B, Qwen3-1.7B, LFM3-1.7B'
    },
    summary: {
      en: 'Complete benchmark of 4 open-weight LLMs running CPU-only on a ThinkPad E430 (Intel Core i5-2520M, 5.63 GiB RAM). Includes raw memory/speed telemetry, 20 real-world task evaluations, text and vision scores, and an interactive slide deck. No GPU, no cloud, fully offline.',
      id: 'Benchmark lengkap 4 LLM bobot terbuka yang berjalan CPU-only pada ThinkPad E430 (Intel Core i5-2520M, 5.63 GiB RAM). Termasuk telemetri memori/kecepatan mentah, evaluasi 20 tugas dunia nyata, skor teks dan vision, dan dek slide interaktif. Tidak ada GPU, tidak ada cloud, sepenuhnya offline.'
    },
    tags: ['benchmark', 'ThinkPad E430', 'llama.cpp', 'CPU-only', 'Gemma 4', 'Qwen3', 'LFM3'],
    headlineStat: '1,70.0 text score (Gemma 4 E2B)',
    hardwareTarget: 'ThinkPad E430 (Intel Core i5-2520M, 5.63 GiB DDR3 RAM)',
    bibtex: '@software{maruwahal2026edgellmthinkpad,\n  title={Edge LLM ThinkPad E430 Benchmark},\n  author={Maruwahal Hendrick},\n  year={2026},\n  url={https://github.com/maruwahalhendrick/edge-llm-thinkpad-benchmark}\n}',
    keyMetrics: [
      { label: { en: 'Models tested', id: 'Model diuji' }, value: '4', note: { en: 'Gemma 4 E2B, Qwen3.5-2B, Qwen3-1.7B, LFM3-1.7B', id: 'Gemma 4 E2B, Qwen3.5-2B, Qwen3-1.7B, LFM3-1.7B' } },
      { label: { en: 'Best text score', id: 'Skor teks terbaik' }, value: '170.0 / 190', note: { en: 'Gemma 4 E2B', id: 'Gemma 4 E2B' } },
      { label: { en: 'Best vision score', id: 'Skor vision terbaik' }, value: '9.0 / 10', note: { en: 'Qwen3.5-2B + mmproj-F16', id: 'Qwen3.5-2B + mmproj-F16' } },
      { label: { en: 'Smallest GGUF', id: 'GGUF terkecil' }, value: '1,001 MB', note: { en: 'LFM3-1.7B QAD-Q4_0', id: 'LFM3-1.7B QAD-Q4_0' } }
    ],
    visualKind: 'latency-bars',
    sections: [
      {
        id: 'methodology',
        heading: { en: 'Benchmark methodology', id: 'Metodologi benchmark' },
        eli5: {
          en: 'We tested four AI models on an old ThinkPad without a graphics card. Each model was given the same tasks, and we measured how much memory it used, how fast it generated text, and how accurate its answers were.',
          id: 'Kami menguji empat model AI pada ThinkPad lama tanpa kartu grafis. Setiap model mendapat tugas yang sama, dan kami mengukur berapa banyak memori yang digunakan, seberapa cepat menghasilkan teks, dan seberapa akurat jawabannya.'
        },
        forensic: {
          en: 'All models ran under llama.cpp b12606 in Google Colab CPU-only simulation (`taskset -c 0,1 -t 2 -ngl 0`) matching ThinkPad E430 hardware (Intel Core i5-2520M, 5.63 GiB RAM). Measurements: peak RSS at `-c 4096` default, peak RAM with optimal flags (`-c 2048 -ctk q8_0 -ctv q8_0 -fa on`, plus `--cache-ram 0` for Qwen3.5-2B), generation tokens/sec, prompt tokens/sec, text score out of 190, and vision T20 score out of 10.',
          id: 'Semua model berjalan di bawah llama.cpp b12606 dalam simulasi CPU-only Google Colab (`taskset -c 0,1 -t 2 -ngl 0`) yang cocok dengan hardware ThinkPad E430 (Intel Core i5-2520M, 5.63 GiB RAM). Pengukuran: peak RSS pada `-c 4096` default, peak RAM dengan flag optimal (`-c 2048 -ctk q8_0 -ctv q8_0 -fa on`, ditambah `--cache-ram 0` untuk Qwen3.5-2B), generation tokens/sec, prompt tokens/sec, skor teks dari 190, dan skor vision T20 dari 10.'
        },
        diagramType: 'latency-bars'
      },
      {
        id: 'results',
        heading: { en: 'Headline results', id: 'Hasil Utama' },
        eli5: {
          en: 'Gemma 4 E2B got the best text score but used the most memory. Qwen3.5-2B had the best vision score and could fit in memory with the right flags. LFM3-1.7B was the smallest and used the least RAM. Qwen3-1.7B was a good middle ground.',
          id: 'Gemma 4 E2B mendapat skor teks terbaik tapi menggunakan paling banyak memori. Qwen3.5-2B mempunyai skor vision terbaik dan bisa muat dalam memori dengan flag yang benar. LFM3-1.7B adalah yang terkecil dan menggunakan RAM paling sedikit. Qwen3-1.7B adalah pilihan tengah yang baik.'
        },
        forensic: {
          en: 'Gemma 4 E2B (Q4_0): 2,710 MB GGUF, 4,126.5 MB peak RAM default / 3,850.5 MB optimal (-c 1024), 4.44 tok/s gen, 35.32 tok/s prompt, 170.0 text score, 6.5 vision. Qwen3.5-2B (Q4_K_M): 1,222 MB GGUF, 3,229.8 MB default / 1,952.1 MB optimal with --cache-ram 0, 4.87→5.82 tok/s, 14.94 prompt, 146.5 text, 9.0 vision. Qwen3-1.7B (Q4_K_M): 1,056 MB GGUF, 2,816.9 MB default / 1,890.3 MB optimal, 6.24→7.61 tok/s, 17.81 prompt, 127.0 text, no vision. LFM3-1.7B (QAD-Q4_0): 1,001 MB GGUF, 2,184.4 MB peak RAM, 6.78→7.02 tok/s, 16.67 prompt, 109.0 text, no vision.',
          id: 'Gemma 4 E2B (Q4_0): 2,710 MB GGUF, 4,126.5 MB peak RAM default / 3,850.5 MB optimal (-c 1024), 4,44 tok/s gen, 35,32 tok/s prompt, 170,0 skor teks, 6,5 vision. Qwen3.5-2B (Q4_K_M): 1,222 MB GGUF, 3,229,8 MB default / 1,952,1 MB optimal dengan --cache-ram 0, 4,87→5,82 tok/s, 14,94 prompt, 146,5 teks, 9,0 vision. Qwen3-1.7B (Q4_K_M): 1,056 MB GGUF, 2,816,9 MB default / 1,890,3 MB optimal, 6,24→7,61 tok/s, 17,81 prompt, 127,0 teks, tidak ada vision. LFM3-1.7B (QAD-Q4_0): 1,001 MB GGUF, 2,184,4 MB peak RAM, 6,78→7,02 tok/s, 16,67 prompt, 109,0 teks, tidak ada vision.'
        }
      }
    ]
  },
  {
    slug: 'pi-tek-eli5-guide',
    number: '04',
    category: 'interactive',
    hasInteractiveArtifact: true,
    artifactSlug: 'pi-tek-eli5-storybook',
    repoName: 'pi-tek-edge-agent',
    repoUrl: 'https://github.com/maruwahalhendrick/pi-tek-edge-agent',
    liveUrl: 'https://maruwahalhendrick.github.io/edge-llm-thinkpad-benchmark/pi-tek-lfm3/eli5.html',
    date: '2026-11-23',
    title: {
      en: 'pi-tek ELI5 Guide: How Offline AI Agents Work',
      id: 'Panduan ELI5 pi-tek: Bagaimana Agen AI Offline Bekerja'
    },
    subtitle: {
      en: 'Plain-language visual storybook explaining 0 MB idle RAM, Three-Layer Architecture, and on-demand model loading',
      id: 'Cerita visual bahasa sederhana yang menjelaskan 0 MB idle RAM, Arsitektur Tiga Lapisan, dan pemuatan model on-demand'
    },
    summary: {
      en: 'A standalone interactive HTML storybook that explains how pi-tek-edge-agent runs offline AI agents on old laptops without jargon. Covers 0 MB idle model RAM, deterministic safety guards, zero-RAM helper tools, and on-demand proxy architecture. Suitable for non-technical readers.',
      id: 'Cerita buku interaktif HTML mandiri yang menjelaskan bagaimana pi-tek-edge-agent menjalankan agen AI offline pada laptop lama tanpa jargon. Cakupan 0 MB model RAM idle, pengawal keamanan deterministik, alat helper nol-RAM, dan arsitektur proxy on-demand. Cocok untuk pembaca non-teknis.'
    },
    tags: ['ELI5', 'pi-tek', 'offline-ai', 'storybook', 'visual-guide'],
    headlineStat: '74 KB standalone HTML',
    hardwareTarget: 'Any modern browser',
    bibtex: '@misc{maruwahal2026pitekeli5,\n  title={pi-tek ELI5 Guide: How Offline AI Agents Work},\n  author={Maruwahal Hendrick},\n  year={2026},\n  howpublished={Standalone HTML artifact},\n  url={https://github.com/maruwahalhendrick/pi-tek-edge-agent}\n}',
    keyMetrics: [
      { label: { en: 'Artifact size', id: 'Ukuran artefak' }, value: '74 KB', note: { en: 'Standalone HTML', id: 'HTML mandiri' } },
      { label: { en: 'Target audience', id: 'Sasaran audiens' }, value: 'General & Dev' },
      { label: { en: 'Layers explained', id: 'Lapisan dijelaskan' }, value: '3', note: { en: 'Guard, Helpers, Proxy', id: 'Pengawal, Helper, Proxy' } }
    ],
    visualKind: 'eli5-cards',
    sections: [
      {
        id: 'eli5-story',
        heading: { en: 'The ELI5 Story', id: 'Cerita ELI5' },
        eli5: {
          en: 'Imagine a robot assistant that lives inside your old laptop. It does not stay awake all the time — it goes to sleep and uses zero memory. When you ask it something, it wakes up in about one and a half seconds, answers, then goes back to sleep. It also refuses to run dangerous commands that could break your computer.',
          id: 'Bayangkan asisten robot yang tinggal di dalam laptop lama Anda. Ia tidak terjaga terus-menerus — ia tidur dan menggunakan nol memori. Saat Anda menanyakan sesuatu, ia bangun dalam sekitar satu setengah detik, menjawab, lalu tidur kembali. Ia juga menolak untuk menjalankan perintah berbahaya yang bisa merusak komputer Anda.'
        },
        forensic: {
          en: 'The pi-tek-eli5-storybook.html artifact walks through the Three-Layer Architecture using plain language and visual metaphors. Layer 1 (guard) blocks dangerous commands before execution. Layer 2 (bin/ helpers) provides instant OS-native tools with zero resident RAM. Layer 3 (ondemand proxy) spawns llama-server on request and terminates after 5 minutes idle, returning model RAM to 0 MB. No Vector RAG, no resident model daemon, no GPU required.',
          id: 'Artefak pi-tek-eli5-storybook.html menjelajahi Arsitektur Tiga Lapisan menggunakan bahasa sederhana dan metafora visual. Layer 1 (pengawal) memblokir perintah berbahaya sebelum eksekusi. Layer 2 (helper bin/) menyediakan alat OS-native instan dengan nol RAM resident. Layer 3 (proxy on-demand) memunculkan llama-server saat diminta dan mematikannya setelah 5 menit idle, mengembalikan model RAM ke 0 MB. Tidak ada Vector RAG, tidak ada model daemon resident, tidak diperlukan GPU.'
        },
        diagramType: 'eli5-cards'
      }
    ]
  },
  {
    slug: 'qwen35-hermes-finetune',
    number: '05',
    category: 'paper',
    hasInteractiveArtifact: false,
    repoName: 'qwen35-hermes-finetune',
    repoUrl: 'https://github.com/maruwahalhendrick/qwen35-hermes-finetune',
    liveUrl: undefined,
    date: '2026-11-18',
    title: {
      en: 'Qwen3.5-2B Hermes-Style Fine-Tune',
      id: 'Fine-Tune Qwen3.5-2B Gaya Hermes'
    },
    subtitle: {
      en: 'Colab T4 fine-tuning recipe for Qwen3.5-2B with Hermes-style system prompting, merged to Q4_K_M GGUF',
      id: 'Resep fine-tuning Colab T4 untuk Qwen3.5-2B dengan system prompting gaya Hermes, digabung ke Q4_K_M GGUF'
    },
    summary: {
      en: 'Fine-tuning recipe for Qwen3.5-2B using Hermes-style system prompting on Colab T4. Training pipeline: FP16 merge → Q4_K_M quantization. Output model optimized for edge deployment on CPU-only hardware with tool-calling and system instruction following.',
      id: 'Resep fine-tuning Qwen3.5-2B menggunakan system prompting gaya Hermes pada Colab T4. Pipeline pelatihan: FP16 merge → quantisasi Q4_K_M. Model output dioptimalkan untuk deployment edge pada hardware CPU-only dengan pemanggilan alat dan pengikutan instruksi sistem.'
    },
    tags: ['Qwen3.5-2B', 'fine-tune', 'Hermes', 'Colab T4', 'Q4_K_M', 'GGUF'],
    headlineStat: '23-minute Colab T4 recipe',
    hardwareTarget: 'Colab T4 GPU → Q4_K_M GGUF for CPU-only deployment',
    bibtex: '@software{maruwahal2026qwen35hermes,\n  title={Qwen3.5-2B Hermes-Style Fine-Tune},\n  author={Maruwahal Hendrick},\n  year={2026},\n  url={https://github.com/maruwahalhendrick/qwen35-hermes-finetune}\n}',
    installCmd: 'git clone https://github.com/maruwahalhendrick/qwen35-hermes-finetune.git\ncd qwen35-hermes-finetune',
    keyMetrics: [
      { label: { en: 'Training time', id: 'Waktu pelatihan' }, value: '23 min' },
      { label: { en: 'Hardware', id: 'Perangkat keras' }, value: 'Colab T4', note: { en: 'FP16 merge → Q4_K_M', id: 'FP16 merge → Q4_K_M' } },
      { label: { en: 'Output quant', id: 'Output quant' }, value: 'Q4_K_M GGUF', note: { en: '~1,222 MB', id: '~1,222 MB' } }
    ],
    visualKind: 'lora-curve',
    sections: [
      {
        id: 'method',
        heading: { en: 'Fine-tuning method', id: 'Metode fine-tuning' },
        eli5: {
          en: 'We took the Qwen3.5-2B model and taught it to follow Hermes-style system instructions using a Colab T4 GPU. The result is a model that is good at using tools and following system directions, then compressed to Q4_K_M so it can run on old laptops.',
          id: 'Kami mengambil model Qwen3.5-2B dan mengajarinya untuk mengikuti instruksi sistem gaya Hermes menggunakan GPU Colab T4. Hasilnya adalah model yang baik dalam menggunakan alat dan mengikuti arahan sistem, lalu dikompresi ke Q4_K_M sehingga dapat berjalan di laptop lama.'
        },
        forensic: {
          en: 'Training pipeline on Colab T4: LoRA fine-tune on Hermes-style system prompt dataset, FP16 merge of adapter weights, then Q4_K_M quantization via llama.cpp. Output GGUF ~1,222 MB. Optimized for tool-calling and system instruction following on CPU-only edge hardware. See posttrain/COLAB_T4_GUIDE.md for the exact 23-minute recipe.',
          id: 'Pipeline pelatihan pada Colab T4: LoRA fine-tune pada dataset system prompt gaya Hermes, FP16 merge bobot adapter, lalu quantisasi Q4_K_M melalui llama.cpp. Output GGUF ~1,222 MB. Dioptimalkan untuk pemanggilan alat dan pengikutan instruksi sistem pada perangkat keras edge CPU-only. Lihat posttrain/COLAB_T4_GUIDE.md untuk resep 23 menit yang tepat.'
        },
        diagramType: 'lora-curve'
      }
    ]
  },
  {
    slug: 'deterministic-motion-paintings',
    number: '06',
    category: 'interactive',
    hasInteractiveArtifact: false,
    repoName: undefined,
    repoUrl: undefined,
    liveUrl: undefined,
    date: '2026-11-15',
    title: {
      en: 'Deterministic Motion Paintings',
      id: 'Lukisan Gerak Deterministik'
    },
    subtitle: {
      en: 'Code-generated generative art: deterministic animation system with astrolabe grid and brass/copper hardware aesthetics',
      id: 'Seni generatif generated by code: sistem animasi deterministik dengan grid astrolabe dan estetika hardware brass/tembaga'
    },
    summary: {
      en: 'Deterministic generative art system producing motion paintings with fixed seeds and reproducible output. Features astrolabe grid compositions, brass/copper hardware aesthetics, and archival risograph textures. No AI models involved — pure code-driven animation.',
      id: 'Sistem seni generatif deterministik yang menghasilkan lukisan gerak dengan seed tetap dan output yang dapat direproduksi. Fitur komposisi grid astrolabe, estetika hardware brass/tembaga, dan tekstur risograph arsip. Tidak ada model AI yang terlibat — animasi driven by code murni.'
    },
    tags: ['generative-art', 'deterministic', 'motion-painting', 'astrolabe', 'code-driven'],
    headlineStat: 'Code-driven, no AI',
    hardwareTarget: 'Any modern browser with Canvas 2D / WebGL',
    keyMetrics: [
      { label: { en: 'AI models used', id: 'Model AI yang digunakan' }, value: '0', note: { en: 'Pure code-driven animation', id: 'Animasi driven by code murni' } },
      { label: { en: 'Deterministic seed', id: 'Seed deterministik' }, value: 'Fixed', note: { en: 'Reproducible output', id: 'Output yang dapat direproduksi' } },
      { label: { en: 'Visual style', id: 'Gaya visual' }, value: 'Astrolabe grid', note: { en: 'Brass / copper / risograph', id: 'Brass / tembaga / risograph' } }
    ],
    visualKind: 'astrolabe-grid',
    sections: [
      {
        id: 'system',
        heading: { en: 'Deterministic animation system', id: 'Sistem animasi deterministik' },
        eli5: {
          en: 'These paintings are made by code, not by AI. Every time you run the same code with the same starting number (seed), you get the exact same picture. The art uses astrolabe grids and brass/copper colors to look like old scientific instruments.',
          id: 'Lukisan ini dibuat oleh code, bukan oleh AI. Setiap kali Anda menjalankan code yang sama dengan angka awal (seed) yang sama, Anda mendapatkan gambar yang sama persis. Seni menggunakan grid astrolabe dan warna brass/tembaga untuk terlihat seperti alat ilmiah lama.'
        },
        forensic: {
          en: 'Deterministic motion painting system using Canvas 2D / WebGL with fixed PRNG seeds. Composition engine places astrolabe grid elements with brass (#B78946) and copper accents over Warm Linen (#EBE4D2) background with archival risograph grain. Output is fully reproducible given the same seed. No LLM, no diffusion model, no external assets.',
          id: 'Sistem lukisan gerak deterministik menggunakan Canvas 2D / WebGL dengan PRNG seed tetap. Mesin komposisi menempatkan elemen grid astrolabe dengan aksen brass (#B78946) dan copper di latar Warm Linen (#EBE4D2) dengan tekstur risograph arsip. Output sepenuhnya dapat direproduksi dengan seed yang sama. Tidak ada LLM, tidak ada model difusi, tidak ada aset eksternal.'
        },
        diagramType: 'motion-grid'
      }
    ]
  }
];

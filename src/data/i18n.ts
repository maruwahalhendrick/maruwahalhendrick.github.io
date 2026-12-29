export type Lang = 'en' | 'id';
interface T { en: string; id: string }

const SHARED = {
  nav: {
    home: { en: 'Home', id: 'Beranda' },
    works: { en: 'Works', id: 'Karya' },
    artifacts: { en: 'Artifacts', id: 'Artefak' },
    benchmarks: { en: 'Benchmarks', id: 'Benchmark' },
    notes: { en: 'Lab Notes', id: 'Catatan Lab' },
    about: { en: 'About', id: 'Tentang' },
    languageToggle: { en: 'Language', id: 'Bahasa' },
  },
  hero: {
    title: { en: 'Open R&D', id: 'R&D Terbuka' },
    subtitle: { en: 'Independent research and development by Maruwahal Hendrick.', id: 'Penelitian dan pengembangan independen oleh Maruwahal Hendrick.' },
    exploreWorks: { en: 'Explore Works', id: 'Jelajahi Karya' },
    viewBenchmarks: { en: 'View Benchmarks', id: 'Lihat Benchmark' },
  },
  filters: {
    all: { en: 'All', id: 'Semua' },
    papers: { en: 'Papers', id: 'Makalah' },
    projects: { en: 'Projects', id: 'Proyek' },
    interactive: { en: 'Interactive', id: 'Interaktif' },
  },
  benchmarkExplorer: {
    title: { en: 'Benchmark Explorer', id: 'Penjelajah Benchmark' },
    subtitle: { en: 'Real measured numbers from the ThinkPad E430 CPU-only Edge LLM benchmark.', id: 'Angka pengukuran nyata dari benchmark Edge LLM CPU-only ThinkPad E430.' },
    configMode: { en: 'Config Mode', id: 'Mode Konfigurasi' },
    defaultConfig: { en: 'Default (-c 4096)', id: 'Default (-c 4096)' },
    optimalConfig: { en: 'Optimal (-c 2048, --cache-ram 0)', id: 'Optimal (-c 2048, --cache-ram 0)' },
    hardwareBudget: { en: 'Hardware Budget', id: 'Anggaran Hardware' },
    thinkpadE430: { en: '5.6 GiB ThinkPad E430', id: '5.6 GiB ThinkPad E430' },
    ram8GiB: { en: '8 GiB RAM', id: '8 GiB RAM' },
    ram16GiB: { en: '16 GiB RAM', id: '16 GiB RAM' },
    modelColumn: { en: 'Model', id: 'Model' },
    ggufSize: { en: 'GGUF Size (MB)', id: 'Ukuran GGUF (MB)' },
    peakRamDefault: { en: 'Peak RAM Default (MB)', id: 'Peak RAM Default (MB)' },
    peakRamOptimal: { en: 'Peak RAM Optimal (MB)', id: 'Peak RAM Optimal (MB)' },
    genSpeedDefault: { en: 'Gen Speed Default (tok/s)', id: 'Kecepatan Gen Default (tok/s)' },
    genSpeedOptimal: { en: 'Gen Speed Optimal (tok/s)', id: 'Kecepatan Gen Optimal (tok/s)' },
    promptSpeed: { en: 'Prompt Speed (tok/s)', id: 'Kecepatan Prompt (tok/s)' },
    textScore: { en: 'Text Score (/190)', id: 'Skor Teks (/190)' },
    visionScore: { en: 'Vision Score (/10)', id: 'Skor Vision (/10)' },
    fitsInBudget: { en: 'Fits in budget', id: 'Muat dalam anggaran' },
    exceedsBudget: { en: 'Exceeds budget', id: 'Melebihi anggaran' },
  },
  detailPage: {
    eli5Label: { en: 'ELI5', id: 'ELI5' },
    forensicLabel: { en: 'Forensic', id: 'Forensik' },
    copyBibtex: { en: 'Copy BibTeX', id: 'Salin BibTeX' },
    copyCli: { en: 'Copy CLI', id: 'Salin CLI' },
    copied: { en: 'Copied', id: 'Tersalin' },
    openRepo: { en: 'Open Repository', id: 'Buka Repositori' },
    openLive: { en: 'Open Live Site', id: 'Buka Situs Langsung' },
    viewArtifact: { en: 'View Artifact', id: 'Lihat Artefak' },
    relatedArtifact: { en: 'Related artifact', id: 'Artefak terkait' },
  },
  drawer: {
    title: { en: 'Quick Nav', id: 'Navigasi Cepat' },
    keyboardShortcut: { en: '/ or Ctrl+K', id: 'atau Ctrl+K' },
    searchPlaceholder: { en: 'Search papers, projects, artifacts…', id: 'Cari makalah, proyek, artefak…' },
    results: { en: 'Results', id: 'Hasil' },
    noResults: { en: 'No results found', id: 'Tidak ditemukan hasil' },
  },
  commandPalette: {
    title: { en: 'Command Palette', id: 'Palet Perintah' },
    shortcut: { en: '/ or Ctrl+K', id: 'atau Ctrl+K' },
    placeholder: { en: 'Type to navigate…', id: 'Ketik untuk menavigasi…' },
    go: { en: 'Go', id: 'Pergi' },
  },
  labNotes: {
    title: { en: 'Lab Notes', id: 'Catatan Lab' },
    subtitle: { en: 'Recent findings from the Maruwahal Hendrick Open R&D lab.', id: 'Temuan terbaru dari lab Open R&D Maruwahal Hendrick.' },
    tagFinding: { en: 'Finding', id: 'Temuan' },
    tagLaunch: { en: 'Launch', id: 'Peluncuran' },
    relatedWork: { en: 'Related work', id: 'Karya terkait' },
  },
  about: {
    title: { en: 'About', id: 'Tentang' },
    subtitle: { en: 'Maruwahal Hendrick — independent Open R&D. Static site, zero backend, no tracking.', id: 'Maruwahal Hendrick — Open R&D independen. Situs statis, tanpa backend, tanpa pelacakan.' },
    builtWith: { en: 'Built with', id: 'Dibangun dengan' },
    deployedOn: { en: 'Deployed on GitHub Pages', id: 'Di-deploy di GitHub Pages' },
    contact: { en: 'Contact', id: 'Kontak' },
  },
  footer: {
    copyright: { en: '© 2026 Maruwahal Hendrick. Open R&D.', id: '© 2026 Maruwahal Hendrick. R&D Terbuka.' },
    openSource: { en: 'Open source. No tracking.', id: 'Open source. Tanpa pelacakan.' },
    noTracking: { en: 'No analytics, no cookies.', id: 'Tanpa analitik, tanpa cookie.' },
  },
} satisfies Record<string, Record<string, T>>;

export type UIStrings = typeof SHARED;
export const UI_COPY: Record<Lang, UIStrings> = { en: SHARED, id: SHARED };

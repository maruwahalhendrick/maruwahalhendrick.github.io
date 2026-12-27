export type Lang = 'en' | 'id';

export interface UIStrings {
  nav: {
    home: LocalizedText;
    works: LocalizedText;
    artifacts: LocalizedText;
    benchmarks: LocalizedText;
    notes: LocalizedText;
    about: LocalizedText;
    languageToggle: LocalizedText;
  };
  hero: {
    title: LocalizedText;
    subtitle: LocalizedText;
    exploreWorks: LocalizedText;
    viewBenchmarks: LocalizedText;
  };
  filters: {
    all: LocalizedText;
    papers: LocalizedText;
    projects: LocalizedText;
    interactive: LocalizedText;
  };
  benchmarkExplorer: {
    title: LocalizedText;
    subtitle: LocalizedText;
    configMode: LocalizedText;
    defaultConfig: LocalizedText;
    optimalConfig: LocalizedText;
    hardwareBudget: LocalizedText;
    thinkpadE430: LocalizedText;
    ram8GiB: LocalizedText;
    ram16GiB: LocalizedText;
    modelColumn: LocalizedText;
    ggufSize: LocalizedText;
    peakRamDefault: LocalizedText;
    peakRamOptimal: LocalizedText;
    genSpeedDefault: LocalizedText;
    genSpeedOptimal: LocalizedText;
    promptSpeed: LocalizedText;
    textScore: LocalizedText;
    visionScore: LocalizedText;
    fitsInBudget: LocalizedText;
    exceedsBudget: LocalizedText;
  };
  detailPage: {
    eli5Label: LocalizedText;
    forensicLabel: LocalizedText;
    copyBibtex: LocalizedText;
    copyCli: LocalizedText;
    copied: LocalizedText;
    openRepo: LocalizedText;
    openLive: LocalizedText;
    viewArtifact: LocalizedText;
    relatedArtifact: LocalizedText;
  };
  drawer: {
    title: LocalizedText;
    keyboardShortcut: LocalizedText;
    searchPlaceholder: LocalizedText;
    results: LocalizedText;
    noResults: LocalizedText;
  };
  commandPalette: {
    title: LocalizedText;
    shortcut: LocalizedText;
    placeholder: LocalizedText;
    go: LocalizedText;
  };
  labNotes: {
    title: LocalizedText;
    subtitle: LocalizedText;
    tagFinding: LocalizedText;
    tagLaunch: LocalizedText;
    relatedWork: LocalizedText;
  };
  about: {
    title: LocalizedText;
    subtitle: LocalizedText;
    builtWith: LocalizedText;
    deployedOn: LocalizedText;
    contact: LocalizedText;
  };
  footer: {
    copyright: LocalizedText;
    openSource: LocalizedText;
    noTracking: LocalizedText;
  };
}

interface LocalizedText {
  en: string;
  id: string;
}

export const UI_COPY: Record<Lang, UIStrings> = {
  en: {
    nav: {
      home: { en: 'Home', id: 'Beranda' },
      works: { en: 'Works', id: 'Karya' },
      artifacts: { en: 'Artifacts', id: 'Artefak' },
      benchmarks: { en: 'Benchmarks', id: 'Benchmark' },
      notes: { en: 'Lab Notes', id: 'Catatan Lab' },
      about: { en: 'About', id: 'Tentang' },
      languageToggle: { en: 'Language', id: 'Bahasa' }
    },
    hero: {
      title: { en: 'Open R&D', id: 'R&D Terbuka' },
      subtitle: { en: 'Independent research and development by Maruwahal Hendrick. Edge AI, offline language models, and deterministic systems on legacy hardware.', id: 'Penelitian dan pengembangan independen oleh Maruwahal Hendrick. AI edge, model bahasa offline, dan sistem deterministik pada perangkat keras lama.' },
      exploreWorks: { en: 'Explore Works', id: 'Jelajahi Karya' },
      viewBenchmarks: { en: 'View Benchmarks', id: 'Lihat Benchmark' }
    },
    filters: {
      all: { en: 'All', id: 'Semua' },
      papers: { en: 'Papers', id: 'Makalah' },
      projects: { en: 'Projects', id: 'Proyek' },
      interactive: { en: 'Interactive', id: 'Interaktif' }
    },
    benchmarkExplorer: {
      title: { en: 'Benchmark Explorer', id: 'Penjelajah Benchmark' },
      subtitle: { en: 'Real measured numbers from the ThinkPad E430 CPU-only Edge LLM benchmark. Compare Default vs Optimal config and hardware budgets.', id: 'Angka pengukuran nyata dari benchmark Edge LLM CPU-only ThinkPad E430. Bandingkan konfigurasi Default vs Optimal dan anggaran hardware.' },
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
      exceedsBudget: { en: 'Exceeds budget', id: 'Melebihi anggaran' }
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
      relatedArtifact: { en: 'Related artifact', id: 'Artefak terkait' }
    },
    drawer: {
      title: { en: 'Quick Nav', id: 'Navigasi Cepat' },
      keyboardShortcut: { en: '/ or Ctrl+K', id: 'atau Ctrl+K' },
      searchPlaceholder: { en: 'Search papers, projects, artifacts…', id: 'Cari makalah, proyek, artefak…' },
      results: { en: 'Results', id: 'Hasil' },
      noResults: { en: 'No results found', id: 'Tidak ditemukan hasil' }
    },
    commandPalette: {
      title: { en: 'Command Palette', id: 'Palet Perintah' },
      shortcut: { en: '/ or Ctrl+K', id: 'atau Ctrl+K' },
      placeholder: { en: 'Type to navigate…', id: 'Ketik untuk menavigasi…' },
      go: { en: 'Go', id: 'Pergi' }
    },
    labNotes: {
      title: { en: 'Lab Notes', id: 'Catatan Lab' },
      subtitle: { en: 'Recent findings from the Maruwahal Hendrick Open R&D lab.', id: 'Temuan terbaru dari lab Open R&D Maruwahal Hendrick.' },
      tagFinding: { en: 'Finding', id: 'Temuan' },
      tagLaunch: { en: 'Launch', id: 'Peluncuran' },
      relatedWork: { en: 'Related work', id: 'Karya terkait' }
    },
    about: {
      title: { en: 'About', id: 'Tentang' },
      subtitle: { en: 'Maruwahal Hendrick — independent Open R&D. Edge AI on legacy hardware, offline language models, deterministic systems. Static site, zero backend, no tracking.', id: 'Maruwahal Hendrick — Open R&D independen. AI edge pada perangkat keras lama, model bahasa offline, sistem deterministik. Situs statis, zero backend, tanpa pelacakan.' },
      builtWith: { en: 'Built with', id: 'Dibangun dengan' },
      deployedOn: { en: 'Deployed on GitHub Pages', id: 'Di-deploy di GitHub Pages' },
      contact: { en: 'Contact', id: 'Kontak' }
    },
    footer: {
      copyright: { en: '© 2026 Maruwahal Hendrick. Open R&D.', id: '© 2026 Maruwahal Hendrick. R&D Terbuka.' },
      openSource: { en: 'Open source. No tracking.', id: 'Open source. Tanpa pelacakan.' },
      noTracking: { en: 'No analytics, no cookies.', id: 'Tanpa analitik, tanpa cookie.' }
    }
  },
  id: {
    nav: {
      home: { en: 'Home', id: 'Beranda' },
      works: { en: 'Works', id: 'Karya' },
      artifacts: { en: 'Artifacts', id: 'Artefak' },
      benchmarks: { en: 'Benchmarks', id: 'Benchmark' },
      notes: { en: 'Lab Notes', id: 'Catatan Lab' },
      about: { en: 'About', id: 'Tentang' },
      languageToggle: { en: 'Language', id: 'Bahasa' }
    },
    hero: {
      title: { en: 'Open R&D', id: 'R&D Terbuka' },
      subtitle: { en: 'Independent research and development by Maruwahal Hendrick. Edge AI, offline language models, and deterministic systems on legacy hardware.', id: 'Penelitian dan pengembangan independen oleh Maruwahal Hendrick. AI edge, model bahasa offline, dan sistem deterministik pada perangkat keras lama.' },
      exploreWorks: { en: 'Explore Works', id: 'Jelajahi Karya' },
      viewBenchmarks: { en: 'View Benchmarks', id: 'Lihat Benchmark' }
    },
    filters: {
      all: { en: 'All', id: 'Semua' },
      papers: { en: 'Papers', id: 'Makalah' },
      projects: { en: 'Projects', id: 'Proyek' },
      interactive: { en: 'Interactive', id: 'Interaktif' }
    },
    benchmarkExplorer: {
      title: { en: 'Benchmark Explorer', id: 'Penjelajah Benchmark' },
      subtitle: { en: 'Real measured numbers from the ThinkPad E430 CPU-only Edge LLM benchmark. Compare Default vs Optimal config and hardware budgets.', id: 'Angka pengukuran nyata dari benchmark Edge LLM CPU-only ThinkPad E430. Bandingkan konfigurasi Default vs Optimal dan anggaran hardware.' },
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
      exceedsBudget: { en: 'Exceeds budget', id: 'Melebihi anggaran' }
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
      relatedArtifact: { en: 'Related artifact', id: 'Artefak terkait' }
    },
    drawer: {
      title: { en: 'Quick Nav', id: 'Navigasi Cepat' },
      keyboardShortcut: { en: '/ or Ctrl+K', id: 'atau Ctrl+K' },
      searchPlaceholder: { en: 'Search papers, projects, artifacts…', id: 'Cari makalah, proyek, artefak…' },
      results: { en: 'Results', id: 'Hasil' },
      noResults: { en: 'No results found', id: 'Tidak ditemukan hasil' }
    },
    commandPalette: {
      title: { en: 'Command Palette', id: 'Palet Perintah' },
      shortcut: { en: '/ or Ctrl+K', id: 'atau Ctrl+K' },
      placeholder: { en: 'Type to navigate…', id: 'Ketik untuk menavigasi…' },
      go: { en: 'Go', id: 'Pergi' }
    },
    labNotes: {
      title: { en: 'Lab Notes', id: 'Catatan Lab' },
      subtitle: { en: 'Recent findings from the Maruwahal Hendrick Open R&D lab.', id: 'Temuan terbaru dari lab Open R&D Maruwahal Hendrick.' },
      tagFinding: { en: 'Finding', id: 'Temuan' },
      tagLaunch: { en: 'Launch', id: 'Peluncuran' },
      relatedWork: { en: 'Related work', id: 'Karya terkait' }
    },
    about: {
      title: { en: 'About', id: 'Tentang' },
      subtitle: { en: 'Maruwahal Hendrick — independent Open R&D. Edge AI on legacy hardware, offline language models, deterministic systems. Static site, zero backend, no tracking.', id: 'Maruwahal Hendrick — Open R&D independen. AI edge pada perangkat keras lama, model bahasa offline, sistem deterministik. Situs statis, zero backend, tanpa pelacakan.' },
      builtWith: { en: 'Built with', id: 'Dibangun dengan' },
      deployedOn: { en: 'Deployed on GitHub Pages', id: 'Di-deploy di GitHub Pages' },
      contact: { en: 'Contact', id: 'Kontak' }
    },
    footer: {
      copyright: { en: '© 2026 Maruwahal Hendrick. Open R&D.', id: '© 2026 Maruwahal Hendrick. R&D Terbuka.' },
      openSource: { en: 'Open source. No tracking.', id: 'Open source. Tanpa pelacakan.' },
      noTracking: { en: 'No analytics, no cookies.', id: 'Tanpa analitik, tanpa cookie.' }
    }
  }
};

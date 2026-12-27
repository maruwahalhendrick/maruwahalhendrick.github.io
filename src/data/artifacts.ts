import type { ArtifactItem } from '../types/content';

export const ARTIFACTS: ArtifactItem[] = [
  {
    slug: 'lfm3-forensic-report',
    title: {
      en: 'LFM3 × pi-tek Forensic Report',
      id: 'Laporan Forensik LFM3 × pi-tek'
    },
    description: {
      en: 'Full technical research dossier for the LFM3-1.7B × pi-tek-edge-agent systems study (EXP-01 to EXP-12). Sandy Bridge AVX1 findings, kernel memory telemetry, and speed measurements on ThinkPad E430.',
      id: 'Dossier teknis lengkap untuk studi sistem LFM3-1.7B × pi-tek-edge-agent (EXP-01 hingga EXP-12). Temuan Sandy Bridge AVX1, telemetri memori kernel, dan pengukuran kecepatan pada ThinkPad E430.'
    },
    filePath: './artifacts/lfm3_pi_tek_forensic_report.html',
    fileSizeLabel: '77 KB',
    relatedWorkSlug: 'lfm3-pi-tek-study',
    date: '2026-11-24',
    formatLabel: 'Standalone HTML'
  },
  {
    slug: 'pi-tek-eli5-storybook',
    title: {
      en: 'pi-tek ELI5 Storybook',
      id: 'Cerita Mudah pi-tek (ELI5)'
    },
    description: {
      en: 'Plain-language visual guide explaining how pi-tek-edge-agent runs offline AI agents with 0 MB idle model RAM on a 14-year-old laptop. Three-Layer Architecture explained without jargon.',
      id: 'Panduan visual bahasa sederhana yang menjelaskan bagaimana pi-tek-edge-agent menjalankan agen AI offline dengan 0 MB model RAM idle pada laptop berusia 14 tahun. Arsitektur Tiga Lapisan dijelaskan tanpa jargon.'
    },
    filePath: './artifacts/lfm3_pi_tek_eli5_storybook.html',
    fileSizeLabel: '74 KB',
    relatedWorkSlug: 'pi-tek-edge-agent',
    date: '2026-11-24',
    formatLabel: 'Standalone HTML'
  }
];

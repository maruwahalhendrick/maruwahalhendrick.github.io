import type { LabNote } from '../types/content';

/**
 * Portal-level milestone notes. All project-specific empirical findings are hydrated
 * automatically from repo-side `atelier.json` manifests (zero duplication).
 */
export const LAB_NOTES: LabNote[] = [
  {
    id: 'static-github-pages-launch',
    date: '2026-11-25',
    tag: 'launch',
    title: {
      en: 'Open R&D static portal & deterministic protocol launched',
      id: 'Portal Open R&D statis & protokol deterministik diluncurkan',
    },
    body: {
      en: 'Zero-backend GitHub Pages portal synced via maruwahal-atelier/v1. Only repositories carrying a validated atelier.json opt-in manifest are admitted to the 3D Atelier and RSS feed.',
      id: 'Portal GitHub Pages tanpa backend tersinkron via maruwahal-atelier/v1. Hanya repositori dengan manifest opt-in atelier.json tervalidasi yang tampil di Atelier 3D dan feed RSS.',
    },
  },
];

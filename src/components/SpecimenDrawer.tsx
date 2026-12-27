import { useCallback, useEffect, useRef } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import type { Lang, WorkItem, SyncedRepo } from '../types/content';
import { UI_COPY } from '../data/i18n';

type Props = {
  work: WorkItem | null;
  syncedRepo?: SyncedRepo;
  lang: Lang;
  onClose: () => void;
  onOpenWork: (slug: string) => void;
  onOpenArtifact: (artifactSlug: string) => void;
};

import { icons } from './Icons';

const drawerT = (lang: Lang, key: string) => {
  const dict: Record<string, { en: string; id: string }> = {
    title: { en: 'Quick Inspect', id: 'Inspeksi Cepat' },
    summary: { en: 'Summary', id: 'Ringkasan' },
    readFull: { en: 'Read Full Publication', id: 'Baca Publikasi Lengkap' },
    openArtifact: { en: 'Open Interactive Artifact', id: 'Buka Artefak Interaktif' },
    githubSource: { en: 'GitHub Source', id: 'Sumber GitHub' },
    stars: { en: 'Synced repo stars', id: 'Bintang repo sinkron' },
  };
  return dict[key]?.[lang] || key;
};

export default function SpecimenDrawer({
  work,
  syncedRepo,
  lang,
  onClose,
  onOpenWork,
  onOpenArtifact,
}: Props) {
  const drawerRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);

  // GSAP slide-in from right on every work open (Emil drawer timing: crisp 240ms ease-out)
  useGSAP(
    () => {
      if (!work || !drawerRef.current || !backdropRef.current) return;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced) {
        gsap.set(backdropRef.current, { opacity: 1 });
        gsap.set(drawerRef.current, { xPercent: 0 });
        return;
      }
      const tl = gsap.timeline();
      tl.fromTo(
        backdropRef.current,
        { opacity: 0 },
        { opacity: 1, duration: 0.18, ease: 'power2.out' }
      ).fromTo(
        drawerRef.current,
        { xPercent: 100 },
        { xPercent: 0, duration: 0.26, ease: 'power3.out' },
        0
      );
    },
    { dependencies: [work?.slug] }
  );

  const handleKey = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    },
    [onClose]
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [handleKey]);

  const handleCloseClick = useCallback(() => {
    onClose();
  }, [onClose]);

  if (!work) return null;

  const repo = syncedRepo;

  return (
    <>
      <div ref={backdropRef} className="mh-drawer-backdrop" onClick={handleCloseClick} />
      <div ref={drawerRef} className="mh-drawer">
        <button type="button" className="mh-drawer-close" onClick={handleCloseClick} aria-label="Close drawer">
          {icons.close}
        </button>
        <div className="mh-drawer-body">
          <header className="mh-drawer-header">
            <h2 className="mh-drawer-title mh-serif">{work.title[lang]}</h2>
            <span className="mh-drawer-number">{work.number}</span>
          </header>

          <div className="mh-drawer-meta">
            <span className="mh-drawer-category">{work.category}</span>
            <span className="mh-drawer-date">{work.date}</span>
            <span className="mh-drawer-hardware">{work.hardwareTarget}</span>
          </div>

          <div className="mh-drawer-summary">
            <h3 className="mh-drawer-section-title">{drawerT(lang, 'summary')}</h3>
            <p className="mh-drawer-summary-text">{work.summary[lang]}</p>
          </div>

          {repo && (
            <div className="mh-drawer-repo">
              <span className="mh-drawer-repo-label">{drawerT(lang, 'stars')}</span>
              <span className="mh-drawer-repo-value">{String(repo.stars ?? 0)}</span>
            </div>
          )}

          <div className="mh-drawer-actions">
            <a
              href={work.repoUrl || '#'}
              target="_blank"
              rel="noopener noreferrer"
              className="mh-drawer-btn mh-drawer-btn-primary"
              onClick={() => {
                onOpenWork(work.slug);
                onClose();
              }}
            >
              {drawerT(lang, 'readFull')} {icons.external}
            </a>
            {work.hasInteractiveArtifact && work.artifactSlug && (
              <button
                type="button"
                className="mh-drawer-btn mh-drawer-btn-secondary"
                onClick={() => {
                  const slug = work.artifactSlug!;
                  onOpenArtifact(slug);
                  onClose();
                }}
              >
                {drawerT(lang, 'openArtifact')}
              </button>
            )}
            {work.repoUrl && (
              <a
                href={work.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mh-drawer-btn mh-drawer-btn-secondary"
              >
                {drawerT(lang, 'githubSource')} {icons.external}
              </a>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

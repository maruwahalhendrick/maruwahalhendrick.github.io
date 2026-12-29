import { useCallback, useEffect } from 'react';
import type { Lang, WorkItem, SyncedRepo } from '../types/content';
import { icons } from './Icons';

type Props = {
  work: WorkItem | null;
  syncedRepo?: SyncedRepo;
  lang: Lang;
  onClose: () => void;
  onOpenWork: (slug: string) => void;
  onOpenArtifact: (artifactSlug: string) => void;
};

const drawerT = (lang: Lang, key: string) => {
  const dict: Record<string, { en: string; id: string }> = {
    summary: { en: 'Summary', id: 'Ringkasan' },
    readFull: { en: 'Read Full Publication', id: 'Baca Publikasi Lengkap' },
    openArtifact: { en: 'Open Interactive Artifact', id: 'Buka Artefak Interaktif' },
    githubSource: { en: 'GitHub Source', id: 'Sumber GitHub' },
    repoStatus: { en: 'Synced repository', id: 'Repositori tersinkron' },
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
  const handleKey = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopImmediatePropagation();
        onClose();
      }
    },
    [onClose]
  );

  useEffect(() => {
    if (!work) return;
    window.addEventListener('keydown', handleKey, true);
    return () => window.removeEventListener('keydown', handleKey, true);
  }, [work, handleKey]);

  if (!work) return null;

  return (
    <>
      <div className="mh-drawer-backdrop" onClick={onClose} aria-hidden="true" />
      <div
        className="mh-drawer"
        role="dialog"
        aria-modal="true"
        aria-label={work.title[lang]}
      >
        <button
          type="button"
          className="mh-drawer-close"
          onClick={onClose}
          aria-label={lang === 'id' ? 'Tutup pratinjau' : 'Close drawer'}
        >
          {icons.close}
        </button>
        <div className="mh-drawer-body">
          <header className="mh-drawer-header">
            <h2 className="mh-drawer-title mh-serif">{work.title[lang]}</h2>
            <span className="mh-drawer-number">{work.number}</span>
          </header>

          <div className="mh-drawer-meta">
            <span className="mh-drawer-category">
              {({ paper: lang === 'id' ? 'Paper' : 'Paper', project: lang === 'id' ? 'Proyek' : 'Project', interactive: lang === 'id' ? 'Interaktif' : 'Interactive' })[work.category]}
            </span>
            <span className="mh-drawer-date">{work.date}</span>
            <span className="mh-drawer-hardware">{work.hardwareTarget}</span>
          </div>

          <div className="mh-drawer-summary">
            <h3 className="mh-drawer-section-title">{drawerT(lang, 'summary')}</h3>
            <p className="mh-drawer-summary-text">{work.summary[lang]}</p>
          </div>

          {syncedRepo && (
            <div className="mh-drawer-repo">
              <span className="mh-drawer-repo-label">{drawerT(lang, 'repoStatus')}</span>
              <span className="mh-drawer-repo-value">
                {syncedRepo.language || 'Open R&D'} · {syncedRepo.updatedAt.slice(0, 10)}
              </span>
            </div>
          )}

          <div className="mh-drawer-actions">
            <button
              type="button"
              className="mh-drawer-btn mh-drawer-btn-primary"
              onClick={() => {
                onOpenWork(work.slug);
                onClose();
              }}
            >
              {drawerT(lang, 'readFull')} {icons.jump}
            </button>
            {work.hasInteractiveArtifact && work.artifactSlug && (
              <button
                type="button"
                className="mh-drawer-btn mh-drawer-btn-secondary"
                onClick={() => {
                  onOpenArtifact(work.artifactSlug!);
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

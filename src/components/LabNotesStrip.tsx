import { LabNote, Lang } from '../types/content';
import { RoughAnnotation } from './RoughAnnotation';

function formatSyncDate(raw: string): string {
  if (!raw) return '';
  return raw.includes('T') ? raw.slice(0, 10) + ' UTC' : raw;
}

const t = (lang: Lang, key: string) => {
  const dict: Record<string, { en: string; id: string }> = {
    rss: { en: 'RSS feed', id: 'Umpan RSS' },
    synced: { en: 'Build sync', id: 'Sinkronisasi build' },
    notes: { en: 'Living Lab Notes', id: 'Catatan Lab Hidup' },
    readRss: { en: 'Read RSS feed', id: 'Baca umpan RSS' },
  };
  return dict[key]?.[lang] || key;
};

type Props = {
  notes: LabNote[];
  lang: Lang;
  syncedAt: string;
  repoSource: string;
  onOpenWork: (slug: string) => void;
};

export default function LabNotesStrip({ notes, lang, syncedAt, repoSource, onOpenWork }: Props) {
  return (
    <section className="mh-lab-notes">
      <div className="mh-lab-notes-header">
        <h2 className="mh-lab-notes-title mh-serif">
          <RoughAnnotation color="var(--mh-brass)">{t(lang, 'notes')}</RoughAnnotation>
        </h2>
        <div className="mh-lab-notes-meta">
          <span>{t(lang, 'synced')}: {formatSyncDate(syncedAt)}</span>
          <span>·</span>
          <span>{repoSource}</span>
          <span>·</span>
          <a
            href="./rss.xml"
            target="_blank"
            rel="noopener noreferrer"
            className="mh-lab-link"
            aria-label={t(lang, 'readRss')}
          >
            {t(lang, 'rss')}
          </a>
        </div>
      </div>
      <div className="mh-lab-notes-list">
        {notes.map((note) => {
          const related = note.relatedSlug;
          return (
            <div
              key={note.id}
              className="mh-lab-note"
              onClick={() => {
                if (related) {
                  onOpenWork(related);
                }
              }}
              role="button"
              tabIndex={0}
            >
              <span className="mh-lab-date">{note.date}</span>
              <span className="mh-lab-tag">{note.tag}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <span className="mh-lab-title">{note.title[lang]}</span>
                <span className="mh-lab-body">{note.body[lang]}</span>
              </div>
              {related && (
                <button
                  type="button"
                  className="mh-lab-link"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenWork(related);
                  }}
                >
                  {lang === 'id' ? 'Buka studi →' : 'Open study →'}
                </button>
              )}
            </div>
          );
        })}
        {notes.length === 0 && (
          <div className="mh-lab-note">
            <span className="mh-lab-date">—</span>
            <span className="mh-lab-tag">—</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <span className="mh-lab-title">{lang === 'id' ? 'Belum ada catatan lab.' : 'No lab notes yet.'}</span>
              <span className="mh-lab-body">{lang === 'id' ? 'Catatan akan muncul di sini setelah sinkronisasi build.' : 'Notes will appear here after build sync.'}</span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

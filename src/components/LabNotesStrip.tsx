import type { LabNote, Lang } from '../types/content';
import { RoughAnnotation } from './RoughAnnotation';

function formatSyncDate(raw: string): string {
  if (!raw) return '';
  return raw.includes('T') ? raw.slice(0, 10) + ' UTC' : raw;
}

const t = (lang: Lang, key: string) => {
  const dict: Record<string, { en: string; id: string }> = {
    rss: { en: 'RSS 2.0', id: 'RSS 2.0' },
    synced: { en: 'Synced', id: 'Sinkron' },
    notes: { en: 'Field Logbook', id: 'Catatan Lapangan' },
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
    <section className="mh-lab-notes" aria-label={t(lang, 'notes')}>
      <div className="mh-lab-notes-header">
        <h2 className="mh-lab-notes-title mh-serif">
          <RoughAnnotation color="var(--mh-brass)">{t(lang, 'notes')}</RoughAnnotation>
        </h2>
        <div className="mh-lab-notes-meta">
          <span>{t(lang, 'synced')} {formatSyncDate(syncedAt)}</span>
          <span aria-hidden="true">·</span>
          <span>{repoSource}</span>
          <span aria-hidden="true">·</span>
          <a
            href="./rss.xml"
            target="_blank"
            rel="noopener noreferrer"
            className="mh-lab-link"
            aria-label={t(lang, 'readRss')}
          >
            {t(lang, 'rss')} ↗
          </a>
        </div>
      </div>

      <ol className="mh-lab-ledger">
        {notes.map((note) => {
          const related = note.relatedSlug;
          return (
            <li key={note.id} className="mh-lab-ledger-row">
              <span className="mh-lab-date mh-tabular">{note.date}</span>
              <span className="mh-lab-tag">{note.tag}</span>
              <div className="mh-lab-entry">
                <strong className="mh-lab-title">{note.title[lang]}</strong>
                <p className="mh-lab-body">{note.body[lang]}</p>
              </div>
              {related ? (
                <button
                  type="button"
                  className="mh-lab-link"
                  onClick={() => onOpenWork(related)}
                >
                  {lang === 'id' ? 'Baca →' : 'Read →'}
                </button>
              ) : (
                <span className="mh-lab-dash" aria-hidden="true">—</span>
              )}
            </li>
          );
        })}
        {notes.length === 0 && (
          <li className="mh-lab-ledger-row">
            <span className="mh-lab-date">—</span>
            <span className="mh-lab-tag">—</span>
            <div className="mh-lab-entry">
              <strong className="mh-lab-title">{lang === 'id' ? 'Belum ada catatan lapangan.' : 'No field notes yet.'}</strong>
              <p className="mh-lab-body">{lang === 'id' ? 'Catatan muncul setelah sinkronisasi build.' : 'Entries appear after build synchronization.'}</p>
            </div>
          </li>
        )}
      </ol>
    </section>
  );
}

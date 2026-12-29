import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ArtifactItem, Lang, WorkItem } from '../types/content';
import { icons } from './Icons';

type Entry = {
  type: 'work' | 'artifact' | 'station' | 'about' | 'rss';
  id: string;
  title: string;
  subtitle?: string;
  path: string;
  external?: boolean;
};

function isNonFrameableUrl(url: string): boolean {
  return /^https?:\/\/(github\.com|colab\.research\.google\.com|www\.kaggle\.com|kaggle\.com)\//i.test(url) || /\.pdf(\?|$)/i.test(url);
}

export default function CommandPalette({
  isOpen,
  onClose,
  works,
  artifacts,
  lang,
  onNavigate,
}: {
  isOpen: boolean;
  onClose: () => void;
  works: WorkItem[];
  artifacts: ArtifactItem[];
  lang: Lang;
  onNavigate: (path: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [highlighted, setHighlighted] = useState(0);
  const [query, setQuery] = useState('');

  const entries = useMemo<Entry[]>(() => {
    const workEntries: Entry[] = works.map((w) => ({
      type: 'work',
      id: `work:${w.slug}`,
      title: w.title[lang],
      subtitle: `${w.headlineStat} · ${w.summary[lang]}`,
      path: `/work/${w.slug}`,
    }));

    const artifactEntries: Entry[] = artifacts.map((a) => {
      const resolved = a.filePathByLang?.[lang] ?? a.filePath;
      const directExternal = isNonFrameableUrl(resolved);
      return {
        type: 'artifact',
        id: `artifact:${a.slug}`,
        title: a.title[lang],
        subtitle: a.description[lang],
        path: directExternal ? resolved : `/artifacts/${a.slug}`,
        external: directExternal,
      };
    });

    const stationEntries: Entry[] = [
      {
        type: 'station',
        id: 'station:benchmarks',
        title: lang === 'id' ? 'Penjelajah Benchmark Edge LLM' : 'Edge LLM Benchmark Explorer',
        subtitle: 'ThinkPad E430 · llama.cpp b12606 · CPU-only',
        path: '#benchmarks',
      },
      {
        type: 'station',
        id: 'station:harness',
        title: lang === 'id' ? 'Harness Agen & Engine Edge' : 'Agent Harnesses & Edge Engines',
        subtitle: 'katsya C11 · pi-tek-edge-agent · voice-dictation',
        path: '#harness',
      },
      {
        type: 'station',
        id: 'station:notebooks',
        title: lang === 'id' ? 'Notebook Compute Colab & Kaggle' : 'Colab & Kaggle Compute Notebooks',
        subtitle: lang === 'id' ? 'Blueprint .ipynb untuk training & inferensi' : 'Runnable .ipynb training & inference blueprints',
        path: '#notebooks',
      },
      {
        type: 'about',
        id: 'about',
        title: lang === 'id' ? 'Tentang Maruwahal Hendrick' : 'About Maruwahal Hendrick',
        subtitle: lang === 'id' ? 'Portal Open R&D independen & daftar repo' : 'Independent Open R&D portal & synced repos',
        path: '/about',
      },
      {
        type: 'rss',
        id: 'rss',
        title: lang === 'id' ? 'Umpan RSS' : 'RSS Feed',
        subtitle: './rss.xml',
        path: './rss.xml',
        external: true,
      },
    ];

    return [...workEntries, ...artifactEntries, ...stationEntries];
  }, [works, artifacts, lang]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q
      ? entries.filter(
          (e) =>
            e.title.toLowerCase().includes(q) ||
            (e.subtitle || '').toLowerCase().includes(q) ||
            e.type.includes(q)
        )
      : entries;
  }, [entries, query]);

  const openEntry = useCallback(
    (entry: Entry) => {
      if (entry.external) {
        window.open(entry.path, '_blank', 'noopener,noreferrer');
      } else {
        onNavigate(entry.path);
      }
      onClose();
    },
    [onClose, onNavigate]
  );

  useEffect(() => {
    if (isOpen) {
      setHighlighted(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    } else {
      setQuery('');
    }
  }, [isOpen]);

  useEffect(() => {
    setHighlighted(0);
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopImmediatePropagation();
        onClose();
      } else if (e.key === 'ArrowDown' && filtered.length) {
        e.preventDefault();
        setHighlighted((h) => (h + 1) % filtered.length);
      } else if (e.key === 'ArrowUp' && filtered.length) {
        e.preventDefault();
        setHighlighted((h) => (h - 1 + filtered.length) % filtered.length);
      } else if (e.key === 'Enter' && filtered[highlighted]) {
        e.preventDefault();
        openEntry(filtered[highlighted]);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [isOpen, filtered, highlighted, onClose, openEntry]);

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${highlighted}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [highlighted]);

  if (!isOpen) return null;

  return (
    <div
      className="mh-palette-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'id' ? 'Palet Perintah' : 'Command Palette'}
    >
      <div className="mh-palette-panel" onClick={(e) => e.stopPropagation()}>
        <div className="mh-palette-search">
          <span className="mh-palette-search-icon" aria-hidden="true">{icons.search}</span>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={lang === 'id' ? 'Cari karya, artefak, benchmark, atau notebook…' : 'Search works, artifacts, benchmarks, or notebooks…'}
            autoComplete="off"
            spellCheck="false"
          />
        </div>
        <ul ref={listRef} className="mh-palette-list" role="listbox">
          {filtered.length === 0 ? (
            <li className="mh-palette-empty">
              {lang === 'id' ? 'Tidak ditemukan hasil yang cocok.' : 'No matching results found.'}
            </li>
          ) : (
            filtered.map((entry, i) => (
              <li
                key={entry.id}
                data-index={i}
                className={`mh-palette-item ${i === highlighted ? 'highlighted' : ''}`}
                role="option"
                aria-selected={i === highlighted}
                onMouseEnter={() => setHighlighted(i)}
                onClick={() => openEntry(entry)}
              >
                <div className="mh-palette-item-row">
                  <span className="mh-palette-title" title={entry.title}>{entry.title}</span>
                  <span className="mh-palette-item-meta">
                    {({
                      work: lang === 'id' ? 'KARYA' : 'WORK',
                      artifact: lang === 'id' ? 'ARTEFAK' : 'ARTIFACT',
                      station: lang === 'id' ? 'STASIUN' : 'STATION',
                      about: lang === 'id' ? 'TENTANG' : 'ABOUT',
                      rss: 'RSS',
                    })[entry.type]}
                    {entry.external ? ' ↗' : ''}
                  </span>
                </div>
                {entry.subtitle && (
                  <span className="mh-palette-sub" title={entry.subtitle}>{entry.subtitle}</span>
                )}
              </li>
            ))
          )}
        </ul>
        <p className="mh-palette-hint">
          <span>↑ ↓ {lang === 'id' ? 'Pilih' : 'Select'} · Enter {lang === 'id' ? 'Buka' : 'Open'}</span>
          <span>Esc {lang === 'id' ? 'Tutup' : 'Close'}</span>
        </p>
      </div>
    </div>
  );
}

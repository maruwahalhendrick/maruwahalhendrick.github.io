import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ArtifactItem, Lang, WorkItem } from '../types/content';
import { icons } from './Icons';

type Entry = { type: string; id: string; title: string; subtitle?: string; path: string; external?: boolean };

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

  const entries = useMemo<Entry[]>(() => [
    ...works.flatMap((w) => [
      { type: 'work', id: w.slug, title: w.title[lang], subtitle: w.summary[lang], path: `/work/${w.slug}` },
      ...(w.hasInteractiveArtifact && w.artifactSlug
        ? [{ type: 'artifact', id: `${w.artifactSlug}-w`, title: `${w.title[lang]} — Interactive`, subtitle: w.summary[lang], path: `/artifacts/${w.artifactSlug}` }]
        : []),
    ]),
    ...artifacts.map((a) => ({ type: 'artifact', id: a.slug, title: a.title[lang], subtitle: a.description[lang], path: `/artifacts/${a.slug}` })),
    { type: 'benchmark', id: 'benchmark', title: lang === 'id' ? 'Penjelajah Benchmark Edge LLM' : 'Edge LLM Benchmark Explorer', subtitle: 'ThinkPad E430 · llama.cpp b12606 · CPU-only', path: '/benchmark' },
    { type: 'about', id: 'about', title: lang === 'id' ? 'Tentang Maruwahal Hendrick' : 'About Maruwahal Hendrick', subtitle: 'Independent Open R&D portal', path: '/about' },
    { type: 'rss', id: 'rss', title: lang === 'id' ? 'Umpan RSS' : 'RSS feed', subtitle: './rss.xml', path: '/rss.xml', external: true },
  ], [works, artifacts, lang]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? entries.filter((e) => e.title.toLowerCase().includes(q) || (e.subtitle || '').toLowerCase().includes(q) || e.type.includes(q)) : entries;
  }, [entries, query]);

  const openEntry = useCallback((entry: Entry) => {
    if (entry.external) window.open(entry.path, '_blank');
    else onNavigate(entry.path);
    onClose();
  }, [onClose, onNavigate]);

  useEffect(() => {
    if (isOpen) {
      setHighlighted(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    } else setQuery('');
  }, [isOpen]);

  useEffect(() => { setHighlighted(0); }, [query]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowDown' && filtered.length) { e.preventDefault(); setHighlighted((h) => (h + 1) % filtered.length); }
      else if (e.key === 'ArrowUp' && filtered.length) { e.preventDefault(); setHighlighted((h) => (h - 1 + filtered.length) % filtered.length); }
      else if (e.key === 'Enter' && filtered[highlighted]) { e.preventDefault(); openEntry(filtered[highlighted]); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, filtered, highlighted, onClose, openEntry]);

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${highlighted}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [highlighted]);

  if (!isOpen) return null;

  return (
    <div className="mh-palette-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label={lang === 'id' ? 'Cari' : 'Search'}>
      <div className="mh-palette-panel" onClick={(e) => e.stopPropagation()}>
        <input
          ref={inputRef}
          className="mh-palette-search"
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={lang === 'id' ? 'Cari' : 'Search'}
          autoComplete="off"
          spellCheck="false"
        />
        <ul ref={listRef} className="mh-palette-list" role="listbox">
          {filtered.map((entry, i) => (
            <li key={entry.id} data-index={i} className={`mh-palette-item ${i === highlighted ? 'active' : ''}`} role="option" aria-selected={i === highlighted} onClick={() => openEntry(entry)}>
              <div className="mh-palette-item-meta" style={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>
                <span className="mh-palette-title" title={entry.title}>{entry.title}</span>
                {entry.subtitle && <span className="mh-palette-sub" title={entry.subtitle}>{entry.subtitle}</span>}
              </div>
              {entry.external && <span style={{ color: 'var(--mh-ink-muted)', fontSize: 11, fontFamily: 'var(--mh-font-mono)' }}>{icons.external}</span>}
            </li>
          ))}
        </ul>
        <p className="mh-palette-hint">
          ↑ ↓ {lang === 'id' ? 'Pilih' : 'Select'} · Enter {lang === 'id' ? 'Buka' : 'Open'} · Esc {lang === 'id' ? 'Tutup' : 'Close'}
        </p>
      </div>
    </div>
  );
}

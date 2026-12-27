import { useEffect, useRef, useCallback, useMemo, useState } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import {
  WorkItem,
  ArtifactItem,
  Lang,
} from '../types/content';

const t = (lang: Lang, key: string) => {
  const dict: Record<string, { en: string; id: string }> = {
    works: { en: 'Works', id: 'Karya' },
    artifacts: { en: 'Artifacts', id: 'Artefak' },
    benchmark: { en: 'Benchmark', id: 'Benchmark' },
    about: { en: 'About', id: 'Tentang' },
    rss: { en: 'RSS feed', id: 'Umpan RSS' },
    close: { en: 'Close', id: 'Tutup' },
    search: { en: 'Search', id: 'Cari' },
    navigate: { en: 'Navigate to', id: 'Navigasi ke' },
    openInTab: { en: 'Open in new tab', id: 'Buka di tab baru' },
  };
  return dict[key]?.[lang] || key;
};

import { icons } from './Icons';

type Props = {
  isOpen: boolean;
  onClose: () => void;
  works: WorkItem[];
  artifacts: ArtifactItem[];
  lang: Lang;
  onNavigate: (path: string) => void;
};

type PaletteEntry = {
  type: 'work' | 'artifact' | 'benchmark' | 'about' | 'rss';
  id: string;
  title: string;
  subtitle?: string;
  path: string;
  external?: boolean;
};

export default function CommandPalette({
  isOpen,
  onClose,
  works,
  artifacts,
  lang,
  onNavigate,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [highlighted, setHighlighted] = useState(0);
  const [query, setQuery] = useState('');
  const entries = useMemo<PaletteEntry[]>(() => {
    const list: PaletteEntry[] = [];
    works.forEach((w) => {
      list.push({
        type: 'work',
        id: w.slug,
        title: w.title[lang],
        subtitle: w.summary[lang],
        path: `/work/${w.slug}`,
      });
      if (w.hasInteractiveArtifact && w.artifactSlug) {
        list.push({
          type: 'artifact',
          id: w.artifactSlug,
          title: `${w.title[lang]} — Interactive`,
          subtitle: w.summary[lang],
          path: `/artifacts/${w.artifactSlug}`,
        });
      }
    });
    artifacts.forEach((a) => {
      list.push({
        type: 'artifact',
        id: a.slug,
        title: a.title[lang],
        subtitle: a.description[lang],
        path: `/artifacts/${a.slug}`,
      });
    });
    list.push({
      type: 'benchmark',
      id: 'benchmark',
      title: lang === 'id' ? 'Penjelajah Benchmark Edge LLM' : 'Edge LLM Benchmark Explorer',
      subtitle: 'ThinkPad E430 · llama.cpp b12606 · CPU-only',
      path: '/benchmark',
    });
    list.push({
      type: 'about',
      id: 'about',
      title: lang === 'id' ? 'Tentang Maruwahal Hendrick' : 'About Maruwahal Hendrick',
      subtitle: 'Independent Open R&D portal',
      path: '/about',
    });
    list.push({
      type: 'rss',
      id: 'rss',
      title: t(lang, 'rss'),
      subtitle: './rss.xml',
      path: '/rss.xml',
      external: true,
    });
    return list;
  }, [works, artifacts, lang, t]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter(
      (e) =>
        e.title.toLowerCase().includes(q) ||
        (e.subtitle || '').toLowerCase().includes(q) ||
        e.type.toLowerCase().includes(q)
    );
  }, [entries, query]);

  // Emil Kowalski craft rule: keyboard-initiated command palettes open instantly (0ms),
  // zero sluggish scale/stagger delay so power users can type immediately.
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

  // Keyboard handling
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setHighlighted((h) => (h + 1) % filtered.length);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setHighlighted((h) => (h - 1 + filtered.length) % filtered.length);
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        const entry = filtered[highlighted];
        if (entry) {
          if (entry.external) {
            window.open(entry.path, '_blank');
          } else {
            onNavigate(entry.path);
          }
          onClose();
        }
        return;
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, filtered, onClose, onNavigate, highlighted]);

  // Focus input on open
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.value = '';
    }
  }, [isOpen]);

  // Scroll highlighted into view
  useEffect(() => {
    const item = listRef.current?.querySelector<HTMLElement>(`[data-index="${highlighted}"]`);
    item?.scrollIntoView({ block: 'nearest' });
  }, [highlighted]);

  const handleClick = useCallback((entry: PaletteEntry) => {
    if (entry.external) {
      window.open(entry.path, '_blank');
    } else {
      onNavigate(entry.path);
    }
    onClose();
  }, [onClose, onNavigate]);

  if (!isOpen) return null;

  return (
    <div className="mh-palette-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label={t(lang, 'search')}>
      <div className="mh-palette-panel" onClick={(e) => e.stopPropagation()}>
        <input
          ref={inputRef}
          className="mh-palette-search"
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t(lang, 'search')}
          autoComplete="off"
          spellCheck="false"
        />
        <ul ref={listRef} className="mh-palette-list" role="listbox">
          {filtered.map((entry, i) => (
            <li
              key={entry.id}
              data-index={i}
              className={`mh-palette-item ${i === highlighted ? 'active' : ''}`}
              role="option"
              aria-selected={i === highlighted}
              onClick={() => handleClick(entry)}
            >
              <div className="mh-palette-item-meta" style={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>
                <span className="mh-palette-title" title={entry.title}>
                  {entry.title}
                </span>
                {entry.subtitle && (
                  <span className="mh-palette-sub" title={entry.subtitle}>
                    {entry.subtitle}
                  </span>
                )}
              </div>
              {entry.external && (
                <span style={{ color: 'var(--mh-ink-muted)', fontSize: 11, fontFamily: 'var(--mh-font-mono)' }}>{icons.external}</span>
              )}
            </li>
          ))}
        </ul>
        <p className="mh-palette-hint">
          ↑ ↓ {lang === 'id' ? 'Pilih' : 'Select'} · Enter {lang === 'id' ? 'Buka' : 'Open'} · Esc {t(lang, 'close')}
        </p>
      </div>
    </div>
  );
}

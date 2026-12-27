import { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import gsap from 'gsap';
import SpatialVisualStage from './SpatialVisualStage';
import { RoughAnnotation } from './RoughAnnotation';
import { icons } from './Icons';
import type { WorkItem, SyncedRepo, Lang, WorkCategory } from '../types/content';

type FilterKey = 'all' | WorkCategory;

const FILTER_OPTIONS: Array<{ key: FilterKey; label: { en: string; id: string } }> = [
  { key: 'all', label: { en: 'All', id: 'Semua' } },
  { key: 'paper', label: { en: 'Papers', id: 'Paper' } },
  { key: 'project', label: { en: 'Projects', id: 'Proyek' } },
  { key: 'interactive', label: { en: 'Interactive', id: 'Interaktif' } },
];

const t = (lang: Lang, key: string) => {
  const dict: Record<string, { en: string; id: string }> = {
    heading: { en: 'Works Index', id: 'Indeks Karya' },
    hint: {
      en: 'Point to any work to inspect its diagram & metrics live — click to read.',
      id: 'Arahkan kursor ke karya mana saja untuk melihat diagram & metrik secara langsung — klik untuk membaca.',
    },
    quickPreview: { en: 'Preview', id: 'Pratinjau' },
    openWork: { en: 'Open', id: 'Buka' },
    search: { en: 'Filter by title, model, or tag...', id: 'Cari judul, model, atau tag...' },
    empty: { en: 'No matching works found.', id: 'Tidak ada karya yang cocok.' },
  };
  return dict[key]?.[lang] || key;
};

type Props = {
  works: WorkItem[];
  repos: SyncedRepo[];
  lang: Lang;
  onQuickInspect: (work: WorkItem) => void;
  onOpenWork: (slug: string) => void;
  onOpenArtifact: (artifactSlug: string) => void;
};

export default function StickySpatialReader({
  works,
  repos,
  lang,
  onQuickInspect,
  onOpenWork,
  onOpenArtifact,
}: Props) {
  const [activeWork, setActiveWork] = useState<WorkItem>(works[0]);
  const [expanded, setExpanded] = useState(false);
  const [filter, setFilter] = useState<FilterKey>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const railIndicatorRef = useRef<HTMLDivElement>(null);
  const rowRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  const filtered = useMemo(() => {
    let result = works;
    if (filter !== 'all') {
      result = result.filter((w) => w.category === filter);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      result = result.filter(
        (w) =>
          w.title.en.toLowerCase().includes(q) ||
          w.title.id.toLowerCase().includes(q) ||
          w.summary.en.toLowerCase().includes(q) ||
          w.summary.id.toLowerCase().includes(q) ||
          w.tags.some((tag) => tag.toLowerCase().includes(q))
      );
    }
    return result;
  }, [works, filter, searchQuery]);

  useEffect(() => {
    if (filtered.length > 0 && !filtered.some((w) => w.slug === activeWork.slug)) {
      setActiveWork(filtered[0]);
    }
  }, [filtered, activeWork.slug]);

  useEffect(() => {
    if (expanded) return;
    const rowEl = rowRefs.current.get(activeWork.slug);
    const indicatorEl = railIndicatorRef.current;
    if (!rowEl || !indicatorEl) return;

    const top = rowEl.offsetTop;
    const height = rowEl.offsetHeight;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduced) {
      gsap.set(indicatorEl, { y: top, height, opacity: 1 });
    } else {
      gsap.to(indicatorEl, {
        y: top,
        height,
        opacity: 1,
        duration: 0.2,
        ease: 'power3.out',
        overwrite: 'auto',
      });
    }
  }, [activeWork.slug, filtered, expanded, lang]);

  const activateWork = useCallback((work: WorkItem) => {
    setActiveWork((prev) => (prev.slug === work.slug ? prev : work));
  }, []);

  const handleIndexPointerMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      const target = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-slug]');
      if (target?.dataset.slug) {
        const found = filtered.find((w) => w.slug === target.dataset.slug);
        if (found) activateWork(found);
      }
    },
    [filtered, activateWork]
  );

  const syncedRepo = activeWork.repoName
    ? repos.find((r) => r.name === activeWork.repoName)
    : undefined;

  return (
    <div
      className={`mh-spatial-grid ${expanded ? 'is-expanded' : ''}`}
      data-active-slug={activeWork.slug}
    >
      {/* CENTER FOCUS MODE: Horizontal filmstrip switcher on top (zero squished vertical text!) */}
      {expanded && (
        <div
          className="mh-focus-filmstrip"
          role="tablist"
          aria-label="Quick work switcher"
          onPointerMove={handleIndexPointerMove}
        >
          {filtered.map((work) => {
            const isActive = activeWork.slug === work.slug;
            return (
              <button
                key={work.slug}
                type="button"
                role="tab"
                data-slug={work.slug}
                aria-selected={isActive}
                className={`mh-filmstrip-pill ${isActive ? 'active' : ''}`}
                onPointerEnter={() => activateWork(work)}
                onMouseEnter={() => activateWork(work)}
                onFocus={() => activateWork(work)}
                onClick={() => activateWork(work)}
              >
                <span className="mh-filmstrip-num mh-tabular">{work.number}</span>
                <span className="mh-filmstrip-title">{work.title[lang]}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Left (or Centered Full-Width when expanded): Crisp White Visual Stage */}
      <aside className={`mh-stage-column ${expanded ? 'is-expanded' : ''}`}>
        <SpatialVisualStage
          work={activeWork}
          syncedRepo={syncedRepo}
          lang={lang}
          expanded={expanded}
          onToggleExpand={() => setExpanded((prev) => !prev)}
          onOpenWork={onOpenWork}
          onOpenArtifact={onOpenArtifact}
        />
      </aside>

      {/* Right: Warm Linen Works Index (cleanly hidden in full-width Center Focus so nothing stacks vertically!) */}
      {!expanded && (
        <section
          className="mh-index-shell"
          onPointerMove={handleIndexPointerMove}
        >
          <div className="mh-index-inner">
            <div className="mh-index-header">
              <h2 className="mh-index-heading mh-serif">
                <RoughAnnotation color="var(--mh-brass)">{t(lang, 'heading')}</RoughAnnotation>
              </h2>
              <p className="mh-index-hint">{t(lang, 'hint')}</p>
            </div>

            <div className="mh-filter-bar">
              <div className="mh-filter-tabs" role="tablist" aria-label="Filter works">
                {FILTER_OPTIONS.map((opt) => {
                  const count =
                    opt.key === 'all'
                      ? works.length
                      : works.filter((w) => w.category === opt.key).length;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      role="tab"
                      aria-selected={filter === opt.key}
                      className={`mh-filter-tab ${filter === opt.key ? 'active' : ''}`}
                      onClick={() => setFilter(opt.key)}
                    >
                      {opt.label[lang]}
                      <span className="mh-filter-count mh-tabular">{count}</span>
                    </button>
                  );
                })}
              </div>

              <div className="mh-search-wrap">
                <span className="mh-search-icon" aria-hidden="true">
                  {icons.search}
                </span>
                <input
                  type="search"
                  className="mh-search-input"
                  placeholder={t(lang, 'search')}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label={t(lang, 'search')}
                />
              </div>
            </div>

            <div className="mh-work-list">
              <div
                ref={railIndicatorRef}
                className="mh-gliding-indicator"
                aria-hidden="true"
              />

              {filtered.map((work) => {
                const isActive = activeWork.slug === work.slug;
                return (
                  <div
                    key={work.slug}
                    ref={(el) => {
                      if (el) rowRefs.current.set(work.slug, el);
                      else rowRefs.current.delete(work.slug);
                    }}
                    data-slug={work.slug}
                    className={`mh-work-row ${isActive ? 'active' : ''}`}
                    onPointerEnter={() => activateWork(work)}
                    onMouseEnter={() => activateWork(work)}
                    onFocus={() => activateWork(work)}
                    onClick={() => onOpenWork(work.slug)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onOpenWork(work.slug);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    aria-current={isActive ? 'true' : undefined}
                  >
                    <span className="mh-work-number mh-tabular">{work.number}</span>

                    <div className="mh-work-copy">
                      <span className="mh-work-title mh-serif">{work.title[lang]}</span>
                      <span className="mh-work-sub">{work.headlineStat} · {work.subtitle[lang]}</span>
                    </div>

                    <span className="mh-work-cat">{work.category}</span>

                    <div className="mh-work-actions">
                      <button
                        type="button"
                        className="mh-row-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          onQuickInspect(work);
                        }}
                        aria-label={`${t(lang, 'quickPreview')}: ${work.title[lang]}`}
                      >
                        {icons.inspect}
                        <span>{t(lang, 'quickPreview')}</span>
                      </button>
                      <button
                        type="button"
                        className="mh-row-btn mh-row-btn-open"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenWork(work.slug);
                        }}
                        aria-label={`${t(lang, 'openWork')}: ${work.title[lang]}`}
                      >
                        <span>{t(lang, 'openWork')}</span>
                        {icons.external}
                      </button>
                    </div>
                  </div>
                );
              })}

              {filtered.length === 0 && (
                <p className="mh-work-empty">{t(lang, 'empty')}</p>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

import { useState, useCallback, useEffect, useRef } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { Flip } from 'gsap/Flip';
import SpatialVisualStage from './SpatialVisualStage';
import {
  WorkItem,
  SyncedRepo,
  Lang,
} from '../types/content';

gsap.registerPlugin(Flip);

const CATEGORY_LABELS: Record<string, { en: string; id: string }> = {
  All: { en: 'All', id: 'Semua' },
  Papers: { en: 'Papers', id: 'Paper' },
  Projects: { en: 'Projects', id: 'Proyek' },
  Interactive: { en: 'Interactive', id: 'Interaktif' },
};

const t = (lang: Lang, key: string) => {
  const dict: Record<string, { en: string; id: string }> = {
    quickPreview: { en: 'Quick preview', id: 'Pratinjau cepat' },
    openWork: { en: 'Open →', id: 'Buka →' },
    search: { en: 'Search works', id: 'Cari karya' },
    filter: { en: 'Filter', id: 'Filter' },
    syncing: { en: 'Scrolling syncs stage', id: 'Gulir sinkronkan panggung' },
  };
  return dict[key]?.[lang] || key;
};

import { icons } from './Icons';

type Props = {
  works: WorkItem[];
  repos: SyncedRepo[];
  lang: Lang;
  onQuickInspect: (work: WorkItem) => void;
  onOpenWork: (slug: string) => void;
  onOpenArtifact: (artifactSlug: string) => void;
};

const EXPANDED_STAGE_WIDTH = '72%';
const DEFAULT_STAGE_WIDTH = '46%';

export default function StickySpatialReader({
  works,
  repos,
  lang,
  onQuickInspect,
  onOpenWork,
  onOpenArtifact,
}: Props) {
  const [activeWork, setActiveWork] = useState<WorkItem | null>(works[0] || null);
  const [expanded, setExpanded] = useState(false);
  const [filter, setFilter] = useState<'All' | 'Papers' | 'Projects' | 'Interactive'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const filteredWorks = useCallback(() => {
    let result = works;
    if (filter !== 'All') {
      result = result.filter((w) => w.category === filter.toLowerCase() as WorkItem['category']);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (w) => w.title.en.toLowerCase().includes(q) || w.title.id.toLowerCase().includes(q) || w.summary.en.toLowerCase().includes(q),
      );
    }
    return result;
  }, [works, filter, searchQuery]);

  // Layout flip: when expanded toggles, capture state before/after
  useGSAP(
    () => {
      const ctx = gsap.context(() => {
        const handleFlip = () => {
          const state = Flip.getState([stageRef.current, listRef.current]);
          gsap.to({}, { duration: 0.01, onComplete: () => {
            Flip.from(state, {
              duration: 0.26,
              ease: 'power3.out',
              absolute: true,
              onEnter: (el) => gsap.fromTo(el, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.2, ease: 'power3.out' }),
            });
          }});
        };
        // Trigger once on mount to set initial layout
        handleFlip();
      }, containerRef);
      return () => ctx.revert();
    },
    [expanded, filter]
  );

  // IntersectionObserver scroll-aware active sync (desktop)
  useEffect(() => {
    if (window.matchMedia('(min-width: 960px)').matches && listRef.current) {
      const observer = new IntersectionObserver(
        (entries) => {
          const visible = entries
            .filter((e) => e.isIntersecting)
            .sort((a, b) => b.boundingClientRect.top - a.boundingClientRect.top);
          if (visible[0]) {
            const el = visible[0].target as HTMLElement;
            const slug = el.dataset.slug;
            const found = works.find((w) => w.slug === slug);
            if (found && found !== activeWork) {
              setActiveWork(found);
            }
          }
        },
        { root: null, rootMargin: '-20% 0% -60% 0%', threshold: 0 },
      );
      const rows = listRef.current.querySelectorAll<HTMLElement>('[data-slug]');
      rows.forEach((row) => observer.observe(row));
      return () => observer.disconnect();
    }
    return undefined;
  }, [works, activeWork]);

  const handleRowHover = useCallback((work: WorkItem) => {
    setActiveWork(work);
  }, []);

  const handleFilterChange = useCallback((next: typeof filter) => {
    setFilter(next);
  }, []);

  const handleSearchChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  }, []);

  const filtered = filteredWorks();

  return (
    <div
      ref={containerRef}
      className="mh-spatial-grid"
      style={{
        gridTemplateColumns: expanded ? `${EXPANDED_STAGE_WIDTH} 28%` : `${DEFAULT_STAGE_WIDTH} 54%`,
      }}
    >
      {/* Left: Deep Forest Sticky Stage (46% / 72% expanded) */}
      <aside
        ref={stageRef}
        className={`mh-stage-shell ${expanded ? 'mh-stage-expanded' : ''}`}
        style={{
          position: expanded ? 'static' : 'sticky',
          top: '0',
          height: expanded ? 'auto' : '100vh',
          minHeight: '100vh',
        }}
      >
        {activeWork && (
          <SpatialVisualStage
            work={activeWork}
            syncedRepo={repos.find((r) => r.name === activeWork.repoName)}
            lang={lang}
            expanded={expanded}
            onToggleExpand={() => setExpanded((prev) => !prev)}
            onOpenWork={onOpenWork}
            onOpenArtifact={onOpenArtifact}
          />
        )}
      </aside>

      {/* Right: Warm Linen Scrollable Index (54% / 28% expanded) */}
      <section ref={listRef} className="mh-index-shell">
        <div className="mh-index-inner">
          <h2 className="mh-serif" style={{ fontSize: 'clamp(26px, 2.5vw, 38px)', marginBottom: 12 }}>
            {lang === 'id' ? 'Indeks Karya' : 'Works Index'}
          </h2>
          <hr className="mh-hairline" />

          {/* Filter bar */}
          <div className="mh-filter-bar">
            {(['All', 'Papers', 'Projects', 'Interactive'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                className={`mh-filter-tab ${filter === cat ? 'active' : ''}`}
                onClick={() => handleFilterChange(cat)}
              >
                {CATEGORY_LABELS[cat][lang]}
              </button>
            ))}
            <div className="mh-search-wrap">
              <label style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', fontSize: 11, color: 'var(--mh-ink-muted)', fontFamily: 'var(--mh-font-mono)' }}>
                {t(lang, 'search')}
              </label>
              <input
                type="text"
                className="mh-search-input"
                placeholder={t(lang, 'search')}
                value={searchQuery}
                onChange={handleSearchChange}
                aria-label={t(lang, 'search')}
              />
            </div>
          </div>

          {/* Work list with Flip layout animation */}
          <div className="mh-work-list">
            {filtered.map((work) => (
              <div
                key={work.slug}
                data-slug={work.slug}
                className={`mh-work-row ${activeWork?.slug === work.slug ? 'active' : ''}`}
                onMouseEnter={() => handleRowHover(work)}
                onFocus={() => handleRowHover(work)}
                onClick={() => onOpenWork(work.slug)}
                role="button"
                tabIndex={0}
              >
                <span className="mh-work-number">{work.number}</span>
                <span className="mh-work-title">{work.title[lang]}</span>
                <span className="mh-work-cat">{work.category}</span>
                <div className="mh-work-actions">
                  <button
                    type="button"
                    className="mh-btn-secondary"
                    onClick={(e) => {
                      e.stopPropagation();
                      onQuickInspect(work);
                    }}
                    aria-label={t(lang, 'quickPreview')}
                  >
                    {icons.inspect} {t(lang, 'quickPreview')}
                  </button>
                  <button
                    type="button"
                    className="mh-btn-secondary"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenWork(work.slug);
                    }}
                    aria-label={t(lang, 'openWork')}
                  >
                    {t(lang, 'openWork')} {icons.external}
                  </button>
                </div>
              </div>
            ))}
          </div>

          <hr className="mh-hairline" />
          <p className="mh-serif" style={{ fontSize: 11, color: 'var(--mh-ink-muted)', marginTop: 12 }}>
            {t(lang, 'syncing')}
          </p>
        </div>
      </section>
    </div>
  );
}

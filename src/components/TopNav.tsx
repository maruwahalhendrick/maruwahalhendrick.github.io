import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useLang } from '../context/LangContext';
import { UI_COPY } from '../data/i18n';
import { icons } from './Icons';
import type { StudioZoneId } from '../voxel/types';

type Props = {
  isPaletteOpen: boolean;
  onTogglePalette: () => void;
  activeStudioZone: StudioZoneId | null;
  onOpenStudioZone: (zone: StudioZoneId | null) => void;
  hidden?: boolean;
};

export default function TopNav({
  isPaletteOpen,
  onTogglePalette,
  activeStudioZone,
  onOpenStudioZone,
  hidden = false,
}: Props) {
  const { lang, toggleLang } = useLang();
  const location = useLocation();
  const navigate = useNavigate();
  const navRef = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const onStudioHome = location.pathname === '/' && activeStudioZone === null;
  const showLightBar = scrolled || location.pathname !== '/' || activeStudioZone !== null;

  const handleScroll = useCallback(() => {
    setScrolled(window.scrollY > 12);
  }, []);

  useEffect(() => {
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [handleScroll]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, activeStudioZone]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileMenuOpen]);

  const jumpStudioZone = useCallback(
    (zone: StudioZoneId) => {
      setMobileMenuOpen(false);
      if (location.pathname !== '/') {
        navigate('/');
      }
      onOpenStudioZone(zone);
    },
    [location.pathname, navigate, onOpenStudioZone]
  );

  const t = (
    key: 'home' | 'works' | 'artifacts' | 'benchmarks' | 'notes' | 'about' | 'languageToggle'
  ) => UI_COPY[lang].nav[key][lang];

  const notebooksLabel = lang === 'id' ? 'Notebook' : 'Notebooks';
  const harnessLabel = 'Harness';

  return (
    <header
      ref={navRef}
      className={`mh-top-nav ${showLightBar ? 'mh-nav-scrolled' : ''} ${onStudioHome ? 'mh-nav-on-studio' : ''} ${hidden ? 'is-clean-hidden' : ''}`}
      aria-label="Main navigation"
      aria-hidden={hidden || undefined}
    >
      <div className="mh-nav-inner">
        <Link
          to="/"
          className="mh-nav-brand"
          aria-label="Maruwahal Hendrick home"
          onClick={() => {
            setMobileMenuOpen(false);
            onOpenStudioZone(null);
          }}
        >
          Maruwahal Hendrick
        </Link>

        <nav className="mh-nav-links" aria-label={lang === 'id' ? 'Navigasi utama' : 'Primary navigation'}>
          <button type="button" className={`mh-nav-link-btn ${activeStudioZone === 'archive' ? 'is-current' : ''}`} onClick={() => jumpStudioZone('archive')}>
            {t('works')}
          </button>
          <button type="button" className={`mh-nav-link-btn ${activeStudioZone === 'papers' ? 'is-current' : ''}`} onClick={() => jumpStudioZone('papers')}>
            {t('artifacts')}
          </button>
          <button type="button" className={`mh-nav-link-btn ${activeStudioZone === 'thinkpad' ? 'is-current' : ''}`} onClick={() => jumpStudioZone('thinkpad')}>
            {t('benchmarks')}
          </button>
          <button type="button" className={`mh-nav-link-btn ${activeStudioZone === 'notebooks' ? 'is-current' : ''}`} onClick={() => jumpStudioZone('notebooks')}>
            {notebooksLabel}
          </button>
          <Link to="/about" className={location.pathname === '/about' ? 'is-current' : ''} onClick={() => onOpenStudioZone(null)}>
            {t('about')}
          </Link>
        </nav>

        <div className="mh-nav-actions">
          <button
            type="button"
            className="mh-nav-search"
            onClick={onTogglePalette}
            aria-expanded={isPaletteOpen}
            aria-label={UI_COPY[lang].commandPalette.title[lang]}
          >
            {icons.search}
            <span className="mh-key-hint">/</span>
          </button>

          <div className="mh-lang-segment" role="group" aria-label={t('languageToggle')}>
            <button
              type="button"
              className={`mh-lang-btn ${lang === 'en' ? 'active' : ''}`}
              aria-pressed={lang === 'en'}
              onClick={() => {
                if (lang !== 'en') toggleLang();
              }}
            >
              EN
            </button>
            <button
              type="button"
              className={`mh-lang-btn ${lang === 'id' ? 'active' : ''}`}
              aria-pressed={lang === 'id'}
              onClick={() => {
                if (lang !== 'id') toggleLang();
              }}
            >
              ID
            </button>
          </div>

          <button
            type="button"
            className="mh-nav-mobile-toggle"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mh-mobile-nav-drawer"
            aria-label={lang === 'id' ? 'Buka menu navigasi' : 'Toggle navigation menu'}
          >
            {mobileMenuOpen ? icons.close : icons.menu}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          id="mh-mobile-nav-drawer"
          className="mh-mobile-nav-drawer"
          aria-label={lang === 'id' ? 'Menu seluler' : 'Mobile navigation'}
        >
          <button type="button" className="mh-mobile-nav-item" onClick={() => jumpStudioZone('archive')}>
            <span className="mh-mobile-nav-num">01</span>
            <span>{t('works')}</span>
          </button>
          <button type="button" className="mh-mobile-nav-item" onClick={() => jumpStudioZone('papers')}>
            <span className="mh-mobile-nav-num">02</span>
            <span>{t('artifacts')}</span>
          </button>
          <button type="button" className="mh-mobile-nav-item" onClick={() => jumpStudioZone('thinkpad')}>
            <span className="mh-mobile-nav-num">03</span>
            <span>{t('benchmarks')}</span>
          </button>
          <button type="button" className="mh-mobile-nav-item" onClick={() => jumpStudioZone('harness')}>
            <span className="mh-mobile-nav-num">04</span>
            <span>{harnessLabel}</span>
          </button>
          <button type="button" className="mh-mobile-nav-item" onClick={() => jumpStudioZone('notebooks')}>
            <span className="mh-mobile-nav-num">05</span>
            <span>{notebooksLabel}</span>
          </button>
          <Link
            to="/about"
            className="mh-mobile-nav-item"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenStudioZone(null);
            }}
          >
            <span className="mh-mobile-nav-num">ID</span>
            <span>{t('about')}</span>
          </Link>
        </nav>
      )}
    </header>
  );
}

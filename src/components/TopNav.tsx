import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useLang } from '../context/LangContext';
import { UI_COPY } from '../data/i18n';
import { icons } from './Icons';
import type { StudioZoneId } from '../pixelcore/studioScene';

type Props = {
  isPaletteOpen: boolean;
  onTogglePalette: () => void;
  activeStudioZone: StudioZoneId | null;
  onOpenStudioZone: (zone: StudioZoneId | null) => void;
};

export default function TopNav({
  isPaletteOpen,
  onTogglePalette,
  activeStudioZone,
  onOpenStudioZone,
}: Props) {
  const { lang, toggleLang } = useLang();
  const location = useLocation();
  const navigate = useNavigate();
  const navRef = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);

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

  const jumpStudioZone = useCallback(
    (zone: StudioZoneId) => {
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

  return (
    <header
      ref={navRef}
      className={`mh-top-nav ${showLightBar ? 'mh-nav-scrolled' : ''} ${onStudioHome ? 'mh-nav-on-studio' : ''}`}
      aria-label="Main navigation"
    >
      <div className="mh-nav-inner">
        <Link
          to="/"
          className="mh-nav-brand"
          aria-label="Maruwahal Hendrick home"
          onClick={() => onOpenStudioZone(null)}
        >
          Maruwahal Hendrick
        </Link>

        <nav className="mh-nav-links">
          <button type="button" className="mh-nav-link-btn" onClick={() => jumpStudioZone('archive')}>
            {t('works')}
          </button>
          <button type="button" className="mh-nav-link-btn" onClick={() => jumpStudioZone('thinkpad')}>
            {t('benchmarks')}
          </button>
          <button type="button" className="mh-nav-link-btn" onClick={() => jumpStudioZone('papers')}>
            {t('artifacts')}
          </button>
          <Link to="/about" onClick={() => onOpenStudioZone(null)}>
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
              onClick={() => {
                if (lang !== 'en') toggleLang();
              }}
            >
              EN
            </button>
            <button
              type="button"
              className={`mh-lang-btn ${lang === 'id' ? 'active' : ''}`}
              onClick={() => {
                if (lang !== 'id') toggleLang();
              }}
            >
              ID
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}

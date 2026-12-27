import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useLang } from '../context/LangContext';
import { UI_COPY } from '../data/i18n';
import { icons } from './Icons';

type Props = {
  isPaletteOpen: boolean;
  onTogglePalette: () => void;
};

export default function TopNav({ isPaletteOpen, onTogglePalette }: Props) {
  const { lang, toggleLang } = useLang();
  const location = useLocation();
  const navigate = useNavigate();
  const navRef = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);

  const handleScroll = useCallback(() => {
    setScrolled(window.scrollY > 12 || location.pathname !== '/');
  }, [location.pathname]);

  useEffect(() => {
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [handleScroll]);

  const jumpHomeSection = useCallback(
    (selector: string) => {
      if (location.pathname !== '/') {
        navigate('/');
        setTimeout(() => {
          document.querySelector(selector)?.scrollIntoView({ behavior: 'smooth' });
        }, 140);
      } else {
        document.querySelector(selector)?.scrollIntoView({ behavior: 'smooth' });
      }
    },
    [location.pathname, navigate]
  );

  const t = (
    key: 'home' | 'works' | 'artifacts' | 'benchmarks' | 'notes' | 'about' | 'languageToggle'
  ) => UI_COPY[lang].nav[key][lang];

  return (
    <header
      ref={navRef}
      className={`mh-top-nav ${scrolled ? 'mh-nav-scrolled' : ''}`}
      aria-label="Main navigation"
    >
      <div className="mh-nav-inner">
        <Link to="/" className="mh-nav-brand" aria-label="Maruwahal Hendrick home">
          Maruwahal Hendrick
        </Link>

        <nav className="mh-nav-links">
          <button type="button" className="mh-nav-link-btn" onClick={() => jumpHomeSection('#work')}>
            {t('works')}
          </button>
          <button type="button" className="mh-nav-link-btn" onClick={() => jumpHomeSection('#benchmarks')}>
            {t('benchmarks')}
          </button>
          <Link to="/artifacts/lfm3-forensic-report">{t('artifacts')}</Link>
          <Link to="/about">{t('about')}</Link>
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

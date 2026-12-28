import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import type { Lang } from '../types/content';

const BOOT_STORAGE_KEY = 'mh_ps_studio_boot_v1';

interface Props {
  lang: Lang;
  forceReplay?: number;
  onComplete: () => void;
}

export default function StudioBootCutIn({ lang, forceReplay = 0, onComplete }: Props) {
  const [visible, setVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    try {
      return !sessionStorage.getItem(BOOT_STORAGE_KEY);
    } catch {
      return true;
    }
  });

  const rootRef = useRef<HTMLDivElement>(null);
  const completedRef = useRef(false);

  useEffect(() => {
    if (forceReplay > 0) {
      completedRef.current = false;
      setVisible(true);
    }
  }, [forceReplay]);

  useEffect(() => {
    if (!visible) {
      onComplete();
      return;
    }

    const root = rootRef.current;
    if (!root) return;

    const finish = () => {
      if (completedRef.current) return;
      completedRef.current = true;
      try {
        sessionStorage.setItem(BOOT_STORAGE_KEY, '1');
      } catch {
        // ignore storage errors
      }
      setVisible(false);
      onComplete();
    };

    const tl = gsap.timeline({ onComplete: finish });
    tl.fromTo(
      root.querySelector('.mh-boot-seal'),
      { opacity: 0, scale: 0.92 },
      { opacity: 1, scale: 1, duration: 0.28, ease: 'power3.out' }
    )
      .fromTo(
        root.querySelector('.mh-boot-rule'),
        { scaleX: 0 },
        { scaleX: 1, duration: 0.36, ease: 'power2.out' },
        '-=0.14'
      )
      .to(
        root.querySelector('.mh-boot-center'),
        { opacity: 0, y: -8, duration: 0.2, ease: 'power2.out' },
        '+=0.26'
      )
      .to(
        root.querySelector('.mh-boot-blade-top'),
        { yPercent: -102, duration: 0.36, ease: 'power3.inOut' },
        '-=0.06'
      )
      .to(
        root.querySelector('.mh-boot-blade-bottom'),
        { yPercent: 102, duration: 0.36, ease: 'power3.inOut' },
        '<'
      );

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        tl.kill();
        finish();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      tl.kill();
    };
  }, [visible, onComplete]);

  if (!visible) return null;

  return (
    <div
      ref={rootRef}
      className="mh-boot-overlay"
      role="dialog"
      aria-label={lang === 'id' ? 'Urutan pembuka studio' : 'Studio opening sequence'}
      onClick={() => {
        try {
          sessionStorage.setItem(BOOT_STORAGE_KEY, '1');
        } catch {
          // ignore
        }
        setVisible(false);
        onComplete();
      }}
    >
      <div className="mh-boot-blade mh-boot-blade-top" />
      <div className="mh-boot-blade mh-boot-blade-bottom" />
      <div className="mh-boot-center">
        <div className="mh-boot-seal">
          <span className="mh-boot-kicker">OPEN R&amp;D WORKBENCH · PIXELCORE WEBGL2</span>
          <h1 className="mh-boot-title mh-serif">Maruwahal Hendrick</h1>
          <div className="mh-boot-rule" />
          <span className="mh-boot-sub">
            {lang === 'id'
              ? 'KLIK ATAU TEKAN ESC UNTUK LEWATI'
              : 'CLICK OR PRESS ESC TO SKIP'}
          </span>
        </div>
      </div>
    </div>
  );
}

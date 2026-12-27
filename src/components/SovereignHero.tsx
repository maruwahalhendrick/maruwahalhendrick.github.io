import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { MonolithCanvas } from './MonolithCanvas';
import type { Lang } from '../types/content';
import '../styles/hero.css';

gsap.registerPlugin(ScrollTrigger);

interface SovereignHeroProps {
  lang: Lang;
  paperCount: number;
  repoCount: number;
  artifactCount: number;
  onExploreClick?: () => void;
}

const HERO_COPY = {
  en: {
    left: 'Open research & engineering on local-first AI, edge agents, and reproducible hardware benchmarks.',
    right: 'All papers, interactive HTML reports, and source repositories published openly on GitHub.',
    papers: 'Papers',
    repos: 'Open Repos',
    artifacts: 'Interactive Reports',
    cta: 'Explore work',
  },
  id: {
    left: 'Riset dan rekayasa terbuka untuk AI local-first, agen edge, dan benchmark perangkat keras yang dapat diulang.',
    right: 'Seluruh paper, laporan HTML interaktif, dan repositori kode dipublikasikan terbuka di GitHub.',
    papers: 'Paper',
    repos: 'Repo Terbuka',
    artifacts: 'Laporan Interaktif',
    cta: 'Jelajahi karya',
  },
} as const;

export function SovereignHero({
  lang,
  paperCount,
  repoCount,
  artifactCount,
  onExploreClick,
}: SovereignHeroProps) {
  const heroRef = useRef<HTMLElement>(null);
  const wordRef = useRef<HTMLDivElement>(null);
  const leftRef = useRef<HTMLParagraphElement>(null);
  const rightRef = useRef<HTMLParagraphElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const cameraProgressRef = useRef<number>(0);
  const mouseRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useGSAP(
    () => {
      if (reducedMotion || !heroRef.current) return;

      // Masked entrance reveal
      gsap.fromTo(
        [leftRef.current, rightRef.current],
        { opacity: 0, y: 18 },
        { opacity: 1, y: 0, duration: 0.75, stagger: 0.12, ease: 'power2.out' }
      );
      gsap.fromTo(
        wordRef.current,
        { scale: 1.05, opacity: 0.5 },
        { scale: 1, opacity: 1, duration: 0.95, ease: 'power2.out' }
      );
      gsap.fromTo(
        bottomRef.current,
        { opacity: 0, y: 14 },
        { opacity: 1, y: 0, duration: 0.7, delay: 0.2, ease: 'power2.out' }
      );

      // Cinematic Camera Dolly-In & Frame Pan on Scroll
      ScrollTrigger.create({
        trigger: heroRef.current,
        start: 'top top',
        end: 'bottom top',
        scrub: 0.75,
        onUpdate: (self) => {
          cameraProgressRef.current = self.progress;
        },
      });

      gsap.to(wordRef.current, {
        scale: 1.1,
        yPercent: -11,
        ease: 'none',
        scrollTrigger: {
          trigger: heroRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.75,
        },
      });

      gsap.to(leftRef.current, {
        x: -48,
        opacity: 0,
        ease: 'none',
        scrollTrigger: {
          trigger: heroRef.current,
          start: 'top top',
          end: '60% top',
          scrub: 0.75,
        },
      });

      gsap.to(rightRef.current, {
        x: 48,
        opacity: 0,
        ease: 'none',
        scrollTrigger: {
          trigger: heroRef.current,
          start: 'top top',
          end: '60% top',
          scrub: 0.75,
        },
      });
    },
    { scope: heroRef, dependencies: [reducedMotion] }
  );

  // 60fps Mouse Z-Depth Parallax using gsap.quickTo
  useEffect(() => {
    if (reducedMotion || !wordRef.current) return;
    const xTo = gsap.quickTo(wordRef.current, 'x', { duration: 0.5, ease: 'power3.out' });
    const yTo = gsap.quickTo(wordRef.current, 'y', { duration: 0.5, ease: 'power3.out' });

    const onMove = (e: MouseEvent) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      mouseRef.current = { x: nx, y: ny };
      xTo(nx * -14);
      yTo(ny * -8);
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMove);
  }, [reducedMotion]);

  const copy = HERO_COPY[lang];

  return (
    <section ref={heroRef} className="sovereign-hero" aria-label="Maruwahal Hendrick Open R&D">
      <div className="mh-hero-weave" aria-hidden="true" />

      <p ref={leftRef} className="mh-hero-caption mh-hero-caption-left">
        {copy.left}
      </p>
      <p ref={rightRef} className="mh-hero-caption mh-hero-caption-right">
        {copy.right}
      </p>

      <div className="mh-hero-word-layer" aria-hidden="true">
        <div ref={wordRef} className="mh-hero-word">
          OPEN R&amp;D
        </div>
      </div>

      <MonolithCanvas
        cameraProgressRef={cameraProgressRef}
        mouseRef={mouseRef}
        reducedMotion={reducedMotion}
      />

      <div ref={bottomRef} className="mh-hero-bottom">
        <div className="mh-hero-stats">
          <span>
            <strong>{paperCount}</strong> {copy.papers}
          </span>
          <span>
            <strong>{repoCount}</strong> {copy.repos}
          </span>
          <span>
            <strong>{artifactCount}</strong> {copy.artifacts}
          </span>
        </div>

        <button
          type="button"
          className="mh-btn-primary mh-hero-cta"
          onClick={onExploreClick}
        >
          {copy.cta}
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
            <line x1="12" y1="5" x2="12" y2="19" />
            <polyline points="19 12 12 19 5 12" />
          </svg>
        </button>
      </div>
    </section>
  );
}

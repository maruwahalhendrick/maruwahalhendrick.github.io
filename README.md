# Maruwahal Hendrick — Open R&D

Static Open Research & Development portal for **Maruwahal Hendrick** (`github.com/maruwahalhendrick`), engineered for **GitHub Pages** with zero runtime backend.

## Architecture
- **Frontend:** React 19 + Vite 6 + TypeScript + `react-router-dom` (`HashRouter`)
- **UI System:** Meta Astryx (`@astryxdesign/core` + `@astryxdesign/theme-neutral`) custom-themed to Maruwahal Archival Risograph tokens (`Warm Linen #EBE4D2`, `Deep Forest #0E2B1A`, `Brunswick Emerald #086B3E`, `Brass #B78946`, `Anton` + `DM Serif Display` + `JetBrains Mono`)
- **Motion & Camera:** GSAP 3.13 (`ScrollTrigger`, `Flip`, `quickTo`) + deterministic 2D procedural canvas (`Sovereign Monolith` + water reflection + archival mist + SVG cotton paper grain)
- **Build-Time Data Sync:** `scripts/sync-github.mjs` pulls public repositories from `maruwahalhendrick` during build (with resilient offline fallback), `scripts/generate-rss.mjs` builds `public/rss.xml`, and `scripts/postbuild-ghpages.mjs` creates `dist/.nojekyll` & `dist/404.html`.

## Commands
```bash
npm install
npm run sync       # Sync GitHub repos + generate RSS 2.0 feed
npm run dev        # Local development server
npm run typecheck  # Strict TypeScript check
npm run build      # Full sync + Vite build + GitHub Pages postbuild
npm run preview    # Preview production bundle locally
```

## Deployment
Push to `main` on GitHub and enable **Settings → Pages → Source: GitHub Actions**. `.github/workflows/deploy.yml` handles automatic builds on push and daily build-time GitHub repo sync.

# Maruwahal Hendrick — Open R&D Atelier

Static Open Research & Development portal for **Maruwahal Hendrick** (`github.com/maruwahalhendrick`), deployed at **`https://maruwahalhendrick.github.io/`** with zero runtime backend.

## Architecture
- **Frontend:** React 19 + Vite 6 + TypeScript + `react-router-dom` (`HashRouter`)
- **Visual System:** Archival Risograph Monograph (`Warm Linen #EBE4D2`, `Deep Forest #0E2B1A`, `Brunswick Emerald #086B3E`, `Brass #B78946`, zero Unicode emojis, full bilingual `EN` / `ID`).
- **Interactive 3D Atelier:** Procedural Three.js (`24 FPS` default cap, sculpted Close-Helm Knight with zero-GC 2-bone IK, in-memory PBR textures & Golden-Hour PMREM, Verlet cloth curtains, sky dome + domain-warped clouds, baked contact-AO decals, opt-in Web Audio SFX, and deterministic `spatialGuard.ts` clearance validator).
- **Protocol Sync:** Strict opt-in `maruwahal-atelier/v1` protocol (`scripts/sync-atelier.mjs`) syncing public repositories, `atelier.json` manifests, RSS 2.0 feed (`public/rss.xml`), and GitHub Pages artifacts (`dist/.nojekyll`, `dist/404.html`).

## Commands
```bash
npm install
npm run sync            # Sync GitHub repos + validate atelier.json + generate RSS
npm run check:spatial   # Run deterministic 3D spatial clearance & IK reach validator
npm run typecheck       # Strict TypeScript check
ATELIER_OFFLINE=1 npm run build   # Offline-safe production build
npm run patch:apply -- /path/to/update.patch --check-only
```

## Agent & Patch Workflow
See [`AGENTS.md`](./AGENTS.md) for the complete Cloud Agent (patch producer) and Local Agent (patch applier + gatekeeper) workflow.

## Deployment
Push to `main` on GitHub. `.github/workflows/deploy-pages.yml` runs `npm run typecheck && npm run build` (including `check:spatial`) and deploys automatically to GitHub Pages, plus runs a daily sync cron.

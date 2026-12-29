# Baseline Audit, Feature Regression Contract & -50% / 10× Optimization Report

**Baseline Commit:** `b5738d7` (`main`)
**Date:** 2026-12-29
**Status:** **COMPLETED & VERIFIED (18/18 QA PASS · 0 ERRORS)**

## 1. Verified Before vs After Metrics
| Metric | Baseline (`b5738d7`) | After Refactor | Improvement |
| --- | ---: | ---: | ---: |
| Non-generated `src/` lines | **16,039 lines** (49 files) | **7,836 lines** (43 files) | **-51.14% LOC** (Target ≥ 50% PASS) |
| `src/styles/*.css` lines | **4,641 lines** (6 files) | **491 lines** (3 files) | **-89.4% CSS LOC** |
| `dist/assets/*.css` size | **447.9 KB** (71.1 KB gz) | **42.03 KB** (7.65 KB gz) | **10.66× smaller CSS** (-90.6%) |
| Vite modules transformed | **3,565 modules** | **86 modules** | **41.45× fewer modules** |
| Vite production build time | **42.07 s** | **6.17–10.47 s** | **4.0×–6.8× faster build** |
| Total `dist/assets/` size | **1,718 KB** (JS+CSS) | **1,040 KB** (code-split lazy chunks) | **-39.5% total** (`About 3.9K`, `Artifact 1.8K`, `WorkDetail 13.7K`, `Modal 19.5K`) |
| WebGL Draw Calls / frame | **1,178 calls/frame** | **116 calls/frame** | **10.16× fewer GPU draw calls** (Target > 10× PASS) |
| 3D Render Resolution | Manual `360p / 540p / 900p` switch | **Always Full Native HiDPI (`antialias: true`, up to 2× DPR)** | **Zero resolution downgrade needed** |
| 3D In-World Text Sharpness | `1× NearestFilter` Canvas | **2×–3× HiDPI + Anisotropic Trilinear Mipmaps** | **Vector-crisp at oblique angles** |
| Default FPS cap | **24 FPS** | **24 FPS** | **Preserved** |
| Console / Page / HTTP 4xx errors | **0 / 1 / 0** | **0 / 0 / 0** | **Pre-existing storybook `addEventListener` null bug FIXED** |
| Unicode emojis in visible DOM | **0** | **0** | **100% clean** |

## 2. Complete 1-by-1 Feature Regression Checklist (18 / 18 VERIFIED PASS)

### A. 3D Voxel Atelier World & Visuals (Home `/`)
- [x] **F01 Overview Composition:** Sunlit room, 10-step curved terracotta brick arch window, pleated + tied-back cream curtains, European cathedral dome + terracotta rooftops + drifting clouds, hanging brass lantern, voxel cables, left pinboard + blueprint bin, right framed map + cabinet (brush cup, vine, apothecary bottle, vase).
- [x] **F02 Front-Facing Full-Body Armored Warrior:** Weathered steel Phong speculars (`MeshPhongMaterial`), close-helm with 12 breather dots (no plume), cuirass + brown leather chest strap + silver buckle, layered pauldrons, 10 articulated 2-joint voxel fingers (all 30 boxes batched into 1 `InstancedMesh`), AND full lower body (thighs, poleyn knees, greaves, steel boots planted flat on floor `y = 0`).
- [x] **F03 Zero-Detachment Smooth IK:** Switching `Overview -> Papers -> ThinkPad -> Harness` smoothly moves arms with lift arc, right hand picks up yellow pencil & writes on maroon logbook (resting pencil hides), zero floating/detached hands.
- [x] **F04 4-Tier Archive Bookshelf (`Station 01`):** Glass herbarium jar, 4-tube rack, archive boxes, sticky notes + ALL 23 real volumes (`5 works + 20 synced repos`) auto-packed without clipping (all 92 closed book boxes batched into 1 `InstancedMesh`).
- [x] **F05 3D Hinged Book Open & Page Flip:** Clicking any book in 3D or T1–T4 chips pulls book out, rotates 180°, spreads 2 covers outward showing 2× HiDPI parchment inner pages & diagrams, opens right-side Book Reader Drawer, and `Flip 3D Page` animates middle page.
- [x] **F06 Field Notes & Articulated Lamp (`Station 02`):** Stack of papers + maroon logbook with `Prev Page` / `Flip Page` triggering 3-segment curved 3D page flip through `LAB_NOTES` + articulated yellow lamp `PointLight` toggled via `LAMP`.
- [x] **F07 ThinkPad E430 Over-the-Shoulder (`Station 03`):** Matte charcoal ThinkPad with 36 instanced keys + red TrackPoint + live 12 Hz 3× HiDPI terminal (`Cycle Screen 1/4..4/4`) + white ceramic coffee mug with 6 instanced rising steam cubes.
- [x] **F08 Robotic Harness Arm & CRT (`Station 04`):** Metallic arm with spinning 8-tooth golden gear + pincer claw + vintage cream-grey CRT Oscilloscope (`Switch CRT Signal` cycling 4 live 3× HiDPI waveforms) + emerald `PointLight` + pulled-back comfortable camera framing (`fov: 42`).
- [x] **F09 Smooth Free Orbit & HUD Controls:** `ORBIT` derives spherical coords from current camera (zero snap), drag/wheel works, always native HiDPI crisp resolution (no resolution downgrade switch clutter), `24 / 30 / 60 FPS` (default 24 FPS), `MOTION ON / STILL`, `ESC` unwinds cleanly, HUD buttons never leak raycast clicks to canvas behind them.

### B. Full Editorial Modals, Interactive Explorers & Subpages
- [x] **F10 StudioSectionModal (4 Tabs, lazy-loaded):** `01 Papers` (paper cards, 3 HTML artifact cards, `LabNotesStrip`), `02 Benchmarks` (`BenchmarkExplorer` + `NemotronCompareExplorer` switcher), `03 Harness` (3-layer schematic + Copy CLI), `04 Archive` (`StickySpatialReader` + `SpatialVisualStage` + live repo count + RSS link).
- [x] **F11 Work Detail Pages (All 5 Works, lazy-loaded):** `/work/lfm3-pi-tek-study`, `/work/pi-tek-edge-agent`, `/work/edge-llm-thinkpad-benchmark`, `/work/pi-tek-eli5-guide`, `/work/nemotron-gemini-compare` — ELI5/Forensic depth toggle, unified `WorkDiagrams.tsx` crisp white SVG diagrams, `ReadingScrubber`, Copy BibTeX/CLI, `BenchmarkExplorer`, `NemotronCompareExplorer`, and `<ProtocolVisualizer />` support.
- [x] **F12 Artifact Viewer Pages (All 3 HTML Artifacts, lazy-loaded):** `/artifacts/lfm3-forensic-report`, `/artifacts/pi-tek-eli5-storybook`, `/artifacts/nemotron-gemini-compare` — dark forest bar + full standalone HTML iframe with 0 404s and 0 JS page errors.
- [x] **F13 About Page (`/about`, lazy-loaded):** Bilingual bio, all 20 synced GitHub repos, RSS feed link.
- [x] **F14 Global Navigation & Accessibility:** `TopNav` (`Works`, `Benchmarks`, `Artifacts`, `About`), `EN / ID` bilingual toggle, `CommandPalette` (`/` or `Cmd/Ctrl+K`), `SpecimenDrawer`, WebGL clean `dispose()` on unmount & clean remount on returning to `/`.

### C. Deterministic Protocol (`maruwahal-atelier/v1`) & Build Pipeline
- [x] **F15 Protocol Validator CLI:** `npm run validate:atelier -- docs/protocol/example-atelier.json` exits 0 (`VALID`).
- [x] **F16 Sync & RSS Scripts:** `npm run sync` produces `github-repos.json`, `atelier-sync.json`, `sync-report.json`, `public/atelier.schema.json`, `public/rss.xml`.
- [x] **F17 GitHub Pages Output:** `dist/.nojekyll` and `dist/404.html` generated cleanly.
- [x] **F18 Zero Errors & Zero Emojis:** `tsc --noEmit` = 0 errors, Playwright across all 10 routes = 0 console errors, 0 page errors, 0 HTTP ≥400 requests, 0 Unicode emojis.

## 3. Summary of Architectural Changes Executed
1. **Removed Dead Dependencies:** Uninstalled unused `@astryxdesign/core`, `@astryxdesign/theme-neutral`, `@stylexjs/stylex`, `gsap`, `@gsap/react` (slashed Vite modules `3,565 -> 86`).
2. **Global Scene `InstancedMesh` + `instanceColor` Batching (`VoxelKit.bakeStatic()`):** Quantized specular tiers + per-instance vertex colors merged all static voxels across 7 entities, all 92 closed book boxes, 36 ThinkPad keys, 6 steam cubes, and all 30 articulated finger voxels (`1,178 -> 116` WebGL draw calls/frame = **10.16× fewer GPU draw calls**).
3. **Full Native Crisp 3D + 3× HiDPI Anisotropic Text + Pulled-Back Harness Camera:** Removed the unnecessary `360p / 540p / 900p` resolution switch, enabled always-native crisp WebGL (`antialias: true`, up to 2× DPR) with 2×–3× supersampled anisotropic textures on ThinkPad, CRT Oscilloscope, Field Logbook, and 3D Books, and pulled back the `harness` camera preset (`fov: 42`).
4. **Deleted Dead Code & Deduplicated UI/CSS:** Removed orphaned `SovereignHero.tsx`, `MonolithCanvas.tsx`, `hero.css`, merged 6 CSS files into 3 zero-duplication sheets (`theme.css`, `studio.css`, `pages.css`), unified duplicated SVG diagrams into `WorkDiagrams.tsx`, and added `React.lazy()` route & modal code-splitting.
5. **Fixed Pre-Existing Artifact Bug:** Wrapped the Glossary IIFE in `public/artifacts/lfm3_pi_tek_eli5_storybook.html` in `DOMContentLoaded` so `g-close` / `g-drawer` bind after DOM parse (0 `pageErrors`).

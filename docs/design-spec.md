# Maruwahal Hendrick — Open R&D Website Design Spec

## 1. Product Purpose & Content Rules
- **Identity:** Independent Open Research & Development portal for **Maruwahal Hendrick** (`github.com/maruwahalhendrick`), deployed statically to **GitHub Pages** with zero runtime backend.
- **Languages:** Default **English (`en`)**, secondary **Indonesian (`id`)**, switchable live in the top navigation.
- **Copywriting Rule (STRICT):** Direct, factual, clear language only. **NO cryptic sci-fi gimmicks** (never use words like "Specimen", "Chamber", "Thesis // 00", "Enter the Matrix", or library-bragging banners). **NO Unicode emojis** anywhere — crisp inline SVG icons only.
- **Real Data:** Grounded in actual projects & benchmarks:
  - ThinkPad E430 CPU-only Edge LLM Benchmark (`Gemma 4 E2B`, `Qwen3.5-2B`, `Qwen3-1.7B`, `LFM3-1.7B`, `Intel Core i5-2520M`, `5.63 GiB RAM`, `llama.cpp b12606`)
  - `pi-tek-edge-agent` (0 MB idle model RAM, ~1.5s wake, Three-Layer Architecture: deterministic guard + zero-RAM helpers + on-demand proxy)
  - `LFM3-1.7B × pi-tek` Peer-Reviewed Systems Study (`EXP-01`–`EXP-12`, Sandy Bridge AVX1 findings)
  - Standalone HTML interactive artifacts in `public/artifacts/`:
    - `lfm3_pi_tek_forensic_report.html`
    - `lfm3_pi_tek_eli5_storybook.html`
  - `qwen35-hermes-finetune` & deterministic generative systems (`Maruwahal Motion Suite`, `Argon Paintings`).

## 2. Visual System & Tactile Textures
- **Palette (Archival Risograph):** Warm Linen `#EBE4D2`, Elevated Paper `#F4EFE3`, Deep Forest `#0E2B1A` / `#07190E`, Brunswick Emerald `#086B3E`, Brass/Copper `#B78946` (technical details, scrubber, astrolabe hardware).
- **Typography:** Monumental halftone hero display (`Anton`), Editorial Headings (`DM Serif Display`), UI/Meta/Code (`JetBrains Mono`).
- **Textures:** SVG `<feTurbulence>` + `<feDiffuseLighting>` embossed cotton paper grain, diagonal paper fold crease light, risograph ink roughness filter, halftone stippling, warm mist, and animated dark emerald reflective water floor.

## 3. Cinematic Camera Choreography & Microinteractions (GSAP 3.13+ Free Plugins)
- **Hero (`SovereignHero`):** Archival Risograph paper sky + monumental `OPEN R&D` halftone typography behind the foreground **Sovereign Monolith** (stepped forest-obsidian plinth + precision rotating brass astrolabe + reflective dark emerald water).
  - **Mouse Z-Depth Parallax:** `gsap.quickTo()` smoothly separates backdrop type, foreground monolith, and margin notes at 60fps.
  - **Camera Dolly-In & Horizon Pan (`ScrollTrigger`):** Scrolling from the hero subtly zooms/dollies into the monolith core (`scale: 1 -> 1.16`), lifts the monolith & parts the horizon curtain cleanly into the Sticky Spatial Reader.
- **Sticky Spatial Reader (`StickySpatialReader`):**
  - **Left Sticky Stage (46%):** Deep forest halftone canvas that stays pinned while scrolling and **morphs smoothly** (aperture open/close + SVG curve/bar animation) whenever the user hovers or selects any item on the right. Includes an **Expand-to-Center / Peek Panel** microinteraction!
  - **Right Scrollable Index (54%):** Textured Warm Linen with Meta Astryx-styled filter controls (`All / Papers / Projects / Interactive`) powered by **GSAP `Flip`** physical reordering + oversized `DM Serif Display` titles + subtle slide-right hover reveal + quick-inspect drawer.
- **Interactive Benchmark Explorer (`BenchmarkExplorer`):** Interactive widget comparing the 4 real models across **Config Mode (`Default -c 4096` vs `Optimal -c 2048 q8_0 + --cache-ram 0`)** and **Hardware Budget (`5.6 GiB ThinkPad E430` vs `8 GiB` vs `16 GiB`)** — bars animate live with GSAP and highlight which models fit safely without swap thrash!
- **Monograph Scrollytelling Reader (`/work/:slug`):**
  - **Dual-Depth Toggle (`ELI5 ↔ Forensic`)** with smooth GSAP slide/fade transition.
  - **Brass Reading Scrubber** along top edge tracking scroll progress + sticky section jumper.
  - **Morphing Copy BibTeX / CLI Button** (SVG check morph confirmation).
- **Command Palette (`/` or `Ctrl+K` / `Cmd+K`):** Instant keyboard navigation to any paper, repo, interactive artifact, or benchmark.
- **Artifact Viewer (`/artifacts/:slug`):** Clean top bar + full-height iframe rendering `public/artifacts/*.html` with 1-click "Open Standalone Tab".

## 4. Technical Architecture
- Vite 6 + React 19 + TypeScript + `react-router-dom` (`HashRouter` for zero-404 GitHub Pages reliability + clean deep links).
- `@astryxdesign/core` + `@astryxdesign/theme-neutral` wrapped at app root (`<Theme>`) with Maruwahal custom token overrides.
- Build-time scripts: `scripts/sync-github.mjs` (fetches `maruwahalhendrick` public repos with graceful fallback), `scripts/generate-rss.mjs` (`public/rss.xml`), `scripts/postbuild-ghpages.mjs` (writes `dist/404.html` & `.nojekyll`).

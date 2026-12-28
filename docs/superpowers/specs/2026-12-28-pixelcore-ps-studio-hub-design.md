# Pixelcore PlayStation Studio Hub — Design Specification

**Date:** 2026-12-28  
**Project:** `maruwahal-open-rd` (`/home/marwhal/Projects/maruwahal-open-rd`)  
**Status:** Approved by user

---

## 1. Concept & User Experience

Replace the scrolling Home hero with a **100vh locked PlayStation / Persona-inspired Interactive Studio Hub** powered by **`xikhar/pixelcore`** (bundled zero-dependency WebGL2 deferred-2D-lighting engine) layered with crisp React + GSAP diegetic overlays and full-screen readable archival panels.

- **Opening Boot Cut-In (`~1.1s`, skippable via click / `ESC`, `sessionStorage`-gated):** Deep Forest shutter aperture with brass calibration crosshairs and `MARUWAHAL HENDRICK // OPEN R&D STUDIO` stamp, smoothly opening onto the lit studio workbench.
- **Locked `100vh` Studio Viewport:** No vertical page scroll on Home. Visitors explore the room visually or via keyboard (`1–4`, `/`, `ESC`) and the unobtrusive bottom HUD dock.
- **Cinematic Camera Cuts:**
  - **Hovering an object** sends its ID into the live `pixelcore` WebGL2 scene (warming a real deferred 2D highlight point light on that object's normal map and nudging camera parallax) and reveals a crisp Persona-style angled diegetic tooltip with real counts/summaries.
  - **Clicking an object** (or pressing `1–4` or clicking TopNav) triggers a GSAP camera zoom-in & pan directly into that object's canvas coordinates → crisp diagonal archival wipe (`~280ms`) → opens the full-screen high-contrast white/linen section panel.
  - **Closing (`ESC` or `← Return to Studio`)** reverses the camera smoothly back out to the masked researcher at the desk.
- **Scrollable Detail Subpages Preserved:** `/work/:slug`, `/artifacts/:slug`, and `/about` remain full-scroll publication pages with `< Back to Studio` returning cleanly to the desk without replaying the opening boot.

---

## 2. Pixelcore Procedural Studio Scene (`480×270`, 16:9, WebGL2)

Follows `pixelcore`'s 6 families (`PLANE | SHAPE | FORM | MATERIAL | LIGHT | MOTION`) and Maruwahal's palette ramps (**Deep Forest Twilight** `#07190E → #0E2B1A`, **Warm Linen** `#EBE4D2`, **Brunswick Emerald** `#086B3E`, **Aged Brass** `#B78946`):

### Depth Planes (`layerStack`)
1. `sky` (`z: 0.98`): Deep night twilight sky through the studio window with subtle seeded stars & moon glow.
2. `far` (`z: 0.72`, parallax `0.35`): Dark timber/plaster studio back wall, tall paned twilight window with soft moonlight shaft, archival shelving holding color-coded research binders (`[04] Archive`), subtle framed geometric blueprint.
3. `mid` (`z: 0.45`, parallax `0.75`): Workbench desk slab with normal-mapped wood grain, warm brass articulating desk lamp, glowing ThinkPad E430 (`[02] Benchmarks`), stacked Warm Linen research papers & notebook (`[01] Papers`), ceramic/brass coffee mug, and articulated mechanical robotic harness arm on desk mount (`[03] Harness`).
4. `play` (`z: 0.34`, parallax `1.0`): **Masked young researcher** seated at the desk wearing an **Archival Geometric/Origami Warm Linen Mask** with brass markings, dark emerald work jacket, and articulated arms/head/pen/mug running a **14-second deterministic multi-beat idle loop**:
   - **0.0s–5.5s (Typing):** Rhythmic typing hand cadence over the ThinkPad keyboard, subtle breathing/head nod, terminal screen lines flickering emerald light onto the mask.
   - **5.5s–9.5s (Scribbling Notes):** Right arm smoothly shifts to the stacked papers; pen draws strokes across the Warm Linen page while head tilts down toward the paper.
   - **9.5s–12.5s (Sipping Coffee):** Hand lifts the mug toward the mask while rising pixel steam curls upward in the warm lamp light, then sets it back down.
   - **12.5s–14.0s (Return & Servo Check):** Returns to keyboard while the robotic harness arm at desk right performs a brief micro-calibration twitch + emerald status LED pulse.
5. `near` (`z: 0.19`, parallax `1.18`): Subtle desk-edge foreground framing + drifting warm dust motes catching the desk lamp cone (`fx`).

### Real-Time Computed 2D Lighting
- **Key & Fill:** Soft twilight fill (`#1C3B34`) + cool moonlight window emitter (`soft: true, intensity: 0.35`).
- **Warm Brass Desk Lamp:** Point light (`#F0B96B`) casting normal-mapped highlights across the desk, papers, mug, and researcher's shoulder.
- **ThinkPad Screen Emitter:** Flickering emerald terminal light (`#1FD17C`) casting green bounce light onto the researcher's geometric mask and keyboard hands.
- **Robotic Arm Status Emitter:** Crisp brass/emerald indicator glow on the mechanical wrist joint.
- **Dynamic Hover Spotlight Bridge:** Hovering any of the 4 hotspots in React smoothly ramps a dedicated `pixelcore` point light over that object's exact world `(x, y)` coordinates.

---

## 3. Four Interactive Desk Objects → 100% Real Data Mapping

Every object opens a full-screen, high-contrast archival panel (white/warm-linen surfaces, zero overlap, WCAG AA contrast) backed strictly by verified live repository data:

| ID | Desk Object | World Box (`480×270` frac) | Key | Panel Contents |
|---|---|---|---|---|
| `papers` | Stacked Research Papers & Notebook | `x: 0.14–0.32, y: 0.56–0.78` | `1` | Peer-reviewed studies (`01 LFM3 × pi-tek`, `05 Nemotron vs Gemini`), Lab Notes (`LAB_NOTES`), 1-click links to all 3 standalone HTML reports |
| `thinkpad` | Glowing ThinkPad E430 | `x: 0.35–0.56, y: 0.44–0.69` | `2` | Interactive `BenchmarkExplorer` (ThinkPad E430 4-model CPU comparison) + tab toggle to `NemotronCompareExplorer` (4-model Nemotron vs Gemini matrix) |
| `harness` | Articulated Robotic Harness Arm | `x: 0.67–0.88, y: 0.38–0.74` | `3` | `02 pi-tek-edge-agent` Three-Layer Architecture (Safety Guard, Zero-RAM CLI, 0 MB Idle Proxy), crisp white diagram, copyable `./install.sh` CLI, & `04 pi-tek ELI5 Storybook` |
| `archive` | Studio Archival Bookshelf | `x: 0.08–0.28, y: 0.14–0.50` | `4` | Full filterable `StickySpatialReader` (all 5 verified works + Center Focus) + 19 live synced GitHub repos + About / RSS links |

---

## 4. Component Architecture & Fallback

- `src/pixelcore/engine/*` — Vendored MIT `xikhar/pixelcore` zero-dependency WebGL2 engine modules.
- `src/pixelcore/studioScene.ts` — Declarative `pixelcore` scene controller (`mountStudioScene(canvas, callbacks)`) exposing `setHovered(id)`, `setActive(id)`, `setPointer(nx, ny)`, `destroy()`, and `getStats()`.
- `src/components/StudioBootCutIn.tsx` — PlayStation archival shutter/boot sequence (`sessionStorage`-gated, skippable, instant bypass on `prefers-reduced-motion`).
- `src/components/StudioHub.tsx` — Locked `100vh` studio container: mounts WebGL2 canvas (with crisp static fallback if WebGL2 unavailable), manages GSAP camera zoom/pan cuts, renders exact responsive hotspot buttons + Persona-style diegetic callouts + bottom HUD dock.
- `src/components/StudioSectionModal.tsx` — High-contrast full-viewport PlayStation panel with diagonal cut-in entrance, `ESC` / `← Return to Studio` zoom-out exit, and clean scrollable content inside for each of the 4 zones.
- `src/styles/studio.css` — Isolated styling for boot cut-in, 100vh canvas framing, diegetic callouts, bottom HUD dock, and full-screen panels.

---

## 5. Verification Criteria

1. `npm run typecheck` & `npm run build` pass cleanly (preserving 19 synced GitHub repos).
2. Playwright verification on `dist/` (hardware WebGL2 + dark OS scheme):
   - Canvas renders non-blank lit `pixelcore` frame with 0 console/GL/page errors.
   - Deterministic motion verified across `t=0`, `t=4s`, `t=7s`, `t=10.5s` (character visibly transitions between typing, scribbling, and sipping coffee).
   - Hovering all 4 hotspots triggers diegetic tooltips without overlap or clipping.
   - Clicking all 4 objects (and pressing `1–4` / `ESC`) opens each real data panel cleanly with 0 contrast/overlap bugs and zooms cleanly back to the studio.
   - All existing subpages (`/work/*`, `/artifacts/*`, `/about`) continue working cleanly.

# Voxel 3D Open R&D Atelier — Modular Deterministic Architecture

**Date:** 2026-12-29
**Author:** Maruwahal Hendrick Open R&D

## Goals
1. Replace the 2D Pixelcore home canvas with a lightweight, modular Three.js 3D Voxel Interactive Game World inspired by `atelier_voxel_3d_interactive_game_world.html`.
2. Fix all structural anomalies found in the reference HTML:
   - **Full-Body Armored Warrior Rig:** Complete seated anatomy (pelvis, thighs, knee joints, armored greaves/calves, ankle joints, and steel boots firmly planted on floor `y = 0`).
   - **Independent 3D Entities:** Room, ArchiveShelf, Workbench, Chair + Full-Body Warrior, FieldLogbook + Lamp, ThinkPad + Mug, and RoboticHarness + CRT Oscilloscope each implement `VoxelEntity` with auto-derived world `Box3` hitboxes, lights, camera anchors, and full `dispose()`.
   - **Parametric & Deterministic:** Central `ATELIER_PARAMS` single source of truth + seeded `mulberry32` PRNG + `fnv1a32` hashing (zero `Math.random()`).
   - **Real Data Procedural Binding:** Every 3D book on the 4-tier shelf, every field log page, every ThinkPad screen readout, and every Harness telemetry trace is deterministically generated from real `WORKS`, `ARTIFACTS`, `BENCHMARK_MODELS`, `LAB_NOTES`, and all 19 synced repos in `src/generated/github-repos.json`.
   - **Sunlit Warm Atelier + Archival Risograph Brand Palette:** Warm sunlit architecture paired with Parchment (`#EBE4D2`), Deep Forest (`#0E2B1A`), Emerald (`#086B3E`), and Brass (`#B78946`) UI, spines, and telemetry — zero Unicode emojis, EN default + ID toggle.
   - **Smooth Navigation & ThinkPad E430 Performance:** Bundled `three`, spherical handoff into Free Orbit from current camera state, selectable `24 / 30 / 60 FPS` cap, selectable `RETRO 360p / HD-2D 540p / SHARP` resolution, 12 Hz throttled `CanvasTexture` uploads, explicit `Motion: On / Still` toggle, and clean integration with `/work/:slug`, `/artifacts/:slug`, `/about`, and `StudioSectionModal`.

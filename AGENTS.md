# AGENTS.md — Maruwahal Hendrick Open R&D Atelier

This file is the authoritative engineering contract for both **Cloud Agents** (generating `.patch` updates in external compute) and **Local Agents** (e.g. Nemotron / small local models applying `.patch` files, running gates, committing, and pushing).

## 1. Repository & Live Site
- **Repository:** `https://github.com/maruwahalhendrick/maruwahalhendrick.github.io`
- **Live URL:** `https://maruwahalhendrick.github.io/` (root GitHub Pages)
- **Default Branch:** `main` (pushing to `main` triggers `.github/workflows/deploy-pages.yml`)
- **Stack:** React 19, TypeScript 5.7, Vite 6, `react-router-dom` (`HashRouter`), Three.js `0.188` (zero runtime backend).

## 2. Key Paths
- `src/voxel/params.ts` — Single source of truth for 3D room, walnut workbench, chair, sculpted Close-Helm Knight, desk stations, and telephoto camera anchors.
- `src/voxel/spatialGuard.ts` & `scripts/verify-spatial.mjs` — Deterministic 3D AABB clearance, tabletop containment, surface grounding, and 2-bone IK reach validator.
- `src/voxel/primitives.ts` — Procedural PBR textures (in-memory canvas maps), Golden-Hour PMREM environment, baked contact-AO decal batching, fake-bloom glow sprites, and `InstancedMesh` static batcher.
- `src/voxel/AudioSynth.ts` — Opt-in Web Audio API procedural SFX synthesizer (default muted).
- `src/voxel/entities/` — Modular 3D entities (`VoxelRoom.ts`, `Workbench.ts`, `SeatedWarriorRig.ts`, `ArchiveShelf.ts`, `FieldLogbookLamp.ts`, `ThinkPadMug.ts`, `RoboticHarnessOsc.ts`, `BlueprintNotebooksBin.ts`).
- `src/components/VoxelStudioHub.tsx` — Interactive 3D viewport HUD, comic callouts, `CLEAN` mode, `ORBIT` mode, `SFX` toggle, and station drawers.
- `src/protocol/` & `scripts/sync-atelier.mjs` — Strict opt-in `maruwahal-atelier/v1` repository sync & manifest validator.
- `src/data/` — Bilingual (`en` / `id`) copy, curated works, field logs, and benchmark matrices.

## 3. Non-Negotiable Rules (Do Not Violate)
1. **Visual System (Archival Risograph Monograph):**
   - Warm Linen `#EBE4D2`, Deep Forest `#0E2B1A`, Brunswick Emerald `#086B3E`, Brass `#B78946`, Ink `#141B16`.
   - Avoid generic AI SaaS aesthetics (no purple/indigo gradients, no Tailwind slate grays, no decorative top-colored stat cards).
   - **Zero Unicode emojis** anywhere in `src/` UI copy, 3D textures, or docs rendered on the site. Use crisp inline SVG icons (`src/components/Icons.tsx`).
2. **Bilingual Parity (`en` / `id`):**
   - Default language is English (`en`), secondary is Indonesian (`id`).
   - Every new user-visible string, diagram label, and HUD button MUST support both `en` and `id` cleanly (zero untranslated leaks).
3. **Strict Protocol Opt-In (`maruwahal-atelier/v1`):**
   - Only display repositories that opt in via `atelier.json` (`maruwahal-atelier/v1`) or the flagship Open R&D allowlist. Never include client or unrelated third-party repos.
4. **3D Engine & Performance Constraints:**
   - Default render cap is `24 FPS` (`ATELIER_PARAMS.defaults.fpsCap`).
   - Do **not** re-enable live WebGL shadow maps (`renderer.shadowMap.enabled = false`); use `kit.addBakedShadow(...)` decals instead.
   - Do **not** add external `.glb`, `.hdr`, or texture downloads; keep geometry and PBR maps procedural/in-memory.
   - Keep `AudioSynth` strictly opt-in (muted until user clicks `SFX` / `SUARA`).
   - **Spatial Clearance Contract:** Any edit to desk, chair, knight, or tabletop props MUST pass `npm run check:spatial` (`0` violations: zero interpenetration, all props inside desk footprint, grounded to `desk.topY`, IK arm reach within ergonomic range).
   - **Skeletal Rigging Contract (`SeatedWarriorRig.ts`):** Moving armor parts must stay parented to their anatomical bone (`upperArm` owns the 3 upper-arm lames & bicep strap; `pauldronPivot` tracks ~36% pitch without roll twist; `torso` owns the draped chainmail aventail; `head` pivots inside on its neck column).

---

## 4. Workflow for Cloud Agents (Patch Producers)
When working in an external clone to produce a `.patch` file for the user:

1. Never edit `dist/` directly.
2. Run offline verification before exporting the patch (avoid mutating `src/generated/` unless explicitly asked to sync GitHub repos):
   ```bash
   npm run typecheck
   npm run check:spatial
   ATELIER_OFFLINE=1 npm run build
   ```
3. Export a clean unified patch excluding generated/build artifacts:
   ```bash
   git diff -- . ':!dist' ':!src/generated/*' ':!public/rss.xml' > update.patch
   ```
   *(If you committed locally in the cloud sandbox, use `git diff origin/main...HEAD -- . ':!dist' ':!src/generated/*' ':!public/rss.xml' > update.patch`.)*

---

## 5. Deterministic SOP for Local Patch Agents (Patch Consumers)
If you are a local agent asked to apply a downloaded `.patch` file and deploy:

1. **Dry-run check first (no repo changes):**
   ```bash
   npm run patch:apply -- /path/to/update.patch --check-only
   ```
2. **Apply patch & run all deterministic gates (`typecheck` + `check:spatial` + `ATELIER_OFFLINE=1 npm run build` + emoji guard):**
   ```bash
   npm run patch:apply -- /path/to/update.patch
   ```
3. **Commit & push only if exit code is `0`:**
   - Either pass flags directly in step 2:
     ```bash
     npm run patch:apply -- /path/to/update.patch --commit "fix: <short summary>" --push
     ```
   - Or inspect `git diff --stat` and run `git add -A && git commit -m "<msg>" && git push origin main`.
4. **Failure rule:** If `npm run patch:apply` exits non-zero, **STOP immediately**, do not force-push, and report the exact error output to the user.

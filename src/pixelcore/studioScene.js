// @ts-check
// Procedural PlayStation-style Open R&D Studio Diorama powered by xikhar/pixelcore (WebGL2 deferred 2D lighting).
// Composes depth planes, normal-mapped materials, real-time dynamic hover lighting, and a 14s deterministic
// multi-beat idle animation of the masked young researcher (typing -> writing notes -> sipping coffee -> harness check).

import { createApp } from './engine/app/app.js';
import { setFrame } from './engine/core/scale.js';
import { hexToLinear } from './engine/core/math.js';
import { makeRng } from './engine/core/rng.js';
import { Z } from './engine/gfx/depth.js';
import { OCC_CAST, OCC_COVER } from './engine/gfx/pixelbuf.js';
import { makeStyle } from './engine/gfx/batch.js';
import { buildPalette, mixRamps, rampFrom, registerPalette } from './engine/gfx/palette.js';
import { keyLight } from './engine/gfx/lightenv.js';
import { layerStack } from './engine/world/stack.js';
import { bakeScene } from './engine/world/bake.js';
import { shapeEllipse, shapePoly, shapeRect } from './engine/paint/form-shape.js';
import { formBevel, formFlat, formPlane, formRidged, formRound } from './engine/paint/form-frame.js';
import { patternOf } from './engine/paint/form-material.js';
import { paintSurface } from './engine/paint/form-surface.js';
import { bakeOcclusion } from './engine/paint/rimbake.js';

export const STUDIO_VIEW_W = 480;
export const STUDIO_VIEW_H = 270;

const WORLD_W = 520;
const WORLD_H = 294;
const CAM_OX = 20;
const CAM_OY = 12;
const LOOP_T = 10.0;
const SEED = 202612;

/** World-aligned hotspots in normalized 0..1 viewport coords (at default camera [CAM_OX, CAM_OY]) */
export const STUDIO_HOTSPOTS = Object.freeze([
  {
    id: 'papers',
    key: '1',
    box: { x: 0.125, y: 0.59, w: 0.195, h: 0.215 },
    anchor: { x: 0.22, y: 0.67 },
    calloutSide: 'top',
  },
  {
    id: 'thinkpad',
    key: '2',
    box: { x: 0.375, y: 0.455, w: 0.195, h: 0.245 },
    anchor: { x: 0.47, y: 0.56 },
    calloutSide: 'top',
  },
  {
    id: 'harness',
    key: '3',
    box: { x: 0.705, y: 0.37, w: 0.215, h: 0.37 },
    anchor: { x: 0.805, y: 0.54 },
    calloutSide: 'left',
  },
  {
    id: 'archive',
    key: '4',
    box: { x: 0.055, y: 0.13, w: 0.225, h: 0.39 },
    anchor: { x: 0.165, y: 0.31 },
    calloutSide: 'right',
  },
]);

/** World light target centers for dynamic hover spotlights */
const HOVER_LIGHTS = {
  papers: { x: CAM_OX + 106, y: CAM_OY + 178, radius: 108, color: hexToLinear(0xf5c878), maxI: 0.85 },
  thinkpad: { x: CAM_OX + 226, y: CAM_OY + 150, radius: 118, color: hexToLinear(0x2ce08a), maxI: 0.9 },
  harness: { x: CAM_OX + 388, y: CAM_OY + 148, radius: 120, color: hexToLinear(0xe8b962), maxI: 0.9 },
  archive: { x: CAM_OX + 82, y: CAM_OY + 88, radius: 132, color: hexToLinear(0xeac27c), maxI: 0.8 },
};

const HOVER_CAM_NUDGE = {
  papers: [-9, 4],
  thinkpad: [-1, 1],
  harness: [11, 2],
  archive: [-11, -6],
};

// Material colour ramps (Archival Risograph: Deep Forest Twilight + Warm Linen + Emerald + Brass)
const R_SKY = rampFrom([0x040b10, 0x081720, 0x102933, 0x1e444e, 0x4b747a], 5);
const R_WALL = rampFrom([0x07150e, 0x0d2318, 0x153524, 0x204a34, 0x316247], 5);
const R_WOOD = rampFrom([0x140e0a, 0x281c14, 0x422e20, 0x624631, 0x886446], 5);
const R_LINEN = rampFrom([0x5a5246, 0x8b8272, 0xbcb39f, 0xe0d7c3, 0xf3ede0], 5);
const R_BRASS = rampFrom([0x3b2912, 0x6c4d1f, 0xa87c38, 0xd8ad5e, 0xf6d892], 5);
const R_EMERALD = rampFrom([0x051f13, 0x084428, 0x0c7342, 0x19ad64, 0x6ae8a8], 5);
const R_SLATE = rampFrom([0x11171b, 0x232e35, 0x3e4f5a, 0x667b89, 0x9cb1bf], 5);
const R_RUST = rampFrom([0x2e1713, 0x572b22, 0x894637, 0xb86752], 4);

let paletteRegistered = false;
function ensureStudioPalette() {
  if (paletteRegistered) return;
  const baseRamps = [R_SKY, R_WALL, R_WOOD, R_LINEN, R_BRASS, R_EMERALD, R_SLATE, R_RUST];
  const lit = mixRamps(baseRamps, [0xf2be6e, 0x22d97e, 0x4b7b8c], { steps: 3 });
  const pal = buildPalette({
    ramps: [...baseRamps, ...lit],
    colors: [0x040a07, 0xf8f3e6, 0xffd98a, 0x3bf097, 0xd93838],
  });
  registerPalette('mh-studio', pal);
  paletteRegistered = true;
}

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

// Precompiled batch styles (zero per-frame heap allocation)
const ST_BODY = makeStyle({ z: Z.ACTOR, occ: OCC_CAST, shade: 'round' });
const ST_CLOTH = makeStyle({ z: Z.ACTOR - 0.01, occ: OCC_CAST, shade: 'bevel' });
const ST_MASK = makeStyle({ z: Z.ACTOR - 0.025, occ: OCC_CAST, shade: 'bevel', mat: { gloss: 0.3 } });
const ST_HAIR = makeStyle({ z: Z.ACTOR - 0.03, occ: OCC_CAST, shade: 'round' });
const ST_ARM_BACK = makeStyle({ z: Z.ACTOR + 0.015, occ: 0, shade: 'round' });
const ST_ARM_FRONT = makeStyle({ z: Z.ACTOR - 0.04, occ: 0, shade: 'round' });
const ST_PROP = makeStyle({ z: Z.ACTOR - 0.045, occ: 0, shade: 'bevel', mat: { gloss: 0.45 } });
const ST_SCREEN_GLOW = makeStyle({ z: Z.SURFACE - 0.04, occ: 0, emis: 120, emisGI: 95 });
const ST_SCREEN_DIM = makeStyle({ z: Z.SURFACE - 0.04, occ: 0, emis: 75, emisGI: 50 });
const ST_ROBOT_BASE = makeStyle({ z: Z.PROP - 0.01, occ: OCC_CAST, shade: 'bevel', mat: { gloss: 0.4 } });
const ST_ROBOT_JOINT = makeStyle({ z: Z.PROP - 0.02, occ: 0, shade: 'round', mat: { gloss: 0.65 } });
const ST_LED_EMERALD = makeStyle({ z: Z.PROP - 0.03, occ: 0, emis: 128, emisGI: 85 });
const ST_LED_BRASS = makeStyle({ z: Z.PROP - 0.03, occ: 0, emis: 118, emisGI: 70 });

/**
 * Determine which idle beat the researcher is performing at time t in [0, LOOP_T).
 * @param {number} t
 * @returns {'typing' | 'writing' | 'coffee' | 'harness'}
 */
function activityAt(t) {
  const m = ((t % LOOP_T) + LOOP_T) % LOOP_T;
  if (m < 3.2) return 'typing';
  if (m < 6.2) return 'writing';
  if (m < 8.6) return 'coffee';
  return 'harness';
}

/**
 * Paint all baked depth planes of the studio workbench diorama.
 */
function buildStudioBaked(stack) {
  return bakeScene({
    seed: SEED,
    view: [STUDIO_VIEW_W, STUDIO_VIEW_H],
    size: [WORLD_W, WORLD_H],
    layers: stack.layers,
    stages: [
      {
        name: 'twilight-sky',
        paint(ctx) {
          const pb = ctx.layers.bg3;
          const rng = ctx.rng;
          // Deep night sky gradient bands (unlit sky z=0.98)
          pb.brush({ z: 0.98, occ: 0, emis: 0, nx: 0, ny: 0 });
          for (let y = 0; y < pb.h; y++) {
            const frac = y / Math.max(1, pb.h - 1);
            const idx = Math.min(R_SKY.length - 1, Math.floor(frac * (R_SKY.length - 0.2)));
            const col = R_SKY[idx];
            for (let x = 0; x < pb.w; x++) pb.put(x, y, col);
          }
          // Subtle crescent moon visible through right-center window
          const [mx, my] = ctx.toLayer('bg3', CAM_OX + 324, CAM_OY + 54);
          pb.brush({ z: 0.98, occ: 0, emis: 95 });
          pb.disc(Math.round(mx), Math.round(my), 10, R_LINEN[4]);
          pb.brush({ z: 0.98, occ: 0, emis: 0 });
          pb.disc(Math.round(mx + 4), Math.round(my - 2), 9, R_SKY[1]);

          // Sparse distant stars (kept well under 1% frame area)
          for (let i = 0; i < 28; i++) {
            const sx = Math.floor(rng() * pb.w);
            const sy = Math.floor(rng() * (pb.h * 0.65));
            const bright = rng() > 0.65;
            pb.brush({ z: 0.98, occ: 0, emis: bright ? 95 : 55 });
            pb.put(sx, sy, bright ? R_LINEN[4] : R_SKY[4]);
            if (bright) pb.put(sx + 1, sy, R_SKY[4]);
          }

          // Distant dark roofline silhouette outside window
          const [rx0, ry0] = ctx.toLayer('bg3', CAM_OX + 210, CAM_OY + 114);
          pb.brush({ z: 0.98, occ: 0, emis: 0 });
          pb.rect(Math.round(rx0), Math.round(ry0), 220, 90, 0x05100c);
          // Warm tiny distant city window glints
          for (let i = 0; i < 7; i++) {
            const wx = Math.round(rx0 + 20 + i * 24 + (rng() * 8 | 0));
            const wy = Math.round(ry0 + 10 + (rng() * 24 | 0));
            pb.brush({ z: 0.98, occ: 0, emis: 80 });
            pb.rect(wx, wy, 2, 3, R_BRASS[3]);
          }
        },
      },
      {
        name: 'studio-backwall-and-window',
        paint(ctx) {
          const pb = ctx.layers.bg2;
          const [wx0, wy0] = ctx.toLayer('bg2', CAM_OX + 236, CAM_OY + 24);
          const winX = Math.round(wx0);
          const winY = Math.round(wy0);
          const winW = 132;
          const winH = 128;

          // Back wall panels with subtle wainscoting around window opening
          const wallMat = {
            ramp: R_WALL,
            body: 2,
            pattern: patternOf('panels', { cell: [42, 46], seed: 11 }),
            wear: 0.14,
            occ: 0,
            detail: 0.7,
          };
          // Left wall section
          paintSurface(pb, shapeRect(0, 0, winX, pb.h), formFlat(), wallMat, { z: 0.80 });
          // Right wall section
          paintSurface(pb, shapeRect(winX + winW, 0, pb.w - (winX + winW), pb.h), formFlat(), wallMat, { z: 0.80 });
          // Above window
          paintSurface(pb, shapeRect(winX, 0, winW, winY), formFlat(), wallMat, { z: 0.80 });
          // Below window
          paintSurface(pb, shapeRect(winX, winY + winH, winW, pb.h - (winY + winH)), formFlat(), wallMat, { z: 0.80 });

          // Lower timber wainscot dado rail across studio wall
          const [, dadoY] = ctx.toLayer('bg2', 0, CAM_OY + 154);
          const dadoMat = {
            ramp: R_WOOD,
            body: 1,
            pattern: patternOf('boards', { cell: [18, 48], seed: 22 }),
            occ: 0,
            detail: 0.75,
          };
          paintSurface(pb, shapeRect(0, Math.round(dadoY), pb.w, pb.h - Math.round(dadoY)), formFlat(), dadoMat, { z: 0.79 });
          paintSurface(
            pb,
            shapeRect(0, Math.round(dadoY) - 3, pb.w, 4),
            formBevel(shapeRect(0, Math.round(dadoY) - 3, pb.w, 4), { width: 2 }),
            { ramp: R_WOOD, body: 2, occ: 0 },
            { z: 0.78 }
          );

          // Window timber casing & mullions
          const frameMat = { ramp: R_WOOD, body: 2, occ: 0 };
          const sillMat = { ramp: R_WOOD, body: 3, occ: 0 };
          paintSurface(pb, shapeRect(winX - 5, winY - 5, winW + 10, 6), formBevel(shapeRect(winX - 5, winY - 5, winW + 10, 6), { width: 2 }), frameMat, { z: 0.77 });
          paintSurface(pb, shapeRect(winX - 5, winY, 6, winH), formFlat(), frameMat, { z: 0.77 });
          paintSurface(pb, shapeRect(winX + winW - 1, winY, 6, winH), formFlat(), frameMat, { z: 0.77 });
          paintSurface(pb, shapeRect(winX - 8, winY + winH - 1, winW + 16, 7), formBevel(shapeRect(winX - 8, winY + winH - 1, winW + 16, 7), { width: 2 }), sillMat, { z: 0.76 });
          // Mullion crossbars
          paintSurface(pb, shapeRect(winX + (winW >> 1) - 2, winY, 4, winH), formFlat(), frameMat, { z: 0.77 });
          paintSurface(pb, shapeRect(winX, winY + 46, winW, 3), formFlat(), frameMat, { z: 0.77 });
          paintSurface(pb, shapeRect(winX, winY + 90, winW, 3), formFlat(), frameMat, { z: 0.77 });

          // Framed geometric brass blueprint pinned on far-right wall
          const [bx, by] = ctx.toLayer('bg2', CAM_OX + 392, CAM_OY + 46);
          const bpx = Math.round(bx);
          const bpy = Math.round(by);
          paintSurface(pb, shapeRect(bpx, bpy, 54, 42), formBevel(shapeRect(bpx, bpy, 54, 42), { width: 2 }), { ramp: R_BRASS, body: 1, occ: 0 }, { z: 0.77 });
          paintSurface(pb, shapeRect(bpx + 3, bpy + 3, 48, 36), formFlat(), { ramp: R_LINEN, body: 2, occ: 0 }, { z: 0.76 });
          pb.brush({ z: 0.755, occ: 0, emis: 0 });
          pb.rect(bpx + 8, bpy + 8, 38, 1, R_EMERALD[1]);
          pb.rect(bpx + 10, bpy + 13, 18, 18, R_EMERALD[0]);
          pb.rect(bpx + 12, bpy + 15, 14, 14, R_LINEN[3]);
          pb.rect(bpx + 32, bpy + 14, 12, 2, R_BRASS[2]);
          pb.rect(bpx + 32, bpy + 19, 10, 2, R_WALL[2]);
          pb.rect(bpx + 32, bpy + 24, 13, 2, R_WALL[2]);
          pb.rect(bpx + 32, bpy + 29, 8, 2, R_EMERALD[2]);

          bakeOcclusion(pb, { radius: 4, strength: 0.55 });
        },
      },
      {
        name: 'archival-bookshelf',
        paint(ctx) {
          const pb = ctx.layers.bg1;
          const rng = ctx.rng;
          // [04] Archival Bookshelf on left wall
          const [sx0, sy0] = ctx.toLayer('bg1', CAM_OX + 26, CAM_OY + 34);
          const sx = Math.round(sx0);
          const sy = Math.round(sy0);
          const sw = 108;
          const sh = 114;

          // Cabinet back recess
          paintSurface(pb, shapeRect(sx + 4, sy + 4, sw - 8, sh - 8), formFlat(), { ramp: R_WOOD, body: 0, occ: 0 }, { z: 0.66 });
          // Side stiles & top cornice
          const woodShelf = { ramp: R_WOOD, body: 2, pattern: patternOf('grain', { cell: [24, 6], seed: 31 }), occ: 0 };
          paintSurface(pb, shapeRect(sx, sy, 5, sh), formBevel(shapeRect(sx, sy, 5, sh), { width: 2 }), woodShelf, { z: 0.63 });
          paintSurface(pb, shapeRect(sx + sw - 5, sy, 5, sh), formBevel(shapeRect(sx + sw - 5, sy, 5, sh), { width: 2 }), woodShelf, { z: 0.63 });
          paintSurface(pb, shapeRect(sx - 3, sy - 2, sw + 6, 6), formBevel(shapeRect(sx - 3, sy - 2, sw + 6, 6), { width: 2 }), { ramp: R_WOOD, body: 3, occ: 0 }, { z: 0.62 });

          // 3 Archival shelves filled with varied binders & specimen boxes
          const shelfYs = [sy + 34, sy + 68, sy + 104];
          const spineRamps = [R_EMERALD, R_LINEN, R_BRASS, R_SLATE, R_RUST, R_WALL];
          for (let row = 0; row < shelfYs.length; row++) {
            const floorY = shelfYs[row];
            paintSurface(
              pb,
              shapeRect(sx + 3, floorY, sw - 6, 5),
              formBevel(shapeRect(sx + 3, floorY, sw - 6, 5), { width: 1 }),
              { ramp: R_WOOD, body: 2, occ: 0 },
              { z: 0.62 }
            );
            // Brass catalog plate on shelf lip
            paintSurface(pb, shapeRect(sx + 42, floorY + 1, 22, 3), formFlat(), { ramp: R_BRASS, body: 3, light: { gloss: 0.6 }, occ: 0 }, { z: 0.615 });

            // Populate books & archival boxes deterministically
            let bx = sx + 7;
            while (bx < sx + sw - 12) {
              const bw = 5 + Math.floor(rng() * 6);
              if (bx + bw > sx + sw - 7) break;
              const bh = 18 + Math.floor(rng() * 11);
              const ramp = spineRamps[Math.floor(rng() * spineRamps.length)];
              const body = Math.min(ramp.length - 2, 1 + Math.floor(rng() * 2));
              const bookShape = shapeRect(bx, floorY - bh, bw, bh);
              paintSurface(pb, bookShape, formBevel(bookShape, { width: 1 }), { ramp, body, occ: 0 }, { z: 0.64 });
              // Tiny brass spine band on taller volumes
              if (bh > 22 && bw >= 6) {
                pb.brush({ z: 0.635, occ: 0, emis: 0 });
                pb.rect(bx + 1, floorY - bh + 4, bw - 2, 2, R_BRASS[3]);
              }
              bx += bw + (rng() > 0.72 ? 2 : 1);
            }
          }

          bakeOcclusion(pb, { radius: 4, strength: 0.6 });
        },
      },
      {
        name: 'workbench-and-props',
        paint(ctx) {
          const pb = ctx.layers.surface;
          const deskTopY = CAM_OY + 162;
          const deskFrontY = CAM_OY + 196;

          // 1. Workbench tilted top surface (formPlane so light models wood grain in depth!)
          const topShape = shapePoly([
            CAM_OX - 16, deskTopY,
            CAM_OX + STUDIO_VIEW_W + 16, deskTopY,
            CAM_OX + STUDIO_VIEW_W + 24, deskFrontY,
            CAM_OX - 24, deskFrontY,
          ]);
          const topForm = formPlane({ origin: [CAM_OX + 240, deskTopY], pitch: 54, yaw: 0 });
          const deskMat = {
            ramp: R_WOOD,
            body: 2,
            pattern: patternOf('boards', { cell: [64, 11], seed: 42 }),
            wear: 0.16,
            occ: OCC_COVER,
            light: { gloss: 0.18 },
          };
          paintSurface(pb, topShape, topForm, deskMat, { z: 0.44 });

          // Workbench thick front edge & dark under-desk recess
          const lipShape = shapeRect(0, deskFrontY, WORLD_W, 11);
          paintSurface(
            pb,
            lipShape,
            formBevel(lipShape, { width: 2 }),
            { ramp: R_WOOD, body: 1, pattern: patternOf('grain', { cell: [30, 5], seed: 44 }), occ: 255 },
            { z: 0.40 }
          );
          paintSurface(
            pb,
            shapeRect(0, deskFrontY + 11, WORLD_W, WORLD_H - (deskFrontY + 11)),
            formFlat(),
            { ramp: R_WOOD, body: 0, pattern: patternOf('panels', { cell: [64, 38], seed: 45 }), occ: 255 },
            { z: 0.43 }
          );
          // Brass drawer pull accents under workbench
          paintSurface(pb, shapeRect(CAM_OX + 52, deskFrontY + 26, 26, 4), formBevel(shapeRect(CAM_OX + 52, deskFrontY + 26, 26, 4), { width: 1 }), { ramp: R_BRASS, body: 2, light: { gloss: 0.6 } }, { z: 0.41 });
          paintSurface(pb, shapeRect(CAM_OX + 382, deskFrontY + 26, 26, 4), formBevel(shapeRect(CAM_OX + 382, deskFrontY + 26, 26, 4), { width: 1 }), { ramp: R_BRASS, body: 2, light: { gloss: 0.6 } }, { z: 0.41 });

          // Dark emerald archival desk mat beneath ThinkPad & papers
          const matShape = shapePoly([
            CAM_OX + 62, deskTopY + 5,
            CAM_OX + 318, deskTopY + 5,
            CAM_OX + 324, deskFrontY - 5,
            CAM_OX + 54, deskFrontY - 5,
          ]);
          paintSurface(
            pb,
            matShape,
            formPlane({ origin: [CAM_OX + 190, deskTopY + 5], pitch: 54 }),
            { ramp: R_WALL, body: 1, pattern: patternOf('weave', { cell: [6, 6], seed: 50 }), occ: 0 },
            { z: 0.432 }
          );

          // 2. Articulating Brass Desk Lamp (left-center behind papers, casting warm pool!)
          const lx = CAM_OX + 148;
          const ly = deskTopY + 4;
          // Lamp weighted base
          paintSurface(pb, shapeEllipse(lx, ly, 11, 4), formRound({ of: 'dome', box: [lx - 11, ly - 4, 22, 8] }), { ramp: R_BRASS, body: 2, light: { gloss: 0.7 }, occ: OCC_CAST }, { z: 0.425 });
          // Lamp stem arms
          pb.brush({ z: 0.422, occ: 0, emis: 0, nx: -0.4, ny: -0.3, mat: { gloss: 0.6 } });
          pb.line(lx, ly - 2, lx - 14, ly - 38, R_BRASS[2]);
          pb.line(lx + 1, ly - 2, lx - 13, ly - 38, R_BRASS[3]);
          pb.line(lx - 14, ly - 38, lx - 2, ly - 64, R_BRASS[2]);
          pb.line(lx - 13, ly - 38, lx - 1, ly - 64, R_BRASS[3]);
          // Brass shade dome (angled down-right over papers & desk)
          const shadeShape = shapePoly([
            lx - 12, ly - 68,
            lx + 8, ly - 68,
            lx + 16, ly - 54,
            lx - 18, ly - 54,
          ]);
          paintSurface(
            pb,
            shadeShape,
            formRound({ of: 'cone', box: [lx - 18, ly - 68, 34, 14] }),
            { ramp: R_BRASS, body: 3, light: { gloss: 0.75 }, occ: OCC_CAST },
            { z: 0.41 }
          );
          // Warm glowing bulb underside (emissive 118 — law #6: 90..130, zero halo ring!)
          pb.brush({ z: 0.415, occ: 0, emis: 118 });
          pb.rect(lx - 10, ly - 54, 18, 3, R_BRASS[4]);

          // 3. [01] Stacked Warm Linen Research Papers & Open Notebook (left desk)
          const px = CAM_OX + 72;
          const py = deskTopY + 8;
          // Bottom stacked dossier folio
          const stack1 = shapePoly([px, py + 4, px + 68, py + 2, px + 74, py + 24, px - 4, py + 26]);
          paintSurface(pb, stack1, formPlane({ origin: [px + 34, py + 4], pitch: 52 }), { ramp: R_LINEN, body: 2, occ: 0 }, { z: 0.422 });
          // Top open manuscript notebook sheet (crisp Warm Linen)
          const sheet = shapePoly([px + 6, py, px + 74, py + 3, px + 68, py + 21, px, py + 19]);
          paintSurface(pb, sheet, formPlane({ origin: [px + 36, py], pitch: 52 }), { ramp: R_LINEN, body: 3, occ: 0 }, { z: 0.416 });
          // Notebook spine & tiny ink diagram lines on sheet
          pb.brush({ z: 0.412, occ: 0, emis: 0 });
          pb.line(px + 39, py + 2, px + 35, py + 19, R_WOOD[2]);
          pb.line(px + 11, py + 6, px + 31, py + 6, R_EMERALD[1]);
          pb.line(px + 10, py + 10, px + 29, py + 10, R_WALL[2]);
          pb.line(px + 9, py + 14, px + 24, py + 14, R_WALL[2]);
          // Small plotted bar graph doodle on right page
          pb.rect(px + 44, py + 12, 4, 4, R_EMERALD[2]);
          pb.rect(px + 50, py + 9, 4, 7, R_EMERALD[2]);
          pb.rect(px + 56, py + 11, 4, 5, R_BRASS[2]);
          // Brass paperweight cylinder on corner of stack
          const pwShape = shapeEllipse(px + 12, py + 22, 6, 3);
          paintSurface(pb, pwShape, formRound({ of: 'dome', box: [px + 6, py + 19, 12, 6] }), { ramp: R_BRASS, body: 3, light: { gloss: 0.8 } }, { z: 0.408 });

          // 4. [02] ThinkPad E430 Chassis & Beveled Display (center desk)
          const tx = CAM_OX + 188;
          const ty = CAM_OY + 128;
          // Laptop lid outer casing
          const lidShape = shapeRect(tx, ty, 76, 46);
          paintSurface(
            pb,
            lidShape,
            formBevel(lidShape, { width: 2 }),
            { ramp: R_SLATE, body: 1, light: { gloss: 0.25 }, occ: OCC_CAST },
            { z: 0.412 }
          );
          // Inner dark display bezel
          paintSurface(pb, shapeRect(tx + 4, ty + 4, 68, 38), formFlat(), { ramp: R_WALL, body: 0, occ: 0 }, { z: 0.408 });
          // Keyboard deck angled forward on desk
          const deckShape = shapePoly([
            tx - 2, ty + 46,
            tx + 78, ty + 46,
            tx + 86, ty + 59,
            tx - 10, ty + 59,
          ]);
          paintSurface(
            pb,
            deckShape,
            formPlane({ origin: [tx + 38, ty + 46], pitch: 58 }),
            { ramp: R_SLATE, body: 1, pattern: patternOf('tiles', { cell: [5, 3], seed: 60 }), light: { gloss: 0.2 }, occ: 0 },
            { z: 0.414 }
          );
          // Iconic ThinkPad red TrackPoint dot in middle of keyboard
          pb.brush({ z: 0.405, occ: 0, emis: 70 });
          pb.rect(tx + 37, ty + 51, 2, 2, 0xd93838);

          // 5. [03] Robotic Harness Arm Heavy Pedestal Mount (right desk — dynamic articulated arm drawn in render!)
          const rx = CAM_OX + 392;
          const ry = deskTopY + 12;
          const pedShape = shapePoly([rx - 22, ry + 8, rx + 22, ry + 8, rx + 16, ry - 8, rx - 16, ry - 8]);
          paintSurface(
            pb,
            pedShape,
            formRidged(formBevel(pedShape, { width: 2 }), { along: 'u', period: 6 }),
            { ramp: R_SLATE, body: 2, light: { gloss: 0.45 }, occ: OCC_CAST },
            { z: 0.408 }
          );
          // Brass turret collar
          const collarShape = shapeRect(rx - 10, ry - 15, 20, 8);
          paintSurface(pb, collarShape, formRound({ of: 'cylinder', box: [rx - 10, ry - 15, 20, 8] }), { ramp: R_BRASS, body: 2, light: { gloss: 0.7 }, occ: OCC_CAST }, { z: 0.404 });
          // Small diagnostic oscilloscope/relay module beside arm base
          const boxShape = shapeRect(rx + 26, ry - 6, 26, 16);
          paintSurface(pb, boxShape, formBevel(boxShape, { width: 2 }), { ramp: R_SLATE, body: 1, light: { gloss: 0.3 }, occ: OCC_CAST }, { z: 0.41 });
          pb.brush({ z: 0.402, occ: 0, emis: 100 });
          pb.rect(rx + 30, ry - 1, 14, 5, R_EMERALD[3]);
          pb.rect(rx + 46, ry - 1, 3, 2, R_BRASS[4]);

          // 6. Contact & crevice ambient occlusion across workbench
          bakeOcclusion(pb, { radius: 5, strength: 0.62 });
        },
      },
      {
        name: 'near-framing',
        paint(ctx) {
          const pb = ctx.layers.near;
          // Subtle foreground dark studio corner framing (quiet silhouettes, < 10% of frame)
          const leftCorner = shapePoly([0, pb.h - 46, 36, pb.h, 0, pb.h]);
          paintSurface(pb, leftCorner, formFlat(), { ramp: R_WALL, body: 0, light: { unlit: true }, occ: 0 }, { z: 0.14 });
          const rightCorner = shapePoly([pb.w - 42, pb.h, pb.w, pb.h - 52, pb.w, pb.h]);
          paintSurface(pb, rightCorner, formFlat(), { ramp: R_WALL, body: 0, light: { unlit: true }, occ: 0 }, { z: 0.14 });
        },
      },
    ],
  });
}

/**
 * Draw the dynamic ThinkPad live emerald terminal display inside the baked laptop bezel.
 */
function drawThinkPadScreen(batch, t, hoverThinkpad) {
  const sx = CAM_OX + 194;
  const sy = CAM_OY + 134;
  const tickStep = Math.floor(t * 5);

  batch.style(ST_SCREEN_DIM);
  // Subtle terminal header bar
  batch.rect(sx, sy, 64, 3, R_EMERALD[2]);

  // Animated benchmark / telemetry code lines
  batch.style(ST_SCREEN_GLOW);
  const lineLens = [42, 28, 52, 36, 46, 22, 48];
  for (let i = 0; i < lineLens.length; i++) {
    const phase = (tickStep + i * 3) % 14;
    const len = clamp(lineLens[i] + ((phase % 5) - 2) * 3, 14, 58);
    const col = i === 0 || (hoverThinkpad > 0.3 && i % 2 === 0) ? R_EMERALD[4] : R_EMERALD[3];
    batch.rect(sx + 2, sy + 6 + i * 4, len, 2, col);
  }
  // Blinking cursor block
  if (Math.floor(t * 3) % 2 === 0) {
    batch.rect(sx + 2, sy + 34, 4, 2, R_LINEN[4]);
  }
}

/**
 * Draw the articulated Robotic Harness Arm (`[03] harness`) on the right side of the desk.
 * Performs subtle servo calibration during beat 4 and responds dynamically when hovered!
 */
function drawRoboticHarnessArm(batch, t, hoverHarness) {
  const m = ((t % LOOP_T) + LOOP_T) % LOOP_T;
  const checkPulse = m > 8.4 ? Math.sin(((m - 8.4) / 1.6) * Math.PI) : 0;
  const activeAmt = Math.max(checkPulse, hoverHarness);

  // Base pivot at turret collar
  const bx = CAM_OX + 392;
  const by = CAM_OY + 159;

  // Articulated joint angles (whole-px crisp positioning)
  const a1 = -1.78 + Math.sin(t * 0.7) * 0.04 - activeAmt * 0.16;
  const len1 = 36;
  const elbowX = Math.round(bx + Math.cos(a1) * len1);
  const elbowY = Math.round(by + Math.sin(a1) * len1);

  const a2 = -2.42 + Math.sin(t * 0.9 + 1.1) * 0.06 + activeAmt * 0.34;
  const len2 = 34;
  const wristX = Math.round(elbowX + Math.cos(a2) * len2);
  const wristY = Math.round(elbowY + Math.sin(a2) * len2);

  // Lower hydraulic strut
  batch.style(ST_ROBOT_BASE);
  batch.capsule(bx, by, elbowX, elbowY, 4, 3.5, R_SLATE[2]);
  batch.line(bx + 3, by - 2, elbowX + 3, elbowY - 2, 1.5, R_BRASS[2]);

  // Elbow servo drum
  batch.style(ST_ROBOT_JOINT);
  batch.circle(elbowX, elbowY, 5.5, R_BRASS[3]);
  batch.circle(elbowX, elbowY, 2.5, R_SLATE[1]);

  // Upper forearm boom
  batch.style(ST_ROBOT_BASE);
  batch.capsule(elbowX, elbowY, wristX, wristY, 3, 2.4, R_SLATE[3]);

  // Wrist gimbal + dual gripper pincers (open slightly when hovered / calibrating)
  batch.style(ST_ROBOT_JOINT);
  batch.circle(wristX, wristY, 4, R_BRASS[3]);

  const jawSpread = 3.5 + activeAmt * 4.5;
  batch.style(ST_ROBOT_BASE);
  batch.capsule(wristX - 2, wristY - 2, Math.round(wristX - 11), Math.round(wristY - jawSpread), 1.8, 1.4, R_SLATE[4]);
  batch.capsule(wristX - 2, wristY + 2, Math.round(wristX - 11), Math.round(wristY + jawSpread), 1.8, 1.4, R_SLATE[4]);

  // Status diagnostic LEDs on elbow & wrist
  batch.style(activeAmt > 0.25 ? ST_LED_EMERALD : ST_LED_BRASS);
  batch.rect(elbowX - 1, elbowY - 1, 2, 2, activeAmt > 0.25 ? R_EMERALD[4] : R_BRASS[4]);
  batch.style(ST_LED_EMERALD);
  batch.rect(wristX - 1, wristY - 1, 2, 2, R_EMERALD[4]);
}

/**
 * Draw the seated masked young researcher performing the 14s multi-beat idle cycle:
 *   0.0 - 5.5s: Typing on ThinkPad E430
 *   5.5 - 9.5s: Scribbling notes on Warm Linen research papers
 *   9.5 - 12.5s: Lifting mug & sipping coffee
 *   12.5 - 14.0s: Returning to desk & checking robotic harness arm
 * Returns live mug world coords so coffee steam fx rises right out of the cup!
 */
function drawMaskedResearcher(batch, t, hoverId) {
  const m = ((t % LOOP_T) + LOOP_T) % LOOP_T;

  // Smooth blend weights for each beat (10s snappy lively idle cycle)
  const wWrite = smoothstep(2.9, 3.5, m) * (1 - smoothstep(5.8, 6.3, m));
  const wCoffee = smoothstep(6.1, 6.7, m) * (1 - smoothstep(8.2, 8.7, m));
  const wSip = smoothstep(6.8, 7.25, m) * (1 - smoothstep(7.9, 8.25, m));
  const wHarness = smoothstep(8.5, 8.95, m) * (1 - smoothstep(9.65, 10.0, m));
  const wType = clamp(1 - wWrite - wCoffee - wHarness, 0, 1);

  // Subtle breathing + lively typing bob (whole px)
  const breathY = Math.round(Math.sin(t * 2.6) * 1.2 + (wType > 0.3 ? Math.sin(t * 9.0) * 0.7 : 0));
  const cx = CAM_OX + 258;
  const shoulderY = CAM_OY + 126 + breathY;

  // Head offset & gaze tilt by activity (and subtle hover awareness!)
  let headDx = 0;
  let headDy = 0;
  if (wWrite > 0.05) {
    headDx -= Math.round(wWrite * 7);
    headDy += Math.round(wWrite * 4);
  }
  if (wCoffee > 0.05) {
    headDx -= Math.round(wCoffee * 4);
    headDy -= Math.round(wSip * 3);
  }
  if (wHarness > 0.05 || hoverId === 'harness') {
    headDx += Math.round(Math.max(wHarness, hoverId === 'harness' ? 0.6 : 0) * 6);
  }
  if (hoverId === 'archive') headDx -= 4;

  const headX = cx - 4 + headDx;
  const headY = shoulderY - 22 + headDy;

  // High-back studio chair silhouette behind researcher
  batch.style(ST_ARM_BACK);
  batch.rect(cx - 8, shoulderY - 24, 34, 62, R_WALL[0]);
  batch.rect(cx - 6, shoulderY - 26, 30, 4, R_WOOD[1]);

  // Torso (dark emerald structured utility jacket + brass lapel badge)
  batch.style(ST_BODY);
  batch.quad(
    cx - 22, shoulderY + 38,
    cx + 24, shoulderY + 38,
    cx + 18, shoulderY - 2,
    cx - 18, shoulderY - 2,
    R_EMERALD[1]
  );
  // Jacket collar & inner warm linen shirt strip
  batch.style(ST_CLOTH);
  batch.tri(cx - 10, shoulderY - 2, cx + 6, shoulderY - 2, cx - 2, shoulderY + 12, R_LINEN[2]);
  batch.rect(cx - 14, shoulderY + 4, 26, 32, R_EMERALD[0]);
  // Subtle brass shoulder seam & pin
  batch.rect(cx + 8, shoulderY + 6, 4, 2, R_BRASS[3]);

  // Neck
  batch.style(ST_BODY);
  batch.rect(headX - 4, headY + 14, 9, 8, R_WOOD[2]);

  // Dark tousled hair mass framing the geometric mask
  batch.style(ST_HAIR);
  batch.ellipse(headX + 2, headY - 2, 14, 13, 0, R_SLATE[0]);
  batch.tri(headX - 11, headY - 6, headX - 4, headY - 16, headX + 8, headY - 12, R_SLATE[0]);
  batch.tri(headX + 4, headY - 15, headX + 15, headY - 7, headX + 10, headY + 6, R_SLATE[0]);
  // Crisp hair rim strands
  batch.rect(headX - 8, headY - 13, 6, 2, R_SLATE[1]);
  batch.rect(headX + 4, headY - 12, 7, 2, R_SLATE[1]);

  // ARCHIVAL GEOMETRIC / ORIGAMI WARM LINEN MASK (centerpiece identity!)
  batch.style(ST_MASK);
  // Faceted angular mask silhouette (slightly 3/4 turned toward desk left-center)
  batch.quad(
    headX - 12, headY - 7,
    headX + 6, headY - 9,
    headX + 9, headY + 6,
    headX - 4, headY + 15,
    R_LINEN[4]
  );
  // Cheek facet plane for geometric origami crispness
  batch.tri(headX - 12, headY - 7, headX - 4, headY + 15, headX - 13, headY + 5, R_LINEN[3]);
  // Brass origami geometric markings on forehead & bridge
  batch.rect(headX - 4, headY - 7, 2, 7, R_BRASS[3]);
  batch.line(headX - 9, headY - 5, headX - 4, headY - 3, 1, R_BRASS[2]);
  batch.line(headX + 3, headY - 6, headX - 2, headY - 3, 1, R_BRASS[2]);
  // Visor eye slits (subtle occasional blink every ~4.5s)
  const blink = (t % 4.6) > 4.46;
  const eyeH = blink ? 1 : 2;
  batch.rect(headX - 9, headY + 1, 4, eyeH, R_WALL[0]);
  batch.rect(headX - 1, headY + 1, 5, eyeH, R_WALL[0]);
  // Subtle emerald glint in visor slit while looking at ThinkPad
  if (!blink && wType > 0.4) {
    batch.rect(headX - 8, headY + 1, 1, 1, R_EMERALD[4]);
    batch.rect(headX, headY + 1, 1, 1, R_EMERALD[4]);
  }
  // Mask strap disappearing into hair
  batch.line(headX + 6, headY, headX + 14, headY + 1, 1.5, R_BRASS[2]);

  // --- ARTICULATED ARMS, PEN & COFFEE MUG ---
  // Default desk positions
  const keyLeftX = CAM_OX + 216;
  const keyLeftY = CAM_OY + 178;
  const keyRightX = CAM_OX + 236;
  const keyRightY = CAM_OY + 179;

  const paperX = CAM_OX + 114;
  const paperY = CAM_OY + 177;

  const mugDeskX = CAM_OX + 166;
  const mugDeskY = CAM_OY + 169;

  // Typing rhythmic jitter (lively crisp keystroke steps)
  const typeBeatL = wType > 0.2 ? Math.round(Math.sin(t * 16) * 2.2) : 0;
  const typeBeatR = wType > 0.2 ? Math.round(Math.cos(t * 16 + 1.1) * 2.2) : 0;

  // Writing scribble oscillation on notebook
  const writeOscX = Math.round(Math.sin(t * 10.5) * 7.5);
  const writeOscY = Math.round(Math.cos(t * 21.0) * 2.4);

  // Left hand: types on keyboard, or holds notebook steady while writing
  const lhX = Math.round(lerp(keyLeftX, paperX - 18, wWrite));
  const lhY = Math.round(lerp(keyLeftY + typeBeatL, paperY + 2, wWrite));

  // Right hand: types -> writes with brass pen -> lifts coffee mug -> returns
  let rhX = keyRightX;
  let rhY = keyRightY + typeBeatR;
  if (wWrite > 0.01) {
    rhX = lerp(rhX, paperX + writeOscX, wWrite);
    rhY = lerp(rhY, paperY + writeOscY, wWrite);
  }
  if (wCoffee > 0.01) {
    const reachX = lerp(keyRightX, mugDeskX, smoothstep(6.1, 6.65, m));
    const reachY = lerp(keyRightY, mugDeskY, smoothstep(6.1, 6.65, m));
    const sipX = headX - 9;
    const sipY = headY + 13;
    rhX = lerp(reachX, sipX, wSip);
    rhY = lerp(reachY, sipY, wSip);
  }
  rhX = Math.round(rhX);
  rhY = Math.round(rhY);

  // Draw Left Arm (slightly behind torso)
  const lShoulderX = cx - 15;
  const lShoulderY = shoulderY + 6;
  const lElbowX = Math.round(lerp(lShoulderX - 10, lhX + 12, 0.45));
  const lElbowY = Math.round(lerp(lShoulderY + 18, lhY - 4, 0.5));
  batch.style(ST_ARM_BACK);
  batch.capsule(lShoulderX, lShoulderY, lElbowX, lElbowY, 4.5, 4.0, R_EMERALD[1]);
  batch.capsule(lElbowX, lElbowY, lhX, lhY, 3.8, 3.0, R_EMERALD[2]);
  batch.circle(lhX, lhY, 3, R_LINEN[2]);

  // Draw Right Arm (foreground articulated arm)
  const rShoulderX = cx + 14;
  const rShoulderY = shoulderY + 8;
  const rElbowX = Math.round(lerp(rShoulderX + 6, rhX + 18, 0.45));
  const rElbowY = Math.round(lerp(rShoulderY + 24, rhY + 8, 0.45));
  batch.style(ST_ARM_FRONT);
  batch.capsule(rShoulderX, rShoulderY, rElbowX, rElbowY, 4.8, 4.2, R_EMERALD[1]);
  batch.capsule(rElbowX, rElbowY, rhX, rhY, 4.0, 3.2, R_EMERALD[2]);
  // Brass cuff band
  batch.circle(rhX, rhY, 3.2, R_LINEN[3]);

  // Brass stylus/pen in right hand during scribbling beat
  if (wWrite > 0.25) {
    batch.style(ST_PROP);
    batch.line(rhX - 7, rhY + 5, rhX + 4, rhY - 6, 1.8, R_BRASS[3]);
    batch.rect(rhX - 8, rhY + 5, 2, 2, R_EMERALD[4]);
  }

  // Ceramic & Brass Coffee Mug (sits on desk normally, lifted to mask during sip beat!)
  const mugLift = wCoffee > 0.01 ? wSip : 0;
  const mugX = Math.round(lerp(mugDeskX, rhX - 5, mugLift));
  const mugY = Math.round(lerp(mugDeskY, rhY - 2, mugLift));
  batch.style(ST_PROP);
  batch.rect(mugX - 5, mugY - 6, 10, 11, R_LINEN[3]);
  batch.rect(mugX - 5, mugY - 6, 10, 2, R_BRASS[3]); // brass rim
  batch.rect(mugX + 5, mugY - 4, 3, 6, R_LINEN[2]);  // mug handle
  batch.rect(mugX - 4, mugY - 5, 8, 2, R_WOOD[1]);   // dark coffee inside

  return { mugX, mugY };
}

/**
 * Draw warm lamp light beam, rising pixel coffee steam, and drifting dust motes via r.fx.
 */
function drawStudioAtmosphere(fx, t, mugX, mugY, dustSeeds) {
  // 1. Subtle warm lamp cone beam on desk
  const lampX = CAM_OX + 148;
  const lampY = CAM_OY + 112;
  fx.style({ blend: 'add', lit: false, absorb: 0.2, air: true });
  fx.tri(lampX - 11, lampY, lampX + 10, lampY, lampX + 54, lampY + 76, 0xf2bf6d, 0.09);
  fx.tri(lampX - 11, lampY, lampX + 54, lampY + 76, lampX - 66, lampY + 76, 0xf2bf6d, 0.09);

  // 2. Subtle warm lamp halo shimmer (window moonlight comes cleanly from the deferred soft point light
  //    so the night window panes, stars, and crescent moon stay razor-sharp behind the researcher!)

  // 3. Curling warm pixel coffee steam above mug
  fx.style({ blend: 'alpha', lit: false, absorb: 0.3, air: true });
  for (let i = 0; i < 4; i++) {
    const p = ((t * 0.42 + i * 0.25) % 1);
    const sy = Math.round(mugY - 8 - p * 22);
    const sx = Math.round(mugX + Math.sin(p * 6.28 + i * 1.7) * 3.5);
    const alpha = Math.sin(p * Math.PI) * 0.48;
    const sz = p > 0.65 ? 2 : 1;
    fx.point(sx, sy, sz, 0xf0e7d5, alpha);
  }

  // 4. Drifting warm dust motes catching the desk lamp cone
  fx.style({ blend: 'add', lit: false, air: true });
  for (let i = 0; i < dustSeeds.length; i++) {
    const d = dustSeeds[i];
    const phase = ((t * d.speed + d.phase) % 1);
    const x = Math.round(d.x + Math.sin(phase * Math.PI * 2) * d.driftX);
    const y = Math.round(d.y - phase * 18);
    const a = Math.sin(phase * Math.PI) * d.alpha;
    fx.point(x, y, 1, d.warm ? 0xf6d58f : 0x8de0b8, a);
  }
}

/**
 * Mount the live WebGL2 Pixelcore Studio Diorama onto the supplied canvas.
 * @param {HTMLCanvasElement} canvas
 * @param {{ onActivityChange?: (activity: 'typing' | 'writing' | 'coffee' | 'harness') => void, reducedMotion?: boolean }} [opts]
 */
export async function mountStudioScene(canvas, opts = {}) {
  setFrame(STUDIO_VIEW_W, STUDIO_VIEW_H);
  ensureStudioPalette();

  const stack = layerStack({
    planes: [
      { name: 'bg1', z: 0.66, parallax: 0.72, haze: 0.14, color: 0x0a1e15, detail: 0.85 },
      { name: 'bg2', z: 0.80, parallax: 0.45, haze: 0.24, color: 0x091c18, detail: 0.7 },
      { name: 'bg3', z: 0.93, parallax: 0.15, haze: 0, color: 0x061318, detail: 0.5 },
    ],
    play: 'SURFACE',
    near: [{ name: 'near', z: 0.14, parallax: 1.15 }],
  });

  const env = stack.apply({
    ...keyLight({ azimuth: -35, elevation: 42, color: hexToLinear(0x528898), intensity: 0.44 }),
    ambient: {
      play: hexToLinear(0x284738),
      bg1: hexToLinear(0x244234),
      bg2: hexToLinear(0x1f3b33),
      bg3: hexToLinear(0x183036),
    },
    sky: {
      top: hexToLinear(0x061018),
      bottom: hexToLinear(0x183842),
      gain: 1.05,
    },
    palette: 'mh-studio',
    loop: LOOP_T,
    bloom: { enabled: true, threshold: 0.76, intensity: 0.38, halo: 0 },
    lights: { dither: 0.02 },
  });

  const dustRng = makeRng(SEED + 99);
  const dustSeeds = Array.from({ length: 16 }, () => ({
    x: CAM_OX + 75 + Math.floor(dustRng() * 290),
    y: CAM_OY + 95 + Math.floor(dustRng() * 90),
    driftX: 4 + dustRng() * 8,
    speed: 0.06 + dustRng() * 0.08,
    phase: dustRng(),
    alpha: 0.22 + dustRng() * 0.28,
    warm: dustRng() > 0.3,
  }));

  // Live reactive bridge state updated from React without re-baking!
  let hoveredId = null;
  let activeId = null;
  let targetPointerX = 0;
  let targetPointerY = 0;
  let smoothPointerX = 0;
  let smoothPointerY = 0;
  let hoverGain = 0;
  let lastHoverId = null;
  let lastActivity = 'typing';
  let elapsed = 0;
  let motionEnabled = !opts.reducedMotion;
  let lastWallMs = typeof performance !== 'undefined' ? performance.now() : 0;
  let seekPinned = false;

  const studioScene = (app) => {
    const cam = { x: CAM_OX, y: CAM_OY };
    return {
      camera: cam,
      enter() {
        const baked = buildStudioBaked(stack);
        app.renderer.setEnvironment(env);
        app.renderer.preloadPalette('mh-studio');
        app.setLayers(baked);
      },
      update(dt) {
        const nowMs = typeof performance !== 'undefined' ? performance.now() : 0;
        if (motionEnabled && !seekPinned) {
          // Real wall-clock delta so idle choreography always runs at true 1:1 speed even on battery/low-FPS GPUs
          const wallDt = lastWallMs > 0 ? clamp((nowMs - lastWallMs) / 1000, 0, 0.12) : dt;
          elapsed = (elapsed + (wallDt > 0 ? wallDt : dt)) % LOOP_T;
        }
        lastWallMs = nowMs;
        const act = activityAt(elapsed);
        if (act !== lastActivity) {
          lastActivity = act;
          if (opts.onActivityChange) opts.onActivityChange(act);
        }

        // Smooth mouse + hover camera micro-parallax (clamped inside WORLD bounds)
        const nudge = hoveredId && HOVER_CAM_NUDGE[hoveredId] ? HOVER_CAM_NUDGE[hoveredId] : [0, 0];
        const goalX = !motionEnabled ? 0 : targetPointerX * 7 + nudge[0];
        const goalY = !motionEnabled ? 0 : targetPointerY * 4 + nudge[1];
        smoothPointerX = lerp(smoothPointerX, goalX, 0.09);
        smoothPointerY = lerp(smoothPointerY, goalY, 0.09);

        cam.x = clamp(Math.round(CAM_OX + smoothPointerX), 2, WORLD_W - STUDIO_VIEW_W - 2);
        cam.y = clamp(Math.round(CAM_OY + smoothPointerY), 2, WORLD_H - STUDIO_VIEW_H - 2);

        // Smooth dynamic hover spotlight ramp
        if (hoveredId) {
          lastHoverId = hoveredId;
          hoverGain = Math.min(1, hoverGain + dt * 6.5);
        } else {
          hoverGain = Math.max(0, hoverGain - dt * 5.0);
        }
      },
      time(t) {
        seekPinned = true;
        elapsed = ((t % LOOP_T) + LOOP_T) % LOOP_T;
        const act = activityAt(elapsed);
        if (act !== lastActivity) {
          lastActivity = act;
          if (opts.onActivityChange) opts.onActivityChange(act);
        }
      },
      render(r) {
        const hoverThinkpad = hoveredId === 'thinkpad' ? hoverGain : 0;
        const hoverHarness = hoveredId === 'harness' ? hoverGain : 0;

        drawThinkPadScreen(r.batch, elapsed, hoverThinkpad);
        drawRoboticHarnessArm(r.batch, elapsed, hoverHarness);
        const { mugX, mugY } = drawMaskedResearcher(r.batch, elapsed, hoveredId);
        drawStudioAtmosphere(r.fx, elapsed, mugX, mugY, dustSeeds);

        // --- REAL-TIME DEFERRED 2D LIGHTS ---
        // 1. Warm brass desk lamp pool (gentle subtle filament breath)
        const lampFlicker = 1 + Math.sin(elapsed * 3.2) * 0.025;
        r.addLight({
          name: 'desk-lamp',
          kind: 'point',
          x: CAM_OX + 148,
          y: CAM_OY + 114,
          radius: 235,
          intensity: 1.55 * lampFlicker,
          color: hexToLinear(0xf4be6c),
        });

        // 2. ThinkPad emerald terminal glow illuminating mask & hands
        const screenPulse = 0.88 + Math.sin(elapsed * 9.5) * 0.06;
        r.addLight({
          name: 'thinkpad-screen',
          kind: 'point',
          x: CAM_OX + 226,
          y: CAM_OY + 150,
          radius: 132,
          intensity: 0.82 * screenPulse,
          color: hexToLinear(0x20d67c),
        });

        // 3. Soft twilight window moonlight fill (soft: true prevents bands on wall!)
        r.addLight({
          name: 'window-twilight',
          kind: 'point',
          x: CAM_OX + 302,
          y: CAM_OY + 84,
          radius: 265,
          intensity: 0.68,
          soft: true,
          color: hexToLinear(0x639eb0),
        });

        // 4. Warm gallery sconce illuminating the archival bookshelf
        r.addLight({
          name: 'shelf-accent',
          kind: 'point',
          x: CAM_OX + 82,
          y: CAM_OY + 72,
          radius: 165,
          intensity: 0.92,
          soft: true,
          color: hexToLinear(0xe2b468),
        });

        // 5. Subtle studio bench accent illuminating the robotic harness arm & oscilloscope
        r.addLight({
          name: 'harness-accent',
          kind: 'point',
          x: CAM_OX + 394,
          y: CAM_OY + 126,
          radius: 145,
          intensity: 0.56,
          soft: true,
          color: hexToLinear(0xd8b472),
        });

        // 5. Dynamic hover spotlight on whichever desk object the user points at!
        if (hoverGain > 0.01 && lastHoverId && HOVER_LIGHTS[lastHoverId]) {
          const hl = HOVER_LIGHTS[lastHoverId];
          r.addLight({
            name: 'hover-spot',
            kind: 'point',
            x: hl.x,
            y: hl.y,
            radius: hl.radius,
            intensity: hl.maxI * hoverGain,
            color: hl.color,
          });
        }
      },
      inspect: () => ({
        hoveredId,
        activeId,
        activity: lastActivity,
        elapsed: Number(elapsed.toFixed(2)),
      }),
    };
  };

  const app = await createApp({
    canvas,
    width: STUDIO_VIEW_W,
    height: STUDIO_VIEW_H,
    seed: SEED,
    // quality: 'low' uses fast analytical point lights + emissive glow pool (30-60 FPS even on Intel HD 3000!)
    rendererOptions: { depth: stack.depth, quality: 'low', nopasses: 'shafts' },
    scenes: { studio: studioScene },
    initial: 'studio',
    input: { preset: 'menu' },
  });

  app.start();

  return {
    setHovered(id) {
      hoveredId = id;
    },
    setActive(id) {
      activeId = id;
    },
    setPointer(nx, ny) {
      targetPointerX = clamp(nx, -1, 1);
      targetPointerY = clamp(ny, -1, 1);
    },
    setPaused(paused) {
      if (paused) {
        app.loop.pause(true);
      } else {
        seekPinned = false;
        lastWallMs = typeof performance !== 'undefined' ? performance.now() : 0;
        app.loop.pause(false);
      }
    },
    setMotionEnabled(enabled) {
      motionEnabled = !!enabled;
    },
    getActivity() {
      return lastActivity;
    },
    async seek(seconds) {
      await app.seek(seconds);
    },
    destroy() {
      try {
        app.stop();
        if (app.renderer && typeof app.renderer.dispose === 'function') {
          app.renderer.dispose();
        }
      } catch {
        // ignore teardown errors on lost WebGL context
      }
    },
  };
}

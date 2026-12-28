// @ts-check
// PlayStation-style Open R&D Atelier Diorama crafted in true xikhar/pixelcore style at 24 FPS:
// - Banded golden-dusk sky & spire skyline (skyGradient + starField)
// - Weathered stone-brick atelier walls (buildWall courses:'block'), grand arched conservatory window,
//   overhead steel lattice gantry (buildTruss), hanging chains & warm glowing lanterns (inkChain, inkRope)
// - Slowly turning brass clockwork astrolabe behind the window arch
// - Heavy plank workbench (buildDeck), warm brass desk lamp, Warm Linen manuscripts, ThinkPad E430,
//   articulated robotic harness arm, and foreground conservatory leaf framing (inkLeaves)
// - 24 FPS quantized 10s multi-beat masked researcher idle cycle (typing -> writing -> coffee -> harness)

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
import { buildDeck, buildTruss, buildWall } from './engine/paint/build.js';
import { inkChain, inkLeaves, inkRope } from './engine/paint/ink.js';
import { skyGradient, starField } from './engine/paint/air.js';
import { bakeOcclusion } from './engine/paint/rimbake.js';

export const STUDIO_VIEW_W = 480;
export const STUDIO_VIEW_H = 270;

const WORLD_W = 520;
const WORLD_H = 294;
const CAM_OX = 20;
const CAM_OY = 12;
const TARGET_FPS = 24;
const LOOP_T = 10.0;
const SEED = 202624;

/** World-aligned hotspots in normalized 0..1 viewport coords */
export const STUDIO_HOTSPOTS = Object.freeze([
  {
    id: 'papers',
    key: '1',
    box: { x: 0.135, y: 0.60, w: 0.185, h: 0.19 },
    anchor: { x: 0.225, y: 0.68 },
    calloutSide: 'top',
  },
  {
    id: 'thinkpad',
    key: '2',
    box: { x: 0.375, y: 0.455, w: 0.19, h: 0.24 },
    anchor: { x: 0.47, y: 0.56 },
    calloutSide: 'top',
  },
  {
    id: 'harness',
    key: '3',
    box: { x: 0.72, y: 0.38, w: 0.21, h: 0.36 },
    anchor: { x: 0.815, y: 0.55 },
    calloutSide: 'left',
  },
  {
    id: 'archive',
    key: '4',
    box: { x: 0.045, y: 0.16, w: 0.225, h: 0.40 },
    anchor: { x: 0.155, y: 0.35 },
    calloutSide: 'right',
  },
]);

/** World light target centers for dynamic hover spotlights */
const HOVER_LIGHTS = {
  papers: { x: CAM_OX + 108, y: CAM_OY + 178, radius: 118, color: hexToLinear(0xf7cc78), maxI: 0.95 },
  thinkpad: { x: CAM_OX + 226, y: CAM_OY + 150, radius: 122, color: hexToLinear(0x36e690), maxI: 0.95 },
  harness: { x: CAM_OX + 394, y: CAM_OY + 148, radius: 125, color: hexToLinear(0xf0bc66), maxI: 0.95 },
  archive: { x: CAM_OX + 78, y: CAM_OY + 96, radius: 145, color: hexToLinear(0xf2c272), maxI: 0.95 },
};

const HOVER_CAM_NUDGE = {
  papers: [-9, 4],
  thinkpad: [-1, 1],
  harness: [11, 2],
  archive: [-11, -5],
};

// Pixelcore Atelier Dusk Palette (clocktower-interior-dusk x glasshouse-afternoon x Maruwahal brand)
const R_DUSK = rampFrom([0x101c28, 0x1e3342, 0x35505a, 0x5c736b, 0x9b926e, 0xd4a568, 0xf2d194], 7);
const R_STONE = rampFrom([0x181c1a, 0x2a312d, 0x414a44, 0x5d675e, 0x80897d], 5);
const R_WOOD = rampFrom([0x1c130e, 0x332217, 0x523724, 0x795236, 0xa5744e], 5);
const R_LINEN = rampFrom([0x645b4d, 0x968c7a, 0xc5bba6, 0xe4dbc7, 0xf6f0e1], 5);
const R_BRASS = rampFrom([0x402c12, 0x765221, 0xb5843b, 0xe3b561, 0xfae19b], 5);
const R_EMERALD = rampFrom([0x072417, 0x0d4c2f, 0x147d4a, 0x24b86e, 0x74eda9], 5);
const R_IRON = rampFrom([0x131a1e, 0x253139, 0x3f505c, 0x667b89, 0x9ab0be], 5);
const R_TERRA = rampFrom([0x361a14, 0x623023, 0x964b36, 0xc67154], 4);
const INKS_FG = [0x09130f, 0x13261d, 0x213f30];
const INKS_CABLE = [0x11171a, 0x28343b, 0x4b5c66];

let paletteRegistered = false;
function ensureAtelierPalette() {
  if (paletteRegistered) return;
  const baseRamps = [R_DUSK, R_STONE, R_WOOD, R_LINEN, R_BRASS, R_EMERALD, R_IRON, R_TERRA];
  const lit = mixRamps(baseRamps, [0xf4be6a, 0x24dc80, 0x6b929e], { steps: 3 });
  const pal = buildPalette({
    ramps: [...baseRamps, ...lit],
    colors: [0x060d09, 0x09130f, 0x13261d, 0x213f30, 0xfaf4e6, 0xffe094, 0x3bf097, 0xd93838],
  });
  registerPalette('mh-atelier', pal);
  paletteRegistered = true;
}

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

// Precompiled batch styles
const ST_GEAR_BACK = makeStyle({ z: Z.BG1 + 0.04, occ: 0, shade: 'bevel', mat: { gloss: 0.65 } });
const ST_BODY = makeStyle({ z: Z.ACTOR, occ: OCC_CAST, shade: 'round' });
const ST_CLOAK = makeStyle({ z: Z.ACTOR - 0.01, occ: OCC_CAST, shade: 'bevel' });
const ST_MASK = makeStyle({ z: Z.ACTOR - 0.025, occ: OCC_CAST, shade: 'bevel', mat: { gloss: 0.35 } });
const ST_HAIR = makeStyle({ z: Z.ACTOR - 0.03, occ: OCC_CAST, shade: 'round' });
const ST_ARM_BACK = makeStyle({ z: Z.ACTOR + 0.015, occ: 0, shade: 'round' });
const ST_ARM_FRONT = makeStyle({ z: Z.ACTOR - 0.04, occ: 0, shade: 'round' });
const ST_PROP = makeStyle({ z: Z.ACTOR - 0.045, occ: 0, shade: 'bevel', mat: { gloss: 0.5 } });
const ST_SCREEN_GLOW = makeStyle({ z: Z.SURFACE - 0.04, occ: 0, emis: 124, emisGI: 95 });
const ST_SCREEN_DIM = makeStyle({ z: Z.SURFACE - 0.04, occ: 0, emis: 78, emisGI: 50 });
const ST_ROBOT_BASE = makeStyle({ z: Z.PROP - 0.01, occ: OCC_CAST, shade: 'bevel', mat: { gloss: 0.45 } });
const ST_ROBOT_JOINT = makeStyle({ z: Z.PROP - 0.02, occ: 0, shade: 'round', mat: { gloss: 0.7 } });
const ST_LED_EMERALD = makeStyle({ z: Z.PROP - 0.03, occ: 0, emis: 128, emisGI: 85 });
const ST_LED_BRASS = makeStyle({ z: Z.PROP - 0.03, occ: 0, emis: 118, emisGI: 70 });

/**
 * Determine current idle beat at time t in [0, LOOP_T).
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
 * Bake the lush multi-plane Pixelcore Atelier architecture.
 */
function buildAtelierBaked(stack) {
  return bakeScene({
    seed: SEED,
    view: [STUDIO_VIEW_W, STUDIO_VIEW_H],
    size: [WORLD_W, WORLD_H],
    layers: stack.layers,
    stages: [
      {
        name: 'dusk-conservatory-sky',
        paint(ctx) {
          const pb = ctx.layers.bg3;
          const rng = ctx.rng;
          // Rich banded dusk-to-amber sky gradient (glasshouse-afternoon x clocktower-interior-dusk)
          pb.brush({ z: 0.98, occ: 0, emis: 0, nx: 0, ny: 0 });
          skyGradient(pb, 0, 0, pb.w, pb.h, R_DUSK, {
            seam: 6,
            warp: 7,
            curve: 1.15,
            seed: SEED + 3,
            glow: { x: pb.w * 0.56, y: pb.h * 0.58, r: 150, ry: 95, steps: 2, toward: 'bright' },
          });

          // Subtle twilight stars in upper cool sky
          starField(pb, 0, 0, pb.w, Math.floor(pb.h * 0.42), [R_DUSK[4], R_LINEN[4]], {
            count: 26,
            seed: SEED + 5,
          });

          // Crescent moon glowing softly in upper right of arched window
          const [mx, my] = ctx.toLayer('bg3', CAM_OX + 322, CAM_OY + 54);
          pb.brush({ z: 0.98, occ: 0, emis: 92 });
          pb.disc(Math.round(mx), Math.round(my), 9, R_LINEN[4]);
          pb.brush({ z: 0.98, occ: 0, emis: 0 });
          pb.disc(Math.round(mx + 4), Math.round(my - 2), 8, R_DUSK[1]);

          // Layered distant dusk spires & atelier rooftops outside conservatory window
          const [, horizY] = ctx.toLayer('bg3', 0, CAM_OY + 124);
          const hy = Math.round(horizY);
          // Far misty silhouette band
          pb.brush({ z: 0.975, occ: 0, emis: 0 });
          for (let x = 0; x < pb.w; x += 18) {
            const h = 14 + Math.floor(rng() * 28);
            pb.rect(x, hy - h, 18, h + 70, R_DUSK[2]);
            if (rng() > 0.65) {
              // Slender clocktower spire
              pb.tri(x + 4, hy - h, x + 13, hy - h, x + 9, hy - h - 18, R_DUSK[2]);
            }
          }
          // Closer dark ridge & tiny warm lit city windows
          for (let x = 0; x < pb.w; x += 22) {
            const h = 8 + Math.floor(rng() * 18);
            pb.brush({ z: 0.972, occ: 0, emis: 0 });
            pb.rect(x, hy + 6 - h, 24, h + 65, R_DUSK[0]);
            if (rng() > 0.4) {
              pb.brush({ z: 0.971, occ: 0, emis: 95 });
              pb.rect(x + 6, hy + 10 - h, 2, 3, R_BRASS[4]);
              if (rng() > 0.5) pb.rect(x + 12, hy + 12 - h, 2, 3, R_BRASS[3]);
            }
          }
        },
      },
      {
        name: 'brick-atelier-wall-and-arch-window',
        paint(ctx) {
          const pb = ctx.layers.bg2;
          const [wx0, wy0] = ctx.toLayer('bg2', CAM_OX + 158, CAM_OY + 32);
          const winX = Math.round(wx0);
          const winY = Math.round(wy0);
          const winW = 204;
          const winH = 128;
          const archR = winW / 2;
          const archCy = winY + 52;
          const archCx = winX + archR;

          // Build full textured weathered brick masonry wall (`buildWall` courses:'block') around the arched window!
          pb.brush({ z: 0.80, occ: 0, emis: 0 });
          buildWall(pb, 0, 0, winX, pb.h, { ramp: R_STONE, body: 2, courses: 'block', pitch: 7, seed: 101, vary: 0.42 });
          buildWall(pb, winX + winW, 0, pb.w - (winX + winW), pb.h, { ramp: R_STONE, body: 2, courses: 'block', pitch: 7, seed: 102, vary: 0.42 });
          buildWall(pb, winX, 0, winW, winY, { ramp: R_STONE, body: 2, courses: 'block', pitch: 7, seed: 103, vary: 0.42 });
          buildWall(pb, winX, winY + winH, winW, pb.h - (winY + winH), { ramp: R_STONE, body: 2, courses: 'block', pitch: 7, seed: 104, vary: 0.42 });

          // Curved stone spandrels framing the upper corners of the grand arched conservatory window
          for (let y = winY; y < archCy; y++) {
            for (let x = winX; x < winX + winW; x++) {
              const dx = (x - archCx) / archR;
              const dy = (y - archCy) / 52;
              if (dx * dx + dy * dy > 1.0) {
                const row = Math.floor(y / 7);
                const brickTone = ((row + Math.floor(x / 14)) % 3 === 0) ? R_STONE[1] : R_STONE[2];
                pb.brush({ z: 0.79, occ: 0, emis: 0, nx: 0, ny: 0 });
                pb.put(x, y, brickTone);
              }
            }
          }

          // Riveted iron arch rim & conservatory mullions (glasshouse-afternoon DNA!)
          pb.brush({ z: 0.77, occ: 0, emis: 0 });
          for (let a = Math.PI; a <= Math.PI * 2; a += 0.012) {
            const ax = Math.round(archCx + Math.cos(a) * (archR - 1));
            const ay = Math.round(archCy + Math.sin(a) * 51);
            pb.rect(ax - 1, ay - 1, 3, 3, R_IRON[1]);
            const ix = Math.round(archCx + Math.cos(a) * (archR - 14));
            const iy = Math.round(archCy + Math.sin(a) * 40);
            pb.put(ix, iy, R_IRON[2]);
          }
          // Vertical & horizontal iron window mullions
          for (const fx of [0.22, 0.5, 0.78]) {
            const mx = Math.round(winX + winW * fx);
            paintSurface(pb, shapeRect(mx - 1, winY + 4, 3, winH - 4), formFlat(), { ramp: R_IRON, body: 1, occ: 0 }, { z: 0.775 });
          }
          paintSurface(pb, shapeRect(winX, archCy, winW, 3), formFlat(), { ramp: R_IRON, body: 2, occ: 0 }, { z: 0.775 });
          paintSurface(pb, shapeRect(winX, winY + 94, winW, 2), formFlat(), { ramp: R_IRON, body: 1, occ: 0 }, { z: 0.775 });

          // Heavy timber window sill ledge
          const sill = shapeRect(winX - 8, winY + winH - 2, winW + 16, 7);
          paintSurface(pb, sill, formBevel(sill, { width: 2 }), { ramp: R_WOOD, body: 3, occ: 0 }, { z: 0.76 });

          // Overhead steel lattice gantry truss spanning studio ceiling (clocktower-interior-dusk DNA!)
          pb.brush({ z: 0.75, occ: 0, emis: 0 });
          buildTruss(pb, 0, 18, pb.w, 18, 12, { ramp: R_IRON, body: 2, bay: 16, pattern: 'x', chord: 2, web: 1 });

          // Two hanging iron chains & warm amber workshop lanterns suspended from the ceiling truss
          const lanterns = [
            { x: Math.round(winX - 24), y: 66 },
            { x: Math.round(winX + winW + 28), y: 62 },
          ];
          for (const lt of lanterns) {
            pb.brush({ z: 0.755, occ: 0, emis: 0 });
            inkChain(pb, lt.x, 24, lt.x, lt.y - 8, { inks: INKS_CABLE, link: 5, width: 3 });
            // Brass lantern cap & cage
            paintSurface(pb, shapePoly([lt.x - 7, lt.y - 6, lt.x + 7, lt.y - 6, lt.x + 4, lt.y - 10, lt.x - 4, lt.y - 10]), formRound({ of: 'cone', box: [lt.x - 7, lt.y - 10, 14, 4] }), { ramp: R_BRASS, body: 3, occ: 0 }, { z: 0.745 });
            pb.brush({ z: 0.742, occ: 0, emis: 122 });
            pb.rect(lt.x - 3, lt.y - 6, 6, 7, R_BRASS[4]);
            pb.brush({ z: 0.74, occ: 0, emis: 0 });
            pb.rect(lt.x - 5, lt.y + 1, 10, 2, R_BRASS[2]);
          }

          // Draped braided cables along upper right wall
          pb.brush({ z: 0.76, occ: 0, emis: 0 });
          inkRope(pb, winX + winW + 4, 26, pb.w - 10, 48, 2, { inks: INKS_CABLE, sag: 12, seed: 301 });
          inkRope(pb, winX + winW + 12, 30, pb.w - 4, 68, 2, { inks: INKS_CABLE, sag: 16, seed: 302 });

          // Framed geometric technical blueprint on right brick wall
          const [bx, by] = ctx.toLayer('bg2', CAM_OX + 394, CAM_OY + 72);
          const bpx = Math.round(bx);
          const bpy = Math.round(by);
          paintSurface(pb, shapeRect(bpx, bpy, 52, 40), formBevel(shapeRect(bpx, bpy, 52, 40), { width: 2 }), { ramp: R_BRASS, body: 2, occ: 0 }, { z: 0.76 });
          paintSurface(pb, shapeRect(bpx + 3, bpy + 3, 46, 34), formFlat(), { ramp: R_LINEN, body: 3, occ: 0 }, { z: 0.755 });
          pb.brush({ z: 0.75, occ: 0, emis: 0 });
          pb.rect(bpx + 7, bpy + 7, 38, 1, R_EMERALD[1]);
          pb.rect(bpx + 9, bpy + 12, 16, 16, R_EMERALD[1]);
          pb.rect(bpx + 11, bpy + 14, 12, 12, R_LINEN[4]);
          pb.rect(bpx + 29, bpy + 13, 14, 2, R_BRASS[2]);
          pb.rect(bpx + 29, bpy + 18, 11, 2, R_STONE[2]);
          pb.rect(bpx + 29, bpy + 23, 15, 2, R_STONE[2]);
          pb.rect(bpx + 29, bpy + 28, 9, 2, R_EMERALD[2]);

          bakeOcclusion(pb, { radius: 4, strength: 0.55 });
        },
      },
      {
        name: 'archival-bookcase-and-plants',
        paint(ctx) {
          const pb = ctx.layers.bg1;
          const rng = ctx.rng;
          // [04] Tall Archival Bookcase on left brick wall
          const [sx0, sy0] = ctx.toLayer('bg1', CAM_OX + 20, CAM_OY + 38);
          const sx = Math.round(sx0);
          const sy = Math.round(sy0);
          const sw = 112;
          const sh = 122;

          // Cabinet deep wood backing
          paintSurface(pb, shapeRect(sx + 4, sy + 4, sw - 8, sh - 8), formFlat(), { ramp: R_WOOD, body: 0, occ: 0 }, { z: 0.675 });
          // Heavy timber sides & carved top cornice
          const woodTrim = { ramp: R_WOOD, body: 2, pattern: patternOf('grain', { cell: [22, 6], seed: 31 }), occ: 0 };
          paintSurface(pb, shapeRect(sx, sy, 6, sh), formBevel(shapeRect(sx, sy, 6, sh), { width: 2 }), woodTrim, { z: 0.645 });
          paintSurface(pb, shapeRect(sx + sw - 6, sy, 6, sh), formBevel(shapeRect(sx + sw - 6, sy, 6, sh), { width: 2 }), woodTrim, { z: 0.645 });
          paintSurface(pb, shapeRect(sx - 4, sy - 3, sw + 8, 7), formBevel(shapeRect(sx - 4, sy - 3, sw + 8, 7), { width: 2 }), { ramp: R_WOOD, body: 3, occ: 0 }, { z: 0.635 });

          // Potted terracotta fern sitting on top of archival bookcase (glasshouse-afternoon charm!)
          paintSurface(pb, shapePoly([sx + 24, sy - 3, sx + 38, sy - 3, sx + 40, sy - 13, sx + 22, sy - 13]), formRound({ of: 'cylinder', box: [sx + 22, sy - 13, 18, 10] }), { ramp: R_TERRA, body: 2, occ: 0 }, { z: 0.64 });
          pb.brush({ z: 0.635, occ: 0, emis: 0 });
          inkLeaves(pb, { x: sx + 31, y: sy - 20, rx: 16, ry: 10, leaf: [9, 3], count: 16, root: [sx + 31, sy - 12], inks: [R_EMERALD[0], R_EMERALD[1], R_EMERALD[2]], seed: 404 });

          // 3 Archival shelves filled with colorful bound volumes, archival boxes & brass label plates
          const shelfYs = [sy + 38, sy + 76, sy + 114];
          const spineRamps = [R_EMERALD, R_LINEN, R_BRASS, R_TERRA, R_IRON, R_WOOD];
          for (let row = 0; row < shelfYs.length; row++) {
            const floorY = shelfYs[row];
            paintSurface(
              pb,
              shapeRect(sx + 4, floorY, sw - 8, 5),
              formBevel(shapeRect(sx + 4, floorY, sw - 8, 5), { width: 1 }),
              { ramp: R_WOOD, body: 2, occ: 0 },
              { z: 0.635 }
            );
            // Brass index plaque centered on shelf edge
            paintSurface(pb, shapeRect(sx + 44, floorY + 1, 24, 3), formFlat(), { ramp: R_BRASS, body: 3, light: { gloss: 0.7 }, occ: 0 }, { z: 0.63 });

            let bx = sx + 8;
            while (bx < sx + sw - 12) {
              const bw = 5 + Math.floor(rng() * 6);
              if (bx + bw > sx + sw - 8) break;
              const bh = 20 + Math.floor(rng() * 12);
              const ramp = spineRamps[Math.floor(rng() * spineRamps.length)];
              const body = Math.min(ramp.length - 2, 1 + Math.floor(rng() * 2));
              const bookShape = shapeRect(bx, floorY - bh, bw, bh);
              paintSurface(pb, bookShape, formBevel(bookShape, { width: 1 }), { ramp, body, occ: 0 }, { z: 0.655 });
              if (bh > 24 && bw >= 6) {
                pb.brush({ z: 0.65, occ: 0, emis: 0 });
                pb.rect(bx + 1, floorY - bh + 5, bw - 2, 2, R_BRASS[3]);
              }
              bx += bw + (rng() > 0.72 ? 2 : 1);
            }
          }

          bakeOcclusion(pb, { radius: 4, strength: 0.6 });
        },
      },
      {
        name: 'atelier-workbench-and-instruments',
        paint(ctx) {
          const pb = ctx.layers.surface;
          const deskTopY = CAM_OY + 162;
          const deskFrontY = CAM_OY + 196;

          // 1. Heavy timber workbench plank deck (buildDeck + pitched wood top)
          const topShape = shapePoly([
            CAM_OX - 16, deskTopY,
            CAM_OX + STUDIO_VIEW_W + 16, deskTopY,
            CAM_OX + STUDIO_VIEW_W + 24, deskFrontY,
            CAM_OX - 24, deskFrontY,
          ]);
          paintSurface(
            pb,
            topShape,
            formPlane({ origin: [CAM_OX + 240, deskTopY], pitch: 52, yaw: 0 }),
            {
              ramp: R_WOOD,
              body: 2,
              pattern: patternOf('boards', { cell: [62, 10], seed: 42 }),
              wear: 0.18,
              occ: OCC_COVER,
              light: { gloss: 0.22 },
            },
            { z: 0.44 }
          );

          // Timber fascia beam with carved joist ends (`buildDeck`)
          pb.brush({ z: 0.402, occ: 255, emis: 0 });
          buildDeck(pb, 0, deskFrontY, WORLD_W, 13, { ramp: R_WOOD, body: 2, top: 3, pitch: 28, fpitch: 4, joist: 36, seed: 43 });

          // Lower brick atelier base beneath workbench (`buildWall` courses:'block')
          pb.brush({ z: 0.432, occ: 255, emis: 0 });
          buildWall(pb, 0, deskFrontY + 13, WORLD_W, WORLD_H - (deskFrontY + 13), { ramp: R_STONE, body: 1, courses: 'block', pitch: 8, seed: 109, vary: 0.35 });

          // Wooden archival drawer cabinet tucked under right side of workbench
          const cab = shapeRect(CAM_OX + 340, deskFrontY + 13, 124, 58);
          paintSurface(pb, cab, formBevel(cab, { width: 2 }), { ramp: R_WOOD, body: 1, pattern: patternOf('panels', { cell: [60, 26], seed: 47 }), occ: 255 }, { z: 0.422 });
          paintSurface(pb, shapeRect(CAM_OX + 388, deskFrontY + 24, 28, 4), formBevel(shapeRect(CAM_OX + 388, deskFrontY + 24, 28, 4), { width: 1 }), { ramp: R_BRASS, body: 3, light: { gloss: 0.7 } }, { z: 0.41 });
          paintSurface(pb, shapeRect(CAM_OX + 388, deskFrontY + 50, 28, 4), formBevel(shapeRect(CAM_OX + 388, deskFrontY + 50, 28, 4), { width: 1 }), { ramp: R_BRASS, body: 3, light: { gloss: 0.7 } }, { z: 0.41 });

          // Dark woven emerald desk mat under manuscripts & ThinkPad
          const matShape = shapePoly([
            CAM_OX + 58, deskTopY + 5,
            CAM_OX + 320, deskTopY + 5,
            CAM_OX + 328, deskFrontY - 5,
            CAM_OX + 50, deskFrontY - 5,
          ]);
          paintSurface(
            pb,
            matShape,
            formPlane({ origin: [CAM_OX + 190, deskTopY + 5], pitch: 52 }),
            { ramp: R_EMERALD, body: 0, pattern: patternOf('weave', { cell: [6, 6], seed: 50 }), occ: 0 },
            { z: 0.432 }
          );

          // 2. Vintage Articulating Brass Atelier Lamp (warm focal point!)
          const lx = CAM_OX + 148;
          const ly = deskTopY + 5;
          paintSurface(pb, shapeEllipse(lx, ly, 12, 4), formRound({ of: 'dome', box: [lx - 12, ly - 4, 24, 8] }), { ramp: R_BRASS, body: 2, light: { gloss: 0.75 }, occ: OCC_CAST }, { z: 0.424 });
          pb.brush({ z: 0.42, occ: 0, emis: 0, nx: -0.4, ny: -0.3, mat: { gloss: 0.65 } });
          pb.line(lx, ly - 2, lx - 14, ly - 38, R_BRASS[2]);
          pb.line(lx + 1, ly - 2, lx - 13, ly - 38, R_BRASS[3]);
          pb.line(lx - 14, ly - 38, lx - 1, ly - 64, R_BRASS[2]);
          pb.line(lx - 13, ly - 38, lx, ly - 64, R_BRASS[3]);
          const shadeShape = shapePoly([lx - 13, ly - 69, lx + 9, ly - 69, lx + 17, ly - 54, lx - 19, ly - 54]);
          paintSurface(pb, shadeShape, formRound({ of: 'cone', box: [lx - 19, ly - 69, 36, 15] }), { ramp: R_BRASS, body: 3, light: { gloss: 0.8 }, occ: OCC_CAST }, { z: 0.41 });
          pb.brush({ z: 0.414, occ: 0, emis: 122 });
          pb.rect(lx - 11, ly - 54, 20, 3, R_BRASS[4]);

          // 3. [01] Layered Warm Linen Manuscripts, Open Technical Dossier & Brass Compass
          const px = CAM_OX + 70;
          const py = deskTopY + 8;
          const stack1 = shapePoly([px, py + 4, px + 70, py + 2, px + 76, py + 25, px - 5, py + 27]);
          paintSurface(pb, stack1, formPlane({ origin: [px + 34, py + 4], pitch: 52 }), { ramp: R_LINEN, body: 2, occ: 0 }, { z: 0.422 });
          const sheet = shapePoly([px + 6, py, px + 76, py + 3, px + 70, py + 22, px, py + 19]);
          paintSurface(pb, sheet, formPlane({ origin: [px + 36, py], pitch: 52 }), { ramp: R_LINEN, body: 3, occ: 0 }, { z: 0.416 });
          pb.brush({ z: 0.412, occ: 0, emis: 0 });
          pb.line(px + 40, py + 2, px + 36, py + 20, R_WOOD[2]);
          pb.line(px + 11, py + 6, px + 32, py + 6, R_EMERALD[1]);
          pb.line(px + 10, py + 10, px + 30, py + 10, R_STONE[2]);
          pb.line(px + 9, py + 14, px + 25, py + 14, R_STONE[2]);
          // Plotted bar graph doodle on right folio page
          pb.rect(px + 45, py + 12, 4, 5, R_EMERALD[2]);
          pb.rect(px + 51, py + 9, 4, 8, R_EMERALD[2]);
          pb.rect(px + 57, py + 11, 4, 6, R_BRASS[2]);
          // Brass paperweight + small glass inkwell
          paintSurface(pb, shapeEllipse(px + 12, py + 22, 6, 3), formRound({ of: 'dome', box: [px + 6, py + 19, 12, 6] }), { ramp: R_BRASS, body: 3, light: { gloss: 0.8 } }, { z: 0.408 });
          paintSurface(pb, shapeRect(px - 10, py + 8, 7, 8), formRound({ of: 'cylinder', box: [px - 10, py + 8, 7, 8] }), { ramp: R_IRON, body: 2, light: { gloss: 0.7 } }, { z: 0.41 });

          // 4. [02] ThinkPad E430 Chassis & Beveled Display
          const tx = CAM_OX + 188;
          const ty = CAM_OY + 128;
          const lidShape = shapeRect(tx, ty, 76, 46);
          paintSurface(pb, lidShape, formBevel(lidShape, { width: 2 }), { ramp: R_IRON, body: 1, light: { gloss: 0.28 }, occ: OCC_CAST }, { z: 0.412 });
          paintSurface(pb, shapeRect(tx + 4, ty + 4, 68, 38), formFlat(), { ramp: R_EMERALD, body: 0, occ: 0 }, { z: 0.408 });
          const deckShape = shapePoly([tx - 2, ty + 46, tx + 78, ty + 46, tx + 86, ty + 59, tx - 10, ty + 59]);
          paintSurface(pb, deckShape, formPlane({ origin: [tx + 38, ty + 46], pitch: 58 }), { ramp: R_IRON, body: 1, pattern: patternOf('tiles', { cell: [5, 3], seed: 60 }), light: { gloss: 0.22 }, occ: 0 }, { z: 0.414 });
          pb.brush({ z: 0.405, occ: 0, emis: 75 });
          pb.rect(tx + 37, ty + 51, 2, 2, 0xd93838);

          // 5. [03] Heavy Bolted Iron & Brass Robotic Harness Arm Pedestal + Oscilloscope + Braided Cable
          const rx = CAM_OX + 394;
          const ry = deskTopY + 12;
          const pedShape = shapePoly([rx - 22, ry + 8, rx + 22, ry + 8, rx + 16, ry - 8, rx - 16, ry - 8]);
          paintSurface(pb, pedShape, formRidged(formBevel(pedShape, { width: 2 }), { along: 'u', period: 6 }), { ramp: R_IRON, body: 2, light: { gloss: 0.48 }, occ: OCC_CAST }, { z: 0.408 });
          const collarShape = shapeRect(rx - 10, ry - 15, 20, 8);
          paintSurface(pb, collarShape, formRound({ of: 'cylinder', box: [rx - 10, ry - 15, 20, 8] }), { ramp: R_BRASS, body: 3, light: { gloss: 0.75 }, occ: OCC_CAST }, { z: 0.404 });
          const boxShape = shapeRect(rx + 26, ry - 7, 28, 17);
          paintSurface(pb, boxShape, formBevel(boxShape, { width: 2 }), { ramp: R_IRON, body: 1, light: { gloss: 0.32 }, occ: OCC_CAST }, { z: 0.41 });
          pb.brush({ z: 0.402, occ: 0, emis: 108 });
          pb.rect(rx + 30, ry - 2, 15, 6, R_EMERALD[3]);
          pb.rect(rx + 48, ry - 2, 3, 2, R_BRASS[4]);
          // Braided workshop power cable looping from harness base to ThinkPad
          pb.brush({ z: 0.415, occ: 0, emis: 0 });
          inkRope(pb, rx - 18, ry + 4, tx + 80, ty + 52, 2, { inks: INKS_CABLE, sag: 8, seed: 511 });

          bakeOcclusion(pb, { radius: 5, strength: 0.62 });
        },
      },
      {
        name: 'foreground-atelier-framing',
        paint(ctx) {
          const pb = ctx.layers.near;
          // Classic pixelcore glasshouse foreground pointed leaves framing top-left & bottom-right corners
          pb.brush({ z: 0.19, occ: 0, emis: 0 });
          inkLeaves(pb, { x: 18, y: 18, rx: 32, ry: 28, leaf: [12, 4], count: 22, root: [0, 0], inks: INKS_FG, seed: 701, unlit: true });
          inkLeaves(pb, { x: pb.w - 16, y: pb.h - 14, rx: 36, ry: 26, leaf: [12, 4], count: 24, root: [pb.w, pb.h], inks: INKS_FG, seed: 702, unlit: true });
          // Hanging overhead foreground rope silhouette on far right edge
          inkRope(pb, pb.w - 38, 0, pb.w - 14, 42, 2, { inks: INKS_FG, sag: 9, seed: 703, unlit: true });
        },
      },
    ],
  });
}

/**
 * Draw slowly rotating brass clockwork astrolabe wheel inside the grand arched window (24 FPS quantized!).
 */
function drawWindowAstrolabe(batch, qT) {
  const cx = CAM_OX + 260;
  const cy = CAM_OY + 78;
  const ang = (qT / LOOP_T) * Math.PI * 2 * 0.25; // calm mechanical rotation
  const outerR = 30;
  const innerR = 17;

  batch.style(ST_GEAR_BACK);
  // 8 radial clockwork brass spokes + rim teeth
  for (let i = 0; i < 8; i++) {
    const a = ang + (i * Math.PI) / 4;
    const x1 = Math.round(cx + Math.cos(a) * outerR);
    const y1 = Math.round(cy + Math.sin(a) * outerR);
    const x2 = Math.round(cx + Math.cos(a) * (outerR + 4));
    const y2 = Math.round(cy + Math.sin(a) * (outerR + 4));
    batch.line(cx, cy, x1, y1, 1.4, R_BRASS[1]);
    batch.line(x1, y1, x2, y2, 2.2, R_BRASS[2]);
  }
  // Inner counter-rotating brass calibration ring
  for (let i = 0; i < 6; i++) {
    const a = -ang * 1.5 + (i * Math.PI) / 3;
    const x1 = Math.round(cx + Math.cos(a) * innerR);
    const y1 = Math.round(cy + Math.sin(a) * innerR);
    batch.circle(x1, y1, 2, R_BRASS[3]);
  }
  batch.circle(cx, cy, 4.5, R_BRASS[2]);
  batch.circle(cx, cy, 2, R_EMERALD[2]);
}

/**
 * Draw the live ThinkPad emerald phosphor display.
 */
function drawThinkPadScreen(batch, qT, hoverThinkpad) {
  const sx = CAM_OX + 194;
  const sy = CAM_OY + 134;
  const tickStep = Math.floor(qT * 6);

  batch.style(ST_SCREEN_DIM);
  batch.rect(sx, sy, 64, 3, R_EMERALD[2]);

  batch.style(ST_SCREEN_GLOW);
  const lineLens = [42, 28, 52, 36, 46, 22, 48];
  for (let i = 0; i < lineLens.length; i++) {
    const phase = (tickStep + i * 3) % 14;
    const len = clamp(lineLens[i] + ((phase % 5) - 2) * 3, 14, 58);
    const col = i === 0 || (hoverThinkpad > 0.3 && i % 2 === 0) ? R_EMERALD[4] : R_EMERALD[3];
    batch.rect(sx + 2, sy + 6 + i * 4, len, 2, col);
  }
  if (Math.floor(qT * 4) % 2 === 0) {
    batch.rect(sx + 2, sy + 34, 4, 2, R_LINEN[4]);
  }
}

/**
 * Draw the articulated Robotic Harness Arm (`[03] harness`) at 24 FPS cadence.
 */
function drawRoboticHarnessArm(batch, qT, hoverHarness) {
  const m = ((qT % LOOP_T) + LOOP_T) % LOOP_T;
  const checkPulse = m > 8.4 ? Math.sin(((m - 8.4) / 1.6) * Math.PI) : 0;
  const activeAmt = Math.max(checkPulse, hoverHarness);

  const bx = CAM_OX + 394;
  const by = CAM_OY + 159;

  const a1 = -1.78 + Math.sin(qT * 0.9) * 0.05 - activeAmt * 0.18;
  const elbowX = Math.round(bx + Math.cos(a1) * 36);
  const elbowY = Math.round(by + Math.sin(a1) * 36);

  const a2 = -2.42 + Math.sin(qT * 1.1 + 1.1) * 0.07 + activeAmt * 0.36;
  const wristX = Math.round(elbowX + Math.cos(a2) * 34);
  const wristY = Math.round(elbowY + Math.sin(a2) * 34);

  batch.style(ST_ROBOT_BASE);
  batch.capsule(bx, by, elbowX, elbowY, 4, 3.5, R_IRON[2]);
  batch.line(bx + 3, by - 2, elbowX + 3, elbowY - 2, 1.5, R_BRASS[3]);

  batch.style(ST_ROBOT_JOINT);
  batch.circle(elbowX, elbowY, 5.5, R_BRASS[3]);
  batch.circle(elbowX, elbowY, 2.5, R_IRON[1]);

  batch.style(ST_ROBOT_BASE);
  batch.capsule(elbowX, elbowY, wristX, wristY, 3, 2.4, R_IRON[3]);

  batch.style(ST_ROBOT_JOINT);
  batch.circle(wristX, wristY, 4, R_BRASS[3]);

  const jawSpread = 3.5 + activeAmt * 4.8;
  batch.style(ST_ROBOT_BASE);
  batch.capsule(wristX - 2, wristY - 2, Math.round(wristX - 11), Math.round(wristY - jawSpread), 1.8, 1.4, R_IRON[4]);
  batch.capsule(wristX - 2, wristY + 2, Math.round(wristX - 11), Math.round(wristY + jawSpread), 1.8, 1.4, R_IRON[4]);

  batch.style(activeAmt > 0.25 ? ST_LED_EMERALD : ST_LED_BRASS);
  batch.rect(elbowX - 1, elbowY - 1, 2, 2, activeAmt > 0.25 ? R_EMERALD[4] : R_BRASS[4]);
  batch.style(ST_LED_EMERALD);
  batch.rect(wristX - 1, wristY - 1, 2, 2, R_EMERALD[4]);
}

/**
 * Draw the seated masked young researcher at 24 FPS quantized cadence:
 * Typing -> Writing notes with brass stylus -> Sipping coffee -> Checking harness arm.
 */
function drawMaskedResearcher(batch, qT, hoverId) {
  const m = ((qT % LOOP_T) + LOOP_T) % LOOP_T;

  const wWrite = smoothstep(2.9, 3.5, m) * (1 - smoothstep(5.8, 6.3, m));
  const wCoffee = smoothstep(6.1, 6.7, m) * (1 - smoothstep(8.2, 8.7, m));
  const wSip = smoothstep(6.8, 7.25, m) * (1 - smoothstep(7.9, 8.25, m));
  const wHarness = smoothstep(8.5, 8.95, m) * (1 - smoothstep(9.65, 10.0, m));
  const wType = clamp(1 - wWrite - wCoffee - wHarness, 0, 1);

  const breathY = Math.round(Math.sin(qT * 2.6) * 1.2 + (wType > 0.3 ? Math.sin(qT * 9.0) * 0.7 : 0));
  const cx = CAM_OX + 258;
  const shoulderY = CAM_OY + 126 + breathY;

  let headDx = 0;
  let headDy = 0;
  if (wWrite > 0.05) {
    headDx -= Math.round(wWrite * 8);
    headDy += Math.round(wWrite * 4);
  }
  if (wCoffee > 0.05) {
    headDx -= Math.round(wCoffee * 4);
    headDy -= Math.round(wSip * 3);
  }
  if (wHarness > 0.05 || hoverId === 'harness') {
    headDx += Math.round(Math.max(wHarness, hoverId === 'harness' ? 0.65 : 0) * 7);
  }
  if (hoverId === 'archive') headDx -= 5;

  const headX = cx - 4 + headDx;
  const headY = shoulderY - 22 + headDy;

  // High-back wooden & leather studio chair behind researcher
  batch.style(ST_ARM_BACK);
  batch.rect(cx - 8, shoulderY - 24, 34, 62, R_WOOD[0]);
  batch.rect(cx - 7, shoulderY - 27, 32, 4, R_WOOD[2]);
  batch.rect(cx - 5, shoulderY - 22, 28, 2, R_BRASS[2]);

  // Layered dark emerald atelier coat / mantle + leather strap & brass clasp
  batch.style(ST_BODY);
  batch.quad(
    cx - 23, shoulderY + 38,
    cx + 25, shoulderY + 38,
    cx + 19, shoulderY - 3,
    cx - 19, shoulderY - 3,
    R_EMERALD[1]
  );
  // Cloak cowl collar + Warm Linen inner tunic
  batch.style(ST_CLOAK);
  batch.quad(cx - 19, shoulderY - 2, cx + 19, shoulderY - 2, cx + 22, shoulderY + 11, cx - 21, shoulderY + 11, R_EMERALD[0]);
  batch.tri(cx - 9, shoulderY - 2, cx + 5, shoulderY - 2, cx - 2, shoulderY + 13, R_LINEN[3]);
  // Diagonal leather harness strap across chest + brass buckle
  batch.line(cx - 13, shoulderY + 1, cx + 12, shoulderY + 34, 2.5, R_WOOD[2]);
  batch.rect(cx + 3, shoulderY + 14, 5, 4, R_BRASS[3]);

  // Neck
  batch.style(ST_BODY);
  batch.rect(headX - 4, headY + 14, 9, 8, R_WOOD[2]);

  // Tousled dark atelier hair framing geometric mask
  batch.style(ST_HAIR);
  batch.ellipse(headX + 2, headY - 2, 14, 13, 0, R_IRON[0]);
  batch.tri(headX - 11, headY - 6, headX - 4, headY - 17, headX + 8, headY - 12, R_IRON[0]);
  batch.tri(headX + 4, headY - 15, headX + 16, headY - 7, headX + 10, headY + 7, R_IRON[0]);
  batch.rect(headX - 8, headY - 13, 6, 2, R_IRON[1]);
  batch.rect(headX + 4, headY - 12, 7, 2, R_IRON[1]);

  // SCULPTED GEOMETRIC / ORIGAMI WARM LINEN MASK
  batch.style(ST_MASK);
  batch.quad(
    headX - 12, headY - 7,
    headX + 6, headY - 9,
    headX + 9, headY + 6,
    headX - 4, headY + 15,
    R_LINEN[4]
  );
  batch.tri(headX - 12, headY - 7, headX - 4, headY + 15, headX - 13, headY + 5, R_LINEN[3]);
  // Brass geometric crest & cheek markings
  batch.rect(headX - 4, headY - 7, 2, 7, R_BRASS[3]);
  batch.line(headX - 9, headY - 5, headX - 4, headY - 3, 1, R_BRASS[2]);
  batch.line(headX + 3, headY - 6, headX - 2, headY - 3, 1, R_BRASS[2]);
  // Blinking visor eyes
  const blink = (qT % 4.2) > 4.05;
  const eyeH = blink ? 1 : 2;
  batch.rect(headX - 9, headY + 1, 4, eyeH, R_STONE[0]);
  batch.rect(headX - 1, headY + 1, 5, eyeH, R_STONE[0]);
  if (!blink && wType > 0.35) {
    batch.rect(headX - 8, headY + 1, 1, 1, R_EMERALD[4]);
    batch.rect(headX, headY + 1, 1, 1, R_EMERALD[4]);
  }
  batch.line(headX + 6, headY, headX + 14, headY + 1, 1.5, R_BRASS[2]);

  // Articulated Hands, Stylus & Ceramic-Brass Coffee Mug
  const keyLeftX = CAM_OX + 216;
  const keyLeftY = CAM_OY + 178;
  const keyRightX = CAM_OX + 236;
  const keyRightY = CAM_OY + 179;
  const paperX = CAM_OX + 114;
  const paperY = CAM_OY + 177;
  const mugDeskX = CAM_OX + 166;
  const mugDeskY = CAM_OY + 169;

  const typeBeatL = wType > 0.2 ? Math.round(Math.sin(qT * 16) * 2.2) : 0;
  const typeBeatR = wType > 0.2 ? Math.round(Math.cos(qT * 16 + 1.1) * 2.2) : 0;
  const writeOscX = Math.round(Math.sin(qT * 10.5) * 7.5);
  const writeOscY = Math.round(Math.cos(qT * 21.0) * 2.4);

  const lhX = Math.round(lerp(keyLeftX, paperX - 18, wWrite));
  const lhY = Math.round(lerp(keyLeftY + typeBeatL, paperY + 2, wWrite));

  let rhX = keyRightX;
  let rhY = keyRightY + typeBeatR;
  if (wWrite > 0.01) {
    rhX = lerp(rhX, paperX + writeOscX, wWrite);
    rhY = lerp(rhY, paperY + writeOscY, wWrite);
  }
  if (wCoffee > 0.01) {
    const reachX = lerp(keyRightX, mugDeskX, smoothstep(6.1, 6.65, m));
    const reachY = lerp(keyRightY, mugDeskY, smoothstep(6.1, 6.65, m));
    rhX = lerp(reachX, headX - 9, wSip);
    rhY = lerp(reachY, headY + 13, wSip);
  }
  rhX = Math.round(rhX);
  rhY = Math.round(rhY);

  // Left Arm
  const lShoulderX = cx - 15;
  const lShoulderY = shoulderY + 6;
  const lElbowX = Math.round(lerp(lShoulderX - 10, lhX + 12, 0.45));
  const lElbowY = Math.round(lerp(lShoulderY + 18, lhY - 4, 0.5));
  batch.style(ST_ARM_BACK);
  batch.capsule(lShoulderX, lShoulderY, lElbowX, lElbowY, 4.5, 4.0, R_EMERALD[1]);
  batch.capsule(lElbowX, lElbowY, lhX, lhY, 3.8, 3.0, R_EMERALD[2]);
  batch.circle(lhX, lhY, 3, R_LINEN[2]);

  // Right Arm
  const rShoulderX = cx + 14;
  const rShoulderY = shoulderY + 8;
  const rElbowX = Math.round(lerp(rShoulderX + 6, rhX + 18, 0.45));
  const rElbowY = Math.round(lerp(rShoulderY + 24, rhY + 8, 0.45));
  batch.style(ST_ARM_FRONT);
  batch.capsule(rShoulderX, rShoulderY, rElbowX, rElbowY, 4.8, 4.2, R_EMERALD[1]);
  batch.capsule(rElbowX, rElbowY, rhX, rhY, 4.0, 3.2, R_EMERALD[2]);
  batch.circle(rhX, rhY, 3.2, R_LINEN[3]);

  // Brass stylus/pen while writing
  if (wWrite > 0.25) {
    batch.style(ST_PROP);
    batch.line(rhX - 7, rhY + 5, rhX + 4, rhY - 6, 1.8, R_BRASS[3]);
    batch.rect(rhX - 8, rhY + 5, 2, 2, R_EMERALD[4]);
  }

  // Ceramic & Brass Mug
  const mugLift = wCoffee > 0.01 ? wSip : 0;
  const mugX = Math.round(lerp(mugDeskX, rhX - 5, mugLift));
  const mugY = Math.round(lerp(mugDeskY, rhY - 2, mugLift));
  batch.style(ST_PROP);
  batch.rect(mugX - 5, mugY - 6, 10, 11, R_LINEN[3]);
  batch.rect(mugX - 5, mugY - 6, 10, 2, R_BRASS[3]);
  batch.rect(mugX + 5, mugY - 4, 3, 6, R_LINEN[2]);
  batch.rect(mugX - 4, mugY - 5, 8, 2, R_WOOD[1]);

  return { mugX, mugY };
}

/**
 * Draw warm lamp light cone, subtle golden sunbeam motes, and rising coffee steam (24 FPS quantized!).
 */
function drawAtelierAtmosphere(fx, qT, mugX, mugY, dustSeeds) {
  const lampX = CAM_OX + 148;
  const lampY = CAM_OY + 112;
  fx.style({ blend: 'add', lit: false, absorb: 0.2, air: true });
  fx.tri(lampX - 11, lampY, lampX + 10, lampY, lampX + 54, lampY + 76, 0xf2bf6d, 0.085);
  fx.tri(lampX - 11, lampY, lampX + 54, lampY + 76, lampX - 66, lampY + 76, 0xf2bf6d, 0.085);

  // Rising curling pixel coffee steam above mug
  fx.style({ blend: 'alpha', lit: false, absorb: 0.3, air: true });
  for (let i = 0; i < 4; i++) {
    const p = ((qT * 0.48 + i * 0.25) % 1);
    const sy = Math.round(mugY - 8 - p * 22);
    const sx = Math.round(mugX + Math.sin(p * 6.28 + i * 1.7) * 3.5);
    const alpha = Math.sin(p * Math.PI) * 0.52;
    fx.point(sx, sy, p > 0.65 ? 2 : 1, 0xf6ebd8, alpha);
  }

  // Drifting warm amber dust motes catching dusk light & lamp beam
  fx.style({ blend: 'add', lit: false, air: true });
  for (let i = 0; i < dustSeeds.length; i++) {
    const d = dustSeeds[i];
    const phase = ((qT * d.speed + d.phase) % 1);
    const x = Math.round(d.x + Math.sin(phase * Math.PI * 2) * d.driftX);
    const y = Math.round(d.y - phase * 18);
    const a = Math.sin(phase * Math.PI) * d.alpha;
    fx.point(x, y, 1, d.warm ? 0xffe094 : 0x9ce8c2, a);
  }
}

/**
 * Mount the 24 FPS Pixelcore Atelier Studio Diorama onto the supplied canvas.
 */
export async function mountStudioScene(canvas, opts = {}) {
  setFrame(STUDIO_VIEW_W, STUDIO_VIEW_H);
  ensureAtelierPalette();

  const stack = layerStack({
    planes: [
      { name: 'bg1', z: 0.66, parallax: 0.72, haze: 0.12, color: 0x16221e, detail: 0.9 },
      { name: 'bg2', z: 0.80, parallax: 0.45, haze: 0.22, color: 0x1d2b2b, detail: 0.8 },
      { name: 'bg3', z: 0.93, parallax: 0.15, haze: 0, color: 0x16242c, detail: 0.6 },
    ],
    play: 'SURFACE',
    near: [{ name: 'near', z: 0.19, parallax: 1.15 }],
  });

  const env = stack.apply({
    ...keyLight({ azimuth: -30, elevation: 38, color: hexToLinear(0xc99c68), intensity: 0.48 }),
    ambient: {
      play: hexToLinear(0x283e36),
      bg1: hexToLinear(0x253b34),
      bg2: hexToLinear(0x233634),
      bg3: hexToLinear(0x1f3038),
    },
    sky: {
      top: hexToLinear(0x101c28),
      bottom: hexToLinear(0xd4a568),
      gain: 1.0,
    },
    palette: 'mh-atelier',
    loop: LOOP_T,
    bloom: { enabled: true, threshold: 0.75, intensity: 0.4, halo: 0 },
    lights: { dither: 0.02 },
  });

  const dustRng = makeRng(SEED + 99);
  const dustSeeds = Array.from({ length: 20 }, () => ({
    x: CAM_OX + 65 + Math.floor(dustRng() * 340),
    y: CAM_OY + 70 + Math.floor(dustRng() * 115),
    driftX: 4 + dustRng() * 8,
    speed: 0.06 + dustRng() * 0.08,
    phase: dustRng(),
    alpha: 0.24 + dustRng() * 0.3,
    warm: dustRng() > 0.25,
  }));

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
        const baked = buildAtelierBaked(stack);
        app.renderer.setEnvironment(env);
        app.renderer.preloadPalette('mh-atelier');
        app.setLayers(baked);
      },
      update(dt) {
        const nowMs = typeof performance !== 'undefined' ? performance.now() : 0;
        if (motionEnabled && !seekPinned) {
          const wallDt = lastWallMs > 0 ? clamp((nowMs - lastWallMs) / 1000, 0, 0.12) : dt;
          elapsed = (elapsed + (wallDt > 0 ? wallDt : dt)) % LOOP_T;
        }
        lastWallMs = nowMs;

        const qT = Math.floor(elapsed * TARGET_FPS) / TARGET_FPS;
        const act = activityAt(qT);
        if (act !== lastActivity) {
          lastActivity = act;
          if (opts.onActivityChange) opts.onActivityChange(act);
        }

        const nudge = hoveredId && HOVER_CAM_NUDGE[hoveredId] ? HOVER_CAM_NUDGE[hoveredId] : [0, 0];
        const goalX = !motionEnabled ? 0 : targetPointerX * 8 + nudge[0];
        const goalY = !motionEnabled ? 0 : targetPointerY * 4 + nudge[1];
        smoothPointerX = lerp(smoothPointerX, goalX, 0.14);
        smoothPointerY = lerp(smoothPointerY, goalY, 0.14);

        cam.x = clamp(Math.round(CAM_OX + smoothPointerX), 2, WORLD_W - STUDIO_VIEW_W - 2);
        cam.y = clamp(Math.round(CAM_OY + smoothPointerY), 2, WORLD_H - STUDIO_VIEW_H - 2);

        if (hoveredId) {
          lastHoverId = hoveredId;
          hoverGain = Math.min(1, hoverGain + dt * 7.5);
        } else {
          hoverGain = Math.max(0, hoverGain - dt * 6.0);
        }
      },
      time(t) {
        seekPinned = true;
        elapsed = ((t % LOOP_T) + LOOP_T) % LOOP_T;
        const qT = Math.floor(elapsed * TARGET_FPS) / TARGET_FPS;
        const act = activityAt(qT);
        if (act !== lastActivity) {
          lastActivity = act;
          if (opts.onActivityChange) opts.onActivityChange(act);
        }
      },
      render(r) {
        // Quantized 24 FPS cinematic animation clock!
        const qT = Math.floor(elapsed * TARGET_FPS) / TARGET_FPS;
        const hoverThinkpad = hoveredId === 'thinkpad' ? hoverGain : 0;
        const hoverHarness = hoveredId === 'harness' ? hoverGain : 0;

        drawWindowAstrolabe(r.batch, qT);
        drawThinkPadScreen(r.batch, qT, hoverThinkpad);
        drawRoboticHarnessArm(r.batch, qT, hoverHarness);
        const { mugX, mugY } = drawMaskedResearcher(r.batch, qT, hoveredId);
        drawAtelierAtmosphere(r.fx, qT, mugX, mugY, dustSeeds);

        // --- PIXELCORE WARM ATELIER DEFERRED 2D LIGHTING ---
        // 1. Warm brass desk lamp pool
        const lampFlicker = 1 + Math.sin(qT * 3.4) * 0.028;
        r.addLight({
          name: 'desk-lamp',
          kind: 'point',
          x: CAM_OX + 148,
          y: CAM_OY + 114,
          radius: 235,
          intensity: 1.5 * lampFlicker,
          color: hexToLinear(0xf5bf6a),
        });

        // 2. ThinkPad emerald phosphor glow onto geometric mask
        const screenPulse = 0.88 + Math.sin(qT * 8.5) * 0.06;
        r.addLight({
          name: 'thinkpad-screen',
          kind: 'point',
          x: CAM_OX + 226,
          y: CAM_OY + 150,
          radius: 132,
          intensity: 0.82 * screenPulse,
          color: hexToLinear(0x22d97e),
        });

        // 3. Golden-dusk window horizon glow
        r.addLight({
          name: 'window-dusk',
          kind: 'point',
          x: CAM_OX + 266,
          y: CAM_OY + 102,
          radius: 255,
          intensity: 0.62,
          soft: true,
          color: hexToLinear(0xd8a86a),
        });

        // 4. Hanging workshop lantern (left over bookcase)
        r.addLight({
          name: 'lantern-left',
          kind: 'point',
          x: CAM_OX + 128,
          y: CAM_OY + 66,
          radius: 165,
          intensity: 0.92 * lampFlicker,
          soft: true,
          color: hexToLinear(0xeeb45f),
        });

        // 5. Hanging workshop lantern (right over harness arm & blueprint)
        r.addLight({
          name: 'lantern-right',
          kind: 'point',
          x: CAM_OX + 392,
          y: CAM_OY + 64,
          radius: 170,
          intensity: 0.85 * lampFlicker,
          soft: true,
          color: hexToLinear(0xe8b262),
        });

        // 6. Dynamic hover spotlight on whichever desk object the user inspects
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
        fpsTarget: TARGET_FPS,
        elapsed: Number(elapsed.toFixed(2)),
      }),
    };
  };

  // True 24 FPS render cadence scheduler (41.67 ms per frame -> cinematic feel & 60% lighter GPU load!)
  let rafId = null;
  let lastPaintMs = 0;
  const frameIntervalMs = 1000 / TARGET_FPS;

  const app = await createApp({
    canvas,
    width: STUDIO_VIEW_W,
    height: STUDIO_VIEW_H,
    seed: SEED,
    rendererOptions: { depth: stack.depth, quality: 'low', nopasses: 'shafts' },
    scenes: { studio: studioScene },
    initial: 'studio',
    input: { preset: 'menu' },
  });

  // Drive loop cleanly at 24 FPS instead of 60 FPS
  app.loop.stop();
  let running24 = true;
  const tick24 = (now) => {
    if (!running24) return;
    rafId = requestAnimationFrame(tick24);
    if (now - lastPaintMs < frameIntervalMs - 1.5) return;
    const delta = lastPaintMs === 0 ? frameIntervalMs : now - lastPaintMs;
    lastPaintMs = now;
    app.loop.advance(delta);
  };
  if (typeof requestAnimationFrame === 'function') {
    rafId = requestAnimationFrame(tick24);
  }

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
      running24 = false;
      if (rafId !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      try {
        app.stop();
        if (app.renderer && typeof app.renderer.dispose === 'function') {
          app.renderer.dispose();
        }
      } catch {
        // ignore teardown errors
      }
    },
  };
}

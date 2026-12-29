import type { FpsCap, RenderMode } from './types';

/**
 * Deterministic 32-bit FNV-1a hash for mapping slugs/repo names to stable layout parameters.
 */
export function fnv1a32(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * Deterministic Mulberry32 PRNG — zero Math.random() anywhere in the 3D world.
 */
export function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Helper: transforms a desk-local [x, y, z] coordinate into world [x, y, z]
 * accounting for desk.pos and desk.rotY so independent entities stay locked to desk surface!
 */
export function deskLocalToWorld(
  lx: number,
  ly: number,
  lz: number
): [number, number, number] {
  const { pos, rotY } = ATELIER_PARAMS.desk;
  const c = Math.cos(rotY);
  const s = Math.sin(rotY);
  return [pos[0] + lx * c + lz * s, pos[1] + ly, pos[2] - lx * s + lz * c];
}

/**
 * Single source of truth for the entire Reference-Grade 3D Voxel Atelier world.
 * Matches the warm sunlit diorama composition (front-facing Armored Warrior behind desk,
 * arched terracotta brick window, draped curtains, European cathedral skyline, 4-tier shelf)
 * while maintaining strict parametric independence & 24 FPS cinematic default cap.
 */
export const ATELIER_PARAMS = {
  seed: 20261229,

  defaults: {
    renderMode: 'hd2d' as RenderMode,
    fpsCap: 24 as FpsCap,
    textureHz: 12,
    lampOn: true,
    motionEnabled: true,
  },

  renderTargets: {
    retro: { width: 640, height: 360, label: 'RETRO 360p' },
    hd2d: { width: 960, height: 540, label: 'HD-2D 540p' },
    sharp: { width: 1600, height: 900, label: 'SHARP 3D' },
  },

  // Sunlit Warm Atelier architecture + Archival Risograph brand accents
  palette: {
    sky: 0x98c6e6,
    fog: 0xede0c8,
    wallCream: 0xc8b58d,
    wallCreamWarm: 0xcbb991,
    wallCreamBack: 0xc4b188,
    terracotta: 0xb28062,
    terracottaDark: 0x9c6b4e,
    curtainLight: 0xe4d6ba,
    curtainDark: 0xcebea0,
    woodFloor: 0x7a4f2e,
    woodFloorPlank: 0x5a381e,
    woodOak: 0x865430,
    woodMid: 0x744a2c,
    woodDark: 0x52301b,
    woodBeam: 0x623e24,
    woodCeiling: 0x744c2d,
    cuttingMat: 0x247656,
    cuttingGrid: 0x62ae8e,

    // Archival Risograph brand accents
    parchment: 0xebe4d2,
    parchmentLight: 0xf4ecd6,
    forest: 0x0e2b1a,
    forestMid: 0x16442a,
    emerald: 0x086b3e,
    emeraldBright: 0x42f592,
    brass: 0xc69842,
    brassHi: 0xd4a63e,
    brassDark: 0x946c2e,
    lampYellow: 0xe4b22c,
    lampYellowHi: 0xf6cc4e,
    ink: 0x141b16,
    thinkpadBody: 0x2c343a,
    thinkpadKey: 0x465058,
    thinkpadSpace: 0x39434b,
    trackpointRed: 0xdd2c2c,
    crtBody: 0xbcc2be,
    crtTop: 0xd6dad6,
    crtPanel: 0xa4aaa8,
    crtBezel: 0x3e4446,
    ceramicMug: 0xeeeae0,
    coffee: 0x482c1a,

    // Weathered Steel Armored Warrior (reference exact tones!)
    steelHi: 0xb2b4ae,
    steelLight: 0x989a95,
    steelMid: 0x787a77,
    steelPlackart: 0x747673,
    steelDark: 0x4a4c4b,
    chainmail: 0x4e504f,
    visorSlit: 0x101112,
    leatherBrown: 0x5c3824,
    leatherDark: 0x4c3020,
    buckleSilver: 0xc6c4bc,
  },

  // Book spine palette per tier (warm archival + Risograph harmony)
  tierPalettes: {
    0: [0x086b3e, 0x185838, 0x0e3b24, 0x8d5f24, 0x245a44], // Research & Flagships
    1: [0x3b5848, 0x2e4e62, 0x465a4e, 0x354d58, 0x4a5e44], // Systems & Engineering
    2: [0x9e4c36, 0x7c3e2c, 0xb26c34, 0x864830, 0x6c4230], // Brand & Web
    3: [0x7e5f36, 0x5e4c3a, 0x6b4f35, 0x8a6d43, 0x4e4033], // Decks, Zines & Prototypes
  } as Record<number, number[]>,

  room: {
    width: 6.4,
    depth: 5.8,
    height: 3.92,
    floorY: 0,
    backWallZ: -2.25,
    leftWallX: -2.95,
    rightWallX: 3.25,
    windowCenterX: 1.15,
    windowArchY: 2.75,
    windowHalfW: 1.02,
    windowSillY: 1.04,
  },

  shelf: {
    pos: [-2.36, 0, -0.58] as [number, number, number],
    rotY: Math.PI * 0.42,
    width: 1.48,
    innerWidth: 1.32,
    // Leave right-side specimen space on Tier 0/1/2 just like reference HTML!
    bookSpanByTier: [0.80, 0.90, 0.90, 1.24] as [number, number, number, number],
    depth: 0.40,
    height: 2.24,
    tierYs: [1.69, 1.19, 0.69, 0.19] as [number, number, number, number],
    tierClearHeight: 0.42,
    bookGap: 0.016,
    minBookWidth: 0.075,
    maxBookWidth: 0.135,
    bookDepth: 0.27,
  },

  // Walnut Workbench angled cleanly in foreground; Warrior sits BEHIND desk facing +Z toward camera!
  desk: {
    pos: [0.20, 0, 0.56] as [number, number, number],
    rotY: -0.14,
    topY: 0.87,
    width: 2.95,
    depth: 1.38,
    topThickness: 0.09,
  },

  // Chair behind desk (desk-local -Z) facing +Z toward camera!
  chair: {
    deskLocalPos: [-0.02, 0, -0.52] as [number, number, number],
    deskLocalRotY: 0.04,
    seatY: 0.48,
    seatWidth: 0.56,
    seatDepth: 0.52,
    backHeight: 0.86,
  },

  // Full-Body Armored Warrior seated BEHIND desk facing +Z toward camera!
  warrior: {
    deskLocalPos: [-0.02, 0, -0.44] as [number, number, number],
    deskLocalRotY: 0.04,
    pelvisY: 0.52,
    hipSpreadX: 0.14,
    kneeZ: 0.30,
    kneeY: 0.48,
    ankleY: 0.10,
    bootLength: 0.26,
    upperArmLen: 0.33,
    forearmLen: 0.32,
    shoulderSpreadX: 0.33,
  },

  // Independent stations positioned in desk-local coordinates (transformed to world via deskLocalToWorld!)
  stations: {
    logbookDeskLocal: [-0.82, 0.88, 0.18] as [number, number, number],
    lampDeskLocal: [-1.18, 0.88, -0.02] as [number, number, number],
    thinkpadDeskLocal: [-0.04, 0.88, 0.08] as [number, number, number],
    mugDeskLocal: [0.36, 0.88, 0.14] as [number, number, number],
    robotArmDeskLocal: [1.06, 0.88, -0.18] as [number, number, number],
    oscilloscopeDeskLocal: [0.84, 0.88, 0.34] as [number, number, number],
  },

  camera: {
    overview: {
      pos: [0.45, 2.25, 3.85] as [number, number, number],
      look: [0.05, 1.32, -0.45] as [number, number, number],
      fov: 38,
    },
    transitionDuration: 0.82,
    parallaxX: 0.13,
    parallaxY: 0.06,
    orbit: {
      minDist: 1.25,
      maxDist: 6.4,
      minPitch: -0.14,
      maxPitch: 1.25,
    },
  },
};

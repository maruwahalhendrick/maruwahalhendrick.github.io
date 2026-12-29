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
 * Single source of truth for the entire 3D Voxel Atelier world.
 * Adjusting any room, desk, shelf, or character dimension propagates cleanly
 * to props, seated leg IK/ground contact, hitboxes, lights, and camera frames.
 */
export const ATELIER_PARAMS = {
  seed: 20261229,

  defaults: {
    renderMode: 'hd2d' as RenderMode,
    fpsCap: 30 as FpsCap,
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
    // Sunlit Warm Atelier room
    sky: 0x8ac4e6,
    fog: 0xede0c8,
    wallCream: 0xf2e6d0,
    wallTrim: 0xdccaa8,
    terracotta: 0xb55838,
    terracottaDark: 0x8d4026,
    woodFloor: 0x8a5630,
    woodFloorPlank: 0x764725,
    woodOak: 0x9e6334,
    woodDark: 0x5c361a,
    woodBeam: 0x4b2c15,
    cityWallA: 0xe6d3b3,
    cityWallB: 0xd8be99,
    cityRoof: 0xb95c3c,
    cloud: 0xfffaf0,

    // Archival Risograph brand accents
    parchment: 0xebe4d2,
    parchmentLight: 0xf4efe3,
    forest: 0x0e2b1a,
    forestMid: 0x16442a,
    emerald: 0x086b3e,
    emeraldBright: 0x158b55,
    brass: 0xb78946,
    brassHi: 0xdfba78,
    brassDark: 0x7f5b25,
    ink: 0x141b16,
    thinkpadBody: 0x1d2120,
    thinkpadKey: 0x2a2f2d,
    trackpointRed: 0xd93829,
    crtBody: 0x3b423c,
    crtScreen: 0x0a2114,
    ceramicMug: 0xebe4d2,
    coffee: 0x3b2212,

    // Armored Warrior steel & leather
    steelLight: 0xbec7cc,
    steelMid: 0x8a959d,
    steelDark: 0x545d64,
    visorSlit: 0x0b120e,
    tunicForest: 0x0e3b24,
    leatherDark: 0x3d2616,
    plumeEmerald: 0x086b3e,
    plumeBrass: 0xc99a4b,
  },

  // Book spine palette per tier (Archival Risograph harmony)
  tierPalettes: {
    0: [0x086b3e, 0x0e3b24, 0x165536, 0x1e4d33, 0x8d6326], // Research & Flagships (Forest / Emerald / Brass)
    1: [0x294437, 0x3a5246, 0x4b5c50, 0x264653, 0x344e41], // Systems & Engineering (Slate Forest)
    2: [0xa65032, 0x8c472d, 0xb77b3c, 0x7a4f2b, 0x995838], // Brand & Web (Terracotta / Warm Ochre)
    3: [0x7e5f36, 0x5b4a36, 0x6b4f35, 0x8a6d43, 0x4e4033], // Decks, Zines & Prototypes (Archival Ochre / Umber)
  } as Record<number, number[]>,

  room: {
    width: 6.6,
    depth: 6.4,
    height: 3.45,
    floorY: 0,
    backWallZ: -1.85,
    leftWallX: -3.3,
    rightWallX: 3.3,
    windowCenterX: -0.22,
    windowSillY: 1.02,
    windowWidth: 2.04,
    windowHeight: 1.88,
  },

  shelf: {
    pos: [-2.32, 0, -0.62] as [number, number, number],
    rotY: Math.PI / 5.6,
    width: 1.62,
    innerWidth: 1.44,
    depth: 0.44,
    height: 2.34,
    tierYs: [1.80, 1.30, 0.80, 0.30] as [number, number, number, number],
    tierClearHeight: 0.41,
    bookGap: 0.014,
    minBookWidth: 0.088,
    maxBookWidth: 0.145,
    bookDepth: 0.28,
  },

  desk: {
    pos: [0.42, 0, 0.14] as [number, number, number],
    topY: 0.78,
    width: 2.52,
    depth: 1.14,
    topThickness: 0.085,
    legInsetX: 0.12,
    legInsetZ: 0.10,
  },

  chair: {
    // World position derived from desk center — ergonomic seated distance
    offsetFromDesk: [0.02, 0, 0.68] as [number, number, number],
    seatY: 0.45,
    seatWidth: 0.56,
    seatDepth: 0.48,
    backHeight: 0.56,
  },

  // Full-body Armored Warrior seated proportions — guaranteed boots-on-floor contact (y = 0)
  warrior: {
    hipSpreadX: 0.125,
    pelvisY: 0.535, // sits flush on chair seat cushion (0.45 + 0.045)
    thighLength: 0.35,
    shinLength: 0.36,
    bootHeight: 0.10,
    bootLength: 0.25,
    footRestZOffset: -0.30, // comfortably tucked under the desk
    torsoHeight: 0.49,
    shoulderY: 0.99,
    shoulderSpreadX: 0.245,
    upperArmLen: 0.35,
    forearmLen: 0.34,
    headY: 1.16,
  },

  // Independent stations positioned relative to desk top surface
  stations: {
    logbookOffset: [-0.66, 0, 0.14] as [number, number, number],
    lampOffset: [-1.02, 0, -0.34] as [number, number, number],
    thinkpadOffset: [0.02, 0, -0.04] as [number, number, number],
    mugOffset: [-0.36, 0, -0.30] as [number, number, number],
    robotArmOffset: [0.74, 0, -0.18] as [number, number, number],
    oscilloscopeOffset: [1.02, 0, -0.26] as [number, number, number],
  },

  camera: {
    overview: {
      pos: [0.56, 2.34, 4.32] as [number, number, number],
      look: [-0.18, 1.14, -0.32] as [number, number, number],
      fov: 43,
    },
    transitionDuration: 0.78,
    parallaxX: 0.14,
    parallaxY: 0.07,
    orbit: {
      minDist: 1.35,
      maxDist: 6.4,
      minPitch: -0.18,
      maxPitch: 1.25,
    },
  },
};

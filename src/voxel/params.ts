import type { FpsCap } from './types';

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
    fpsCap: 24 as FpsCap,
    textureHz: 12,
    lampOn: true,
    motionEnabled: true,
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

  // Book spine palette per tier (2 Open R&D tiers only — strict protocol opt-in!)
  tierPalettes: {
    0: [0x086b3e, 0x185838, 0x0e3b24, 0x8d5f24, 0x245a44], // T1: Open R&D Studies & Benchmarks
    1: [0x3b5848, 0x2e4e62, 0x465a4e, 0x354d58, 0x4a5e44], // T2: Edge Systems, Harnesses & Engines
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
    bookSpanByTier: [0.80, 0.90] as [number, number],
    depth: 0.40,
    height: 2.24,
    tierYs: [1.69, 1.19, 0.69, 0.19] as [number, number, number, number],
    tierClearHeight: 0.42,
    bookGap: 0.016,
    minBookWidth: 0.075,
    maxBookWidth: 0.135,
    bookDepth: 0.27,
  },

  // Parametric Non-Interpenetration & Ergonomic Clearance Contract (meters):
  // All dependent desk/chair/knight/prop coordinates derive from these physical envelopes!
  clearance: {
    chestToDeskMin: 0.065, // 6.5 cm air gap between cuirass max-lean & desk back edge
    torsoFrontMaxExtent: 0.255, // cuirass half-depth + buckle + forward lean envelope
    chairBackOffset: 0.06, // chair seat center behind warrior pelvis
    propSurfaceLift: 0.008, // flush above desk.topY
  },

  // Walnut Workbench (1.12m realistic studio depth, 0.84m drafting height); Warrior sits cleanly BEHIND desk!
  desk: {
    pos: [0.22, 0, 0.72] as [number, number, number],
    rotY: -0.14,
    topY: 0.84,
    width: 2.95,
    depth: 1.12,
    topThickness: 0.08,
  },

  // Chair behind desk (desk-local -Z) facing +Z toward camera, 100% clear of tabletop (-0.56)!
  chair: {
    deskLocalPos: [-0.02, 0, -0.94] as [number, number, number],
    deskLocalRotY: 0.04,
    seatY: 0.46,
    seatWidth: 0.56,
    seatDepth: 0.50,
    backHeight: 0.86,
  },

  // Full-Body Close-Helm Knight seated ergonomically BEHIND desk back edge (-0.56):
  // z = -0.56 (desk back edge) - 0.255 (torso front extent) - 0.065 (air gap) = -0.88!
  warrior: {
    deskLocalPos: [-0.02, 0, -0.88] as [number, number, number],
    deskLocalRotY: 0.04,
    pelvisY: 0.50,
    hipSpreadX: 0.14,
    kneeZ: 0.33,
    kneeY: 0.47,
    ankleY: 0.10,
    bootLength: 0.26,
    upperArmLen: 0.34,
    forearmLen: 0.34,
    shoulderSpreadX: 0.285,
  },

  // Independent stations locked flush to desk.topY + 0.008 (0.848) & strictly inside [-1.475..+1.475] x [-0.56..+0.56]!
  stations: {
    logbookDeskLocal: [-0.68, 0.848, -0.08] as [number, number, number],
    lampDeskLocal: [-1.22, 0.848, -0.18] as [number, number, number],
    thinkpadDeskLocal: [-0.04, 0.848, -0.22] as [number, number, number],
    mugDeskLocal: [0.40, 0.848, -0.16] as [number, number, number],
    robotArmDeskLocal: [1.04, 0.848, -0.26] as [number, number, number],
    oscilloscopeDeskLocal: [0.80, 0.848, 0.24] as [number, number, number],
  },

  camera: {
    overview: {
      // Telephoto studio compression (31 deg FOV pulled back cleanly for full desk + seated knight framing)
      pos: [0.54, 2.48, 5.08] as [number, number, number],
      look: [0.05, 1.30, -0.35] as [number, number, number],
      fov: 31,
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

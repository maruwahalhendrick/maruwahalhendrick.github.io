import * as THREE from 'three';
import { ATELIER_PARAMS, createSeededRng } from '../params';
import type { VoxelKit } from '../primitives';
import type { CameraAnchor, EntityUpdateContext, VoxelEntity } from '../types';

interface DriftingCloud {
  group: THREE.Group;
  baseX: number;
  speed: number;
  phase: number;
}

/**
 * Independent Reference-Grade Sunlit Warm Atelier Room:
 * - Curved 10-step terracotta brick arch window + iron rod + pleated & tied-back cream curtains
 * - Corner timber pillar with stepped voxel corbel + ceiling rafters + hanging voxel cables
 * - European voxel skyline (cathedral dome + spire + stepped gable terracotta houses + seeded clouds)
 * - Hanging brass lantern with warm PointLight
 * - Left pinboard + blueprint bin with 5 tied rolls + right framed city map + cabinet with props
 */
export function createVoxelRoom(kit: VoxelKit): VoxelEntity {
  const { room, palette, seed } = ATELIER_PARAMS;
  const rng = createSeededRng(seed ^ 0x51a9c3);

  const group = new THREE.Group();
  group.name = 'VoxelRoom';

  const lights: THREE.Light[] = [];
  const clouds: DriftingCloud[] = [];

  const roomCenterZ = room.backWallZ + room.depth / 2;

  // 1. Warm Plank Wood Floor (y = 0 top surface)
  kit.addBox(group, room.width + 0.3, 0.10, room.depth, 0.12, -0.05, roomCenterZ, palette.woodFloor, {
    castShadow: false,
    receiveShadow: true,
  });
  for (let i = -12; i <= 12; i++) {
    kit.addBox(group, 0.015, 0.008, room.depth - 0.1, i * 0.26, 0.004, roomCenterZ, palette.woodFloorPlank, {
      castShadow: false,
      receiveShadow: true,
    });
  }

  // 2. Left Cream Plaster Wall + Baseboard
  kit.addBox(group, 0.18, room.height, room.depth, room.leftWallX, room.height / 2, roomCenterZ, palette.wallCream, {
    castShadow: false,
  });
  kit.addBox(group, 0.06, 0.16, room.depth - 0.1, room.leftWallX + 0.11, 0.08, roomCenterZ, 0x6e4528);

  // 3. Right Cream Plaster Wall (keeps Free Orbit cleanly enclosed)
  kit.addBox(group, 0.18, room.height, room.depth, room.rightWallX, room.height / 2, roomCenterZ, 0xc6b48c, {
    castShadow: false,
  });
  kit.addBox(group, 0.06, 0.16, room.depth - 0.1, room.rightWallX - 0.11, 0.08, roomCenterZ, 0x6e4528);

  // 4. Back Wall Segments Around Arched Window
  const winX = room.windowCenterX;
  const winArchY = room.windowArchY;
  const winHalfW = room.windowHalfW;

  kit.addBox(group, 3.10, room.height, 0.18, -1.45, room.height / 2, room.backWallZ, palette.wallCreamBack, {
    castShadow: false,
  });
  kit.addBox(group, 1.18, room.height, 0.18, 2.75, room.height / 2, room.backWallZ, 0xcdbb93, {
    castShadow: false,
  });
  kit.addBox(group, 2.15, room.windowSillY, 0.18, winX, room.windowSillY / 2, room.backWallZ, palette.wallCreamWarm, {
    castShadow: false,
  });
  kit.addBox(group, 2.15, 0.48, 0.18, winX, 3.68, room.backWallZ, palette.wallCreamWarm, {
    castShadow: false,
  });

  // 5. Curved 10-Step Terracotta Brick Arch & Brick Window Reveals
  const archSteps = 10;
  for (let i = 0; i < archSteps; i++) {
    const am = ((i + 0.5) / archSteps) * Math.PI;
    const ax = winX + Math.cos(am) * (winHalfW + 0.06);
    const ay = winArchY + Math.sin(am) * 0.72;
    kit.addBox(
      group,
      0.24,
      0.16,
      0.26,
      ax,
      ay,
      room.backWallZ + 0.05,
      i % 2 === 0 ? palette.terracotta : 0xa06e52
    );
    const fillH = Math.max(0.05, 3.46 - (ay + 0.08));
    kit.addBox(group, 0.26, fillH, 0.18, ax, ay + 0.08 + fillH * 0.5, room.backWallZ, palette.wallCreamWarm, {
      castShadow: false,
    });
  }
  for (let row = 0; row < 12; row++) {
    const by = 1.08 + row * 0.145;
    const c = row % 2 === 0 ? palette.terracotta : palette.terracottaDark;
    kit.addBox(group, 0.14, 0.13, 0.26, winX - winHalfW - 0.04, by, room.backWallZ + 0.05, c);
    kit.addBox(group, 0.14, 0.13, 0.26, winX + winHalfW + 0.04, by, room.backWallZ + 0.05, c);
  }

  // Wooden Sill & Multi-Pane Window Mullions
  kit.addBox(group, 2.24, 0.10, 0.28, winX, 1.03, room.backWallZ + 0.11, 0x6c4c30);
  kit.addBox(group, 0.07, 2.38, 0.08, winX, 2.22, room.backWallZ + 0.01, 0x5a3e26);
  kit.addBox(group, 0.04, 2.20, 0.06, winX - 0.48, 2.15, room.backWallZ + 0.01, 0x745436);
  kit.addBox(group, 0.04, 2.20, 0.06, winX + 0.48, 2.15, room.backWallZ + 0.01, 0x745436);
  kit.addBox(group, 2.02, 0.07, 0.08, winX, 2.68, room.backWallZ + 0.01, 0x5a3e26);
  kit.addBox(group, 2.02, 0.04, 0.06, winX, 2.10, room.backWallZ + 0.01, 0x745436);
  kit.addBox(group, 2.02, 0.04, 0.06, winX, 1.56, room.backWallZ + 0.01, 0x745436);

  // 6. Ceiling Planks, Rafters & Corner Timber Pillar with Stepped Corbel
  kit.addBox(group, room.width + 0.4, 0.14, room.depth, 0.15, room.height, roomCenterZ, palette.woodCeiling, {
    castShadow: false,
  });
  for (let z = -2.0; z <= 2.4; z += 0.95) {
    kit.addBox(group, room.width + 0.2, 0.18, 0.16, 0.15, room.height - 0.14, z, palette.woodBeam);
  }
  kit.addBox(group, 0.22, 3.82, 0.22, -0.32, 1.92, -2.08, palette.woodMid);
  for (let s = 0; s < 5; s++) {
    kit.addBox(group, 0.14, 0.14, 0.18, -0.45 - s * 0.08, 3.15 + s * 0.11, -2.08, 0x7c5030);
  }

  // 7. Iron Curtain Rod & Draped Pleated Cream Curtains (Left + Tied-Back Right)
  kit.addBox(group, 2.75, 0.045, 0.045, winX, 3.55, -2.02, 0x423a32, { metal: true });
  kit.addBox(group, 0.09, 0.09, 0.09, -0.24, 3.55, -2.02, 0x423a32, { metal: true });
  kit.addBox(group, 0.09, 0.09, 0.09, 2.54, 3.55, -2.02, 0x423a32, { metal: true });
  for (let f = 0; f < 4; f++) {
    kit.addBox(
      group,
      0.095,
      2.72,
      0.09,
      -0.10 + f * 0.09,
      2.15,
      -2.00 + (f % 2) * 0.04,
      f % 2 === 0 ? palette.curtainLight : 0xd0c0a2
    );
    kit.addBox(
      group,
      0.095,
      1.32,
      0.09,
      2.12 + f * 0.09,
      2.86,
      -2.00 + (f % 2) * 0.04,
      f % 2 === 0 ? palette.curtainLight : palette.curtainDark
    );
    kit.addBox(
      group,
      0.09,
      1.32,
      0.09,
      2.20 + f * 0.08,
      1.54,
      -2.00 + (f % 2) * 0.04,
      f % 2 === 0 ? palette.curtainLight : palette.curtainDark
    );
  }
  kit.addBox(group, 0.42, 0.08, 0.14, 2.34, 2.18, -1.96, 0xbca886);

  // 8. Outside Sunlit European Voxel City + Cathedral Dome + Seeded Drifting Clouds
  const city = new THREE.Group();
  group.add(city);

  // Warm golden horizon gradient sky backdrop
  kit.addBox(city, 14, 2.8, 0.1, 1.2, 1.2, -7.8, 0xf8ead0, {
    emissive: 0xf8ead0,
    emissiveIntensity: 0.6,
    castShadow: false,
    receiveShadow: false,
  });
  kit.addBox(city, 14, 2.6, 0.1, 1.2, 3.4, -7.8, 0xb8dced, {
    emissive: 0xa8d4ec,
    emissiveIntensity: 0.5,
    castShadow: false,
    receiveShadow: false,
  });

  // Pastel Cathedral Dome + Spire
  kit.addBox(city, 0.72, 1.25, 0.72, 2.25, 1.45, -5.8, 0xccc6ba, { emissive: 0xccc6ba, emissiveIntensity: 0.25, castShadow: false });
  kit.addBox(city, 0.64, 0.28, 0.64, 2.25, 2.22, -5.8, 0xb0c2c8, { emissive: 0xa4bac0, emissiveIntensity: 0.3, castShadow: false });
  kit.addBox(city, 0.44, 0.24, 0.44, 2.25, 2.46, -5.8, 0xb8cace, { emissive: 0xa8bec4, emissiveIntensity: 0.3, castShadow: false });
  kit.addBox(city, 0.10, 0.42, 0.10, 2.25, 2.74, -5.8, 0x9cb0b8, { castShadow: false });

  // Stepped Terracotta Roof European Houses
  const houses = [
    { x: 0.25, z: -4.4, w: 0.85, h: 1.55, d: 0.75, wall: 0xd8ba98, roof: 0xb4785a },
    { x: 0.95, z: -4.9, w: 0.78, h: 1.35, d: 0.72, wall: 0xdec09e, roof: 0xbc7c5c },
    { x: 1.68, z: -4.6, w: 0.92, h: 1.42, d: 0.78, wall: 0xe4c6a4, roof: 0xc07e5e },
    { x: 2.65, z: -4.8, w: 0.85, h: 1.52, d: 0.76, wall: 0xd6b896, roof: 0xb07254 },
  ];
  for (const h of houses) {
    kit.addBox(city, h.w, h.h, h.d, h.x, h.h * 0.5 + 0.1, h.z, h.wall, { emissive: h.wall, emissiveIntensity: 0.22, castShadow: false });
    kit.addBox(city, h.w + 0.1, 0.16, h.d + 0.1, h.x, h.h + 0.18, h.z, h.roof, { emissive: h.roof, emissiveIntensity: 0.2, castShadow: false });
    kit.addBox(city, h.w * 0.75, 0.14, h.d * 0.75, h.x, h.h + 0.32, h.z, h.roof, { emissive: h.roof, emissiveIntensity: 0.2, castShadow: false });
    kit.addBox(city, h.w * 0.45, 0.12, h.d * 0.45, h.x, h.h + 0.44, h.z, h.roof, { emissive: h.roof, emissiveIntensity: 0.2, castShadow: false });
    kit.addBox(city, 0.12, 0.18, 0.04, h.x - 0.18, h.h - 0.25, h.z + h.d * 0.51, 0x947a62, { castShadow: false });
    kit.addBox(city, 0.12, 0.18, 0.04, h.x + 0.18, h.h - 0.25, h.z + h.d * 0.51, 0x947a62, { castShadow: false });
  }

  // Deterministic Seeded Drifting Clouds
  const cloudSpecs = [
    { x: 0.3, y: 3.15, z: -6.4, s: 1.0 },
    { x: 1.9, y: 3.45, z: -6.8, s: 1.2 },
    { x: 1.1, y: 2.75, z: -6.9, s: 0.85 },
  ];
  for (const cs of cloudSpecs) {
    const cg = new THREE.Group();
    cg.position.set(cs.x, cs.y, cs.z);
    kit.addBox(cg, 0.85 * cs.s, 0.22 * cs.s, 0.28 * cs.s, 0, 0, 0, 0xfcf5e4, {
      emissive: 0xfcf5e4,
      emissiveIntensity: 0.55,
      castShadow: false,
      receiveShadow: false,
    });
    kit.addBox(cg, 0.48 * cs.s, 0.18 * cs.s, 0.24 * cs.s, 0.15 * cs.s, 0.14 * cs.s, 0, 0xfff9ec, {
      emissive: 0xfff9ec,
      emissiveIntensity: 0.55,
      castShadow: false,
      receiveShadow: false,
    });
    city.add(cg);
    clouds.push({
      group: cg,
      baseX: cs.x,
      speed: 0.045 + rng() * 0.025,
      phase: rng() * Math.PI * 2,
    });
  }

  // 9. Hanging Brass Lantern + Voxel Ceiling Cables
  const lantern = new THREE.Group();
  lantern.position.set(-0.95, 2.85, -1.15);
  group.add(lantern);

  for (let i = 0; i < 9; i++) {
    kit.addBox(lantern, 0.04, 0.07, 0.04, 0, 0.18 + i * 0.10, 0, 0x42362a, { metal: true });
  }
  kit.addBox(lantern, 0.22, 0.06, 0.22, 0, 0.12, 0, palette.brass, { metal: true });
  kit.addBox(lantern, 0.34, 0.07, 0.34, 0, 0.06, 0, 0xb88836, { metal: true });
  kit.addBox(lantern, 0.20, 0.24, 0.20, 0, -0.09, 0, 0xfff2bc, {
    emissive: 0xffdc78,
    emissiveIntensity: 1.2,
    castShadow: false,
  });
  for (const [cx, cz] of [
    [-0.11, -0.11],
    [0.11, -0.11],
    [-0.11, 0.11],
    [0.11, 0.11],
  ]) {
    kit.addBox(lantern, 0.03, 0.26, 0.03, cx, -0.09, cz, 0x986e2e, { metal: true });
  }
  kit.addBox(lantern, 0.24, 0.07, 0.24, 0, -0.24, 0, palette.brassDark, { metal: true });

  const lanternLight = new THREE.PointLight(0xffca66, 0.95, 5.4, 1.5);
  lanternLight.position.set(0, -0.10, 0);
  lantern.add(lanternLight);
  lights.push(lanternLight);

  // Curved Hanging Voxel Cables
  const makeCable = (p0: [number, number, number], p1: [number, number, number], p2: [number, number, number], col: number) => {
    const cg = new THREE.Group();
    const steps = 16;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const mt = 1 - t;
      const x = mt * mt * p0[0] + 2 * mt * t * p1[0] + t * t * p2[0];
      const y = mt * mt * p0[1] + 2 * mt * t * p1[1] + t * t * p2[1];
      const z = mt * mt * p0[2] + 2 * mt * t * p1[2] + t * t * p2[2];
      kit.addBox(cg, 0.032, 0.032, 0.032, x, y, z, col, { castShadow: false });
    }
    group.add(cg);
  };
  makeCable([-2.85, 3.25, 1.3], [-2.55, 2.78, 0.6], [-2.15, 3.78, -0.2], 0x222426);
  makeCable([-2.85, 3.05, 1.5], [-2.45, 2.62, 0.8], [-1.75, 3.78, -0.1], 0x363a3e);
  makeCable([1.95, 3.78, -0.8], [2.55, 3.05, 0.1], [3.15, 3.55, 1.1], 0x222426);

  // 10. Left Pinboard + Grey Blueprint Roll Bin (5 Tied Rolls)
  const pb = new THREE.Group();
  pb.position.set(-2.83, 1.88, 0.95);
  pb.rotation.y = Math.PI * 0.5;
  group.add(pb);
  kit.addBox(pb, 0.78, 0.92, 0.05, 0, 0, 0, 0x6a4428);
  kit.addBox(pb, 0.68, 0.82, 0.03, 0, 0, 0.02, 0xc2ae86);
  kit.addBox(pb, 0.20, 0.26, 0.012, -0.15, 0.16, 0.04, 0xe8d6a2);
  kit.addBox(pb, 0.22, 0.24, 0.012, 0.14, -0.08, 0.04, 0xe2ce9a);
  kit.addBox(pb, 0.16, 0.16, 0.012, -0.10, -0.20, 0.045, 0xf0d884);

  const bin = new THREE.Group();
  bin.position.set(-2.22, 0, 0.92);
  group.add(bin);
  kit.addBox(bin, 0.44, 0.68, 0.44, 0, 0.34, 0, 0x8e9496, { shininess: 35 });
  kit.addBox(bin, 0.48, 0.06, 0.48, 0, 0.68, 0, 0xa4aaac, { shininess: 45 });
  const rolls: [number, number, number, number, number][] = [
    [-0.12, 0.82, -0.08, 0.52, 0.08],
    [0.02, 0.90, -0.02, 0.64, -0.05],
    [0.12, 0.80, 0.06, 0.48, 0.12],
    [-0.08, 0.78, 0.10, 0.45, -0.09],
    [0.08, 0.84, -0.10, 0.54, 0.06],
  ];
  for (const [rx, ry, rz, rh, tilt] of rolls) {
    const rg = new THREE.Group();
    rg.position.set(rx, ry, rz);
    rg.rotation.z = tilt;
    kit.addBox(rg, 0.10, rh, 0.10, 0, 0, 0, 0xe4dcca);
    kit.addBox(rg, 0.05, 0.01, 0.05, 0, rh * 0.5 + 0.005, 0, 0x625c52);
    kit.addBox(rg, 0.11, 0.03, 0.11, 0, 0.04, 0, 0x705236);
    bin.add(rg);
  }

  // 11. Right Framed City Map + Right Cabinet with Ceramic Cup, Trailing Vine, Apothecary Bottle & Vase
  const mapGrp = new THREE.Group();
  mapGrp.position.set(2.72, 2.02, -2.14);
  group.add(mapGrp);
  kit.addBox(mapGrp, 0.86, 0.98, 0.05, 0, 0, 0, 0x6a4428);
  kit.addBox(mapGrp, 0.74, 0.86, 0.03, 0, 0, 0.02, 0xded0b2);
  kit.addBox(mapGrp, 0.28, 0.24, 0.01, -0.14, 0.14, 0.04, 0xc0bca2);
  kit.addBox(mapGrp, 0.28, 0.28, 0.01, 0.14, -0.04, 0.04, 0xccb088);
  kit.addBox(mapGrp, 0.24, 0.22, 0.01, -0.10, -0.18, 0.04, 0xc6b898);
  kit.addBox(mapGrp, 0.66, 0.02, 0.008, 0, 0.02, 0.045, 0x685842);
  kit.addBox(mapGrp, 0.02, 0.74, 0.008, -0.04, 0, 0.045, 0x685842);

  const cab = new THREE.Group();
  cab.position.set(2.58, 0, -1.62);
  group.add(cab);
  kit.addBox(cab, 1.04, 0.96, 0.66, 0, 0.48, 0, 0x7a502e);
  kit.addBox(cab, 1.12, 0.06, 0.74, 0, 0.98, 0, 0x94663e);
  kit.addBox(cab, 0.92, 0.18, 0.02, 0, 0.82, 0.335, 0x704828);
  kit.addBox(cab, 0.14, 0.03, 0.03, 0, 0.82, 0.355, 0xd0a44c, { metal: true });
  kit.addBox(cab, 0.42, 0.54, 0.02, -0.24, 0.42, 0.335, 0x6e4626);
  kit.addBox(cab, 0.42, 0.54, 0.02, 0.24, 0.42, 0.335, 0x6e4626);
  kit.addBox(cab, 0.03, 0.12, 0.03, -0.06, 0.48, 0.355, 0xd0a44c, { metal: true });
  kit.addBox(cab, 0.03, 0.12, 0.03, 0.06, 0.48, 0.355, 0xd0a44c, { metal: true });

  // Cabinet top decorations (brush cup, trailing vine, glass apothecary bottle, grey vase)
  kit.addBox(cab, 0.14, 0.18, 0.14, -0.34, 1.10, 0.05, 0x3a7e68, { shininess: 65 });
  kit.addBox(cab, 0.02, 0.18, 0.02, -0.36, 1.24, 0.04, 0x805c3e);
  kit.addBox(cab, 0.025, 0.20, 0.025, -0.31, 1.26, 0.06, 0x946c44);
  kit.addBox(cab, 0.20, 0.18, 0.20, -0.08, 1.10, -0.02, 0x865836);
  const leafPos: [number, number, number][] = [
    [-0.08, 1.25, 0],
    [-0.02, 1.34, 0.04],
    [0.06, 1.38, 0.02],
    [0.14, 1.32, 0.06],
    [0.18, 1.22, 0.08],
    [-0.14, 1.30, -0.04],
  ];
  leafPos.forEach(([lx, ly, lz], i) => {
    kit.addBox(cab, 0.12, 0.10, 0.12, lx, ly, lz, i % 2 === 0 ? 0x347c3e : 0x428e4a);
  });
  kit.addBox(cab, 0.14, 0.22, 0.14, 0.18, 1.12, 0.10, 0x80ae7a, { shininess: 130, opacity: 0.85 });
  kit.addBox(cab, 0.07, 0.06, 0.07, 0.18, 1.26, 0.10, 0x628a5e);
  kit.addBox(cab, 0.18, 0.24, 0.18, 0.38, 1.13, 0.02, 0x94a2a8, { shininess: 100 });

  return {
    id: 'room',
    group,
    hitMeshes: [],
    lights,
    getWorldBounds() {
      group.updateMatrixWorld(true);
      return new THREE.Box3().setFromObject(group);
    },
    getCameraAnchor(): CameraAnchor {
      const ov = ATELIER_PARAMS.camera.overview;
      return {
        pos: new THREE.Vector3(...ov.pos),
        look: new THREE.Vector3(...ov.look),
        fov: ov.fov,
      };
    },
    update(dt: number, elapsed: number, ctx: EntityUpdateContext) {
      if (!ctx.motionEnabled) return;
      for (const c of clouds) {
        c.group.position.x += c.speed * dt;
        if (c.group.position.x > 4.2) c.group.position.x = -1.8;
      }
      lantern.rotation.z = Math.sin(elapsed * 0.9) * 0.016;
    },
    dispose() {},
  };
}

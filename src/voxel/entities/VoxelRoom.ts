import * as THREE from 'three';
import { ATELIER_PARAMS, createSeededRng } from '../params';
import type { VoxelKit } from '../primitives';
import type { CameraAnchor, EntityUpdateContext, VoxelEntity } from '../types';

interface DriftingCloud {
  group: THREE.Group;
  speed: number;
  baseY: number;
  phase: number;
}

/**
 * Independent Sunlit Warm Atelier Room + Outside European Voxel City + Drifting Seeded Clouds
 * + Hanging Brass Lantern + Pinboard + Blueprint Bin + Side Cabinet.
 */
export function createVoxelRoom(kit: VoxelKit): VoxelEntity {
  const { room, palette, seed } = ATELIER_PARAMS;
  const rng = createSeededRng(seed ^ 0x51a9c3);

  const group = new THREE.Group();
  group.name = 'VoxelRoom';

  const lights: THREE.Light[] = [];
  const clouds: DriftingCloud[] = [];

  // 1. Warm Oak Plank Floor (y = 0 top surface)
  const roomCenterZ = room.backWallZ + room.depth / 2;
  kit.addBox(group, room.width, 0.14, room.depth, 0, -0.07, roomCenterZ, palette.woodFloor, {
    castShadow: false,
    receiveShadow: true,
  });
  for (let i = -9; i <= 9; i++) {
    kit.addBox(
      group,
      room.width,
      0.008,
      0.02,
      0,
      0.004,
      roomCenterZ + i * 0.31,
      palette.woodFloorPlank,
      { castShadow: false, receiveShadow: true }
    );
  }

  // Woven Archival Rug under workbench area (Deep Forest + Brass border)
  kit.addBox(group, 3.1, 0.014, 2.25, 0.35, 0.007, 0.35, palette.forest, {
    castShadow: false,
    receiveShadow: true,
  });
  kit.addBox(group, 2.94, 0.016, 2.09, 0.35, 0.008, 0.35, palette.forestMid, {
    castShadow: false,
    receiveShadow: true,
  });
  kit.addBox(group, 2.86, 0.017, 0.04, 0.35, 0.009, 1.35, palette.brass, {
    castShadow: false,
    receiveShadow: true,
  });
  kit.addBox(group, 2.86, 0.017, 0.04, 0.35, 0.009, -0.65, palette.brass, {
    castShadow: false,
    receiveShadow: true,
  });

  // 2. Left Wall (warm plaster + wainscot trim)
  kit.addBox(group, 0.18, room.height, room.depth, room.leftWallX, room.height / 2, roomCenterZ, palette.wallCream, {
    castShadow: false,
  });
  kit.addBox(group, 0.22, 0.14, room.depth, room.leftWallX + 0.03, 0.07, roomCenterZ, palette.woodDark);
  kit.addBox(group, 0.21, 0.08, room.depth, room.leftWallX + 0.02, 1.05, roomCenterZ, palette.wallTrim);

  // 3. Right Wall
  kit.addBox(group, 0.18, room.height, room.depth, room.rightWallX, room.height / 2, roomCenterZ, palette.wallCream, {
    castShadow: false,
  });
  kit.addBox(group, 0.22, 0.14, room.depth, room.rightWallX - 0.03, 0.07, roomCenterZ, palette.woodDark);

  // 4. Back Wall with Open Arched Window Aperture
  const winLeft = room.windowCenterX - room.windowWidth / 2;
  const winRight = room.windowCenterX + room.windowWidth / 2;
  const winTop = room.windowSillY + room.windowHeight;
  const leftSecW = winLeft - room.leftWallX;
  const rightSecW = room.rightWallX - winRight;

  // Left solid back wall segment
  kit.addBox(
    group,
    leftSecW,
    room.height,
    0.22,
    room.leftWallX + leftSecW / 2,
    room.height / 2,
    room.backWallZ,
    palette.wallCream
  );
  // Right solid back wall segment
  kit.addBox(
    group,
    rightSecW,
    room.height,
    0.22,
    winRight + rightSecW / 2,
    room.height / 2,
    room.backWallZ,
    palette.wallCream
  );
  // Under-window wall segment
  kit.addBox(
    group,
    room.windowWidth,
    room.windowSillY,
    0.22,
    room.windowCenterX,
    room.windowSillY / 2,
    room.backWallZ,
    palette.wallCream
  );
  // Above-window lintel wall
  const topWallH = room.height - winTop;
  kit.addBox(
    group,
    room.windowWidth,
    topWallH,
    0.22,
    room.windowCenterX,
    winTop + topWallH / 2,
    room.backWallZ,
    palette.wallCream
  );
  // Back wall baseboard
  kit.addBox(group, room.width, 0.14, 0.26, 0, 0.07, room.backWallZ + 0.02, palette.woodDark);

  // 5. Terracotta Brick Window Frame & Stepped Arch
  kit.addBox(group, room.windowWidth + 0.28, 0.11, 0.34, room.windowCenterX, room.windowSillY, room.backWallZ + 0.04, palette.terracotta);
  kit.addBox(group, 0.14, room.windowHeight + 0.14, 0.28, winLeft - 0.06, room.windowSillY + room.windowHeight / 2, room.backWallZ + 0.02, palette.terracotta);
  kit.addBox(group, 0.14, room.windowHeight + 0.14, 0.28, winRight + 0.06, room.windowSillY + room.windowHeight / 2, room.backWallZ + 0.02, palette.terracotta);
  kit.addBox(group, room.windowWidth + 0.28, 0.16, 0.28, room.windowCenterX, winTop + 0.06, room.backWallZ + 0.02, palette.terracottaDark);

  // Stepped brick arch corner blocks
  kit.addBox(group, 0.24, 0.22, 0.24, winLeft + 0.10, winTop - 0.09, room.backWallZ + 0.02, palette.terracotta);
  kit.addBox(group, 0.24, 0.22, 0.24, winRight - 0.10, winTop - 0.09, room.backWallZ + 0.02, palette.terracotta);

  // Mullions (wooden cross-bars)
  kit.addBox(group, 0.055, room.windowHeight, 0.06, room.windowCenterX, room.windowSillY + room.windowHeight / 2, room.backWallZ, palette.woodDark);
  kit.addBox(group, room.windowWidth, 0.055, 0.06, room.windowCenterX, room.windowSillY + room.windowHeight * 0.56, room.backWallZ, palette.woodDark);

  // Potted Succulent on Window Sill
  kit.addBox(group, 0.18, 0.15, 0.18, winRight - 0.26, room.windowSillY + 0.13, room.backWallZ + 0.06, palette.terracotta);
  kit.addBox(group, 0.12, 0.14, 0.12, winRight - 0.26, room.windowSillY + 0.24, room.backWallZ + 0.06, palette.emerald);
  kit.addBox(group, 0.08, 0.10, 0.08, winRight - 0.20, room.windowSillY + 0.23, room.backWallZ + 0.08, palette.emeraldBright);

  // 6. Ceiling Oak Beams & Hanging Brass Lantern
  for (let i = 0; i < 4; i++) {
    const zBeam = -1.35 + i * 1.18;
    kit.addBox(group, room.width, 0.16, 0.18, 0, room.height - 0.08, zBeam, palette.woodBeam);
  }
  const lanternGroup = new THREE.Group();
  lanternGroup.position.set(0.25, room.height - 0.15, -0.15);
  kit.addBox(lanternGroup, 0.03, 0.58, 0.03, 0, -0.29, 0, palette.brassDark);
  kit.addBox(lanternGroup, 0.22, 0.06, 0.22, 0, -0.58, 0, palette.brass);
  kit.addBox(lanternGroup, 0.16, 0.22, 0.16, 0, -0.71, 0, 0xffe5a8, {
    emissive: 0xffc66b,
    emissiveIntensity: 0.9,
    castShadow: false,
  });
  kit.addBox(lanternGroup, 0.22, 0.05, 0.22, 0, -0.83, 0, palette.brass);
  group.add(lanternGroup);

  const lanternLight = new THREE.PointLight(0xffd79b, 0.65, 7.5, 1.5);
  lanternLight.position.set(0, -0.72, 0);
  lanternGroup.add(lanternLight);
  lights.push(lanternLight);

  // 7. Outside Sunlit European Voxel Skyline & Seeded Drifting Clouds
  const backdrop = new THREE.Group();
  backdrop.position.set(0, 0, room.backWallZ - 2.6);
  // Distant warm buildings
  const buildings = [
    { x: -1.9, w: 0.95, h: 2.35, d: 0.9, wall: palette.cityWallA },
    { x: -0.95, w: 0.85, h: 2.85, d: 0.8, wall: palette.cityWallB },
    { x: 0.0, w: 0.95, h: 2.15, d: 0.9, wall: palette.cityWallA },
    { x: 0.95, w: 0.9, h: 2.65, d: 0.85, wall: palette.cityWallB },
    { x: 1.85, w: 1.0, h: 2.25, d: 0.9, wall: palette.cityWallA },
  ];
  for (const b of buildings) {
    kit.addBox(backdrop, b.w, b.h, b.d, b.x, b.h / 2 - 0.1, -0.6, b.wall, { castShadow: false, receiveShadow: false });
    kit.addBox(backdrop, b.w + 0.08, 0.22, b.d + 0.08, b.x, b.h + 0.01, -0.6, palette.cityRoof, { castShadow: false, receiveShadow: false });
    kit.addBox(backdrop, b.w * 0.65, 0.18, b.d * 0.65, b.x, b.h + 0.20, -0.6, palette.terracottaDark, { castShadow: false, receiveShadow: false });
    // Tiny dark windows
    for (let r = 0; r < 2; r++) {
      kit.addBox(backdrop, 0.14, 0.22, 0.04, b.x - 0.18, b.h - 0.55 - r * 0.45, -0.14, palette.forest, { castShadow: false, receiveShadow: false });
      kit.addBox(backdrop, 0.14, 0.22, 0.04, b.x + 0.18, b.h - 0.55 - r * 0.45, -0.14, palette.forest, { castShadow: false, receiveShadow: false });
    }
  }
  // Seeded drifting clouds (deterministic!)
  for (let c = 0; c < 4; c++) {
    const cg = new THREE.Group();
    const startX = -3.4 + c * 2.1 + rng() * 0.4;
    const baseY = 2.45 + rng() * 0.65;
    cg.position.set(startX, baseY, -1.6 - c * 0.22);
    kit.addBox(cg, 0.88, 0.24, 0.35, 0, 0, 0, palette.cloud, { castShadow: false, receiveShadow: false });
    kit.addBox(cg, 0.52, 0.22, 0.32, 0.12, 0.18, 0, palette.cloud, { castShadow: false, receiveShadow: false });
    backdrop.add(cg);
    clouds.push({
      group: cg,
      speed: 0.055 + rng() * 0.035,
      baseY,
      phase: rng() * Math.PI * 2,
    });
  }
  group.add(backdrop);

  // 8. Right-Wall Editorial Pinboard (Archival Risograph Research Sheets)
  const pinboard = new THREE.Group();
  pinboard.position.set(1.92, 1.88, room.backWallZ + 0.15);
  kit.addBox(pinboard, 1.38, 0.94, 0.06, 0, 0, 0, palette.woodDark);
  kit.addBox(pinboard, 1.28, 0.84, 0.04, 0, 0, 0.02, 0xc99c66);
  // Pinned Parchment & Emerald study cards
  kit.addBox(pinboard, 0.34, 0.42, 0.02, -0.36, 0.12, 0.045, palette.parchment);
  kit.addBox(pinboard, 0.28, 0.06, 0.022, -0.36, 0.26, 0.047, palette.emerald);
  kit.addBox(pinboard, 0.36, 0.36, 0.02, 0.05, 0.14, 0.045, palette.parchmentLight);
  kit.addBox(pinboard, 0.26, 0.16, 0.022, 0.05, 0.08, 0.047, palette.forest);
  kit.addBox(pinboard, 0.30, 0.38, 0.02, 0.42, 0.06, 0.045, palette.parchment);
  kit.addBox(pinboard, 0.24, 0.05, 0.022, 0.42, 0.18, 0.047, palette.brass);
  kit.addBox(pinboard, 0.56, 0.22, 0.02, -0.14, -0.22, 0.045, palette.forest);
  kit.addBox(pinboard, 0.48, 0.04, 0.022, -0.14, -0.22, 0.047, palette.brassHi);
  group.add(pinboard);

  // 9. Right Side Archival Cabinet & Blueprint Roll Bin
  const cabinet = new THREE.Group();
  cabinet.position.set(2.38, 0, -1.25);
  kit.addBox(cabinet, 0.92, 0.88, 0.52, 0, 0.44, 0, palette.woodOak);
  kit.addBox(cabinet, 0.98, 0.06, 0.58, 0, 0.90, 0, palette.woodDark);
  kit.addBox(cabinet, 0.38, 0.68, 0.04, -0.22, 0.44, 0.26, palette.woodFloor);
  kit.addBox(cabinet, 0.38, 0.68, 0.04, 0.22, 0.44, 0.26, palette.woodFloor);
  kit.addBox(cabinet, 0.04, 0.12, 0.05, -0.07, 0.48, 0.29, palette.brass);
  kit.addBox(cabinet, 0.04, 0.12, 0.05, 0.07, 0.48, 0.29, palette.brass);
  // Specimen books + Brass lamp/globe on cabinet
  kit.addBox(cabinet, 0.28, 0.07, 0.22, -0.24, 0.965, 0.02, palette.emerald);
  kit.addBox(cabinet, 0.24, 0.06, 0.20, -0.24, 1.03, 0.02, palette.parchment);
  kit.addBox(cabinet, 0.16, 0.26, 0.16, 0.24, 1.06, -0.04, palette.terracotta);
  kit.addBox(cabinet, 0.10, 0.12, 0.10, 0.24, 1.24, -0.04, palette.emeraldBright);
  group.add(cabinet);

  // Blueprint roll bin near left back corner
  const bin = new THREE.Group();
  bin.position.set(-1.32, 0, -1.35);
  kit.addBox(bin, 0.34, 0.48, 0.34, 0, 0.24, 0, palette.woodDark);
  kit.addBox(bin, 0.08, 0.66, 0.08, -0.06, 0.40, -0.04, palette.parchment, { rz: 0.08 });
  kit.addBox(bin, 0.08, 0.62, 0.08, 0.07, 0.38, 0.05, palette.emerald, { rz: -0.1 });
  kit.addBox(bin, 0.07, 0.58, 0.07, 0.01, 0.36, -0.06, palette.parchmentLight, { rx: 0.08 });
  group.add(bin);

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
        if (c.group.position.x > 4.2) c.group.position.x = -4.2;
        c.group.position.y = c.baseY + Math.sin(elapsed * 0.45 + c.phase) * 0.03;
      }
      lanternGroup.rotation.z = Math.sin(elapsed * 0.9) * 0.018;
    },
    dispose() {
      // Shared geometry/materials handled by VoxelKit.dispose()
    },
  };
}

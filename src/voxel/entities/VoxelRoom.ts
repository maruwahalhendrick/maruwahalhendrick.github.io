import * as THREE from 'three';
import { ATELIER_PARAMS, createSeededRng } from '../params';
import type { BoxSpec, VoxelKit } from '../primitives';
import type { CameraAnchor, EntityUpdateContext, VoxelEntity } from '../types';

export function createVoxelRoom(kit: VoxelKit): VoxelEntity {
  const { room, palette, seed } = ATELIER_PARAMS;
  const rng = createSeededRng(seed ^ 0x51a9c3);
  const group = new THREE.Group();
  group.name = 'VoxelRoom';

  const lights: THREE.Light[] = [];
  const clouds: { group: THREE.Group; speed: number }[] = [];
  const cz = room.backWallZ + room.depth / 2;
  const winX = room.windowCenterX;
  const noCast = { castShadow: false };
  const metal = { metal: true };

  // 1. Floor, Walls, Ceiling, Timber Pillar & Multi-Pane Window Frame
  const shell: BoxSpec[] = [
    [room.width + 0.3, 0.1, room.depth, 0.12, -0.05, cz, palette.woodFloor, noCast],
    [0.18, room.height, room.depth, room.leftWallX, room.height / 2, cz, palette.wallCream, noCast],
    [0.06, 0.16, room.depth - 0.1, room.leftWallX + 0.11, 0.08, cz, 0x6e4528],
    [0.18, room.height, room.depth, room.rightWallX, room.height / 2, cz, 0xc6b48c, noCast],
    [0.06, 0.16, room.depth - 0.1, room.rightWallX - 0.11, 0.08, cz, 0x6e4528],
    [3.1, room.height, 0.18, -1.45, room.height / 2, room.backWallZ, palette.wallCreamBack, noCast],
    [1.18, room.height, 0.18, 2.75, room.height / 2, room.backWallZ, 0xcdbb93, noCast],
    [2.15, room.windowSillY, 0.18, winX, room.windowSillY / 2, room.backWallZ, palette.wallCreamWarm, noCast],
    [2.15, 0.48, 0.18, winX, 3.68, room.backWallZ, palette.wallCreamWarm, noCast],
    [2.24, 0.1, 0.28, winX, 1.03, room.backWallZ + 0.11, 0x6c4c30],
    [0.07, 2.38, 0.08, winX, 2.22, room.backWallZ + 0.01, 0x5a3e26],
    [0.04, 2.2, 0.06, winX - 0.48, 2.15, room.backWallZ + 0.01, 0x745436],
    [0.04, 2.2, 0.06, winX + 0.48, 2.15, room.backWallZ + 0.01, 0x745436],
    [2.02, 0.07, 0.08, winX, 2.68, room.backWallZ + 0.01, 0x5a3e26],
    [2.02, 0.04, 0.06, winX, 2.1, room.backWallZ + 0.01, 0x745436],
    [2.02, 0.04, 0.06, winX, 1.56, room.backWallZ + 0.01, 0x745436],
    [room.width + 0.4, 0.14, room.depth, 0.15, room.height, cz, palette.woodCeiling, noCast],
    [0.22, 3.82, 0.22, -0.32, 1.92, -2.08, palette.woodMid],
    [2.75, 0.045, 0.045, winX, 3.55, -2.02, 0x423a32, metal],
    [0.09, 0.09, 0.09, -0.24, 3.55, -2.02, 0x423a32, metal],
    [0.09, 0.09, 0.09, 2.54, 3.55, -2.02, 0x423a32, metal],
    [0.42, 0.08, 0.14, 2.34, 2.18, -1.96, 0xbca886],
  ];
  for (let i = -12; i <= 12; i++) shell.push([0.015, 0.008, room.depth - 0.1, i * 0.26, 0.004, cz, palette.woodFloorPlank, noCast]);
  for (let z = -2; z <= 2.4; z += 0.95) shell.push([room.width + 0.2, 0.18, 0.16, 0.15, room.height - 0.14, z, palette.woodBeam]);
  for (let s = 0; s < 5; s++) shell.push([0.14, 0.14, 0.18, -0.45 - s * 0.08, 3.15 + s * 0.11, -2.08, 0x7c5030]);
  // 10-step curved brick arch + reveals
  for (let i = 0; i < 10; i++) {
    const am = ((i + 0.5) / 10) * Math.PI;
    const ax = winX + Math.cos(am) * (room.windowHalfW + 0.06);
    const ay = room.windowArchY + Math.sin(am) * 0.72;
    const fillH = Math.max(0.05, 3.46 - (ay + 0.08));
    shell.push([0.24, 0.16, 0.26, ax, ay, room.backWallZ + 0.05, i % 2 === 0 ? palette.terracotta : 0xa06e52]);
    shell.push([0.26, fillH, 0.18, ax, ay + 0.08 + fillH * 0.5, room.backWallZ, palette.wallCreamWarm, noCast]);
  }
  for (let r = 0; r < 12; r++) {
    const c = r % 2 === 0 ? palette.terracotta : palette.terracottaDark;
    const by = 1.08 + r * 0.145;
    shell.push([0.14, 0.13, 0.26, winX - room.windowHalfW - 0.04, by, room.backWallZ + 0.05, c]);
    shell.push([0.14, 0.13, 0.26, winX + room.windowHalfW + 0.04, by, room.backWallZ + 0.05, c]);
  }
  for (let f = 0; f < 4; f++) {
    const lc = f % 2 === 0 ? palette.curtainLight : 0xd0c0a2;
    const rc = f % 2 === 0 ? palette.curtainLight : palette.curtainDark;
    const zf = -2.0 + (f % 2) * 0.04;
    shell.push([0.095, 2.72, 0.09, -0.1 + f * 0.09, 2.15, zf, lc]);
    shell.push([0.095, 1.32, 0.09, 2.12 + f * 0.09, 2.86, zf, rc]);
    shell.push([0.09, 1.32, 0.09, 2.2 + f * 0.08, 1.54, zf, rc]);
  }

  // 2. Outside European Voxel City + Cathedral Dome + Sky Gradient (shared soft sun-lit emissive tier -> 1 InstancedMesh!)
  const skyEmit = { emissive: 0x3a3228, emissiveIntensity: 0.45, castShadow: false, receiveShadow: false };
  shell.push(
    [14, 2.8, 0.1, 1.2, 1.2, -7.8, 0xf8ead0, { emissive: 0xf8ead0, emissiveIntensity: 0.55, castShadow: false, receiveShadow: false }],
    [14, 2.6, 0.1, 1.2, 3.4, -7.8, 0xb8dced, { emissive: 0xa8d4ec, emissiveIntensity: 0.5, castShadow: false, receiveShadow: false }],
    [0.72, 1.25, 0.72, 2.25, 1.45, -5.8, 0xd8d2c6, skyEmit],
    [0.64, 0.28, 0.64, 2.25, 2.22, -5.8, 0xbfd0d6, skyEmit],
    [0.44, 0.24, 0.44, 2.25, 2.46, -5.8, 0xc6d8dc, skyEmit],
    [0.1, 0.42, 0.1, 2.25, 2.74, -5.8, 0xa8bcc4, skyEmit]
  );
  for (const [x, z, w, h, d, wall, roof] of [
    [0.25, -4.4, 0.85, 1.55, 0.75, 0xe4c8a8, 0xc48668],
    [0.95, -4.9, 0.78, 1.35, 0.72, 0xe8ccac, 0xcc8c6c],
    [1.68, -4.6, 0.92, 1.42, 0.78, 0xeed2b2, 0xd08e6e],
    [2.65, -4.8, 0.85, 1.52, 0.76, 0xe2c6a6, 0xc08264],
  ]) {
    shell.push(
      [w, h, d, x, h * 0.5 + 0.1, z, wall, skyEmit],
      [w + 0.1, 0.16, d + 0.1, x, h + 0.18, z, roof, skyEmit],
      [w * 0.75, 0.14, d * 0.75, x, h + 0.32, z, roof, skyEmit],
      [w * 0.45, 0.12, d * 0.45, x, h + 0.44, z, roof, skyEmit],
      [0.12, 0.18, 0.04, x - 0.18, h - 0.25, z + d * 0.51, 0x947a62, skyEmit],
      [0.12, 0.18, 0.04, x + 0.18, h - 0.25, z + d * 0.51, 0x947a62, skyEmit]
    );
  }
  // Curved ceiling voxel cables
  for (const [p0, p1, p2, col] of [
    [[-2.85, 3.25, 1.3], [-2.55, 2.78, 0.6], [-2.15, 3.78, -0.2], 0x222426],
    [[-2.85, 3.05, 1.5], [-2.45, 2.62, 0.8], [-1.75, 3.78, -0.1], 0x363a3e],
    [[1.95, 3.78, -0.8], [2.55, 3.05, 0.1], [3.15, 3.55, 1.1], 0x222426],
  ] as [[number, number, number], [number, number, number], [number, number, number], number][]) {
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      const m = 1 - t;
      shell.push([
        0.032, 0.032, 0.032,
        m * m * p0[0] + 2 * m * t * p1[0] + t * t * p2[0],
        m * m * p0[1] + 2 * m * t * p1[1] + t * t * p2[1],
        m * m * p0[2] + 2 * m * t * p1[2] + t * t * p2[2],
        col,
        noCast,
      ]);
    }
  }
  kit.addBoxes(group, shell);

  // 3. Static Left Pinboard + Right Map + Cabinet (Blueprint Bin is now independent Station 05!)
  const pb = new THREE.Group();
  pb.position.set(-2.83, 1.88, 0.95);
  pb.rotation.y = Math.PI * 0.5;
  kit.addBoxes(pb, [
    [0.78, 0.92, 0.05, 0, 0, 0, 0x6a4428],
    [0.68, 0.82, 0.03, 0, 0, 0.02, 0xc2ae86],
    [0.2, 0.26, 0.012, -0.15, 0.16, 0.04, 0xe8d6a2],
    [0.22, 0.24, 0.012, 0.14, -0.08, 0.04, 0xe2ce9a],
    [0.16, 0.16, 0.012, -0.1, -0.2, 0.045, 0xf0d884],
  ]);
  group.add(pb);

  const mapGrp = new THREE.Group();
  mapGrp.position.set(2.72, 2.02, -2.14);
  kit.addBoxes(mapGrp, [
    [0.86, 0.98, 0.05, 0, 0, 0, 0x6a4428],
    [0.74, 0.86, 0.03, 0, 0, 0.02, 0xded0b2],
    [0.28, 0.24, 0.01, -0.14, 0.14, 0.04, 0xc0bca2],
    [0.28, 0.28, 0.01, 0.14, -0.04, 0.04, 0xccb088],
    [0.24, 0.22, 0.01, -0.1, -0.18, 0.04, 0xc6b898],
    [0.66, 0.02, 0.008, 0, 0.02, 0.045, 0x685842],
    [0.02, 0.74, 0.008, -0.04, 0, 0.045, 0x685842],
  ]);
  group.add(mapGrp);

  const cab = new THREE.Group();
  cab.position.set(2.58, 0, -1.62);
  kit.addBoxes(cab, [
    [1.04, 0.96, 0.66, 0, 0.48, 0, 0x7a502e],
    [1.12, 0.06, 0.74, 0, 0.98, 0, 0x94663e],
    [0.92, 0.18, 0.02, 0, 0.82, 0.335, 0x704828],
    [0.14, 0.03, 0.03, 0, 0.82, 0.355, 0xd0a44c, metal],
    [0.42, 0.54, 0.02, -0.24, 0.42, 0.335, 0x6e4626],
    [0.42, 0.54, 0.02, 0.24, 0.42, 0.335, 0x6e4626],
    [0.03, 0.12, 0.03, -0.06, 0.48, 0.355, 0xd0a44c, metal],
    [0.03, 0.12, 0.03, 0.06, 0.48, 0.355, 0xd0a44c, metal],
    [0.14, 0.18, 0.14, -0.34, 1.1, 0.05, 0x3a7e68, { shininess: 65 }],
    [0.02, 0.18, 0.02, -0.36, 1.24, 0.04, 0x805c3e],
    [0.025, 0.2, 0.025, -0.31, 1.26, 0.06, 0x946c44],
    [0.2, 0.18, 0.2, -0.08, 1.1, -0.02, 0x865836],
    [0.12, 0.1, 0.12, -0.08, 1.25, 0, 0x347c3e],
    [0.12, 0.1, 0.12, -0.02, 1.34, 0.04, 0x428e4a],
    [0.12, 0.1, 0.12, 0.06, 1.38, 0.02, 0x347c3e],
    [0.12, 0.1, 0.12, 0.14, 1.32, 0.06, 0x428e4a],
    [0.12, 0.1, 0.12, 0.18, 1.22, 0.08, 0x347c3e],
    [0.12, 0.1, 0.12, -0.14, 1.3, -0.04, 0x428e4a],
    [0.14, 0.22, 0.14, 0.18, 1.12, 0.1, 0x80ae7a, { shininess: 130, opacity: 0.85 }],
    [0.07, 0.06, 0.07, 0.18, 1.26, 0.1, 0x628a5e],
    [0.18, 0.24, 0.18, 0.38, 1.13, 0.02, 0x94a2a8, { shininess: 100 }],
  ]);
  // Baked floor & cabinet-top contact shadows (zero dynamic shadow map cost!)
  kit.addBakedShadow(cab, 1.32, 0.90, -0.04, 0.011, 0.06, 'contact');
  kit.addBakedShadow(cab, 0.24, 0.24, -0.34, 1.014, 0.05, 'contact');
  kit.addBakedShadow(cab, 0.30, 0.28, -0.08, 1.014, -0.02, 'contact');
  kit.addBakedShadow(cab, 0.22, 0.22, 0.18, 1.014, 0.10, 'contact');
  kit.addBakedShadow(cab, 0.26, 0.26, 0.38, 1.014, 0.02, 'contact');
  group.add(cab);

  // Baked wall-edge ambient occlusion strips on wood floor
  kit.addBakedShadow(group, room.width + 0.1, 0.55, 0.12, 0.010, room.backWallZ + 0.22, 'soft');
  kit.addBakedShadow(group, 0.55, room.depth, room.leftWallX + 0.26, 0.010, cz, 'soft');
  kit.addBakedShadow(group, 0.55, room.depth, room.rightWallX - 0.26, 0.010, cz, 'soft');

  // 4. Dynamic Subtrees (Excluded from InstancedMesh bake!)
  const lantern = new THREE.Group();
  lantern.userData.dynamic = true;
  lantern.position.set(-0.95, 2.85, -1.15);
  const lanternBoxes: BoxSpec[] = [
    [0.22, 0.06, 0.22, 0, 0.12, 0, palette.brass, metal],
    [0.34, 0.07, 0.34, 0, 0.06, 0, 0xb88836, metal],
    [0.2, 0.24, 0.2, 0, -0.09, 0, 0xfff2bc, { emissive: 0xffdc78, emissiveIntensity: 1.2, castShadow: false }],
    [0.24, 0.07, 0.24, 0, -0.24, 0, palette.brassDark, metal],
    [0.03, 0.26, 0.03, -0.11, -0.09, -0.11, 0x986e2e, metal],
    [0.03, 0.26, 0.03, 0.11, -0.09, -0.11, 0x986e2e, metal],
    [0.03, 0.26, 0.03, -0.11, -0.09, 0.11, 0x986e2e, metal],
    [0.03, 0.26, 0.03, 0.11, -0.09, 0.11, 0x986e2e, metal],
  ];
  for (let i = 0; i < 9; i++) lanternBoxes.push([0.04, 0.07, 0.04, 0, 0.18 + i * 0.1, 0, 0x42362a, metal]);
  kit.addBoxes(lantern, lanternBoxes);
  kit.bakeStatic(lantern);
  const lanternLight = new THREE.PointLight(0xffca66, 0.95, 5.4, 1.5);
  lanternLight.position.set(0, -0.1, 0);
  lantern.add(lanternLight);
  lights.push(lanternLight);
  group.add(lantern);

  for (const [cx, cy, czCloud, s] of [
    [0.3, 3.15, -6.4, 1.0],
    [1.9, 3.45, -6.8, 1.2],
    [1.1, 2.75, -6.9, 0.85],
  ]) {
    const cg = new THREE.Group();
    cg.userData.dynamic = true;
    cg.position.set(cx, cy, czCloud);
    kit.addBoxes(cg, [
      [0.85 * s, 0.22 * s, 0.28 * s, 0, 0, 0, 0xfcf5e4, { emissive: 0xfcf5e4, emissiveIntensity: 0.55, castShadow: false, receiveShadow: false }],
      [0.48 * s, 0.18 * s, 0.24 * s, 0.15 * s, 0.14 * s, 0, 0xfff9ec, { emissive: 0xfff9ec, emissiveIntensity: 0.55, castShadow: false, receiveShadow: false }],
    ]);
    kit.bakeStatic(cg);
    group.add(cg);
    clouds.push({ group: cg, speed: 0.045 + rng() * 0.025 });
  }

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
      return { pos: new THREE.Vector3(...ov.pos), look: new THREE.Vector3(...ov.look), fov: ov.fov };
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

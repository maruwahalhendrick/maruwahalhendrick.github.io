import * as THREE from 'three';
import { ATELIER_PARAMS } from '../params';
import type { BoxSpec, VoxelKit } from '../primitives';
import type { CameraAnchor, VoxelEntity } from '../types';

export function createWorkbench(kit: VoxelKit): VoxelEntity {
  const { desk, chair, palette } = ATELIER_PARAMS;
  const group = new THREE.Group();
  group.name = 'Workbench';
  group.position.set(...desk.pos);
  group.rotation.y = desk.rotY;

  // Walnut Wood-Grain PBR Tabletop (catches warm golden-hour sheen!)
  const deskTop = new THREE.Mesh(
    kit.trackGeometry(new THREE.BoxGeometry(desk.width, desk.topThickness, desk.depth)),
    kit.getPbrMaterial('woodWalnut')
  );
  deskTop.position.set(0, 0.82, 0);
  group.add(deskTop);

  const boxes: BoxSpec[] = [
    [desk.width - 0.03, 0.006, 0.015, 0, 0.866, -0.22, 0x603a20, { castShadow: false }],
    [desk.width - 0.03, 0.006, 0.015, 0, 0.866, 0.22, 0x603a20, { castShadow: false }],
    [0.42, 0.78, 1.16, -1.25, 0.39, 0, palette.woodDark],
    [0.34, 0.24, 0.03, -1.25, 0.56, 0.59, 0x422616],
    [0.34, 0.24, 0.03, -1.25, 0.26, 0.59, 0x422616],
    [0.1, 0.025, 0.03, -1.25, 0.56, 0.615, palette.brass, { metal: true }],
    [0.1, 0.025, 0.03, -1.25, 0.26, 0.615, palette.brass, { metal: true }],
    [0.12, 0.78, 0.12, 1.32, 0.39, -0.52, 0x56321c],
    [0.12, 0.78, 0.12, 1.32, 0.39, 0.52, 0x56321c],
    [2.55, 0.12, 0.08, 0.04, 0.72, -0.54, 0x4e2e18],
    [1.62, 0.014, 0.86, -0.14, 0.872, 0.04, palette.cuttingMat, { castShadow: false }],
  ];
  for (let gx = -5; gx <= 5; gx++) boxes.push([0.008, 0.003, 0.8, -0.14 + gx * 0.14, 0.88, 0.04, palette.cuttingGrid, { castShadow: false }]);
  for (let gz = -2; gz <= 2; gz++) boxes.push([1.56, 0.003, 0.008, -0.14, 0.88, 0.04 + gz * 0.16, palette.cuttingGrid, { castShadow: false }]);
  kit.addBoxes(group, boxes);

  const chairGroup = new THREE.Group();
  chairGroup.position.set(...chair.deskLocalPos);
  chairGroup.rotation.y = chair.deskLocalRotY;
  kit.addBoxes(chairGroup, [
    [chair.seatWidth, 0.06, chair.seatDepth, 0, chair.seatY, 0, 0x6e3e28],
    [0.52, chair.backHeight, 0.06, 0, 0.94, -0.24, 0x703e2a],
    [0.34, 0.66, 0.07, 0, 0.94, -0.23, 0x562e1e],
    [0.06, chair.seatY, 0.06, -0.22, chair.seatY / 2, -0.2, 0x58301e],
    [0.06, chair.seatY, 0.06, 0.22, chair.seatY / 2, -0.2, 0x58301e],
    [0.06, chair.seatY, 0.06, -0.22, chair.seatY / 2, 0.2, 0x58301e],
    [0.06, chair.seatY, 0.06, 0.22, chair.seatY / 2, 0.2, 0x58301e],
  ]);
  kit.addBakedShadow(chairGroup, 0.88, 0.86, 0, 0.012, 0.08, 'contact');
  group.add(chairGroup);

  // Baked floor occlusion pool under the Walnut Workbench + drawer pedestal + right legs
  kit.addBakedShadow(group, desk.width + 0.38, desk.depth + 0.34, -0.06, 0.011, 0.06, 'soft');
  kit.addBakedShadow(group, 0.66, 1.38, -1.25, 0.013, 0.02, 'contact');
  kit.addBakedShadow(group, 0.32, 0.32, 1.32, 0.013, -0.52, 'contact');
  kit.addBakedShadow(group, 0.32, 0.32, 1.32, 0.013, 0.52, 'contact');

  return {
    id: 'workbench',
    group,
    hitMeshes: [],
    lights: [],
    getWorldBounds() {
      group.updateMatrixWorld(true);
      return new THREE.Box3().setFromObject(group);
    },
    getCameraAnchor(): CameraAnchor {
      const ov = ATELIER_PARAMS.camera.overview;
      return { pos: new THREE.Vector3(...ov.pos), look: new THREE.Vector3(...ov.look), fov: ov.fov };
    },
    dispose() {},
  };
}

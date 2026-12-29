import * as THREE from 'three';
import { ATELIER_PARAMS } from '../params';
import type { VoxelKit } from '../primitives';
import type { CameraAnchor, VoxelEntity } from '../types';

/**
 * Independent Reference-Grade Walnut Workbench, Gridded Emerald Cutting Mat
 * & Studio Chair seated BEHIND desk facing +Z toward the camera!
 */
export function createWorkbench(kit: VoxelKit): VoxelEntity {
  const { desk, chair, palette } = ATELIER_PARAMS;
  const group = new THREE.Group();
  group.name = 'Workbench';
  group.position.set(...desk.pos);
  group.rotation.y = desk.rotY;

  // 1. Thick Walnut Tabletop (top surface sits strictly at y = desk.topY)
  kit.addBox(group, desk.width, desk.topThickness, desk.depth, 0, 0.82, 0, palette.woodOak);
  // Subtle wood plank seam lines
  kit.addBox(group, desk.width - 0.03, 0.006, 0.015, 0, 0.866, -0.22, 0x603a20, { castShadow: false });
  kit.addBox(group, desk.width - 0.03, 0.006, 0.015, 0, 0.866, 0.22, 0x603a20, { castShadow: false });

  // Left Drawer Pedestal + Right Walnut Legs + Back Stretcher
  kit.addBox(group, 0.42, 0.78, 1.16, -1.25, 0.39, 0, palette.woodDark);
  kit.addBox(group, 0.34, 0.24, 0.03, -1.25, 0.56, 0.59, 0x422616);
  kit.addBox(group, 0.34, 0.24, 0.03, -1.25, 0.26, 0.59, 0x422616);
  kit.addBox(group, 0.10, 0.025, 0.03, -1.25, 0.56, 0.615, palette.brass, { metal: true });
  kit.addBox(group, 0.10, 0.025, 0.03, -1.25, 0.26, 0.615, palette.brass, { metal: true });

  kit.addBox(group, 0.12, 0.78, 0.12, 1.32, 0.39, -0.52, 0x56321c);
  kit.addBox(group, 0.12, 0.78, 0.12, 1.32, 0.39, 0.52, 0x56321c);
  kit.addBox(group, 2.55, 0.12, 0.08, 0.04, 0.72, -0.54, 0x4e2e18);

  // 2. Iconic Emerald Green Cutting Mat with Mint Grid Lines
  const cmW = 1.62;
  const cmD = 0.86;
  kit.addBox(group, cmW, 0.014, cmD, -0.14, 0.872, 0.04, palette.cuttingMat, { castShadow: false });
  for (let gx = -5; gx <= 5; gx++) {
    kit.addBox(group, 0.008, 0.003, cmD - 0.06, -0.14 + gx * 0.14, 0.880, 0.04, palette.cuttingGrid, {
      castShadow: false,
    });
  }
  for (let gz = -2; gz <= 2; gz++) {
    kit.addBox(group, cmW - 0.06, 0.003, 0.008, -0.14, 0.880, 0.04 + gz * 0.16, palette.cuttingGrid, {
      castShadow: false,
    });
  }

  // 3. Studio Chair BEHIND Desk (facing +Z toward camera!)
  const chairGroup = new THREE.Group();
  chairGroup.name = 'StudioChair';
  chairGroup.position.set(...chair.deskLocalPos);
  chairGroup.rotation.y = chair.deskLocalRotY;

  kit.addBox(chairGroup, chair.seatWidth, 0.06, chair.seatDepth, 0, chair.seatY, 0, 0x6e3e28);
  kit.addBox(chairGroup, 0.52, chair.backHeight, 0.06, 0, 0.94, -0.24, 0x703e2a);
  kit.addBox(chairGroup, 0.34, 0.66, 0.07, 0, 0.94, -0.23, 0x562e1e);
  for (const [lx, lz] of [
    [-0.22, -0.20],
    [0.22, -0.20],
    [-0.22, 0.20],
    [0.22, 0.20],
  ]) {
    kit.addBox(chairGroup, 0.06, chair.seatY, 0.06, lx, chair.seatY / 2, lz, 0x58301e);
  }
  group.add(chairGroup);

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
      return {
        pos: new THREE.Vector3(...ov.pos),
        look: new THREE.Vector3(...ov.look),
        fov: ov.fov,
      };
    },
    dispose() {},
  };
}

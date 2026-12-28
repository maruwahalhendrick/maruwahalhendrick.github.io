import * as THREE from 'three';
import { ATELIER_PARAMS } from '../params';
import type { VoxelKit } from '../primitives';
import type { CameraAnchor, VoxelEntity } from '../types';

/**
 * Independent Oak Workbench & Drafting Chair.
 * All dimensions and heights derive strictly from ATELIER_PARAMS.desk & ATELIER_PARAMS.chair
 * so props and the full-body Armored Warrior align flush with zero floating gaps.
 */
export function createWorkbench(kit: VoxelKit): VoxelEntity {
  const { desk, chair, palette } = ATELIER_PARAMS;
  const group = new THREE.Group();
  group.name = 'Workbench';
  group.position.set(...desk.pos);

  // 1. Solid Oak Tabletop (top surface sits strictly at y = desk.topY)
  const topCenterY = desk.topY - desk.topThickness / 2;
  kit.addBox(group, desk.width, desk.topThickness, desk.depth, 0, topCenterY, 0, palette.woodOak);
  // Under-apron rail
  kit.addBox(group, desk.width - 0.16, 0.08, desk.depth - 0.16, 0, desk.topY - desk.topThickness - 0.04, 0, palette.woodDark);

  // Desk Blotter Pad (Archival Deep Forest leather mat centered on desk)
  kit.addBox(group, 1.18, 0.012, 0.62, 0.02, desk.topY + 0.006, 0.02, palette.forest, {
    castShadow: false,
  });
  kit.addBox(group, 1.14, 0.014, 0.58, 0.02, desk.topY + 0.007, 0.02, palette.forestMid, {
    castShadow: false,
  });

  // 2. Four Heavy Oak Legs reaching floor y = 0
  const legH = desk.topY - desk.topThickness;
  const lx = desk.width / 2 - desk.legInsetX;
  const lz = desk.depth / 2 - desk.legInsetZ;
  const legCoords: [number, number][] = [
    [-lx, -lz],
    [lx, -lz],
    [-lx, lz],
    [lx, lz],
  ];
  for (const [x, z] of legCoords) {
    kit.addBox(group, 0.095, legH, 0.095, x, legH / 2, z, palette.woodDark);
  }

  // Right-side Drawer Pedestal tucked under right desk leg (gives open knee space in center!)
  const drawerW = 0.52;
  const drawerH = legH - 0.04;
  kit.addBox(group, drawerW, drawerH, desk.depth - 0.18, lx - drawerW / 2 - 0.02, drawerH / 2 + 0.02, 0, palette.woodOak);
  for (let d = 0; d < 3; d++) {
    const dy = 0.15 + d * 0.21;
    kit.addBox(group, drawerW - 0.06, 0.17, 0.03, lx - drawerW / 2 - 0.02, dy, (desk.depth - 0.18) / 2 + 0.015, palette.woodFloor);
    kit.addBox(group, 0.14, 0.028, 0.04, lx - drawerW / 2 - 0.02, dy, (desk.depth - 0.18) / 2 + 0.04, palette.brass);
  }

  // 3. Drafting Chair (independent child positioned by ATELIER_PARAMS.chair)
  const chairGroup = new THREE.Group();
  chairGroup.name = 'DraftingChair';
  chairGroup.position.set(...chair.offsetFromDesk);

  // Four legs reaching y = 0 cleanly
  const clx = chair.seatWidth / 2 - 0.05;
  const clz = chair.seatDepth / 2 - 0.05;
  const chairLegs: [number, number][] = [
    [-clx, -clz],
    [clx, -clz],
    [-clx, clz],
    [clx, clz],
  ];
  for (const [x, z] of chairLegs) {
    kit.addBox(chairGroup, 0.055, chair.seatY, 0.055, x, chair.seatY / 2, z, palette.woodDark);
  }
  // Cross stretchers
  kit.addBox(chairGroup, chair.seatWidth - 0.10, 0.035, 0.035, 0, 0.16, clz, palette.woodDark);
  kit.addBox(chairGroup, 0.035, 0.035, chair.seatDepth - 0.10, -clx, 0.16, 0, palette.woodDark);
  kit.addBox(chairGroup, 0.035, 0.035, chair.seatDepth - 0.10, clx, 0.16, 0, palette.woodDark);

  // Seat slab + Emerald archival cushion (top of cushion = chair.seatY + 0.045)
  kit.addBox(chairGroup, chair.seatWidth, 0.05, chair.seatDepth, 0, chair.seatY, 0, palette.woodOak);
  kit.addBox(chairGroup, chair.seatWidth - 0.06, 0.045, chair.seatDepth - 0.06, 0, chair.seatY + 0.035, 0, palette.tunicForest);

  // Backrest uprights + curved slats (positioned behind warrior's back at +clz)
  kit.addBox(chairGroup, 0.055, chair.backHeight, 0.055, -clx, chair.seatY + chair.backHeight / 2, clz, palette.woodDark);
  kit.addBox(chairGroup, 0.055, chair.backHeight, 0.055, clx, chair.seatY + chair.backHeight / 2, clz, palette.woodDark);
  kit.addBox(chairGroup, chair.seatWidth - 0.04, 0.12, 0.045, 0, chair.seatY + chair.backHeight - 0.08, clz, palette.woodOak);
  kit.addBox(chairGroup, chair.seatWidth - 0.08, 0.09, 0.04, 0, chair.seatY + chair.backHeight * 0.48, clz, palette.woodOak);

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

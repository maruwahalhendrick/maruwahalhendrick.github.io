import * as THREE from 'three';
import { ATELIER_PARAMS } from '../params';
import type { VoxelKit } from '../primitives';
import type { AtelierManifest, CameraAnchor, VoxelEntity } from '../types';

/**
 * Independent Modular Station 05 ('notebooks'):
 * Architectural Blueprint Roll Bin holding Colab & Kaggle `.ipynb` self-hosted endpoint scrolls,
 * positioned clearly in the left foreground between the Archive Bookshelf and Walnut Workbench.
 */
export function createBlueprintNotebooksBin(
  kit: VoxelKit,
  manifest: AtelierManifest
): VoxelEntity {
  const { palette } = ATELIER_PARAMS;
  const group = new THREE.Group();
  group.name = 'BlueprintNotebooksBin';
  group.position.set(-1.66, 0, 0.66);
  group.rotation.y = 0.28;

  // Brushed-steel architectural bin body + rim + brass accent strap
  kit.addBoxes(group, [
    [0.42, 0.62, 0.42, 0, 0.31, 0, 0x7e868a, { shininess: 45 }],
    [0.46, 0.055, 0.46, 0, 0.62, 0, 0x9aa2a6, { metal: true }],
    [0.44, 0.04, 0.44, 0, 0.14, 0, 0x52585c, { metal: true }],
    [0.14, 0.04, 0.02, 0, 0.46, 0.215, palette.brassHi, { metal: true }],
    [0.032, 0.032, 0.018, 0.11, 0.46, 0.218, 0x42f592, { emissive: 0x42f592, emissiveIntensity: 1.1, castShadow: false }],
  ]);

  // 5 Blueprint Scrolls (each represents runnable Colab / Kaggle endpoint notebooks!)
  const rolls: [number, number, number, number, number, number][] = [
    [-0.11, 0.78, -0.07, 0.50, 0.09, palette.emerald],
    [0.01, 0.86, -0.02, 0.62, -0.05, palette.brassHi],
    [0.11, 0.76, 0.06, 0.46, 0.12, palette.emerald],
    [-0.07, 0.74, 0.09, 0.44, -0.09, 0x2e6478],
    [0.08, 0.80, -0.09, 0.52, 0.06, palette.brassHi],
  ];
  for (const [rx, ry, rz, rh, tilt, ribbonCol] of rolls) {
    const rg = new THREE.Group();
    rg.position.set(rx, ry, rz);
    rg.rotation.z = tilt;
    kit.addBoxes(rg, [
      [0.096, rh, 0.096, 0, 0, 0, 0xebe3d0],
      [0.048, 0.012, 0.048, 0, rh * 0.5 + 0.005, 0, 0x5c5448, { castShadow: false }],
      [0.106, 0.034, 0.106, 0, 0.06, 0, ribbonCol],
    ]);
    group.add(rg);
  }

  // Subtle floating status badge if notebooks exist or protocol-ready
  const nbCount = manifest.notebooks.length;
  if (nbCount > 0) {
    kit.addBox(group, 0.04, 0.04, 0.02, -0.11, 0.46, 0.218, 0xf6cc4e, {
      emissive: 0xf6cc4e,
      emissiveIntensity: 1.0,
      castShadow: false,
    });
  }

  const hitMesh = kit.createAutoHitbox(group, 'notebooks', [0.08, 0.08, 0.08]);
  kit.addBakedShadow(group, 0.64, 0.64, 0.02, 0.012, 0.04, 'contact');

  return {
    id: 'blueprint-notebooks-bin',
    zoneId: 'notebooks',
    group,
    hitMeshes: [hitMesh],
    lights: [],
    getWorldBounds() {
      group.updateMatrixWorld(true);
      return new THREE.Box3().setFromObject(group);
    },
    getCameraAnchor(): CameraAnchor {
      group.updateMatrixWorld(true);
      const center = new THREE.Vector3(0, 0.62, 0).applyMatrix4(group.matrixWorld);
      return {
        pos: center.clone().add(new THREE.Vector3(0.68, 0.54, 1.56)),
        look: center.clone().add(new THREE.Vector3(-0.04, 0.04, -0.04)),
        fov: 40,
      };
    },
    dispose() {},
  };
}

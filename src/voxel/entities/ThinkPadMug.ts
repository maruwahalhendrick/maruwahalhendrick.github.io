import * as THREE from 'three';
import { ATELIER_PARAMS, deskLocalToWorld } from '../params';
import type { VoxelKit } from '../primitives';
import type {
  AtelierManifest,
  CameraAnchor,
  EntityUpdateContext,
  ThinkPadScreenPage,
  VoxelEntity,
} from '../types';

function drawThinkPadScreen(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  page: ThinkPadScreenPage,
  elapsed: number
): void {
  ctx.fillStyle = '#0D1714';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#1E3A2F';
  ctx.fillRect(0, 0, w, 28);
  ctx.fillStyle = page.accentHex;
  ctx.font = 'bold 12px monospace';
  ctx.fillText(`> ${page.kicker}`, 10, 18);

  const blink = Math.floor(elapsed * 2.5) % 2 === 0;
  ctx.fillStyle = blink ? '#5CF2A0' : '#086B3E';
  ctx.fillRect(w - 20, 9, 10, 10);

  ctx.fillStyle = '#EBE4D2';
  ctx.font = 'bold 15px monospace';
  ctx.fillText(page.title, 12, 52);

  ctx.fillStyle = '#D49A3A';
  ctx.fillRect(12, 60, w - 24, 2);

  ctx.font = '12.5px monospace';
  page.lines.forEach((line, idx) => {
    ctx.fillStyle = idx === 0 ? '#F4BE6C' : '#4AE396';
    ctx.fillText(line, 12, 84 + idx * 24);
  });

  // Live animated bar graph in bottom right
  for (let b = 0; b < 6; b++) {
    const bh = 8 + Math.floor((Math.sin(elapsed * 4.5 + b * 1.1) * 0.5 + 0.5) * 24);
    ctx.fillStyle = b === 5 ? '#F4BE6C' : '#34D399';
    ctx.fillRect(w - 64 + b * 9, h - 14 - bh, 6, bh);
  }
}

/**
 * Independent Reference-Grade Station 03 ('thinkpad'):
 * - Matte Charcoal ThinkPad E430 facing the Warrior (-Z) with 36 individual keys (4x9),
 *   glowing Red TrackPoint, red ThinkPad lid LED on the back facing Overview,
 *   live 12 Hz terminal display, and Over-the-Shoulder camera anchor!
 * - White Ceramic Coffee Mug (shininess: 80) + 6 rising voxel steam cubes!
 */
export function createThinkPadMug(
  kit: VoxelKit,
  manifest: AtelierManifest
): VoxelEntity {
  const { desk, stations, palette } = ATELIER_PARAMS;

  const group = new THREE.Group();
  group.name = 'ThinkPadAndMug';
  const [wx, wy, wz] = deskLocalToWorld(...stations.thinkpadDeskLocal);
  group.position.set(wx, wy, wz);
  group.rotation.y = desk.rotY;

  // 1. ThinkPad Matte Charcoal Chassis
  const tp = new THREE.Group();
  tp.rotation.y = 0.04;
  group.add(tp);

  kit.addBox(tp, 0.62, 0.04, 0.44, 0, 0.02, 0, palette.thinkpadBody, { shininess: 48 });

  // 36 physical voxel keys (4 rows x 9 columns)
  const keys: { mesh: THREE.Mesh; baseY: number }[] = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 9; c++) {
      const kx = -0.23 + c * 0.058;
      const kz = -0.10 + r * 0.056;
      const isSpace = r === 0 && c >= 3 && c <= 5;
      const km = kit.addBox(
        tp,
        0.048,
        0.016,
        0.044,
        kx,
        0.045,
        kz,
        isSpace ? palette.thinkpadSpace : palette.thinkpadKey,
        { shininess: 30 }
      );
      keys.push({ mesh: km, baseY: 0.045 });
    }
  }

  // Iconic Glowing Red TrackPoint
  kit.addBox(tp, 0.032, 0.022, 0.032, 0, 0.055, 0.01, palette.trackpointRed, {
    emissive: 0xcc2222,
    emissiveIntensity: 0.7,
  });

  // Hinged Lid at +Z (0.21) facing -Z (toward Armored Warrior & Over-the-Shoulder camera!)
  const lid = new THREE.Group();
  lid.position.set(0, 0.035, 0.21);
  lid.rotation.x = 0.22;
  tp.add(lid);

  kit.addBox(lid, 0.62, 0.42, 0.028, 0, 0.21, 0.015, palette.thinkpadBody, { shininess: 65 });
  // Glowing red ThinkPad LED dot on the back of the lid (visible in Overview!)
  kit.addBox(lid, 0.028, 0.028, 0.008, 0.22, 0.34, 0.032, 0xee3333, {
    emissive: 0xee3333,
    emissiveIntensity: 0.9,
  });

  // Live 12 Hz Terminal Screen facing -Z (toward Warrior)
  const screenTex = kit.createCanvasTexture(384, 240);
  const screenGeo = kit.trackGeometry(new THREE.PlaneGeometry(0.55, 0.35));
  const screenMat = kit.trackMaterial(new THREE.MeshBasicMaterial({ map: screenTex.texture }));
  const scrPlane = new THREE.Mesh(screenGeo, screenMat);
  scrPlane.position.set(0, 0.21, -0.002);
  scrPlane.rotation.y = Math.PI;
  lid.add(scrPlane);

  const screenLight = new THREE.PointLight(0x4ae396, 0.38, 1.5, 1.8);
  screenLight.position.set(0, 0.21, -0.18);
  lid.add(screenLight);

  // 2. White Ceramic Coffee Mug + 6 Rising Voxel Steam Cubes
  const mugOffX = stations.mugDeskLocal[0] - stations.thinkpadDeskLocal[0];
  const mugOffZ = stations.mugDeskLocal[2] - stations.thinkpadDeskLocal[2];
  const mug = new THREE.Group();
  mug.position.set(mugOffX, 0, mugOffZ);
  group.add(mug);

  kit.addBox(mug, 0.15, 0.18, 0.15, 0, 0.09, 0, palette.ceramicMug, { shininess: 80 });
  kit.addBox(mug, 0.11, 0.01, 0.11, 0, 0.182, 0, palette.coffee, { shininess: 100 });
  kit.addBox(mug, 0.05, 0.028, 0.032, 0.095, 0.13, 0, 0xe0dace);
  kit.addBox(mug, 0.028, 0.08, 0.032, 0.11, 0.09, 0, 0xe0dace);
  kit.addBox(mug, 0.05, 0.028, 0.032, 0.095, 0.05, 0, 0xe0dace);

  const steams: { mesh: THREE.Mesh; phase: number }[] = [];
  for (let i = 0; i < 6; i++) {
    const s = kit.addBox(mug, 0.036, 0.036, 0.036, (i % 2 - 0.5) * 0.05, 0.22 + i * 0.06, 0, 0xf8f4ec, {
      emissive: 0xf8f4ec,
      emissiveIntensity: 0.35,
      opacity: 0.45,
      castShadow: false,
      receiveShadow: false,
    });
    steams.push({ mesh: s, phase: i * 1.05 });
  }

  const hitMesh = kit.createAutoHitbox(group, 'thinkpad', [0.06, 0.06, 0.06]);

  if (manifest.thinkpadPages[0]) {
    drawThinkPadScreen(screenTex.ctx, 384, 240, manifest.thinkpadPages[0], 0);
    screenTex.texture.needsUpdate = true;
  }

  let lastPageIdx = 0;

  return {
    id: 'thinkpad-workstation',
    zoneId: 'thinkpad',
    group,
    hitMeshes: [hitMesh],
    lights: [screenLight],
    getWorldBounds() {
      group.updateMatrixWorld(true);
      return new THREE.Box3().setFromObject(group);
    },
    getCameraAnchor(): CameraAnchor {
      // Clear Over-the-Shoulder framing above Warrior's right pauldron -> full terminal + 10 fingers!
      group.updateMatrixWorld(true);
      const lookWorld = new THREE.Vector3(0.04, 0.16, 0.10).applyMatrix4(group.matrixWorld);
      const posWorld = new THREE.Vector3(-0.62, 0.74, -0.70).applyMatrix4(group.matrixWorld);
      return {
        pos: posWorld,
        look: lookWorld,
        fov: 36,
      };
    },
    update(_dt: number, elapsed: number, ctx: EntityUpdateContext) {
      const pages = manifest.thinkpadPages;
      const pageIdx = pages.length > 0 ? ctx.thinkpadPageIndex % pages.length : 0;
      if (pages[pageIdx] && (ctx.textureTick || pageIdx !== lastPageIdx)) {
        lastPageIdx = pageIdx;
        drawThinkPadScreen(screenTex.ctx, 384, 240, pages[pageIdx], elapsed);
        screenTex.texture.needsUpdate = true;
      }

      const activeKey = Math.floor(elapsed * 10.5) % keys.length;
      const typingActive = ctx.motionEnabled && (ctx.activeZone === 'overview' || ctx.activeZone === 'thinkpad');
      for (let i = 0; i < keys.length; i++) {
        keys[i].mesh.position.y =
          typingActive && (i === activeKey || i === (activeKey + 7) % keys.length)
            ? keys[i].baseY - 0.007
            : keys[i].baseY;
      }

      if (ctx.motionEnabled) {
        for (const st of steams) {
          const cycle = (elapsed * 0.42 + st.phase * 0.16) % 1;
          st.mesh.position.y = 0.20 + cycle * 0.32;
          st.mesh.position.x = Math.sin(elapsed * 1.9 + st.phase) * 0.032;
          st.mesh.position.z = Math.cos(elapsed * 1.5 + st.phase) * 0.022;
          const sc = 0.034 * (1 - cycle * 0.55);
          st.mesh.scale.set(sc, sc, sc);
        }
      }
    },
    dispose() {},
  };
}

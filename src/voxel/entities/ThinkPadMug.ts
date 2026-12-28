import * as THREE from 'three';
import { ATELIER_PARAMS } from '../params';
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
  // Deep Forest terminal display matching Archival Risograph brand
  ctx.fillStyle = '#07170E';
  ctx.fillRect(0, 0, w, h);

  // Subtle CRT scanline grid
  ctx.fillStyle = 'rgba(235, 228, 210, 0.04)';
  for (let y = 0; y < h; y += 4) {
    ctx.fillRect(0, y, w, 1);
  }

  // Top terminal status bar
  ctx.fillStyle = '#0E2B1A';
  ctx.fillRect(0, 0, w, 26);
  ctx.fillStyle = page.accentHex;
  ctx.font = 'bold 12px monospace';
  ctx.fillText(page.kicker, 10, 17);

  // Live blinking indicator dot
  const blink = Math.floor(elapsed * 2.5) % 2 === 0;
  ctx.fillStyle = blink ? '#27E084' : '#086B3E';
  ctx.fillRect(w - 20, 8, 10, 10);

  // Main headline
  ctx.fillStyle = '#EBE4D2';
  ctx.font = 'bold 16px monospace';
  ctx.fillText(page.title, 12, 50);

  ctx.fillStyle = '#B78946';
  ctx.fillRect(12, 58, w - 24, 2);

  // Real telemetry lines
  ctx.font = '13px monospace';
  page.lines.forEach((line, idx) => {
    ctx.fillStyle = idx === 0 ? page.accentHex : '#DFD7C3';
    ctx.fillText(line, 12, 82 + idx * 24);
  });

  // Live scrolling CPU core load bar at bottom
  const barY = h - 28;
  ctx.fillStyle = 'rgba(235, 228, 210, 0.14)';
  ctx.fillRect(12, barY, w - 24, 12);
  const pulse = 0.52 + 0.34 * Math.sin(elapsed * 2.2);
  ctx.fillStyle = '#086B3E';
  ctx.fillRect(12, barY, (w - 24) * pulse, 12);
  ctx.fillStyle = '#EBE4D2';
  ctx.font = 'bold 10px monospace';
  ctx.fillText('CPU0+1 PINNED // 0 MB IDLE PROXY', 18, barY + 10);
}

/**
 * Independent Station 03 ('thinkpad'): Voxel ThinkPad E430 Workstation
 * with red TrackPoint, 24 individually depressible voxel keys, throttled 12 Hz
 * live benchmark terminal display, and Ceramic Coffee Mug with rising steam.
 */
export function createThinkPadMug(
  kit: VoxelKit,
  manifest: AtelierManifest
): VoxelEntity {
  const { desk, stations, palette } = ATELIER_PARAMS;

  const group = new THREE.Group();
  group.name = 'ThinkPadAndMug';
  group.position.set(
    desk.pos[0] + stations.thinkpadOffset[0],
    desk.topY + 0.012, // sits flush on desk blotter pad
    desk.pos[2] + stations.thinkpadOffset[2]
  );

  // ---------------------------------------------------------------------------
  // 1. THINKPAD E430 CHASSIS, TRACKPOINT & 24 ARTICULATED KEYS
  // ---------------------------------------------------------------------------
  const laptop = new THREE.Group();
  group.add(laptop);

  // Base chassis
  kit.addBox(laptop, 0.56, 0.032, 0.38, 0, 0.016, 0, palette.thinkpadBody);
  // Palm rest trim & touchpad
  kit.addBox(laptop, 0.16, 0.006, 0.095, 0, 0.033, 0.125, 0x262c2a, { castShadow: false });
  // Red TrackPoint click buttons
  kit.addBox(laptop, 0.045, 0.007, 0.018, -0.05, 0.034, 0.068, palette.thinkpadKey, { castShadow: false });
  kit.addBox(laptop, 0.045, 0.007, 0.018, 0.05, 0.034, 0.068, palette.thinkpadKey, { castShadow: false });
  kit.addBox(laptop, 0.036, 0.008, 0.018, 0, 0.034, 0.068, palette.trackpointRed, { castShadow: false });

  // 24 physical voxel keys (3 rows × 8 columns)
  const keys: { mesh: THREE.Mesh; baseY: number }[] = [];
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 8; col++) {
      const kx = -0.21 + col * 0.06;
      const kz = -0.10 + row * 0.052;
      const keyMesh = kit.addBox(laptop, 0.048, 0.012, 0.042, kx, 0.036, kz, palette.thinkpadKey, {
        castShadow: false,
      });
      keys.push({ mesh: keyMesh, baseY: 0.036 });
    }
  }
  // Iconic red TrackPoint nub centered in keyboard
  kit.addBox(laptop, 0.022, 0.018, 0.022, 0.0, 0.040, -0.048, palette.trackpointRed, {
    emissive: 0x771108,
    emissiveIntensity: 0.4,
    castShadow: false,
  });

  // Hinged Display Lid tilted cleanly toward Warrior
  const lid = new THREE.Group();
  lid.position.set(0, 0.032, -0.185);
  lid.rotation.x = -0.22;
  laptop.add(lid);

  kit.addBox(lid, 0.56, 0.36, 0.024, 0, 0.18, 0, palette.thinkpadBody);
  // Subtle red ThinkPad LED dot on back of lid
  kit.addBox(lid, 0.022, 0.022, 0.006, 0.20, 0.28, -0.014, palette.trackpointRed, {
    emissive: 0xd93829,
    emissiveIntensity: 0.8,
    castShadow: false,
  });

  // Live CanvasTexture Display
  const screenTex = kit.createCanvasTexture(384, 240);
  const screenGeo = kit.trackGeometry(new THREE.PlaneGeometry(0.50, 0.31));
  const screenMat = kit.trackMaterial(
    new THREE.MeshBasicMaterial({ map: screenTex.texture })
  );
  const screenMesh = new THREE.Mesh(screenGeo, screenMat);
  screenMesh.position.set(0, 0.18, 0.014);
  lid.add(screenMesh);

  // Subtle emerald screen bounce light attached directly to lid
  const screenLight = new THREE.PointLight(0x3ad98b, 0.42, 1.8, 1.8);
  screenLight.position.set(0, 0.18, 0.18);
  lid.add(screenLight);

  // ---------------------------------------------------------------------------
  // 2. CERAMIC COFFEE MUG & RISING VOXEL STEAM
  // ---------------------------------------------------------------------------
  const mugX = stations.mugOffset[0] - stations.thinkpadOffset[0];
  const mugZ = stations.mugOffset[2] - stations.thinkpadOffset[2];
  const mugGroup = new THREE.Group();
  mugGroup.position.set(mugX, 0, mugZ);
  group.add(mugGroup);

  // Parchment ceramic mug with Emerald stripe & dark coffee fill
  kit.addBox(mugGroup, 0.12, 0.13, 0.12, 0, 0.065, 0, palette.ceramicMug);
  kit.addBox(mugGroup, 0.124, 0.03, 0.124, 0, 0.065, 0, palette.emerald);
  kit.addBox(mugGroup, 0.095, 0.015, 0.095, 0, 0.124, 0, palette.coffee, { castShadow: false });
  // Mug handle
  kit.addBox(mugGroup, 0.035, 0.08, 0.025, 0.072, 0.068, 0, palette.ceramicMug);

  // Rising voxel steam puffs (deterministic sine phases)
  const steams: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const s = kit.addBox(mugGroup, 0.028, 0.028, 0.028, 0, 0.17 + i * 0.055, 0, 0xfaf6ee, {
      opacity: 0.45,
      castShadow: false,
      receiveShadow: false,
    });
    steams.push(s);
  }

  // Auto-derived hitbox around ThinkPad + Mug
  const hitMesh = kit.createAutoHitbox(group, 'thinkpad', [0.06, 0.06, 0.06]);

  // Draw initial frame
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
      group.updateMatrixWorld(true);
      const screenWorld = new THREE.Vector3(0, 0.21, -0.10).applyMatrix4(group.matrixWorld);
      return {
        pos: screenWorld.clone().add(new THREE.Vector3(0.06, 0.18, 0.86)),
        look: screenWorld.clone().add(new THREE.Vector3(0, -0.02, -0.02)),
        fov: 38,
      };
    },
    update(_dt: number, elapsed: number, ctx: EntityUpdateContext) {
      // Throttled 12 Hz CanvasTexture update (or immediate when page index switches)
      const pages = manifest.thinkpadPages;
      const pageIdx = pages.length > 0 ? ctx.thinkpadPageIndex % pages.length : 0;
      if (pages[pageIdx] && (ctx.textureTick || pageIdx !== lastPageIdx)) {
        lastPageIdx = pageIdx;
        drawThinkPadScreen(screenTex.ctx, 384, 240, pages[pageIdx], elapsed);
        screenTex.texture.needsUpdate = true;
      }

      // Physical key depression synced with typing
      const activeKey = Math.floor(elapsed * 9.4) % keys.length;
      const typingActive = ctx.motionEnabled && (ctx.activeZone === 'overview' || ctx.activeZone === 'thinkpad');
      for (let i = 0; i < keys.length; i++) {
        keys[i].mesh.position.y =
          typingActive && i === activeKey ? keys[i].baseY - 0.006 : keys[i].baseY;
      }

      // Deterministic rising coffee steam
      if (ctx.motionEnabled) {
        steams.forEach((s, idx) => {
          const cycle = (elapsed * 0.48 + idx * 0.33) % 1;
          s.position.y = 0.15 + cycle * 0.24;
          s.position.x = Math.sin(elapsed * 2.1 + idx * 2.0) * 0.024;
          s.position.z = Math.cos(elapsed * 1.7 + idx * 1.4) * 0.018;
          const sc = 0.024 * (1 - cycle * 0.55);
          s.scale.set(sc, sc, sc);
        });
      }
    },
    dispose() {},
  };
}

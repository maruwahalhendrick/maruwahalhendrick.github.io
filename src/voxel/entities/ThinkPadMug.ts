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
  kit.addBakedShadow(tp, 0.78, 0.58, -0.02, 0.015, 0.03, 'contact');

  // 36 physical voxel keys batched into 1 InstancedMesh draw call (36x fewer draw calls!)
  const keyInst = kit.trackInstanced(
    new THREE.InstancedMesh(
      kit.unitBox,
      kit.getMaterial(palette.thinkpadKey, { shininess: 30 }),
      36
    )
  );
  keyInst.userData.dynamic = true;
  keyInst.castShadow = true;
  keyInst.receiveShadow = true;
  const keyMeta: { x: number; z: number }[] = [];
  const tmpMat = new THREE.Matrix4();
  const tmpPos = new THREE.Vector3();
  const tmpQuat = new THREE.Quaternion();
  const tmpScale = new THREE.Vector3(0.048, 0.016, 0.044);
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 9; c++) {
      const idx = r * 9 + c;
      const kx = -0.23 + c * 0.058;
      const kz = -0.10 + r * 0.056;
      keyMeta.push({ x: kx, z: kz });
      tmpPos.set(kx, 0.045, kz);
      tmpMat.compose(tmpPos, tmpQuat, tmpScale);
      keyInst.setMatrixAt(idx, tmpMat);
    }
  }
  keyInst.instanceMatrix.needsUpdate = true;
  tp.add(keyInst);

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
  // Crisp 3x HiDPI transparent "E430" lid-back badge facing Overview camera (+Z)
  const lidTex = kit.createCanvasTexture(160, 48, 3);
  lidTex.ctx.clearRect(0, 0, 160, 48);
  lidTex.ctx.fillStyle = '#E6E2D6';
  lidTex.ctx.font = 'bold 30px monospace';
  lidTex.ctx.textBaseline = 'middle';
  lidTex.ctx.fillText('E430', 10, 26);
  lidTex.ctx.fillStyle = '#DD2C2C';
  lidTex.ctx.fillRect(102, 14, 7, 7);
  lidTex.texture.needsUpdate = true;
  const lidBadge = new THREE.Mesh(
    kit.trackGeometry(new THREE.PlaneGeometry(0.18, 0.054)),
    kit.trackMaterial(new THREE.MeshBasicMaterial({ map: lidTex.texture, transparent: true }))
  );
  lidBadge.position.set(-0.18, 0.34, 0.0305);
  lidBadge.castShadow = false;
  lidBadge.receiveShadow = false;
  lid.add(lidBadge);

  // Glowing red ThinkPad LED dot + subtle fake-bloom sprite on the back of the lid (visible in Overview!)
  kit.addBox(lid, 0.028, 0.028, 0.008, 0.22, 0.34, 0.032, 0xee3333, {
    emissive: 0xee3333,
    emissiveIntensity: 0.9,
  });
  kit.addGlowSprite(lid, 0xff3b3b, 0.12, 0.22, 0.34, 0.04, 0.55);

  // Live 12 Hz 2x HiDPI Dynamic Terminal Screen facing -Z (no mipmap regen!)
  const screenTex = kit.createCanvasTexture(384, 240, 2, true);
  const screenGeo = kit.trackGeometry(new THREE.PlaneGeometry(0.55, 0.35));
  const screenMat = kit.trackMaterial(new THREE.MeshBasicMaterial({ map: screenTex.texture }));
  const scrPlane = new THREE.Mesh(screenGeo, screenMat);
  scrPlane.position.set(0, 0.21, -0.002);
  scrPlane.rotation.y = Math.PI;
  lid.add(scrPlane);

  const screenLight = new THREE.PointLight(0x4ae396, 0.38, 1.5, 1.8);
  screenLight.position.set(0, 0.21, -0.18);
  lid.add(screenLight);

  // 2. Lathe-Turned Round Ceramic Coffee Mug + Curved Handle + 6 Rising Steam Cubes
  const mugOffX = stations.mugDeskLocal[0] - stations.thinkpadDeskLocal[0];
  const mugOffZ = stations.mugDeskLocal[2] - stations.thinkpadDeskLocal[2];
  const mug = new THREE.Group();
  mug.position.set(mugOffX, 0, mugOffZ);
  group.add(mug);

  const mugPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.068, 0.0),
    new THREE.Vector2(0.076, 0.03),
    new THREE.Vector2(0.078, 0.165),
    new THREE.Vector2(0.072, 0.185),
    new THREE.Vector2(0.064, 0.185),
    new THREE.Vector2(0.062, 0.15),
  ];
  const mugMesh = new THREE.Mesh(kit.trackGeometry(new THREE.LatheGeometry(mugPts, 16)), kit.getPbrMaterial('ceramic'));
  mug.add(mugMesh);
  const coffeeMesh = new THREE.Mesh(
    kit.trackGeometry(new THREE.CircleGeometry(0.062, 14)),
    kit.trackMaterial(new THREE.MeshStandardMaterial({ color: palette.coffee, roughness: 0.12, metalness: 0.08 }))
  );
  coffeeMesh.rotation.x = -Math.PI * 0.5;
  coffeeMesh.position.y = 0.162;
  mug.add(coffeeMesh);
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.072, 0.145, 0),
    new THREE.Vector3(0.118, 0.132, 0),
    new THREE.Vector3(0.118, 0.056, 0),
    new THREE.Vector3(0.072, 0.044, 0),
  ]);
  const mugHandle = new THREE.Mesh(kit.trackGeometry(new THREE.TubeGeometry(handleCurve, 10, 0.013, 6, false)), kit.getPbrMaterial('ceramic'));
  mug.add(mugHandle);
  kit.addBakedShadow(mug, 0.26, 0.26, -0.01, 0.015, 0.02, 'contact');

  const steamInst = kit.trackInstanced(
    new THREE.InstancedMesh(
      kit.unitBox,
      kit.getMaterial(0xf8f4ec, { emissive: 0xf8f4ec, emissiveIntensity: 0.35, opacity: 0.45, castShadow: false, receiveShadow: false }),
      6
    )
  );
  steamInst.userData.dynamic = true;
  steamInst.castShadow = false;
  steamInst.receiveShadow = false;
  const steamScale = new THREE.Vector3();
  for (let i = 0; i < 6; i++) {
    tmpPos.set((i % 2 - 0.5) * 0.05, 0.22 + i * 0.06, 0);
    tmpMat.compose(tmpPos, tmpQuat, steamScale.set(0.036, 0.036, 0.036));
    steamInst.setMatrixAt(i, tmpMat);
  }
  steamInst.instanceMatrix.needsUpdate = true;
  mug.add(steamInst);

  const hitMesh = kit.createAutoHitbox(group, 'thinkpad', [0.06, 0.06, 0.06]);

  if (manifest.thinkpadPages[0]) {
    drawThinkPadScreen(screenTex.ctx, 384, 240, manifest.thinkpadPages[0], 0);
    screenTex.texture.needsUpdate = true;
  }

  let lastPageIdx = 0;
  let keysDirty = false;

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
      // Clear Over-the-Shoulder framing behind Warrior's right pauldron -> full terminal + 10 fingers!
      group.updateMatrixWorld(true);
      const lookWorld = new THREE.Vector3(0.04, 0.16, 0.08).applyMatrix4(group.matrixWorld);
      const posWorld = new THREE.Vector3(-0.56, 0.72, -0.92).applyMatrix4(group.matrixWorld);
      return {
        pos: posWorld,
        look: lookWorld,
        fov: 35,
      };
    },
    update(_dt: number, elapsed: number, ctx: EntityUpdateContext) {
      const pages = manifest.thinkpadPages;
      const pageIdx = pages.length > 0 ? ctx.thinkpadPageIndex % pages.length : 0;
      const screenVisible = ctx.activeZone !== 'overview';
      if (pages[pageIdx] && (pageIdx !== lastPageIdx || (ctx.textureTick && ctx.motionEnabled && screenVisible))) {
        lastPageIdx = pageIdx;
        drawThinkPadScreen(screenTex.ctx, 384, 240, pages[pageIdx], elapsed);
        screenTex.texture.needsUpdate = true;
      }

      const typingActive = ctx.motionEnabled && (ctx.activeZone === 'overview' || ctx.activeZone === 'thinkpad');
      if (typingActive || keysDirty) {
        const activeKey = Math.floor(elapsed * 10.5) % keyMeta.length;
        for (let i = 0; i < keyMeta.length; i++) {
          const y =
            typingActive && (i === activeKey || i === (activeKey + 7) % keyMeta.length)
              ? 0.038
              : 0.045;
          tmpPos.set(keyMeta[i].x, y, keyMeta[i].z);
          tmpMat.compose(tmpPos, tmpQuat, tmpScale);
          keyInst.setMatrixAt(i, tmpMat);
        }
        keyInst.instanceMatrix.needsUpdate = true;
        keysDirty = typingActive;
      }

      if (ctx.motionEnabled) {
        for (let i = 0; i < 6; i++) {
          const ph = i * 1.05;
          const cycle = (elapsed * 0.42 + ph * 0.16) % 1;
          const sc = 0.034 * (1 - cycle * 0.55);
          tmpPos.set(Math.sin(elapsed * 1.9 + ph) * 0.032, 0.2 + cycle * 0.32, Math.cos(elapsed * 1.5 + ph) * 0.022);
          tmpMat.compose(tmpPos, tmpQuat, steamScale.set(sc, sc, sc));
          steamInst.setMatrixAt(i, tmpMat);
        }
        steamInst.instanceMatrix.needsUpdate = true;
      }
    },
    dispose() {},
  };
}

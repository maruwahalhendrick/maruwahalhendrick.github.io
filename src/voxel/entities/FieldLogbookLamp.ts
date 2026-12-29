import * as THREE from 'three';
import { ATELIER_PARAMS, deskLocalToWorld } from '../params';
import type { VoxelKit } from '../primitives';
import type {
  AtelierManifest,
  CameraAnchor,
  EntityUpdateContext,
  FieldLogRecord,
  VoxelEntity,
} from '../types';
import type { Lang } from '../../types/content';

export interface FieldLogbookEntity extends VoxelEntity {
  triggerPageFlip(): void;
}

function renderLogbookPage(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  entry: FieldLogRecord,
  side: 'left' | 'right',
  lang: Lang,
  idx: number
): void {
  ctx.fillStyle = side === 'left' ? '#ECE4D0' : '#F2ECDA';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#C6B89A';
  ctx.lineWidth = 2;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  if (side === 'left') {
    ctx.fillStyle = '#086B3E';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(`${entry.code} · ${entry.date}`, 14, 26);

    // Crisp technical ink diagram box
    ctx.strokeStyle = '#4A3F32';
    ctx.lineWidth = 2;
    ctx.strokeRect(16, 36, w - 32, 68);
    ctx.strokeStyle = '#086B3E';
    ctx.beginPath();
    if (idx % 3 === 0) {
      ctx.moveTo(24, 92);
      ctx.lineTo(54, 52);
      ctx.lineTo(96, 62);
      ctx.lineTo(136, 48);
    } else if (idx % 3 === 1) {
      for (let i = 0; i < 3; i++) {
        ctx.strokeRect(24, 42 + i * 19, w - 48, 13);
      }
    } else {
      ctx.arc(64, 70, 20, 0, Math.PI * 2);
      ctx.moveTo(64, 70);
      ctx.lineTo(116, 54);
    }
    ctx.stroke();

    ctx.fillStyle = '#0E2B1A';
    ctx.fillRect(16, 114, 78, 20);
    ctx.fillStyle = '#DFBA78';
    ctx.font = 'bold 10px monospace';
    ctx.fillText(entry.tag, 22, 128);

    ctx.fillStyle = '#6A5E4E';
    ctx.fillRect(16, 144, w - 44, 4);
    ctx.fillRect(16, 154, w - 62, 4);
  } else {
    ctx.fillStyle = '#2B2218';
    ctx.font = 'bold 11px Georgia, serif';
    const titleWords = entry.title[lang].split(' ');
    let line = '';
    let y = 26;
    for (const word of titleWords) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > w - 28 && line) {
        ctx.fillText(line, 14, y);
        line = word;
        y += 14;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, 14, y);

    ctx.fillStyle = '#D49A3A';
    ctx.fillRect(14, y + 6, 70, 3);

    ctx.fillStyle = '#3C3328';
    ctx.font = '9.5px monospace';
    const bodyWords = entry.body[lang].split(' ');
    let bLine = '';
    let by = y + 22;
    for (const word of bodyWords) {
      if (by > h - 22) break;
      const test = bLine ? `${bLine} ${word}` : word;
      if (ctx.measureText(test).width > w - 28 && bLine) {
        ctx.fillText(bLine, 14, by);
        bLine = word;
        by += 13;
      } else {
        bLine = test;
      }
    }
    if (bLine && by <= h - 22) ctx.fillText(bLine, 14, by);
  }
}

/**
 * Independent Reference-Grade Station 02 ('papers'):
 * - Stack of 4 staggered research papers + yellow pencil (hides when Warrior picks it up!)
 * - Maroon Hardcover Open Field Logbook with live left/right CanvasTexture + 3-segment curved flip
 * - Iconic Articulated Yellow Drafting Lamp (metal: true) with toggleable warm PointLight!
 */
export function createFieldLogbookLamp(
  kit: VoxelKit,
  manifest: AtelierManifest
): FieldLogbookEntity {
  const { desk, stations, palette } = ATELIER_PARAMS;

  const group = new THREE.Group();
  group.name = 'FieldLogbookAndLamp';
  const [wx, wy, wz] = deskLocalToWorld(...stations.logbookDeskLocal);
  group.position.set(wx, wy, wz);
  group.rotation.y = desk.rotY;

  // 1. Stack of 4 staggered research papers behind logbook
  const stack = new THREE.Group();
  stack.position.set(-0.10, 0, -0.44);
  group.add(stack);
  for (let i = 0; i < 4; i++) {
    kit.addBox(stack, 0.34, 0.014, 0.26, (i % 2) * 0.015, 0.01 + i * 0.018, 0, i === 3 ? 0xece4d0 : 0xc6bca6, {
      ry: (i - 1.5) * 0.06,
    });
  }
  kit.addBox(stack, 0.22, 0.004, 0.014, 0, 0.072, -0.04, 0x766c5c, { castShadow: false });
  kit.addBox(stack, 0.24, 0.004, 0.014, 0, 0.072, 0.02, 0x766c5c, { castShadow: false });

  // Yellow drafting pencil resting on desk (disappears cleanly when Warrior holds it!)
  const restingPencil = kit.addBox(group, 0.22, 0.018, 0.018, 0.16, 0.012, -0.32, 0xdeae3e, {
    ry: 0.35,
    metal: true,
  });

  // 2. Maroon Hardcover Open Field Logbook + 3-Segment Curved Flip Page
  const logbook = new THREE.Group();
  logbook.position.set(0, 0.01, 0);
  logbook.rotation.y = 0.24;
  group.add(logbook);

  kit.addBox(logbook, 0.56, 0.016, 0.38, 0, 0.008, 0, 0x762e24);
  kit.addBox(logbook, 0.25, 0.024, 0.34, -0.135, 0.026, 0, 0xece4d0);
  kit.addBox(logbook, 0.25, 0.024, 0.34, 0.135, 0.026, 0, 0xf2ecda);

  const leftTex = kit.createCanvasTexture(160, 192);
  const rightTex = kit.createCanvasTexture(160, 192);
  const pageGeo = kit.trackGeometry(new THREE.PlaneGeometry(0.24, 0.33));

  const leftPg = new THREE.Mesh(
    pageGeo,
    kit.trackMaterial(new THREE.MeshBasicMaterial({ map: leftTex.texture }))
  );
  leftPg.position.set(-0.135, 0.039, 0);
  leftPg.rotation.x = -Math.PI * 0.5;
  logbook.add(leftPg);

  const rightPg = new THREE.Mesh(
    pageGeo,
    kit.trackMaterial(new THREE.MeshBasicMaterial({ map: rightTex.texture }))
  );
  rightPg.position.set(0.135, 0.039, 0);
  rightPg.rotation.x = -Math.PI * 0.5;
  logbook.add(rightPg);

  // 3-segment curved flipping page
  const flipRoot = new THREE.Group();
  flipRoot.position.set(0.005, 0.041, 0);
  flipRoot.visible = false;
  logbook.add(flipRoot);

  const seg1 = new THREE.Group();
  kit.addBox(seg1, 0.082, 0.005, 0.325, 0.04, 0, 0, 0xf5eedb, { castShadow: false });
  flipRoot.add(seg1);

  const seg2 = new THREE.Group();
  seg2.position.set(0.08, 0, 0);
  kit.addBox(seg2, 0.082, 0.005, 0.325, 0.04, 0, 0, 0xfaf4e4, { castShadow: false });
  seg1.add(seg2);

  const seg3 = new THREE.Group();
  seg3.position.set(0.08, 0, 0);
  kit.addBox(seg3, 0.082, 0.005, 0.325, 0.04, 0, 0, 0xf5eedb, { castShadow: false });
  seg2.add(seg3);

  // 3. Articulated Yellow Drafting Lamp (reference exact tiered conical shade + metallic arms!)
  const lampOffX = stations.lampDeskLocal[0] - stations.logbookDeskLocal[0];
  const lampOffZ = stations.lampDeskLocal[2] - stations.logbookDeskLocal[2];
  const lamp = new THREE.Group();
  lamp.position.set(lampOffX, 0, lampOffZ);
  lamp.rotation.y = 0.28;
  group.add(lamp);

  kit.addBox(lamp, 0.24, 0.05, 0.24, 0, 0.025, 0, 0xac801c, { metal: true });
  kit.addBox(lamp, 0.18, 0.04, 0.18, 0, 0.06, 0, palette.lampYellow, { metal: true });

  const arm1 = new THREE.Group();
  arm1.position.set(0, 0.08, 0);
  arm1.rotation.z = 0.28;
  kit.addBox(arm1, 0.045, 0.52, 0.045, 0, 0.26, 0, palette.lampYellow, { metal: true });
  lamp.add(arm1);

  kit.addBox(lamp, 0.075, 0.075, 0.075, -0.14, 0.56, 0, 0x484c50, { metal: true });

  const arm2 = new THREE.Group();
  arm2.position.set(-0.14, 0.56, 0);
  arm2.rotation.z = -1.05;
  kit.addBox(arm2, 0.042, 0.44, 0.042, 0, 0.22, 0, palette.lampYellowHi, { metal: true });
  lamp.add(arm2);

  const shade = new THREE.Group();
  shade.position.set(0.24, 0.72, 0);
  shade.rotation.z = -0.68;
  kit.addBox(shade, 0.10, 0.08, 0.10, 0, 0.06, 0, 0x484c50, { metal: true });
  kit.addBox(shade, 0.18, 0.09, 0.18, 0, -0.02, 0, palette.lampYellow, { metal: true });
  kit.addBox(shade, 0.26, 0.09, 0.26, 0, -0.10, 0, 0xf0c23c, { metal: true });
  const bulbMat = kit.trackMaterial(new THREE.MeshBasicMaterial({ color: 0xfffce8 }));
  const bulbMesh = new THREE.Mesh(kit.unitBox, bulbMat);
  bulbMesh.scale.set(0.12, 0.08, 0.12);
  bulbMesh.position.set(0, -0.12, 0);
  shade.add(bulbMesh);
  lamp.add(shade);

  const lampLight = new THREE.PointLight(0xffd572, 1.25, 3.4, 1.5);
  lampLight.position.set(0.32, 0.56, 0.04);
  lamp.add(lampLight);

  const hitMesh = kit.createAutoHitbox(group, 'papers', [0.06, 0.06, 0.06]);

  let currentLogIdx = -1;
  let currentLang: Lang = 'en';
  let flipProgress = 0;
  let flipping = false;

  const redrawIfNeeded = (idx: number, lang: Lang) => {
    const safeIdx = manifest.fieldLogs.length > 0 ? idx % manifest.fieldLogs.length : 0;
    if (safeIdx === currentLogIdx && lang === currentLang) return;
    currentLogIdx = safeIdx;
    currentLang = lang;
    const entry = manifest.fieldLogs[safeIdx];
    if (entry) {
      renderLogbookPage(leftTex.ctx, 160, 192, entry, 'left', lang, safeIdx);
      renderLogbookPage(rightTex.ctx, 160, 192, entry, 'right', lang, safeIdx);
      leftTex.texture.needsUpdate = true;
      rightTex.texture.needsUpdate = true;
    }
  };
  redrawIfNeeded(0, 'en');

  return {
    id: 'field-logbook-lamp',
    zoneId: 'papers',
    group,
    hitMeshes: [hitMesh],
    lights: [lampLight],
    getWorldBounds() {
      group.updateMatrixWorld(true);
      return new THREE.Box3().setFromObject(group);
    },
    getCameraAnchor(): CameraAnchor {
      group.updateMatrixWorld(true);
      const origin = new THREE.Vector3(0.0, 0.04, 0.0).applyMatrix4(group.matrixWorld);
      return {
        pos: origin.clone().add(new THREE.Vector3(-0.14, 0.72, 0.78)),
        look: origin.clone().add(new THREE.Vector3(0.02, 0.02, -0.06)),
        fov: 35,
      };
    },
    triggerPageFlip() {
      flipping = true;
      flipProgress = 0;
      flipRoot.visible = true;
    },
    update(dt: number, elapsed: number, ctx: EntityUpdateContext) {
      redrawIfNeeded(ctx.logIndex, ctx.lang);
      restingPencil.visible = ctx.activeZone !== 'papers';

      const targetIntensity = ctx.lampOn
        ? 1.25 + (ctx.motionEnabled ? Math.sin(elapsed * 5.0) * 0.04 : 0)
        : 0;
      lampLight.intensity = THREE.MathUtils.lerp(lampLight.intensity, targetIntensity, Math.min(1, dt * 10));
      bulbMat.color.setHex(ctx.lampOn ? 0xfffce8 : 0x5c584e);

      if (flipping) {
        flipProgress += dt * (ctx.motionEnabled ? 2.4 : 12);
        if (flipProgress >= 1) {
          flipping = false;
          flipProgress = 0;
          flipRoot.visible = false;
        } else {
          const p = flipProgress;
          const ease = p * p * (3 - 2 * p);
          const curl = Math.sin(p * Math.PI);
          seg1.rotation.z = ease * Math.PI;
          seg2.rotation.z = -curl * 0.42;
          seg3.rotation.z = -curl * 0.56;
        }
      }
    },
    dispose() {},
  };
}

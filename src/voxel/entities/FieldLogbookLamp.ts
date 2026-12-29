import * as THREE from 'three';
import { ATELIER_PARAMS } from '../params';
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

function renderLogbookSpread(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  entry: FieldLogRecord,
  lang: Lang
): void {
  // Parchment double-page spread
  ctx.fillStyle = '#F4EFE3';
  ctx.fillRect(0, 0, w, h);

  // Center spine crease shadow
  ctx.fillStyle = 'rgba(14, 43, 26, 0.16)';
  ctx.fillRect(w / 2 - 4, 0, 8, h);

  // Ruled ledger lines
  ctx.strokeStyle = 'rgba(14, 43, 26, 0.11)';
  ctx.lineWidth = 1;
  for (let y = 42; y < h - 18; y += 20) {
    ctx.beginPath();
    ctx.moveTo(16, y);
    ctx.lineTo(w / 2 - 12, y);
    ctx.moveTo(w / 2 + 12, y);
    ctx.lineTo(w - 16, y);
    ctx.stroke();
  }

  // Left page: header & title
  ctx.fillStyle = '#086B3E';
  ctx.font = 'bold 12px monospace';
  ctx.fillText(`${entry.code} · ${entry.date}`, 18, 28);

  ctx.fillStyle = '#0A180F';
  ctx.font = 'bold 15px Georgia, serif';
  const words = entry.title[lang].split(' ');
  let line = '';
  let y = 56;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > w / 2 - 34 && line) {
      ctx.fillText(line, 18, y);
      line = word;
      y += 20;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, 18, y);

  // Tag stamp on left page
  ctx.fillStyle = '#0E2B1A';
  ctx.fillRect(18, h - 42, 92, 22);
  ctx.fillStyle = '#DFBA78';
  ctx.font = 'bold 11px monospace';
  ctx.fillText(entry.tag, 26, h - 27);

  // Right page: body excerpt
  ctx.fillStyle = '#6B4815';
  ctx.font = 'bold 11px monospace';
  ctx.fillText('OBSERVATION LOG', w / 2 + 16, 28);

  ctx.fillStyle = '#1E2A22';
  ctx.font = '11px monospace';
  const bodyWords = entry.body[lang].split(' ');
  let bLine = '';
  let by = 52;
  for (const word of bodyWords) {
    if (by > h - 22) break;
    const test = bLine ? `${bLine} ${word}` : word;
    if (ctx.measureText(test).width > w / 2 - 32 && bLine) {
      ctx.fillText(bLine, w / 2 + 16, by);
      bLine = word;
      by += 16;
    } else {
      bLine = test;
    }
  }
  if (bLine && by <= h - 22) ctx.fillText(bLine, w / 2 + 16, by);
}

/**
 * Independent Station 02 ('papers'): Open Parchment Field Logbook with
 * 3-segment curved 3D page flip + Inkwell + Brass Drafting Lamp with toggleable PointLight.
 */
export function createFieldLogbookLamp(
  kit: VoxelKit,
  manifest: AtelierManifest
): FieldLogbookEntity {
  const { desk, stations, palette } = ATELIER_PARAMS;

  const group = new THREE.Group();
  group.name = 'FieldLogbookAndLamp';
  group.position.set(
    desk.pos[0] + stations.logbookOffset[0],
    desk.topY,
    desk.pos[2] + stations.logbookOffset[2]
  );

  // ---------------------------------------------------------------------------
  // 1. OPEN FIELD LOGBOOK + LIVE CANVAS SPREAD + 3-SEGMENT CURVED FLIPPING PAGE
  // ---------------------------------------------------------------------------
  const bookGroup = new THREE.Group();
  bookGroup.rotation.y = 0.14;
  group.add(bookGroup);

  // Dark Forest archival hard cover base
  kit.addBox(bookGroup, 0.56, 0.018, 0.39, 0, 0.009, 0, palette.forest);
  // Left & Right page stacks
  kit.addBox(bookGroup, 0.255, 0.028, 0.36, -0.132, 0.026, 0, palette.parchment);
  kit.addBox(bookGroup, 0.255, 0.028, 0.36, 0.132, 0.026, 0, palette.parchmentLight);
  // Brass spine binding
  kit.addBox(bookGroup, 0.032, 0.032, 0.395, 0, 0.018, 0, palette.brass);

  // Live CanvasTexture rendered onto the open spread top
  const spreadTex = kit.createCanvasTexture(512, 256);
  const spreadGeo = kit.trackGeometry(new THREE.PlaneGeometry(0.51, 0.35));
  const spreadMat = kit.trackMaterial(
    new THREE.MeshBasicMaterial({ map: spreadTex.texture })
  );
  const spreadPlane = new THREE.Mesh(spreadGeo, spreadMat);
  spreadPlane.rotation.x = -Math.PI / 2;
  spreadPlane.position.set(0, 0.042, 0);
  bookGroup.add(spreadPlane);

  // 3-segment curved flipping 3D parchment page
  const flipRoot = new THREE.Group();
  flipRoot.position.set(0, 0.043, 0);
  flipRoot.visible = false;
  bookGroup.add(flipRoot);

  const segW = 0.082;
  const seg1 = new THREE.Group();
  kit.addBox(seg1, segW, 0.004, 0.34, segW / 2, 0, 0, 0xfcf8ef, { castShadow: false });
  flipRoot.add(seg1);

  const seg2 = new THREE.Group();
  seg2.position.set(segW, 0, 0);
  kit.addBox(seg2, segW, 0.004, 0.34, segW / 2, 0, 0, 0xf6f1e4, { castShadow: false });
  seg1.add(seg2);

  const seg3 = new THREE.Group();
  seg3.position.set(segW, 0, 0);
  kit.addBox(seg3, segW, 0.004, 0.34, segW / 2, 0, 0, 0xf2ecdd, { castShadow: false });
  seg2.add(seg3);

  // Brass Fountain Pen (rests on desk when not held by Warrior) & Glass Inkwell
  const restingPen = new THREE.Group();
  kit.addBox(restingPen, 0.22, 0.016, 0.018, 0.32, 0.012, 0.06, palette.brass, { ry: 0.48 });
  kit.addBox(restingPen, 0.04, 0.014, 0.014, 0.23, 0.012, 0.105, palette.ink, { ry: 0.48 });
  bookGroup.add(restingPen);

  kit.addBox(bookGroup, 0.075, 0.07, 0.075, 0.28, 0.035, -0.15, palette.forest);
  kit.addBox(bookGroup, 0.045, 0.028, 0.045, 0.28, 0.082, -0.15, palette.brassHi);

  // ---------------------------------------------------------------------------
  // 2. ARTICULATED BRASS & EMERALD BANKER'S LAMP (RELATIVE TO LOGBOOK STATION)
  // ---------------------------------------------------------------------------
  const lampOffsetX = stations.lampOffset[0] - stations.logbookOffset[0];
  const lampOffsetZ = stations.lampOffset[2] - stations.logbookOffset[2];
  const lampGroup = new THREE.Group();
  lampGroup.name = 'BrassDeskLamp';
  lampGroup.position.set(lampOffsetX, 0, lampOffsetZ);
  lampGroup.rotation.y = 0.58;
  group.add(lampGroup);

  // Weighted brass base + dual articulated arm + iconic Emerald banker shade
  kit.addBox(lampGroup, 0.20, 0.04, 0.20, 0, 0.02, 0, palette.brassDark);
  kit.addBox(lampGroup, 0.14, 0.025, 0.14, 0, 0.05, 0, palette.brass);
  kit.addBox(lampGroup, 0.032, 0.34, 0.032, 0, 0.21, -0.02, palette.brass, { rx: -0.18 });
  kit.addBox(lampGroup, 0.05, 0.05, 0.05, 0, 0.38, -0.06, palette.brassHi);
  kit.addBox(lampGroup, 0.028, 0.28, 0.028, 0, 0.48, 0.03, palette.brass, { rx: 0.62 });
  // Emerald glass shade
  kit.addBox(lampGroup, 0.26, 0.10, 0.16, 0, 0.55, 0.14, palette.emerald, { rx: 0.22 });
  kit.addBox(lampGroup, 0.27, 0.02, 0.17, 0, 0.60, 0.13, palette.brassHi, { rx: 0.22 });
  // Warm filament bulb under shade
  const bulbMat = kit.trackMaterial(
    new THREE.MeshBasicMaterial({ color: 0xffe4a0 })
  );
  const bulbMesh = new THREE.Mesh(kit.unitBox, bulbMat);
  bulbMesh.scale.set(0.11, 0.055, 0.075);
  bulbMesh.position.set(0, 0.495, 0.145);
  lampGroup.add(bulbMesh);

  // PointLight attached directly to lampGroup so moving station moves the light automatically!
  const lampLight = new THREE.PointLight(0xffcb78, 1.35, 3.6, 1.6);
  lampLight.position.set(0, 0.44, 0.18);
  lampGroup.add(lampLight);

  // Auto-derived collider covering logbook + lamp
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
      renderLogbookSpread(spreadTex.ctx, 512, 256, entry, lang);
      spreadTex.texture.needsUpdate = true;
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
      const anchorOrigin = new THREE.Vector3(0.02, 0.06, 0.02).applyMatrix4(group.matrixWorld);
      return {
        pos: anchorOrigin.clone().add(new THREE.Vector3(-0.34, 0.78, 0.96)),
        look: anchorOrigin.clone().add(new THREE.Vector3(0.04, 0.03, -0.02)),
        fov: 40,
      };
    },
    triggerPageFlip() {
      flipping = true;
      flipProgress = 0;
      flipRoot.visible = true;
    },
    update(dt: number, elapsed: number, ctx: EntityUpdateContext) {
      redrawIfNeeded(ctx.logIndex, ctx.lang);

      // Hide resting pen while Warrior picks it up to write in Field Notes!
      restingPen.visible = ctx.activeZone !== 'papers';

      // Lamp toggle
      const targetIntensity = ctx.lampOn
        ? 1.35 + (ctx.motionEnabled ? Math.sin(elapsed * 5.2) * 0.04 : 0)
        : 0;
      lampLight.intensity = THREE.MathUtils.lerp(lampLight.intensity, targetIntensity, Math.min(1, dt * 10));
      bulbMat.color.setHex(ctx.lampOn ? 0xffe4a0 : 0x5c584e);

      // 3-segment curved 3D page flip choreography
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

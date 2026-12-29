import * as THREE from 'three';
import { ATELIER_PARAMS, deskLocalToWorld } from '../params';
import type { VoxelKit } from '../primitives';
import type { AtelierManifest, CameraAnchor, EntityUpdateContext, FieldLogRecord, VoxelEntity } from '../types';
import type { Lang } from '../../types/content';

export interface FieldLogbookEntity extends VoxelEntity {
  triggerPageFlip(): void;
}

function drawPage(ctx: CanvasRenderingContext2D, w: number, h: number, entry: FieldLogRecord, side: 'left' | 'right', lang: Lang, idx: number): void {
  ctx.fillStyle = side === 'left' ? '#ECE4D0' : '#F2ECDA';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#C6B89A';
  ctx.lineWidth = 2;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  if (side === 'left') {
    ctx.fillStyle = '#086B3E';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(`${entry.code} · ${entry.date}`, 14, 26);
    ctx.strokeStyle = '#4A3F32';
    ctx.strokeRect(16, 36, w - 32, 68);
    ctx.strokeStyle = '#086B3E';
    ctx.beginPath();
    if (idx % 3 === 0) { ctx.moveTo(24, 92); ctx.lineTo(54, 52); ctx.lineTo(96, 62); ctx.lineTo(136, 48); }
    else if (idx % 3 === 1) { for (let i = 0; i < 3; i++) ctx.strokeRect(24, 42 + i * 19, w - 48, 13); }
    else { ctx.arc(64, 70, 20, 0, Math.PI * 2); ctx.moveTo(64, 70); ctx.lineTo(116, 54); }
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
    let line = '', y = 26;
    for (const word of entry.title[lang].split(' ')) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > w - 28 && line) { ctx.fillText(line, 14, y); line = word; y += 14; }
      else line = test;
    }
    if (line) ctx.fillText(line, 14, y);
    ctx.fillStyle = '#D49A3A';
    ctx.fillRect(14, y + 6, 70, 3);
    ctx.fillStyle = '#3C3328';
    ctx.font = '9.5px monospace';
    let bLine = '', by = y + 22;
    for (const word of entry.body[lang].split(' ')) {
      if (by > h - 22) break;
      const test = bLine ? `${bLine} ${word}` : word;
      if (ctx.measureText(test).width > w - 28 && bLine) { ctx.fillText(bLine, 14, by); bLine = word; by += 13; }
      else bLine = test;
    }
    if (bLine && by <= h - 22) ctx.fillText(bLine, 14, by);
  }
}

export function createFieldLogbookLamp(kit: VoxelKit, manifest: AtelierManifest): FieldLogbookEntity {
  const { desk, stations, palette } = ATELIER_PARAMS;
  const group = new THREE.Group();
  group.name = 'FieldLogbookAndLamp';
  group.position.set(...deskLocalToWorld(...stations.logbookDeskLocal));
  group.rotation.y = desk.rotY;

  // Stack of papers + resting yellow pencil
  const stack = new THREE.Group();
  stack.position.set(-0.1, 0, -0.44);
  for (let i = 0; i < 4; i++) kit.addBox(stack, 0.34, 0.014, 0.26, (i % 2) * 0.015, 0.01 + i * 0.018, 0, i === 3 ? 0xece4d0 : 0xc6bca6, { ry: (i - 1.5) * 0.06 });
  kit.addBoxes(stack, [
    [0.22, 0.004, 0.014, 0, 0.072, -0.04, 0x766c5c, { castShadow: false }],
    [0.24, 0.004, 0.014, 0, 0.072, 0.02, 0x766c5c, { castShadow: false }],
  ]);
  group.add(stack);

  const restingPencil = kit.addBox(group, 0.22, 0.018, 0.018, 0.16, 0.012, -0.32, 0xdeae3e, { ry: 0.35, metal: true });
  restingPencil.userData.dynamic = true;

  // Maroon Open Field Logbook + 3-Segment Curved Flip Page
  const logbook = new THREE.Group();
  logbook.position.set(0, 0.01, 0);
  logbook.rotation.y = 0.24;
  kit.addBoxes(logbook, [
    [0.56, 0.016, 0.38, 0, 0.008, 0, 0x762e24],
    [0.25, 0.024, 0.34, -0.135, 0.026, 0, 0xece4d0],
    [0.25, 0.024, 0.34, 0.135, 0.026, 0, 0xf2ecda],
  ]);
  kit.addBakedShadow(logbook, 0.66, 0.48, -0.01, 0.005, 0.02, 'contact');
  kit.addBakedShadow(stack, 0.46, 0.36, 0, 0.015, 0.02, 'soft');
  const leftTex = kit.createCanvasTexture(160, 192);
  const rightTex = kit.createCanvasTexture(160, 192);
  const pageGeo = kit.trackGeometry(new THREE.PlaneGeometry(0.24, 0.33));
  for (const [x, tex] of [[-0.135, leftTex.texture], [0.135, rightTex.texture]] as [number, THREE.CanvasTexture][]) {
    const pg = new THREE.Mesh(pageGeo, kit.trackMaterial(new THREE.MeshBasicMaterial({ map: tex })));
    pg.position.set(x, 0.039, 0);
    pg.rotation.x = -Math.PI * 0.5;
    logbook.add(pg);
  }

  const flipRoot = new THREE.Group();
  flipRoot.userData.dynamic = true;
  flipRoot.position.set(0.005, 0.041, 0);
  flipRoot.visible = false;
  const segs: THREE.Group[] = [];
  let par: THREE.Object3D = flipRoot;
  for (let i = 0; i < 3; i++) {
    const seg = new THREE.Group();
    if (i > 0) seg.position.set(0.08, 0, 0);
    kit.addBox(seg, 0.082, 0.005, 0.325, 0.04, 0, 0, i === 1 ? 0xfaf4e4 : 0xf5eedb, { castShadow: false });
    par.add(seg);
    segs.push(seg);
    par = seg;
  }
  logbook.add(flipRoot);
  group.add(logbook);

  // Articulated Yellow Drafting Lamp
  const lamp = new THREE.Group();
  lamp.position.set(stations.lampDeskLocal[0] - stations.logbookDeskLocal[0], 0, stations.lampDeskLocal[2] - stations.logbookDeskLocal[2]);
  lamp.rotation.y = 0.28;
  const metal = { metal: true };
  kit.addBoxes(lamp, [
    [0.24, 0.05, 0.24, 0, 0.025, 0, 0xac801c, metal],
    [0.18, 0.04, 0.18, 0, 0.06, 0, palette.lampYellow, metal],
    [0.075, 0.075, 0.075, -0.14, 0.56, 0, 0x484c50, metal],
  ]);
  kit.addBakedShadow(lamp, 0.38, 0.38, -0.01, 0.005, 0.02, 'contact');
  const arm1 = new THREE.Group(); arm1.position.set(0, 0.08, 0); arm1.rotation.z = 0.28;
  kit.addBox(arm1, 0.045, 0.52, 0.045, 0, 0.26, 0, palette.lampYellow, metal);
  lamp.add(arm1);
  const arm2 = new THREE.Group(); arm2.position.set(-0.14, 0.56, 0); arm2.rotation.z = -1.05;
  kit.addBox(arm2, 0.042, 0.44, 0.042, 0, 0.22, 0, palette.lampYellowHi, metal);
  lamp.add(arm2);
  const shade = new THREE.Group(); shade.position.set(0.24, 0.72, 0); shade.rotation.z = -0.68;
  kit.addBoxes(shade, [
    [0.1, 0.08, 0.1, 0, 0.06, 0, 0x484c50, metal],
    [0.18, 0.09, 0.18, 0, -0.02, 0, palette.lampYellow, metal],
    [0.26, 0.09, 0.26, 0, -0.1, 0, 0xf0c23c, metal],
  ]);
  const bulbMat = kit.trackMaterial(new THREE.MeshBasicMaterial({ color: 0xfffce8 }));
  const bulb = new THREE.Mesh(kit.unitBox, bulbMat);
  bulb.userData.dynamic = true;
  bulb.scale.set(0.12, 0.08, 0.12);
  bulb.position.set(0, -0.12, 0);
  shade.add(bulb);
  lamp.add(shade);

  const lampLight = new THREE.PointLight(0xffd572, 1.25, 3.4, 1.5);
  lampLight.position.set(0.32, 0.56, 0.04);
  lamp.add(lampLight);
  group.add(lamp);

  const hitMesh = kit.createAutoHitbox(group, 'papers', [0.06, 0.06, 0.06]);

  let curIdx = -1, curLang: Lang = 'en', flipP = 0, flipping = false;
  const syncPages = (idx: number, lang: Lang) => {
    const safe = manifest.fieldLogs.length ? idx % manifest.fieldLogs.length : 0;
    if (safe === curIdx && lang === curLang) return;
    curIdx = safe; curLang = lang;
    const e = manifest.fieldLogs[safe];
    if (e) {
      drawPage(leftTex.ctx, 160, 192, e, 'left', lang, safe);
      drawPage(rightTex.ctx, 160, 192, e, 'right', lang, safe);
      leftTex.texture.needsUpdate = rightTex.texture.needsUpdate = true;
    }
  };
  syncPages(0, 'en');

  return {
    id: 'field-logbook-lamp',
    zoneId: 'papers',
    group,
    hitMeshes: [hitMesh],
    lights: [lampLight],
    getWorldBounds() { group.updateMatrixWorld(true); return new THREE.Box3().setFromObject(group); },
    getCameraAnchor(): CameraAnchor {
      group.updateMatrixWorld(true);
      const o = new THREE.Vector3(0, 0.04, 0).applyMatrix4(group.matrixWorld);
      return { pos: o.clone().add(new THREE.Vector3(-0.14, 0.72, 0.78)), look: o.clone().add(new THREE.Vector3(0.02, 0.02, -0.06)), fov: 35 };
    },
    triggerPageFlip() { flipping = true; flipP = 0; flipRoot.visible = true; },
    update(dt: number, elapsed: number, ctx: EntityUpdateContext) {
      syncPages(ctx.logIndex, ctx.lang);
      restingPencil.visible = ctx.activeZone !== 'papers';
      lampLight.intensity = THREE.MathUtils.lerp(lampLight.intensity, ctx.lampOn ? 1.25 + (ctx.motionEnabled ? Math.sin(elapsed * 5) * 0.04 : 0) : 0, Math.min(1, dt * 10));
      bulbMat.color.setHex(ctx.lampOn ? 0xfffce8 : 0x5c584e);
      if (flipping) {
        flipP += dt * (ctx.motionEnabled ? 2.4 : 12);
        if (flipP >= 1) { flipping = false; flipP = 0; flipRoot.visible = false; }
        else {
          const ease = flipP * flipP * (3 - 2 * flipP);
          const curl = Math.sin(flipP * Math.PI);
          segs[0].rotation.z = ease * Math.PI;
          segs[1].rotation.z = -curl * 0.42;
          segs[2].rotation.z = -curl * 0.56;
        }
      }
    },
    dispose() {},
  };
}

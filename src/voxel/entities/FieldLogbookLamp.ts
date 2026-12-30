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

  // Stack of papers + resting yellow pencil (front-left beside logbook, zero overlap with lamp or desk edges!)
  const stack = new THREE.Group();
  stack.position.set(-0.52, 0, 0.28);
  for (let i = 0; i < 4; i++) kit.addBox(stack, 0.34, 0.014, 0.26, (i % 2) * 0.015, 0.01 + i * 0.018, 0, i === 3 ? 0xece4d0 : 0xc6bca6, { ry: (i - 1.5) * 0.06 });
  kit.addBoxes(stack, [
    [0.22, 0.004, 0.014, 0, 0.072, -0.04, 0x766c5c, { castShadow: false }],
    [0.24, 0.004, 0.014, 0, 0.072, 0.02, 0x766c5c, { castShadow: false }],
  ]);
  group.add(stack);

  const restingPencil = kit.addBox(group, 0.22, 0.018, 0.018, -0.18, 0.012, 0.24, 0xdeae3e, { ry: 0.35, metal: true });
  restingPencil.userData.dynamic = true;

  // Maroon Open Field Logbook facing the Seated Knight (+Z look -> ry = Math.PI - 0.20) + 3-Segment Flip Page
  const logbook = new THREE.Group();
  logbook.position.set(0, 0.01, 0);
  logbook.rotation.y = Math.PI - 0.20;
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

  // Articulated Sculpted Brass/Yellow Architect Drafting Lamp aimed directly at the Field Logbook!
  // Lamp sits at (-1.22, -0.18), Logbook at (-0.68, -0.08) -> dx=+0.54, dz=+0.10 -> ry = -atan2(0.10, 0.54) = -0.183
  const lamp = new THREE.Group();
  lamp.position.set(stations.lampDeskLocal[0] - stations.logbookDeskLocal[0], 0, stations.lampDeskLocal[2] - stations.logbookDeskLocal[2]);
  lamp.rotation.y = -0.183;
  const lampYellowMat = kit.trackMaterial(new THREE.MeshStandardMaterial({ color: palette.lampYellow, metalness: 0.45, roughness: 0.34, envMapIntensity: 0.9 }));
  const lampDarkMat = kit.getPbrMaterial('steelDark');
  const lampBase = new THREE.Mesh(kit.trackGeometry(new THREE.CylinderGeometry(0.11, 0.135, 0.048, 16)), lampYellowMat);
  lampBase.position.y = 0.024;
  const lampBaseTop = new THREE.Mesh(kit.trackGeometry(new THREE.CylinderGeometry(0.06, 0.095, 0.035, 14)), lampYellowMat);
  lampBaseTop.position.y = 0.062;
  // Lower stem: starts at (0, 0.08, 0), len 0.52, rz = +0.28 -> elbow tip at (-0.144, 0.580, 0)
  const arm1 = new THREE.Group();
  arm1.position.set(0, 0.08, 0);
  arm1.rotation.z = 0.28;
  const rod1 = new THREE.Mesh(kit.trackGeometry(new THREE.CylinderGeometry(0.018, 0.020, 0.52, 8)), lampYellowMat);
  rod1.position.y = 0.26;
  arm1.add(rod1);
  // Elbow hinge knuckle exactly at arm1 tip (-0.144, 0.580, 0)
  const elbowX = -Math.sin(0.28) * 0.52;
  const elbowY = 0.08 + Math.cos(0.28) * 0.52;
  const jointMesh = new THREE.Mesh(kit.trackGeometry(new THREE.CylinderGeometry(0.032, 0.032, 0.052, 10)), lampDarkMat);
  jointMesh.position.set(elbowX, elbowY, 0);
  jointMesh.rotation.x = Math.PI * 0.5;
  // Upper arm: starts at elbow, len 0.44, rz = -1.05 -> shade swivel tip at (+0.237, 0.799, 0)
  const arm2 = new THREE.Group();
  arm2.position.set(elbowX, elbowY, 0);
  arm2.rotation.z = -1.05;
  const rod2 = new THREE.Mesh(kit.trackGeometry(new THREE.CylinderGeometry(0.016, 0.018, 0.44, 8)), lampYellowMat);
  rod2.position.y = 0.22;
  arm2.add(rod2);
  const headX = elbowX - Math.sin(-1.05) * 0.44;
  const headY = elbowY + Math.cos(-1.05) * 0.44;
  const headSwivel = new THREE.Mesh(kit.trackGeometry(new THREE.CylinderGeometry(0.025, 0.025, 0.044, 10)), lampDarkMat);
  headSwivel.position.set(headX, headY, 0);
  headSwivel.rotation.x = Math.PI * 0.5;
  lamp.add(lampBase, lampBaseTop, arm1, jointMesh, arm2, headSwivel);
  kit.addBakedShadow(lamp, 0.38, 0.38, -0.01, 0.005, 0.02, 'contact');

  // Lathe Architect Shade attached flush to headSwivel & tilted +0.36 rad -> ray hits dead-center of Logbook (+0.54m)!
  const shade = new THREE.Group();
  shade.position.set(headX, headY, 0);
  shade.rotation.z = 0.36;
  const shadePts = [
    new THREE.Vector2(0.046, 0.0),
    new THREE.Vector2(0.056, -0.042),
    new THREE.Vector2(0.108, -0.115),
    new THREE.Vector2(0.148, -0.205),
    new THREE.Vector2(0.135, -0.205),
  ];
  const shadeCap = new THREE.Mesh(kit.trackGeometry(new THREE.CylinderGeometry(0.044, 0.048, 0.055, 12)), lampDarkMat);
  shadeCap.position.y = -0.018;
  const shadeMesh = new THREE.Mesh(kit.trackGeometry(new THREE.LatheGeometry(shadePts, 16)), lampYellowMat);
  shade.add(shadeCap, shadeMesh);
  const bulbMat = kit.trackMaterial(new THREE.MeshBasicMaterial({ color: 0xfffce8 }));
  const bulb = new THREE.Mesh(kit.trackGeometry(new THREE.SphereGeometry(0.050, 10, 8)), bulbMat);
  bulb.userData.dynamic = true;
  bulb.position.set(0, -0.185, 0);
  shade.add(bulb);
  const lampGlow = kit.addGlowSprite(shade, 0xffe28a, 0.58, 0, -0.21, 0, 0.46);
  lamp.add(shade);

  const lampLight = new THREE.PointLight(0xffd572, 1.25, 3.4, 1.5);
  lampLight.position.set(headX + 0.14, headY - 0.24, 0.02);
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
      // Over-the-Right-Shoulder reading view behind the Knight so open Field Logbook pages are 100% right-side-up!
      group.updateMatrixWorld(true);
      const posWorld = new THREE.Vector3(-0.08, 0.72, -0.74).applyMatrix4(group.matrixWorld);
      const lookWorld = new THREE.Vector3(0.02, 0.03, 0.02).applyMatrix4(group.matrixWorld);
      return { pos: posWorld, look: lookWorld, fov: 36 };
    },
    triggerPageFlip() { flipping = true; flipP = 0; flipRoot.visible = true; },
    update(dt: number, elapsed: number, ctx: EntityUpdateContext) {
      syncPages(ctx.logIndex, ctx.lang);
      restingPencil.visible = ctx.activeZone !== 'papers';
      lampLight.intensity = THREE.MathUtils.lerp(lampLight.intensity, ctx.lampOn ? 1.25 + (ctx.motionEnabled ? Math.sin(elapsed * 5) * 0.04 : 0) : 0, Math.min(1, dt * 10));
      bulbMat.color.setHex(ctx.lampOn ? 0xfffce8 : 0x5c584e);
      (lampGlow.material as THREE.SpriteMaterial).opacity = ctx.lampOn ? 0.48 : 0.0;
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

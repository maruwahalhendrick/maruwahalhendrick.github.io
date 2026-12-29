import * as THREE from 'three';
import { ATELIER_PARAMS, deskLocalToWorld } from '../params';
import type { VoxelKit } from '../primitives';
import type { AtelierManifest, CameraAnchor, EntityUpdateContext, OscWaveformMode, VoxelEntity } from '../types';

function drawOscilloscopeScreen(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  modes: OscWaveformMode[],
  modeIdx: number,
  elapsed: number
): void {
  const mode = modes[modeIdx % Math.max(1, modes.length)];
  if (!mode) return;

  ctx.fillStyle = '#0F3B24';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#1E6440';
  ctx.lineWidth = 1;
  for (let gx = 20; gx < w; gx += 20) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, h);
    ctx.stroke();
  }
  for (let gy = 20; gy < h; gy += 20) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(w, gy);
    ctx.stroke();
  }

  ctx.fillStyle = '#92FFC0';
  ctx.font = 'bold 11px monospace';
  ctx.fillText(mode.label.slice(0, 22), 8, 16);
  ctx.fillStyle = '#EBE4D2';
  ctx.font = '9.5px monospace';
  ctx.fillText(mode.stat.slice(0, 28), 8, h - 8);

  ctx.strokeStyle = mode.color;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let x = 4; x < w - 4; x += 2) {
    const u = x * 0.11 + elapsed * 4.6;
    let val = 0;
    if (mode.shape === 'sine') {
      val = Math.sin(u) * 26 + Math.sin(u * 2.2 - elapsed * 2.4) * 8;
    } else if (mode.shape === 'spike') {
      const cyc = ((u * 0.35) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      val = cyc < 0.7 ? -Math.sin((cyc / 0.7) * Math.PI) * 34 + 14 : 14;
    } else if (mode.shape === 'square') {
      val = Math.sin(u) >= 0 ? -22 : 22;
    } else {
      val = Math.sin(u * 1.9) * 24 * Math.sin((x / w) * Math.PI);
    }
    const y = h * 0.52 + val;
    if (x === 4) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

export function createRoboticHarnessOsc(kit: VoxelKit, manifest: AtelierManifest): VoxelEntity {
  const { desk, stations, palette } = ATELIER_PARAMS;
  const modes = manifest.oscModes;

  const group = new THREE.Group();
  group.name = 'RoboticHarnessAndOsc';
  const [wx, wy, wz] = deskLocalToWorld(...stations.robotArmDeskLocal);
  group.position.set(wx, wy, wz);
  group.rotation.y = desk.rotY;

  // 1. Metallic Steel & Golden-Geared Robotic Arm
  const base = new THREE.Group();
  base.rotation.y = -0.35;
  group.add(base);

  kit.addBox(base, 0.34, 0.06, 0.34, 0, 0.03, 0, 0x485056, { metal: true });
  kit.addBox(base, 0.26, 0.08, 0.26, 0, 0.09, 0, 0x687278, { metal: true });
  kit.addBox(base, 0.18, 0.12, 0.18, 0, 0.18, 0, 0x687278, { metal: true });
  kit.addBakedShadow(base, 0.50, 0.50, -0.02, 0.005, 0.03, 'contact');

  const j0 = new THREE.Group();
  j0.userData.dynamic = true;
  j0.position.set(0, 0.22, 0);
  base.add(j0);
  kit.addBox(j0, 0.15, 0.15, 0.16, 0, 0, 0, 0x485056, { metal: true });
  kit.addBox(j0, 0.07, 0.07, 0.03, 0, 0, 0.09, palette.brassHi, { metal: true });

  const link1 = new THREE.Group();
  link1.userData.dynamic = true;
  link1.rotation.z = -0.25;
  j0.add(link1);
  kit.addBox(link1, 0.11, 0.48, 0.10, 0, 0.24, 0, 0x687278, { metal: true });
  kit.addBox(link1, 0.04, 0.36, 0.04, -0.07, 0.22, 0, 0x949ea4, { metal: true });

  const j1 = new THREE.Group();
  j1.userData.dynamic = true;
  j1.position.set(0, 0.48, 0);
  link1.add(j1);
  kit.bakeStatic(link1);
  kit.bakeStatic(j0);

  // 8-tooth Spinning Golden Gear
  const bigGear = new THREE.Group();
  bigGear.position.set(0, 0, 0.075);
  j1.add(bigGear);
  kit.addBox(bigGear, 0.18, 0.18, 0.04, 0, 0, 0, palette.brassHi, { metal: true });
  for (let g = 0; g < 8; g++) {
    const ga = (g / 8) * Math.PI * 2;
    kit.addBox(bigGear, 0.042, 0.042, 0.042, Math.cos(ga) * 0.105, Math.sin(ga) * 0.105, 0, 0xb88a2a, {
      metal: true,
    });
  }
  kit.addBox(bigGear, 0.08, 0.08, 0.03, 0, 0, 0.02, 0x485056, { metal: true });
  kit.bakeStatic(bigGear);

  const link2 = new THREE.Group();
  link2.rotation.z = 1.15;
  j1.add(link2);
  kit.addBox(link2, 0.095, 0.44, 0.09, 0, 0.22, 0, 0x687278, { metal: true });

  const j2 = new THREE.Group();
  j2.position.set(0, 0.44, 0);
  link2.add(j2);
  kit.addBox(j2, 0.12, 0.12, 0.12, 0, 0, 0, palette.brassHi, { metal: true });

  const wrist = new THREE.Group();
  wrist.rotation.z = 1.05;
  j2.add(wrist);
  kit.addBox(wrist, 0.08, 0.28, 0.08, 0, 0.14, 0, 0x687278, { metal: true });
  kit.addBox(wrist, 0.045, 0.045, 0.045, 0, 0.28, 0.05, 0x5cffa8, {
    emissive: 0x40f892,
    emissiveIntensity: 1.2,
  });

  const clawL = new THREE.Group();
  clawL.position.set(-0.04, 0.28, 0);
  kit.addBox(clawL, 0.035, 0.14, 0.04, -0.04, 0.07, 0, 0x949ea4, { metal: true, castShadow: false });
  kit.addBox(clawL, 0.03, 0.10, 0.035, -0.01, 0.16, 0, 0x485056, { metal: true, castShadow: false });
  kit.bakeStatic(clawL);
  wrist.add(clawL);

  const clawR = new THREE.Group();
  clawR.position.set(0.04, 0.28, 0);
  kit.addBox(clawR, 0.035, 0.14, 0.04, 0.04, 0.07, 0, 0x949ea4, { metal: true, castShadow: false });
  kit.addBox(clawR, 0.03, 0.10, 0.035, 0.01, 0.16, 0, 0x485056, { metal: true, castShadow: false });
  kit.bakeStatic(clawR);
  wrist.add(clawR);

  // 2. Vintage Cream-Grey CRT Oscilloscope (Front-Right of Desk)
  const oscOffX = stations.oscilloscopeDeskLocal[0] - stations.robotArmDeskLocal[0];
  const oscOffZ = stations.oscilloscopeDeskLocal[2] - stations.robotArmDeskLocal[2];
  const osc = new THREE.Group();
  osc.position.set(oscOffX, 0, oscOffZ);
  osc.rotation.y = -0.22;
  group.add(osc);

  kit.addBox(osc, 0.56, 0.03, 0.03, 0, 0.02, 0.16, 0x60666a, { metal: true });
  kit.addBox(osc, 0.62, 0.38, 0.42, 0, 0.22, 0, palette.crtBody, { shininess: 48 });
  kit.addBakedShadow(osc, 0.80, 0.58, -0.04, 0.005, 0.04, 'contact');
  kit.addBox(osc, 0.60, 0.02, 0.40, 0, 0.41, 0, palette.crtTop);
  kit.addBox(osc, 0.03, 0.18, 0.04, -0.32, 0.22, 0.02, 0x4c5256, { metal: true });
  kit.addBox(osc, 0.22, 0.32, 0.015, 0.18, 0.22, 0.212, palette.crtPanel);
  // Cylindrical rotary control knobs + twin green LEDs
  const dialMat = kit.getPbrMaterial('steelDark');
  for (const [kx, ky, kr] of [[0.13, 0.24, 0.028], [0.23, 0.24, 0.028], [0.13, 0.14, 0.022]]) {
    const knob = new THREE.Mesh(kit.trackGeometry(new THREE.CylinderGeometry(kr, kr, 0.036, 12)), dialMat);
    knob.rotation.x = Math.PI * 0.5;
    knob.position.set(kx, ky, 0.228);
    osc.add(knob);
  }
  kit.addBox(osc, 0.025, 0.025, 0.02, 0.24, 0.16, 0.225, 0x56ff98, { emissive: 0x40f88e, emissiveIntensity: 1.5 });
  kit.addBox(osc, 0.025, 0.025, 0.02, 0.24, 0.11, 0.225, 0x56ff98, { emissive: 0x40f88e, emissiveIntensity: 1.2 });

  // Bezel & Live 2x HiDPI Dynamic CRT Screen + Subtle Fake-Bloom Aura
  kit.addBox(osc, 0.32, 0.28, 0.02, -0.11, 0.22, 0.212, palette.crtBezel);
  const oscTex = kit.createCanvasTexture(192, 160, 2, true);
  const oscGeo = kit.trackGeometry(new THREE.PlaneGeometry(0.28, 0.24));
  const oscMat = kit.trackMaterial(new THREE.MeshBasicMaterial({ map: oscTex.texture }));
  const crtPlane = new THREE.Mesh(oscGeo, oscMat);
  crtPlane.position.set(-0.11, 0.22, 0.224);
  osc.add(crtPlane);
  kit.addGlowSprite(osc, 0x42f592, 0.52, -0.11, 0.22, 0.26, 0.22);

  // 2 Smooth Curved Oscilloscope Probe Cables (TubeGeometry!)
  const probeMat = kit.trackMaterial(new THREE.MeshStandardMaterial({ color: 0x202428, roughness: 0.72, metalness: 0.15 }));
  for (const pts of [
    [new THREE.Vector3(0.12, 0.08, 0.215), new THREE.Vector3(0.16, 0.03, 0.29), new THREE.Vector3(0.25, -0.02, 0.38)],
    [new THREE.Vector3(0.22, 0.08, 0.215), new THREE.Vector3(0.28, 0.02, 0.28), new THREE.Vector3(0.38, -0.04, 0.34)],
  ]) {
    const tube = new THREE.Mesh(kit.trackGeometry(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.011, 6, false)), probeMat);
    osc.add(tube);
  }

  const oscLight = new THREE.PointLight(0x42f592, 0.32, 1.35, 1.9);
  oscLight.position.set(-0.11, 0.22, 0.36);
  osc.add(oscLight);

  const hitMesh = kit.createAutoHitbox(group, 'harness', [0.07, 0.07, 0.07]);

  drawOscilloscopeScreen(oscTex.ctx, 192, 160, modes, 0, 0);
  oscTex.texture.needsUpdate = true;

  let lastOscMode = 0;

  return {
    id: 'robotic-harness-osc',
    zoneId: 'harness',
    group,
    hitMeshes: [hitMesh],
    lights: [oscLight],
    getWorldBounds() {
      group.updateMatrixWorld(true);
      return new THREE.Box3().setFromObject(group);
    },
    getCameraAnchor(): CameraAnchor {
      group.updateMatrixWorld(true);
      const center = new THREE.Vector3(-0.02, 0.36, 0.22).applyMatrix4(group.matrixWorld);
      return {
        pos: center.clone().add(new THREE.Vector3(-0.48, 0.58, 2.24)),
        look: center.clone().add(new THREE.Vector3(-0.04, 0.0, -0.04)),
        fov: 42,
      };
    },
    update(dt: number, elapsed: number, ctx: EntityUpdateContext) {
      if (ctx.motionEnabled) {
        j0.rotation.y = Math.sin(elapsed * 0.72) * 0.34;
        link1.rotation.z = -0.25 + Math.sin(elapsed * 1.1) * 0.12;
        link2.rotation.z = 1.15 + Math.cos(elapsed * 1.1) * 0.16;
        wrist.rotation.z = 1.05 + Math.sin(elapsed * 1.6) * 0.14;
        bigGear.rotation.z += dt * 1.4;
        const grip = 0.08 + Math.max(0, Math.sin(elapsed * 2.4)) * 0.24;
        clawL.rotation.z = grip;
        clawR.rotation.z = -grip;
      }

      if (ctx.oscModeIndex !== lastOscMode || (ctx.textureTick && ctx.motionEnabled)) {
        lastOscMode = ctx.oscModeIndex;
        drawOscilloscopeScreen(oscTex.ctx, 192, 160, modes, ctx.oscModeIndex, elapsed);
        oscTex.texture.needsUpdate = true;
      }
    },
    dispose() {},
  };
}

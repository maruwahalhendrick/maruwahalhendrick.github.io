import * as THREE from 'three';
import { ATELIER_PARAMS } from '../params';
import type { VoxelKit } from '../primitives';
import type { CameraAnchor, EntityUpdateContext, VoxelEntity } from '../types';

const OSC_MODES = [
  { id: 'avx1', label: 'AVX1 2-CORE ROOF', stat: '6.78 t/s | 0% SMT', color: '#27E084' },
  { id: 'idle', label: 'PI-TEK 0 MB IDLE', stat: 'PROXY 13 MiB | WAKE 1.5s', color: '#DFBA78' },
  { id: 'guard', label: 'L1 SAFETY GUARD', stat: '4/4 OOD BLOCKED', color: '#27E084' },
  { id: 'moe', label: 'NEMOTRON 3.5 MoE', stat: '375.5 tok/s | 12B ACT', color: '#DFBA78' },
];

function drawOscilloscopeScreen(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  modeIdx: number,
  elapsed: number
): void {
  const mode = OSC_MODES[modeIdx % OSC_MODES.length];

  // Deep phosphor CRT background
  ctx.fillStyle = '#06190F';
  ctx.fillRect(0, 0, w, h);

  // Graticule grid
  ctx.strokeStyle = 'rgba(39, 224, 132, 0.16)';
  ctx.lineWidth = 1;
  for (let x = 24; x < w; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 24; y < h; y += 24) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Header & Stat labels
  ctx.fillStyle = mode.color;
  ctx.font = 'bold 11px monospace';
  ctx.fillText(mode.label, 8, 16);
  ctx.fillStyle = '#EBE4D2';
  ctx.font = '10px monospace';
  ctx.fillText(mode.stat, 8, h - 8);

  // Live deterministic telemetry waveform
  ctx.strokeStyle = mode.color;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let x = 8; x < w - 8; x += 3) {
    const nx = (x - 8) / (w - 16);
    let yOff = 0;
    if (mode.id === 'avx1') {
      yOff = Math.sin(nx * 14 + elapsed * 3.8) * 26 + Math.sin(nx * 28 - elapsed * 2.1) * 9;
    } else if (mode.id === 'idle') {
      // Flat 0 MB idle baseline with crisp 1.5s wake spike
      const spikePos = (elapsed * 0.28) % 1;
      const dist = Math.abs(nx - spikePos);
      yOff = dist < 0.08 ? -Math.cos((dist / 0.08) * Math.PI * 0.5) * 42 : 20;
    } else if (mode.id === 'guard') {
      // Deterministic square logic pulses
      yOff = Math.sin(nx * 18 + elapsed * 3.2) > 0 ? -24 : 20;
    } else {
      // High-frequency MoE burst wave
      yOff = Math.sin(nx * 30 + elapsed * 6.0) * 18 * Math.sin(nx * Math.PI);
    }
    const py = h * 0.52 + yOff;
    if (x === 8) ctx.moveTo(x, py);
    else ctx.lineTo(x, py);
  }
  ctx.stroke();
}

/**
 * Independent Station 04 ('harness'): Brass & Forest-Steel Robotic Harness Arm
 * (interlocking spinning gears, shoulder/elbow/wrist joints, 2-jaw pincer)
 * + Vintage CRT Oscilloscope plotting real pi-tek / AVX1 / Nemotron waveforms.
 */
export function createRoboticHarnessOsc(kit: VoxelKit): VoxelEntity {
  const { desk, stations, palette } = ATELIER_PARAMS;

  const group = new THREE.Group();
  group.name = 'RoboticHarnessAndOsc';
  group.position.set(
    desk.pos[0] + stations.robotArmOffset[0],
    desk.topY,
    desk.pos[2] + stations.robotArmOffset[2]
  );

  // ---------------------------------------------------------------------------
  // 1. MULTI-JOINTED BRASS & FOREST-STEEL ROBOTIC HARNESS ARM
  // ---------------------------------------------------------------------------
  const armBase = new THREE.Group();
  group.add(armBase);

  // Heavy hexagonal-style base plinth + Edge PCB test module on desk
  kit.addBox(armBase, 0.24, 0.05, 0.24, 0, 0.025, 0, palette.forest);
  kit.addBox(armBase, 0.18, 0.04, 0.18, 0, 0.07, 0, palette.brassDark);
  // Mini edge PCB module under gripper reach
  kit.addBox(armBase, 0.16, 0.016, 0.14, -0.06, 0.008, 0.24, palette.emerald);
  kit.addBox(armBase, 0.06, 0.024, 0.06, -0.06, 0.02, 0.24, palette.ink);
  kit.addBox(armBase, 0.018, 0.018, 0.018, 0.0, 0.02, 0.27, 0x27e084, {
    emissive: 0x27e084,
    emissiveIntensity: 0.9,
    castShadow: false,
  });

  // Rotating Turret
  const turret = new THREE.Group();
  turret.position.set(0, 0.09, 0);
  armBase.add(turret);
  kit.addBox(turret, 0.14, 0.10, 0.14, 0, 0.05, 0, palette.steelDark);

  // Spinning Brass Shoulder Gear
  const gearA = new THREE.Group();
  gearA.position.set(0.085, 0.09, 0);
  kit.addBox(gearA, 0.024, 0.11, 0.11, 0, 0, 0, palette.brassHi);
  kit.addBox(gearA, 0.024, 0.11, 0.11, 0, 0, 0, palette.brass, { rx: Math.PI / 4 });
  turret.add(gearA);

  // Lower Arm Boom
  const boom = new THREE.Group();
  boom.position.set(0, 0.09, 0);
  boom.rotation.x = -0.25;
  turret.add(boom);
  kit.addBox(boom, 0.07, 0.28, 0.07, 0, 0.14, 0, palette.steelMid);
  kit.addBox(boom, 0.085, 0.045, 0.085, 0, 0.28, 0, palette.brass);

  // Spinning Elbow Gear
  const gearB = new THREE.Group();
  gearB.position.set(-0.058, 0.28, 0);
  kit.addBox(gearB, 0.022, 0.085, 0.085, 0, 0, 0, palette.brassHi);
  kit.addBox(gearB, 0.022, 0.085, 0.085, 0, 0, 0, palette.brass, { rx: Math.PI / 4 });
  boom.add(gearB);

  // Forearm Segment
  const forearm = new THREE.Group();
  forearm.position.set(0, 0.28, 0);
  forearm.rotation.x = 1.15;
  boom.add(forearm);
  kit.addBox(forearm, 0.056, 0.24, 0.056, 0, 0.12, 0, palette.forest);
  kit.addBox(forearm, 0.066, 0.04, 0.066, 0, 0.24, 0, palette.brassHi);

  // 2-Jaw Pincer Gripper
  const wrist = new THREE.Group();
  wrist.position.set(0, 0.25, 0);
  forearm.add(wrist);
  const jawL = new THREE.Group();
  jawL.position.set(-0.026, 0, 0);
  kit.addBox(jawL, 0.018, 0.09, 0.028, 0, 0.045, 0, palette.steelLight);
  wrist.add(jawL);

  const jawR = new THREE.Group();
  jawR.position.set(0.026, 0, 0);
  kit.addBox(jawR, 0.018, 0.09, 0.028, 0, 0.045, 0, palette.steelLight);
  wrist.add(jawR);

  // ---------------------------------------------------------------------------
  // 2. VINTAGE CRT OSCILLOSCOPE (RELATIVE TO HARNESS STATION)
  // ---------------------------------------------------------------------------
  const oscOffsetX = stations.oscilloscopeOffset[0] - stations.robotArmOffset[0];
  const oscOffsetZ = stations.oscilloscopeOffset[2] - stations.robotArmOffset[2];
  const oscGroup = new THREE.Group();
  oscGroup.name = 'CRTOscilloscope';
  oscGroup.position.set(oscOffsetX, 0, oscOffsetZ);
  oscGroup.rotation.y = -0.34;
  group.add(oscGroup);

  // Forest-slate metal chassis + brass feet + bezel
  kit.addBox(oscGroup, 0.34, 0.26, 0.30, 0, 0.145, 0, palette.crtBody);
  kit.addBox(oscGroup, 0.355, 0.03, 0.315, 0, 0.28, 0, palette.forest);
  // Rubber feet
  kit.addBox(oscGroup, 0.04, 0.02, 0.04, -0.13, 0.01, 0.11, palette.ink);
  kit.addBox(oscGroup, 0.04, 0.02, 0.04, 0.13, 0.01, 0.11, palette.ink);
  kit.addBox(oscGroup, 0.04, 0.02, 0.04, -0.13, 0.01, -0.11, palette.ink);
  kit.addBox(oscGroup, 0.04, 0.02, 0.04, 0.13, 0.01, -0.11, palette.ink);

  // Control knobs on right bezel
  kit.addBox(oscGroup, 0.034, 0.034, 0.025, 0.125, 0.20, 0.155, palette.brassHi);
  kit.addBox(oscGroup, 0.034, 0.034, 0.025, 0.125, 0.13, 0.155, palette.brass);
  kit.addBox(oscGroup, 0.022, 0.022, 0.02, 0.125, 0.07, 0.155, 0x27e084, {
    emissive: 0x27e084,
    emissiveIntensity: 0.9,
    castShadow: false,
  });

  // Live 12 Hz CRT CanvasTexture Screen
  const oscTex = kit.createCanvasTexture(224, 168);
  const oscGeo = kit.trackGeometry(new THREE.PlaneGeometry(0.20, 0.165));
  const oscMat = kit.trackMaterial(new THREE.MeshBasicMaterial({ map: oscTex.texture }));
  const oscScreen = new THREE.Mesh(oscGeo, oscMat);
  oscScreen.position.set(-0.04, 0.145, 0.153);
  oscGroup.add(oscScreen);

  // Phosphor glow PointLight attached directly to oscGroup
  const oscLight = new THREE.PointLight(0x27e084, 0.55, 1.9, 1.8);
  oscLight.position.set(-0.04, 0.16, 0.28);
  oscGroup.add(oscLight);

  // Auto-derived hitbox covering robotic harness + oscilloscope
  const hitMesh = kit.createAutoHitbox(group, 'harness', [0.07, 0.07, 0.07]);

  drawOscilloscopeScreen(oscTex.ctx, 224, 168, 0, 0);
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
      const center = new THREE.Vector3(0.14, 0.22, 0.0).applyMatrix4(group.matrixWorld);
      return {
        pos: center.clone().add(new THREE.Vector3(0.32, 0.36, 1.02)),
        look: center.clone().add(new THREE.Vector3(-0.02, -0.02, 0)),
        fov: 38,
      };
    },
    update(dt: number, elapsed: number, ctx: EntityUpdateContext) {
      if (ctx.motionEnabled) {
        // Mechanical robotic arm patrol & gear spin
        turret.rotation.y = Math.sin(elapsed * 0.72) * 0.42;
        boom.rotation.x = -0.25 + Math.sin(elapsed * 1.15) * 0.14;
        forearm.rotation.x = 1.15 + Math.cos(elapsed * 1.15) * 0.18;
        const grip = 0.08 + Math.max(0, Math.sin(elapsed * 2.4)) * 0.24;
        jawL.rotation.z = grip;
        jawR.rotation.z = -grip;
        gearA.rotation.x += dt * 1.45;
        gearB.rotation.x -= dt * 2.15;
      }

      // Throttled 12 Hz CRT waveform refresh
      if (ctx.textureTick || ctx.oscModeIndex !== lastOscMode) {
        lastOscMode = ctx.oscModeIndex;
        drawOscilloscopeScreen(oscTex.ctx, 224, 168, ctx.oscModeIndex, elapsed);
        oscTex.texture.needsUpdate = true;
      }
    },
    dispose() {},
  };
}

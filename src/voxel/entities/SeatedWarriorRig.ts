import * as THREE from 'three';
import { ATELIER_PARAMS, deskLocalToWorld } from '../params';
import type { BoxSpec, VoxelKit } from '../primitives';
import type { CameraAnchor, EntityUpdateContext, VoxelEntity } from '../types';

const _y = new THREE.Vector3();
const _x = new THREE.Vector3();
const _z = new THREE.Vector3();
const _basis = new THREE.Matrix4();
const _toW = new THREE.Vector3();
const _bend = new THREE.Vector3();
const _dirA = new THREE.Vector3();
const _dirB = new THREE.Vector3();
const _uq = new THREE.Quaternion();
const _lq = new THREE.Quaternion();
const _invUq = new THREE.Quaternion();

const WARRIOR_POSES: Record<string, [number, number, number, number, number, number]> = {
  archive: [-0.68, 0.04, -0.22, 0.06, 0, 0],
  papers: [-0.44, 0.3, -0.28, 0.12, -0.14, 0.06],
  harness: [0.54, 0.12, 0.24, 0.06, 0.08, 0],
  thinkpad: [0, 0.28, 0, 0.09, 0, 0],
};

function orientBoneInto(dir: THREE.Vector3, hintZ: THREE.Vector3, outQ: THREE.Quaternion): void {
  _y.copy(dir).negate().normalize();
  _x.crossVectors(_y, hintZ);
  if (_x.lengthSq() < 1e-5) _x.set(1, 0, 0);
  _x.normalize();
  _z.crossVectors(_x, _y).normalize();
  outQ.setFromRotationMatrix(_basis.makeBasis(_x, _y, _z));
}

function solveArmIK(S: THREE.Vector3, W: THREE.Vector3, L1: number, L2: number, pole: THREE.Vector3, outE: THREE.Vector3, outW: THREE.Vector3): void {
  _toW.subVectors(W, S);
  const raw = _toW.length() || 0.001;
  const dist = THREE.MathUtils.clamp(raw, Math.abs(L1 - L2) + 0.03, L1 + L2 - 0.015);
  _toW.divideScalar(raw);
  outW.copy(S).addScaledVector(_toW, dist);
  const cosA = THREE.MathUtils.clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1);
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  _bend.copy(pole).addScaledVector(_toW, -pole.dot(_toW));
  if (_bend.lengthSq() < 1e-5) _bend.set(0, -1, 0);
  else _bend.normalize();
  outE.copy(S).addScaledVector(_toW, L1 * cosA).addScaledVector(_bend, L1 * sinA);
}

function orientLeg(seg: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3): void {
  seg.position.copy(a);
  const dir = new THREE.Vector3().subVectors(b, a);
  if (dir.lengthSq() > 1e-8) seg.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.normalize());
}

export function createSeatedWarriorRig(kit: VoxelKit): VoxelEntity {
  const { desk, warrior, stations, palette } = ATELIER_PARAMS;
  const group = new THREE.Group();
  group.name = 'FullBodyArmoredWarrior';
  const [wx, , wz] = deskLocalToWorld(warrior.deskLocalPos[0], 0, warrior.deskLocalPos[2]);
  group.position.set(wx, 0, wz);
  group.rotation.y = desk.rotY + warrior.deskLocalRotY;

  const sMid = { metal: true, shininess: 95 };
  const sDark = { metal: true, shininess: 70 };
  const sHi = { metal: true, shininess: 120 };
  const chain = { metal: true, shininess: 40 };

  // 1. Full Lower Body: Pelvis -> Thighs -> Poleyn Knees -> Greaves -> Steel Sabatons @ y = 0
  const pelvis = new THREE.Group();
  pelvis.position.set(0, warrior.pelvisY, 0);
  kit.addBoxes(pelvis, [
    [0.46, 0.16, 0.3, 0, 0.06, 0, palette.steelDark, sDark],
    [0.48, 0.07, 0.33, 0, 0.16, 0, palette.leatherBrown],
    [0.09, 0.08, 0.025, 0, 0.16, 0.17, palette.buckleSilver, sHi],
  ]);
  group.add(pelvis);

  const boots: THREE.Group[] = [];
  for (const side of [-1, 1] as const) {
    const lx = side * warrior.hipSpreadX;
    const hip = new THREE.Vector3(lx, warrior.pelvisY + 0.02, 0.04);
    const knee = new THREE.Vector3(lx * 1.06, warrior.kneeY, warrior.kneeZ);
    const ankle = new THREE.Vector3(lx * 1.06, warrior.ankleY, warrior.kneeZ + 0.04);

    const tLen = hip.distanceTo(knee);
    const thigh = new THREE.Group();
    kit.addBoxes(thigh, [
      [0.16, tLen, 0.16, 0, -tLen / 2, 0, 0x444646, sDark],
      [0.125, tLen * 0.78, 0.04, 0, -tLen / 2, 0.075, palette.steelMid, sMid],
    ]);
    orientLeg(thigh, hip, knee);
    group.add(thigh);

    const kGrp = new THREE.Group();
    kGrp.position.copy(knee);
    kit.addBoxes(kGrp, [
      [0.165, 0.135, 0.165, 0, 0, 0.02, palette.steelHi, sHi],
      [0.17, 0.032, 0.17, 0, 0, 0.024, palette.leatherBrown],
    ]);
    group.add(kGrp);

    const sLen = knee.distanceTo(ankle);
    const shin = new THREE.Group();
    kit.addBoxes(shin, [
      [0.14, sLen, 0.145, 0, -sLen / 2, 0, palette.steelMid, sMid],
      [0.105, sLen * 0.86, 0.04, 0, -sLen / 2, 0.068, palette.steelHi, sHi],
      [0.148, 0.034, 0.155, 0, -sLen + 0.04, 0, palette.leatherBrown],
    ]);
    orientLeg(shin, knee, ankle);
    group.add(shin);

    const boot = new THREE.Group();
    if (side === -1) boot.userData.dynamic = true;
    boot.position.set(ankle.x, 0, ankle.z);
    kit.addBoxes(boot, [
      [0.15, 0.03, warrior.bootLength, 0, 0.015, 0.06, palette.leatherDark],
      [0.145, 0.075, 0.14, 0, 0.065, 0, palette.steelDark, sDark],
      [0.14, 0.062, 0.14, 0, 0.06, 0.11, palette.steelHi, sHi],
      [0.152, 0.024, 0.036, 0, 0.088, 0.04, palette.buckleSilver, sHi],
    ]);
    if (side === -1) kit.bakeStatic(boot);
    group.add(boot);
    boots.push(boot);
  }

  // 2. Cuirass Torso + Close-Helm with 12 Breather Dots
  const torso = new THREE.Group();
  torso.userData.dynamic = true;
  torso.position.set(0, 0.2, 0);
  kit.addBoxes(torso, [
    [0.44, 0.24, 0.28, 0, 0.12, 0.01, palette.steelPlackart, sMid],
    [0.54, 0.3, 0.32, 0, 0.36, 0.02, palette.steelMid, sMid],
    [0.14, 0.26, 0.04, 0, 0.36, 0.17, palette.steelLight, sHi],
    [0.065, 0.26, 0.02, 0, 0.32, 0.195, palette.leatherBrown],
    [0.085, 0.065, 0.02, 0, 0.35, 0.205, palette.buckleSilver, sHi],
    [0.34, 0.08, 0.28, 0, 0.52, 0.02, palette.chainmail, chain],
    [0.3, 0.06, 0.14, 0, 0.49, 0.12, 0x585a59, chain],
  ]);
  pelvis.add(torso);

  const head = new THREE.Group();
  head.userData.dynamic = true;
  head.position.set(0, 0.58, 0.02);
  const headBoxes: BoxSpec[] = [
    [0.18, 0.14, 0.18, 0, 0.04, 0, palette.chainmail, chain],
    [0.34, 0.34, 0.36, 0, 0.22, 0, palette.steelMid, sMid],
    [0.26, 0.06, 0.3, 0, 0.4, 0, 0x9a9c97, sHi],
    [0.06, 0.07, 0.34, 0, 0.43, -0.02, 0xb4b6b0, sHi],
    [0.3, 0.14, 0.08, 0, 0.08, -0.17, 0x525453, sDark],
    [0.34, 0.08, 0.06, 0, 0.31, 0.18, 0xb2b3ae, sHi],
    [0.3, 0.18, 0.07, 0, 0.17, 0.19, 0x6c6e6c, sMid],
    [0.1, 0.17, 0.04, 0, 0.17, 0.22, 0x8e908c, sHi],
    [0.26, 0.028, 0.03, 0, 0.255, 0.21, palette.visorSlit],
  ];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 2; c++) {
      headBoxes.push([0.018, 0.018, 0.015, 0.07 + c * 0.045, 0.19 - r * 0.04, 0.23, 0x121314]);
      headBoxes.push([0.018, 0.018, 0.015, -0.07 - c * 0.045, 0.19 - r * 0.04, 0.23, 0x121314]);
    }
  }
  kit.addBoxes(head, headBoxes);
  kit.bakeStatic(head);
  torso.add(head);

  // 3. 2-Bone IK Arms + Layered Pauldrons + 10 Articulated 2-Joint Voxel Fingers
  const L1 = warrior.upperArmLen;
  const L2 = warrior.forearmLen;
  let writingPen: THREE.Group | null = null;

  // Single InstancedMesh for ALL 30 articulated finger boxes across both hands (20+ draw calls -> 1!)
  const fingerInst = kit.trackInstanced(
    new THREE.InstancedMesh(
      kit.unitBox,
      kit.trackMaterial(new THREE.MeshPhongMaterial({ color: 0xffffff, shininess: 120, specular: 0xcfd4d0, flatShading: true })),
      30
    )
  );
  fingerInst.userData.dynamic = true;
  fingerInst.castShadow = false;
  fingerInst.receiveShadow = false;
  fingerInst.frustumCulled = false;
  const fingerBindings: { node: THREE.Object3D; localMat: THREE.Matrix4; idx: number }[] = [];
  let fSlot = 0;
  const addFingerInst = (node: THREE.Object3D, w: number, h: number, d: number, x: number, y: number, z: number, col: number) => {
    const localMat = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(w, h, d));
    fingerInst.setColorAt(fSlot, new THREE.Color(col));
    fingerBindings.push({ node, localMat, idx: fSlot++ });
  };

  const arms = (['L', 'R'] as const).map((side) => {
    const s: 1 | -1 = side === 'L' ? 1 : -1;
    const sp = new THREE.Vector3(s * warrior.shoulderSpreadX, 0.43, 0.02);
    const pauldron = new THREE.Group();
    pauldron.position.copy(sp);
    kit.addBoxes(pauldron, [
      [0.24, 0.15, 0.25, s * 0.02, 0.06, 0, 0x848682, sMid],
      [0.06, 0.1, 0.18, -s * 0.05, 0.15, 0, 0xb8bab4, sHi],
      [0.2, 0.07, 0.21, s * 0.04, -0.05, 0, 0x6a6c6b, sDark],
      [0.18, 0.06, 0.19, s * 0.04, -0.11, 0, 0x585a59, sDark],
    ]);
    torso.add(pauldron);

    const upperArm = new THREE.Group();
    upperArm.userData.dynamic = true;
    upperArm.position.copy(sp);
    kit.addBox(upperArm, 0.125, L1 * 0.92, 0.125, 0, -L1 * 0.5, 0, palette.chainmail, chain);
    torso.add(upperArm);

    const forearm = new THREE.Group();
    forearm.userData.dynamic = true;
    forearm.position.set(0, -L1, 0);
    kit.addBoxes(forearm, [
      [0.155, 0.135, 0.155, 0, 0, -0.02, palette.steelHi, sHi],
      [0.115, L2 * 0.82, 0.115, 0, -L2 * 0.48, 0, 0x80827e, sMid],
      [0.13, 0.032, 0.13, 0, -L2 + 0.05, 0, 0x563422],
      [0.142, 0.048, 0.142, 0, -L2 + 0.015, 0, 0x9c9e98, sHi],
    ]);
    upperArm.add(forearm);

    const hand = new THREE.Group();
    hand.userData.dynamic = true;
    hand.position.set(0, -L2, 0);
    kit.addBoxes(hand, [
      [0.132, 0.092, 0.03, 0, -0.045, 0.016, 0x868884, sMid],
      [0.124, 0.09, 0.036, 0, -0.045, -0.012, palette.leatherDark],
      [0.13, 0.018, 0.022, 0, -0.088, 0.02, 0xc4c2ba, sHi],
    ]);
    forearm.add(hand);
    kit.bakeStatic(forearm);

    const fingers = [
      [-s * 0.068, -0.036, -0.012, 0.048, 0.042, 0.024, s * 0.24],
      [-s * 0.046, -0.094, 0.004, 0.056, 0.046, 0.021, s * 0.04],
      [-s * 0.015, -0.097, 0.005, 0.062, 0.05, 0.021, 0],
      [s * 0.016, -0.094, 0.004, 0.056, 0.044, 0.02, -s * 0.04],
      [s * 0.046, -0.089, 0.002, 0.046, 0.038, 0.018, -s * 0.08],
    ].map(([fx, fy, fz, l1, l2, th, rz], idx) => {
      const prox = new THREE.Group();
      prox.userData.dynamic = true;
      prox.position.set(fx, fy, fz);
      prox.rotation.z = rz;
      addFingerInst(prox, th, l1, th, 0, -l1 * 0.5, 0.003, idx === 0 ? palette.leatherDark : 0xa4a6a0);
      addFingerInst(prox, th * 0.9, 0.012, th * 0.9, 0, -l1, 0, 0x1e2022);
      const dist = new THREE.Group();
      dist.userData.dynamic = true;
      dist.position.set(0, -l1, 0);
      addFingerInst(dist, th * 0.86, l2, th * 0.86, 0, -l2 * 0.5, 0, 0x828480);
      prox.add(dist);
      hand.add(prox);
      return { prox, dist, idx, isThumb: idx === 0 };
    });

    if (side === 'R') {
      const pen = new THREE.Group();
      pen.userData.dynamic = true;
      pen.position.set(0.032, -0.095, -0.018);
      pen.rotation.set(0.65, -0.15, -0.22);
      kit.addBoxes(pen, [
        [0.018, 0.21, 0.018, 0, 0.02, 0, 0xdeae3e, { metal: true }],
        [0.014, 0.038, 0.014, 0, -0.095, 0, palette.ink],
      ]);
      pen.visible = false;
      hand.add(pen);
      writingPen = pen;
    }
    kit.bakeStatic(hand);

    return { side, sp, upperArm, forearm, fingers, pole: new THREE.Vector3(s * 0.72, -0.58, -0.35).normalize() };
  });
  if (fingerInst.instanceColor) fingerInst.instanceColor.needsUpdate = true;
  torso.add(fingerInst);
  kit.bakeStatic(torso);

  // 4. World-Space Smooth IK Targets
  const tpW = new THREE.Vector3(...deskLocalToWorld(...stations.thinkpadDeskLocal));
  const lbW = new THREE.Vector3(...deskLocalToWorld(...stations.logbookDeskLocal));
  const robW = new THREE.Vector3(...deskLocalToWorld(...stations.robotArmDeskLocal));
  const kbY = tpW.y + 0.1;
  const dRight = new THREE.Vector3(Math.cos(desk.rotY), 0, -Math.sin(desk.rotY));
  const dFwd = new THREE.Vector3(Math.sin(desk.rotY), 0, Math.cos(desk.rotY));

  const curL = tpW.clone().addScaledVector(dRight, 0.13).addScaledVector(dFwd, -0.1);
  curL.y = kbY;
  const curR = tpW.clone().addScaledVector(dRight, -0.13).addScaledVector(dFwd, -0.1);
  curR.y = kbY;
  const goalL = curL.clone();
  const goalR = curR.clone();
  const locG = new THREE.Vector3();
  const tmpE = new THREE.Vector3();
  const tmpW = new THREE.Vector3();
  const invTorso = new THREE.Matrix4();
  const tmpFMat = new THREE.Matrix4();
  const up = new THREE.Vector3(0, 1, 0);
  let prevZone = 'overview';
  let lift = 0;

  const targets = [curL, curR];
  const solveAll = (elapsed: number, ctx: EntityUpdateContext) => {
    group.updateMatrixWorld(true);
    torso.updateMatrixWorld(true);
    for (let i = 0; i < 2; i++) {
      const arm = arms[i];
      locG.copy(targets[i]);
      torso.worldToLocal(locG);
      solveArmIK(arm.sp, locG, L1, L2, arm.pole, tmpE, tmpW);
      _dirA.subVectors(tmpE, arm.sp);
      orientBoneInto(_dirA, up, _uq);
      arm.upperArm.quaternion.copy(_uq);
      _dirB.subVectors(tmpW, tmpE);
      orientBoneInto(_dirB, up, _lq);
      _invUq.copy(_uq).invert();
      arm.forearm.quaternion.multiplyQuaternions(_invUq, _lq);

      const typing = ctx.motionEnabled && (ctx.activeZone === 'overview' || ctx.activeZone === 'thinkpad');
      const writingHand = ctx.activeZone === 'papers' && arm.side === 'R';
      for (const f of arm.fingers) {
        if (writingHand) {
          f.prox.rotation.x = f.isThumb ? 0.55 : f.idx <= 2 ? 0.72 : 0.95;
          f.dist.rotation.x = f.isThumb ? 0.35 : 0.65;
        } else if (typing) {
          const w = Math.sin(elapsed * 11.5 + f.idx * 1.4 + (arm.side === 'L' ? 0 : 2.1));
          const tap = w > 0.45 ? (w - 0.45) * 0.85 : 0;
          f.prox.rotation.x = (f.isThumb ? 0.25 : 0.36) + tap;
          f.dist.rotation.x = (f.isThumb ? 0.22 : 0.48) + tap * 0.75;
        } else {
          f.prox.rotation.x = f.isThumb ? 0.22 : 0.32;
          f.dist.rotation.x = f.isThumb ? 0.2 : 0.4;
        }
      }
    }
    torso.updateMatrixWorld(true);
    invTorso.copy(torso.matrixWorld).invert();
    for (const fb of fingerBindings) {
      tmpFMat.multiplyMatrices(invTorso, fb.node.matrixWorld).multiply(fb.localMat);
      fingerInst.setMatrixAt(fb.idx, tmpFMat);
    }
    fingerInst.instanceMatrix.needsUpdate = true;
  };

  solveAll(0, { activeZone: 'overview', activeBookId: null, logIndex: 0, thinkpadPageIndex: 0, oscModeIndex: 0, lampOn: true, motionEnabled: false, textureTick: false, lang: 'en' });

  return {
    id: 'warrior',
    group,
    hitMeshes: [],
    lights: [],
    getWorldBounds() { group.updateMatrixWorld(true); return new THREE.Box3().setFromObject(group); },
    getCameraAnchor(): CameraAnchor { return kit.computeCameraAnchorFromBounds(new THREE.Box3().setFromObject(group), [0.9, 0.3, 1.5], [0, 0.1, 0], 40); },
    update(dt: number, elapsed: number, ctx: EntityUpdateContext) {
      if (ctx.activeZone !== prevZone) { prevZone = ctx.activeZone; lift = 1; }
      const z = ctx.activeZone;
      const [hy, hx, ty, tx, sx, sz] = WARRIOR_POSES[z] ?? [ctx.motionEnabled ? Math.sin(elapsed * 0.55) * 0.14 : 0, 0.22 + (ctx.motionEnabled ? Math.sin(elapsed * 0.9) * 0.04 : 0), 0, 0.06, 0, 0];
      const bl = Math.min(1, dt * (ctx.motionEnabled ? 6 : 24));
      head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, hy, bl);
      head.rotation.x = THREE.MathUtils.lerp(head.rotation.x, hx, bl);
      torso.rotation.y = THREE.MathUtils.lerp(torso.rotation.y, ty, bl);
      torso.rotation.x = THREE.MathUtils.lerp(torso.rotation.x, tx, bl);
      torso.position.set(THREE.MathUtils.lerp(torso.position.x, sx, bl), 0.2 + (ctx.motionEnabled ? Math.sin(elapsed * 1.8) * 0.007 : 0), THREE.MathUtils.lerp(torso.position.z, sz, bl));
      if (ctx.motionEnabled && boots[0]) boots[0].rotation.x = -Math.max(0, Math.sin(elapsed * 2.6)) * 0.028;
      if (writingPen) writingPen.visible = z === 'papers';

      if (z === 'papers') {
        const scX = ctx.motionEnabled ? Math.sin(elapsed * 4.2) * 0.065 : 0;
        const scZ = ctx.motionEnabled ? Math.cos(elapsed * 2.8) * 0.03 : 0;
        goalR.copy(lbW).addScaledVector(dRight, 0.14 + scX).addScaledVector(dFwd, -0.06 + scZ);
        goalR.y = lbW.y + 0.11 + (ctx.motionEnabled ? Math.abs(Math.sin(elapsed * 8.5)) * 0.008 : 0);
        goalL.copy(tpW).addScaledVector(dRight, -0.02).addScaledVector(dFwd, -0.12);
        goalL.y = kbY - 0.01;
      } else if (z === 'harness') {
        goalL.copy(robW).addScaledVector(dRight, -0.42).addScaledVector(dFwd, 0.18);
        goalL.y = robW.y + 0.16 + (ctx.motionEnabled ? Math.sin(elapsed * 2.2) * 0.025 : 0);
        goalR.copy(tpW).addScaledVector(dRight, -0.12).addScaledVector(dFwd, -0.11);
        goalR.y = kbY - 0.01;
      } else if (ctx.motionEnabled && (z === 'overview' || z === 'thinkpad')) {
        goalL.copy(tpW).addScaledVector(dRight, 0.13 + Math.sin(elapsed * 2.5) * 0.045).addScaledVector(dFwd, -0.11 + Math.cos(elapsed * 3.1) * 0.03);
        goalL.y = kbY + (Math.sin(elapsed * 8.8) > 0.35 ? 0.016 : 0);
        goalR.copy(tpW).addScaledVector(dRight, -0.13 + Math.cos(elapsed * 2.9) * 0.045).addScaledVector(dFwd, -0.11 + Math.sin(elapsed * 2.6) * 0.03);
        goalR.y = kbY + (Math.sin(elapsed * 8.8 + 2.2) > 0.35 ? 0.016 : 0);
      } else {
        goalL.copy(tpW).addScaledVector(dRight, 0.14).addScaledVector(dFwd, -0.12); goalL.y = kbY;
        goalR.copy(tpW).addScaledVector(dRight, -0.14).addScaledVector(dFwd, -0.12); goalR.y = kbY;
      }

      const hl = Math.min(1, dt * (ctx.motionEnabled ? 8 : 28));
      lift = Math.max(0, lift - dt * 2.5);
      const arc = ctx.motionEnabled ? Math.sin(lift * Math.PI) * 0.07 : 0;
      curL.lerp(goalL, hl);
      curR.lerp(goalR, hl);
      if (arc > 0.001) { curL.y = Math.max(curL.y, goalL.y + arc); curR.y = Math.max(curR.y, goalR.y + arc); }
      solveAll(elapsed, ctx);
    },
    dispose() {},
  };
}

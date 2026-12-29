import * as THREE from 'three';
import { ATELIER_PARAMS, deskLocalToWorld } from '../params';
import type { VoxelKit } from '../primitives';
import type { CameraAnchor, EntityUpdateContext, VoxelEntity } from '../types';

/**
 * Right-handed bone orientation: aligns local -Y along `dir` and +Z toward `hintZ`.
 */
function orientBoneAlongDir(dir: THREE.Vector3, hintZ: THREE.Vector3): THREE.Quaternion {
  const yAxis = dir.clone().negate().normalize();
  const xAxis = new THREE.Vector3().crossVectors(yAxis, hintZ);
  if (xAxis.lengthSq() < 1e-5) xAxis.set(1, 0, 0);
  xAxis.normalize();
  const zAxis = new THREE.Vector3().crossVectors(xAxis, yAxis).normalize();
  const m = new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis);
  return new THREE.Quaternion().setFromRotationMatrix(m);
}

/**
 * Exact 3D 2-Bone Analytical IK returning BOTH elbow and strictly clamped wrist
 * (zero limb stretch, zero detached hands!).
 */
function solveArmIK3D(
  S: THREE.Vector3,
  desiredW: THREE.Vector3,
  L1: number,
  L2: number,
  poleDir: THREE.Vector3,
  outElbow: THREE.Vector3,
  outWrist: THREE.Vector3
): void {
  const toW = new THREE.Vector3().subVectors(desiredW, S);
  const rawDist = toW.length() || 0.001;
  const dist = THREE.MathUtils.clamp(rawDist, Math.abs(L1 - L2) + 0.03, L1 + L2 - 0.015);
  const dir = toW.divideScalar(rawDist);

  outWrist.copy(S).addScaledVector(dir, dist);

  const cosA = THREE.MathUtils.clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1);
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));

  const bendAxis = poleDir.clone().addScaledVector(dir, -poleDir.dot(dir));
  if (bendAxis.lengthSq() < 1e-5) bendAxis.set(0, -1, 0);
  bendAxis.normalize();

  outElbow
    .copy(S)
    .addScaledVector(dir, L1 * cosA)
    .addScaledVector(bendAxis, L1 * sinA);
}

function orientLegSegment(seg: THREE.Object3D, start: THREE.Vector3, end: THREE.Vector3): void {
  seg.position.copy(start);
  const dir = new THREE.Vector3().subVectors(end, start);
  const len = dir.length();
  if (len < 1e-4) return;
  dir.divideScalar(len);
  seg.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir);
}

/**
 * Reference-Grade FULL-BODY Armored Warrior seated BEHIND the desk facing +Z toward the camera!
 * - Weathered steel Phong specular armor (close-helm with breather dots, V-taper cuirass,
 *   vertical brown leather chest strap + silver buckle, chainmail aventail, 3-plate pauldrons)
 * - 10 individually articulated 2-joint voxel fingers (5 per hand) parented strictly to forearms
 * - COMPLETE LOWER BODY: thighs (cuisses), poleyn knee cops, armored greaves & steel sabaton boots
 *   firmly planted on floor y = 0!
 */
export function createSeatedWarriorRig(kit: VoxelKit): VoxelEntity {
  const { desk, warrior, stations, palette } = ATELIER_PARAMS;

  const group = new THREE.Group();
  group.name = 'FullBodyArmoredWarrior';

  const [wx, , wz] = deskLocalToWorld(
    warrior.deskLocalPos[0],
    0,
    warrior.deskLocalPos[2]
  );
  group.position.set(wx, 0, wz);
  group.rotation.y = desk.rotY + warrior.deskLocalRotY;

  const steelMid = { metal: true, shininess: 95 };
  const steelDark = { metal: true, shininess: 70 };
  const steelHi = { metal: true, shininess: 120 };
  const chainOpt = { metal: true, shininess: 40 };

  // ---------------------------------------------------------------------------
  // 1. FULL LOWER BODY (PELVIS -> CUISSES -> POLEYN KNEES -> GREAVES -> STEEL BOOTS @ y = 0)
  //    Facing +Z (toward desk & camera!)
  // ---------------------------------------------------------------------------
  const pelvis = new THREE.Group();
  pelvis.position.set(0, warrior.pelvisY, 0);
  group.add(pelvis);

  // Pelvis faulds + brown leather waist belt + silver buckle
  kit.addBox(pelvis, 0.46, 0.16, 0.30, 0, 0.06, 0, palette.steelDark, steelDark);
  kit.addBox(pelvis, 0.48, 0.07, 0.33, 0, 0.16, 0, palette.leatherBrown);
  kit.addBox(pelvis, 0.09, 0.08, 0.025, 0, 0.16, 0.17, palette.buckleSilver, steelHi);

  const bootGroups: THREE.Group[] = [];
  for (const side of [-1, 1] as const) {
    const legX = side * warrior.hipSpreadX;
    // Joint coordinates in group space (floor = y 0, seated facing +Z under desk)
    const hipPt = new THREE.Vector3(legX, warrior.pelvisY + 0.02, 0.04);
    const kneePt = new THREE.Vector3(legX * 1.06, warrior.kneeY, warrior.kneeZ);
    const anklePt = new THREE.Vector3(legX * 1.06, warrior.ankleY, warrior.kneeZ + 0.04);

    // Thigh (Cuisse)
    const thighLen = hipPt.distanceTo(kneePt);
    const thighGrp = new THREE.Group();
    kit.addBox(thighGrp, 0.16, thighLen, 0.16, 0, -thighLen / 2, 0, 0x444646, steelDark);
    kit.addBox(thighGrp, 0.125, thighLen * 0.78, 0.04, 0, -thighLen / 2, 0.075, palette.steelMid, steelMid);
    orientLegSegment(thighGrp, hipPt, kneePt);
    group.add(thighGrp);

    // Articulated Steel Knee Cop (Poleyn)
    const kneeGrp = new THREE.Group();
    kneeGrp.position.copy(kneePt);
    kit.addBox(kneeGrp, 0.165, 0.135, 0.165, 0, 0, 0.02, palette.steelHi, steelHi);
    kit.addBox(kneeGrp, 0.17, 0.032, 0.17, 0, 0, 0.024, palette.leatherBrown);
    group.add(kneeGrp);

    // Lower Leg / Calf (Greave)
    const shinLen = kneePt.distanceTo(anklePt);
    const shinGrp = new THREE.Group();
    kit.addBox(shinGrp, 0.14, shinLen, 0.145, 0, -shinLen / 2, 0, palette.steelMid, steelMid);
    kit.addBox(shinGrp, 0.105, shinLen * 0.86, 0.04, 0, -shinLen / 2, 0.068, palette.steelHi, steelHi);
    kit.addBox(shinGrp, 0.148, 0.034, 0.155, 0, -shinLen + 0.04, 0, palette.leatherBrown);
    orientLegSegment(shinGrp, kneePt, anklePt);
    group.add(shinGrp);

    // Armored Steel Sabaton / Boot planted FLAT on floor y = 0!
    const bootGrp = new THREE.Group();
    bootGrp.position.set(anklePt.x, 0, anklePt.z);
    kit.addBox(bootGrp, 0.15, 0.03, warrior.bootLength, 0, 0.015, 0.06, palette.leatherDark);
    kit.addBox(bootGrp, 0.145, 0.075, 0.14, 0, 0.065, 0, palette.steelDark, steelDark);
    kit.addBox(bootGrp, 0.14, 0.062, 0.14, 0, 0.06, 0.11, palette.steelHi, steelHi);
    kit.addBox(bootGrp, 0.152, 0.024, 0.036, 0, 0.088, 0.04, palette.buckleSilver, steelHi);
    group.add(bootGrp);
    bootGroups.push(bootGrp);
  }

  // ---------------------------------------------------------------------------
  // 2. UPPER TORSO / CUIRASS BREASTPLATE (REFERENCE EXACT SILHOUETTE)
  // ---------------------------------------------------------------------------
  const torso = new THREE.Group();
  torso.position.set(0, 0.20, 0);
  pelvis.add(torso);

  // Plackart abdomen + V-taper breastplate + central ridge + vertical brown leather strap & buckle
  kit.addBox(torso, 0.44, 0.24, 0.28, 0, 0.12, 0.01, palette.steelPlackart, steelMid);
  kit.addBox(torso, 0.54, 0.30, 0.32, 0, 0.36, 0.02, palette.steelMid, steelMid);
  kit.addBox(torso, 0.14, 0.26, 0.04, 0, 0.36, 0.17, palette.steelLight, steelHi);
  kit.addBox(torso, 0.065, 0.26, 0.02, 0, 0.32, 0.195, palette.leatherBrown);
  kit.addBox(torso, 0.085, 0.065, 0.02, 0, 0.35, 0.205, palette.buckleSilver, steelHi);
  // Chainmail gorget collar & aventail
  kit.addBox(torso, 0.34, 0.08, 0.28, 0, 0.52, 0.02, palette.chainmail, chainOpt);
  kit.addBox(torso, 0.30, 0.06, 0.14, 0, 0.49, 0.12, 0x585a59, chainOpt);

  // ---------------------------------------------------------------------------
  // 3. CLOSE-HELM / ARMET (SLEEK WEATHERED STEEL, NO PLUME, 12 BREATHER DOTS)
  // ---------------------------------------------------------------------------
  const head = new THREE.Group();
  head.position.set(0, 0.58, 0.02);
  torso.add(head);

  kit.addBox(head, 0.18, 0.14, 0.18, 0, 0.04, 0, palette.chainmail, chainOpt);
  kit.addBox(head, 0.34, 0.34, 0.36, 0, 0.22, 0, palette.steelMid, steelMid);
  kit.addBox(head, 0.26, 0.06, 0.30, 0, 0.40, 0, 0x9a9c97, steelHi);
  kit.addBox(head, 0.06, 0.07, 0.34, 0, 0.43, -0.02, 0xb4b6b0, steelHi);
  kit.addBox(head, 0.30, 0.14, 0.08, 0, 0.08, -0.17, 0x525453, steelDark);
  // Brow visor plate + face plate + pointed central ridge + dark visor slit
  kit.addBox(head, 0.34, 0.08, 0.06, 0, 0.31, 0.18, 0xb2b3ae, steelHi);
  kit.addBox(head, 0.30, 0.18, 0.07, 0, 0.17, 0.19, 0x6c6e6c, steelMid);
  kit.addBox(head, 0.10, 0.17, 0.04, 0, 0.17, 0.22, 0x8e908c, steelHi);
  kit.addBox(head, 0.26, 0.028, 0.03, 0, 0.255, 0.21, palette.visorSlit);
  // 12 breather dots
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 2; col++) {
      kit.addBox(head, 0.018, 0.018, 0.015, 0.07 + col * 0.045, 0.19 - row * 0.04, 0.23, 0x121314);
      kit.addBox(head, 0.018, 0.018, 0.015, -0.07 - col * 0.045, 0.19 - row * 0.04, 0.23, 0x121314);
    }
  }

  // ---------------------------------------------------------------------------
  // 4. 3D 2-BONE IK ARMS + LAYERED PAULDRONS + 10 ARTICULATED VOXEL FINGERS!
  //    Facing +Z: Left arm is +X (s=+1), Right arm is -X (s=-1, next to Logbook!)
  // ---------------------------------------------------------------------------
  interface FingerRig {
    prox: THREE.Group;
    dist: THREE.Group;
    idx: number;
    isThumb: boolean;
  }

  interface ArmRig {
    side: 'L' | 'R';
    s: 1 | -1;
    shoulderPivot: THREE.Vector3;
    upperArm: THREE.Group;
    forearm: THREE.Group;
    hand: THREE.Group;
    fingers: FingerRig[];
    poleDir: THREE.Vector3;
  }

  let writingPen: THREE.Group | null = null;
  const L1 = warrior.upperArmLen;
  const L2 = warrior.forearmLen;

  const buildArm = (side: 'L' | 'R'): ArmRig => {
    const s: 1 | -1 = side === 'L' ? 1 : -1;
    const shoulderPivot = new THREE.Vector3(s * warrior.shoulderSpreadX, 0.43, 0.02);

    // Layered 3-plate Pauldron with haute-piece flange
    const pauldron = new THREE.Group();
    pauldron.position.copy(shoulderPivot);
    torso.add(pauldron);
    kit.addBox(pauldron, 0.24, 0.15, 0.25, s * 0.02, 0.06, 0, 0x848682, steelMid);
    kit.addBox(pauldron, 0.06, 0.10, 0.18, -s * 0.05, 0.15, 0, 0xb8bab4, steelHi);
    kit.addBox(pauldron, 0.20, 0.07, 0.21, s * 0.04, -0.05, 0, 0x6a6c6b, steelDark);
    kit.addBox(pauldron, 0.18, 0.06, 0.19, s * 0.04, -0.11, 0, 0x585a59, steelDark);

    // Upper Arm (Chainmail)
    const upperArm = new THREE.Group();
    upperArm.position.copy(shoulderPivot);
    torso.add(upperArm);
    kit.addBox(upperArm, 0.125, L1 * 0.92, 0.125, 0, -L1 * 0.5, 0, palette.chainmail, chainOpt);

    // Forearm (Couter elbow guard + Vambrace + leather wrist strap + V-flare cuff)
    const forearm = new THREE.Group();
    forearm.position.set(0, -L1, 0);
    upperArm.add(forearm);
    kit.addBox(forearm, 0.155, 0.135, 0.155, 0, 0, -0.02, palette.steelHi, steelHi);
    kit.addBox(forearm, 0.115, L2 * 0.82, 0.115, 0, -L2 * 0.48, 0, 0x80827e, steelMid);
    kit.addBox(forearm, 0.13, 0.032, 0.13, 0, -L2 + 0.05, 0, 0x563422);
    kit.addBox(forearm, 0.142, 0.048, 0.142, 0, -L2 + 0.015, 0, 0x9c9e98, steelHi);

    // Gauntlet Hand PARENTED strictly to forearm tip (0, -L2, 0) -> ZERO DETACHMENT!
    const hand = new THREE.Group();
    hand.position.set(0, -L2, 0);
    forearm.add(hand);
    kit.addBox(hand, 0.132, 0.092, 0.030, 0, -0.045, 0.016, 0x868884, steelMid); // Dorsal steel plate
    kit.addBox(hand, 0.124, 0.090, 0.036, 0, -0.045, -0.012, palette.leatherDark); // Leather palm
    kit.addBox(hand, 0.130, 0.018, 0.022, 0, -0.088, 0.020, 0xc4c2ba, steelHi); // Riveted knuckle bar

    // 5 Individually Articulated 2-Joint Voxel Fingers
    const fSpecs = [
      { x: -s * 0.068, y: -0.036, z: -0.012, l1: 0.048, l2: 0.042, thick: 0.024, spreadZ: s * 0.24 },
      { x: -s * 0.046, y: -0.094, z: 0.004, l1: 0.056, l2: 0.046, thick: 0.021, spreadZ: s * 0.04 },
      { x: -s * 0.015, y: -0.097, z: 0.005, l1: 0.062, l2: 0.050, thick: 0.021, spreadZ: 0.0 },
      { x: s * 0.016, y: -0.094, z: 0.004, l1: 0.056, l2: 0.044, thick: 0.020, spreadZ: -s * 0.04 },
      { x: s * 0.046, y: -0.089, z: 0.002, l1: 0.046, l2: 0.038, thick: 0.018, spreadZ: -s * 0.08 },
    ];

    const fingers: FingerRig[] = fSpecs.map((fs, fIdx) => {
      const prox = new THREE.Group();
      prox.position.set(fs.x, fs.y, fs.z);
      prox.rotation.z = fs.spreadZ;
      kit.addBox(prox, fs.thick, fs.l1, fs.thick, 0, -fs.l1 * 0.5, 0.003, fIdx === 0 ? palette.leatherDark : 0xa4a6a0, fIdx === 0 ? {} : steelHi);
      kit.addBox(prox, fs.thick * 0.9, 0.012, fs.thick * 0.9, 0, -fs.l1, 0, 0x1e2022);
      hand.add(prox);

      const dist = new THREE.Group();
      dist.position.set(0, -fs.l1, 0);
      kit.addBox(dist, fs.thick * 0.86, fs.l2, fs.thick * 0.86, 0, -fs.l2 * 0.5, 0, 0x828480, steelMid);
      prox.add(dist);

      return { prox, dist, idx: fIdx, isThumb: fIdx === 0 };
    });

    // Yellow/Brass Drafting Pencil held in RIGHT hand (-X) ONLY when writing in Field Notes!
    if (side === 'R') {
      const pen = new THREE.Group();
      pen.position.set(0.032, -0.095, -0.018);
      pen.rotation.set(0.65, -0.15, -0.22);
      kit.addBox(pen, 0.018, 0.21, 0.018, 0, 0.02, 0, 0xdeae3e, { metal: true });
      kit.addBox(pen, 0.014, 0.038, 0.014, 0, -0.095, 0, palette.ink);
      pen.visible = false;
      hand.add(pen);
      writingPen = pen;
    }

    return {
      side,
      s,
      shoulderPivot,
      upperArm,
      forearm,
      hand,
      fingers,
      poleDir: new THREE.Vector3(s * 0.72, -0.58, -0.35).normalize(),
    };
  };

  const armL = buildArm('L'); // +X (viewer's right, near Coffee Mug & Harness)
  const armR = buildArm('R'); // -X (viewer's left, RIGHT NEXT TO Field Logbook!)
  const arms = [armL, armR];

  // ---------------------------------------------------------------------------
  // 5. DETERMINISTIC WORLD-SPACE HAND TARGETS + SMOOTH POSE LERP
  // ---------------------------------------------------------------------------
  const tpWorld = new THREE.Vector3(...deskLocalToWorld(...stations.thinkpadDeskLocal));
  const lbWorld = new THREE.Vector3(...deskLocalToWorld(...stations.logbookDeskLocal));
  const robWorld = new THREE.Vector3(...deskLocalToWorld(...stations.robotArmDeskLocal));

  // Desk surface Y + hover clearance
  const kbY = tpWorld.y + 0.10;
  // Convert desk-local offsets neatly
  const deskRightDir = new THREE.Vector3(Math.cos(desk.rotY), 0, -Math.sin(desk.rotY)); // +X desk
  const deskFwdDir = new THREE.Vector3(Math.sin(desk.rotY), 0, Math.cos(desk.rotY)); // +Z desk

  const curWorldL = tpWorld.clone().addScaledVector(deskRightDir, 0.13).addScaledVector(deskFwdDir, -0.10);
  curWorldL.y = kbY;
  const curWorldR = tpWorld.clone().addScaledVector(deskRightDir, -0.13).addScaledVector(deskFwdDir, -0.10);
  curWorldR.y = kbY;

  const goalWorldL = curWorldL.clone();
  const goalWorldR = curWorldR.clone();
  const localGoal = new THREE.Vector3();
  const tmpElbow = new THREE.Vector3();
  const tmpWrist = new THREE.Vector3();
  const upHint = new THREE.Vector3(0, 1, 0);

  let prevZone = 'overview';
  let transitionLift = 0;

  const computeGoals = (elapsed: number, ctx: EntityUpdateContext) => {
    const typing = ctx.motionEnabled && (ctx.activeZone === 'overview' || ctx.activeZone === 'thinkpad');
    const writing = ctx.activeZone === 'papers';
    const harness = ctx.activeZone === 'harness';

    if (writing) {
      // RIGHT hand (-X, viewer's left) reaches naturally straight down to the Field Logbook & writes!
      // LEFT hand (+X) rests calmly near left edge of ThinkPad/cutting mat!
      const scribbleX = ctx.motionEnabled ? Math.sin(elapsed * 4.2) * 0.065 : 0;
      const scribbleZ = ctx.motionEnabled ? Math.cos(elapsed * 2.8) * 0.03 : 0;
      goalWorldR
        .copy(lbWorld)
        .addScaledVector(deskRightDir, 0.14 + scribbleX)
        .addScaledVector(deskFwdDir, -0.06 + scribbleZ);
      goalWorldR.y = lbWorld.y + 0.11 + (ctx.motionEnabled ? Math.abs(Math.sin(elapsed * 8.5)) * 0.008 : 0);

      goalWorldL
        .copy(tpWorld)
        .addScaledVector(deskRightDir, -0.02)
        .addScaledVector(deskFwdDir, -0.12);
      goalWorldL.y = kbY - 0.01;
    } else if (harness) {
      // LEFT hand (+X, viewer's right) gestures smoothly toward Robotic Harness Arm & CRT!
      goalWorldL
        .copy(robWorld)
        .addScaledVector(deskRightDir, -0.42)
        .addScaledVector(deskFwdDir, 0.18);
      goalWorldL.y = robWorld.y + 0.16 + (ctx.motionEnabled ? Math.sin(elapsed * 2.2) * 0.025 : 0);

      goalWorldR
        .copy(tpWorld)
        .addScaledVector(deskRightDir, -0.12)
        .addScaledVector(deskFwdDir, -0.11);
      goalWorldR.y = kbY - 0.01;
    } else if (typing) {
      const beatL = Math.sin(elapsed * 8.8);
      const beatR = Math.sin(elapsed * 8.8 + 2.2);
      goalWorldL
        .copy(tpWorld)
        .addScaledVector(deskRightDir, 0.13 + Math.sin(elapsed * 2.5) * 0.045)
        .addScaledVector(deskFwdDir, -0.11 + Math.cos(elapsed * 3.1) * 0.03);
      goalWorldL.y = kbY + (beatL > 0.35 ? 0.016 : 0);

      goalWorldR
        .copy(tpWorld)
        .addScaledVector(deskRightDir, -0.13 + Math.cos(elapsed * 2.9) * 0.045)
        .addScaledVector(deskFwdDir, -0.11 + Math.sin(elapsed * 2.6) * 0.03);
      goalWorldR.y = kbY + (beatR > 0.35 ? 0.016 : 0);
    } else {
      goalWorldL.copy(tpWorld).addScaledVector(deskRightDir, 0.14).addScaledVector(deskFwdDir, -0.12);
      goalWorldL.y = kbY;
      goalWorldR.copy(tpWorld).addScaledVector(deskRightDir, -0.14).addScaledVector(deskFwdDir, -0.12);
      goalWorldR.y = kbY;
    }
  };

  const applyArmsIK = (elapsed: number, ctx: EntityUpdateContext) => {
    group.updateMatrixWorld(true);
    torso.updateMatrixWorld(true);

    const targets = [curWorldL, curWorldR];
    arms.forEach((arm, idx) => {
      localGoal.copy(targets[idx]);
      torso.worldToLocal(localGoal);

      solveArmIK3D(
        arm.shoulderPivot,
        localGoal,
        L1,
        L2,
        arm.poleDir,
        tmpElbow,
        tmpWrist
      );

      // Orient upper arm from shoulder -> elbow
      const upperDir = new THREE.Vector3().subVectors(tmpElbow, arm.shoulderPivot);
      const upperQuat = orientBoneAlongDir(upperDir, upHint);
      arm.upperArm.quaternion.copy(upperQuat);

      // Orient forearm from elbow -> wrist in upperArm local space
      const lowerDirWorld = new THREE.Vector3().subVectors(tmpWrist, tmpElbow);
      const lowerQuatTorso = orientBoneAlongDir(lowerDirWorld, upHint);
      const invUpper = upperQuat.clone().invert();
      arm.forearm.quaternion.copy(invUpper.multiply(lowerQuatTorso));

      // Animate 5 individual 2-joint voxel fingers curling cleanly!
      const isTyping = ctx.motionEnabled && (ctx.activeZone === 'overview' || ctx.activeZone === 'thinkpad');
      const isWritingHand = ctx.activeZone === 'papers' && arm.side === 'R';
      arm.fingers.forEach((f) => {
        if (isWritingHand) {
          // Curl index + thumb gently around pencil
          f.prox.rotation.x = f.isThumb ? 0.55 : f.idx <= 2 ? 0.72 : 0.95;
          f.dist.rotation.x = f.isThumb ? 0.35 : 0.65;
        } else if (isTyping) {
          const wave = Math.sin(elapsed * 11.5 + f.idx * 1.4 + (arm.side === 'L' ? 0 : 2.1));
          const tap = wave > 0.45 ? (wave - 0.45) * 0.85 : 0;
          f.prox.rotation.x = (f.isThumb ? 0.25 : 0.36) + tap;
          f.dist.rotation.x = (f.isThumb ? 0.22 : 0.48) + tap * 0.75;
        } else {
          f.prox.rotation.x = f.isThumb ? 0.22 : 0.32;
          f.dist.rotation.x = f.isThumb ? 0.20 : 0.40;
        }
      });
    });
  };

  applyArmsIK(0, {
    activeZone: 'overview',
    activeBookId: null,
    logIndex: 0,
    thinkpadPageIndex: 0,
    oscModeIndex: 0,
    lampOn: true,
    motionEnabled: false,
    textureTick: false,
    lang: 'en',
  });

  return {
    id: 'warrior',
    group,
    hitMeshes: [],
    lights: [],
    getWorldBounds() {
      group.updateMatrixWorld(true);
      return new THREE.Box3().setFromObject(group);
    },
    getCameraAnchor(): CameraAnchor {
      const bounds = new THREE.Box3().setFromObject(group);
      return kit.computeCameraAnchorFromBounds(bounds, [0.9, 0.3, 1.5], [0, 0.1, 0], 40);
    },
    update(dt: number, elapsed: number, ctx: EntityUpdateContext) {
      if (ctx.activeZone !== prevZone) {
        prevZone = ctx.activeZone;
        transitionLift = 1.0;
      }

      // Smooth head gaze & torso posture (facing +Z: -Y rotates toward viewer-left/logbook, +Y toward viewer-right/harness)
      let targetHeadY = 0;
      let targetHeadX = 0.20;
      let targetTorsoY = 0;
      let targetTorsoX = 0.06;
      let targetTorsoShiftX = 0;
      let targetTorsoShiftZ = 0;

      if (ctx.activeZone === 'archive') {
        targetHeadY = -0.68;
        targetHeadX = 0.04;
        targetTorsoY = -0.22;
      } else if (ctx.activeZone === 'papers') {
        targetHeadY = -0.44;
        targetHeadX = 0.30;
        targetTorsoY = -0.28;
        targetTorsoX = 0.12;
        targetTorsoShiftX = -0.14;
        targetTorsoShiftZ = 0.06;
      } else if (ctx.activeZone === 'harness') {
        targetHeadY = 0.54;
        targetHeadX = 0.12;
        targetTorsoY = 0.24;
        targetTorsoShiftX = 0.08;
      } else if (ctx.activeZone === 'thinkpad') {
        targetHeadY = 0;
        targetHeadX = 0.28;
        targetTorsoX = 0.09;
      } else if (ctx.motionEnabled) {
        targetHeadY = Math.sin(elapsed * 0.55) * 0.14;
        targetHeadX = 0.22 + Math.sin(elapsed * 0.9) * 0.04;
      }

      const bodyLerp = Math.min(1, dt * (ctx.motionEnabled ? 6.0 : 24));
      head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, targetHeadY, bodyLerp);
      head.rotation.x = THREE.MathUtils.lerp(head.rotation.x, targetHeadX, bodyLerp);
      torso.rotation.y = THREE.MathUtils.lerp(torso.rotation.y, targetTorsoY, bodyLerp);
      torso.rotation.x = THREE.MathUtils.lerp(torso.rotation.x, targetTorsoX, bodyLerp);
      torso.position.x = THREE.MathUtils.lerp(torso.position.x, targetTorsoShiftX, bodyLerp);
      torso.position.z = THREE.MathUtils.lerp(torso.position.z, targetTorsoShiftZ, bodyLerp);

      const breathe = ctx.motionEnabled ? Math.sin(elapsed * 1.8) * 0.007 : 0;
      torso.position.y = 0.20 + breathe;

      if (ctx.motionEnabled && bootGroups[0]) {
        bootGroups[0].rotation.x = -Math.max(0, Math.sin(elapsed * 2.6)) * 0.028;
      }

      if (writingPen) {
        writingPen.visible = ctx.activeZone === 'papers';
      }

      // Smooth world-space hand interpolation with gentle lift arc
      computeGoals(elapsed, ctx);
      const handLerp = Math.min(1, dt * (ctx.motionEnabled ? 8.0 : 28));
      transitionLift = Math.max(0, transitionLift - dt * 2.5);
      const liftArcY = ctx.motionEnabled ? Math.sin(transitionLift * Math.PI) * 0.07 : 0;

      curWorldL.lerp(goalWorldL, handLerp);
      curWorldR.lerp(goalWorldR, handLerp);
      if (liftArcY > 0.001) {
        curWorldL.y = Math.max(curWorldL.y, goalWorldL.y + liftArcY);
        curWorldR.y = Math.max(curWorldR.y, goalWorldR.y + liftArcY);
      }

      applyArmsIK(elapsed, ctx);
    },
    dispose() {},
  };
}

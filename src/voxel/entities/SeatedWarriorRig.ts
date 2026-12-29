import * as THREE from 'three';
import { ATELIER_PARAMS } from '../params';
import type { VoxelKit } from '../primitives';
import type { CameraAnchor, EntityUpdateContext, VoxelEntity } from '../types';

/**
 * Exact 3D 2-Bone Analytical Inverse Kinematics.
 * Returns BOTH outElbow and clamped outWrist (strictly respecting bone lengths
 * so hands NEVER detach or stretch away from forearms!).
 */
function solveArmIK3D(
  shoulderPos: THREE.Vector3,
  desiredTarget: THREE.Vector3,
  upperLen: number,
  lowerLen: number,
  poleHint: THREE.Vector3,
  outElbow: THREE.Vector3,
  outWrist: THREE.Vector3
): void {
  const dir = new THREE.Vector3().subVectors(desiredTarget, shoulderPos);
  const rawDist = dir.length();
  const minDist = Math.abs(upperLen - lowerLen) + 0.04;
  const maxDist = upperLen + lowerLen - 0.012;
  const d = THREE.MathUtils.clamp(rawDist, minDist, maxDist);

  if (rawDist < 1e-5) {
    dir.set(0, -1, 0);
  } else {
    dir.divideScalar(rawDist);
  }

  outWrist.copy(shoulderPos).addScaledVector(dir, d);

  const cosAngle = THREE.MathUtils.clamp(
    (upperLen * upperLen + d * d - lowerLen * lowerLen) / (2 * upperLen * d),
    -1,
    1
  );
  const sinAngle = Math.sqrt(Math.max(0, 1 - cosAngle * cosAngle));

  // Orthogonalize pole hint against shoulder->wrist axis
  const bendDir = poleHint
    .clone()
    .addScaledVector(dir, -poleHint.dot(dir));
  if (bendDir.lengthSq() < 1e-5) {
    bendDir.set(0, -1, 0);
  } else {
    bendDir.normalize();
  }

  outElbow
    .copy(shoulderPos)
    .addScaledVector(dir, upperLen * cosAngle)
    .addScaledVector(bendDir, upperLen * sinAngle);
}

function orientLimbSegment(
  segmentGroup: THREE.Object3D,
  start: THREE.Vector3,
  end: THREE.Vector3
): void {
  segmentGroup.position.copy(start);
  const dir = new THREE.Vector3().subVectors(end, start);
  const len = dir.length();
  if (len < 1e-4) return;
  dir.divideScalar(len);
  const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir);
  segmentGroup.quaternion.copy(quat);
}

/**
 * Independent FULL-BODY Armored Warrior Rig.
 * - Complete seated anatomy: pelvis -> thighs -> knee cops -> greaves -> steel boots planted at y = 0.
 * - Hands are parented directly to the forearm tip (0, -forearmLen, 0) so detachment is impossible.
 * - World-space deterministic targets for ThinkPad typing, Field Logbook writing (with torso lean & pen!),
 *   and Robotic Harness inspection, smoothly interpolated with an organic hand-lift arc.
 */
export function createSeatedWarriorRig(kit: VoxelKit): VoxelEntity {
  const { desk, chair, warrior, stations, palette } = ATELIER_PARAMS;

  const group = new THREE.Group();
  group.name = 'FullBodyArmoredWarrior';

  // Position character squarely at chair's world X/Z, grounded at floor y = 0
  const worldX = desk.pos[0] + chair.offsetFromDesk[0];
  const worldZ = desk.pos[2] + chair.offsetFromDesk[2];
  group.position.set(worldX, 0, worldZ);

  // ---------------------------------------------------------------------------
  // 1. LOWER BODY (FULL ANATOMY: PELVIS -> THIGHS -> KNEES -> GREAVES -> BOOTS @ y = 0)
  // ---------------------------------------------------------------------------
  const lowerBody = new THREE.Group();
  lowerBody.name = 'WarriorLowerBody';
  group.add(lowerBody);

  // Armored pelvis & hip faulds resting directly on chair cushion
  kit.addBox(lowerBody, 0.39, 0.14, 0.27, 0, warrior.pelvisY, 0.02, palette.steelDark);
  kit.addBox(lowerBody, 0.06, 0.16, 0.22, -0.21, warrior.pelvisY - 0.03, 0.0, palette.steelMid, { rz: 0.12 });
  kit.addBox(lowerBody, 0.06, 0.16, 0.22, 0.21, warrior.pelvisY - 0.03, 0.0, palette.steelMid, { rz: -0.12 });
  // Forest-emerald tabard cloth hanging neatly between knees
  kit.addBox(lowerBody, 0.14, 0.26, 0.04, 0, warrior.pelvisY - 0.11, -0.14, palette.tunicForest, { rx: 0.25 });
  kit.addBox(lowerBody, 0.10, 0.03, 0.045, 0, warrior.pelvisY - 0.22, -0.17, palette.brass);

  const bootGroups: THREE.Group[] = [];

  for (const side of [-1, 1] as const) {
    const legX = side * warrior.hipSpreadX;
    const hipPt = new THREE.Vector3(legX, warrior.pelvisY - 0.01, -0.02);
    const kneePt = new THREE.Vector3(legX * 1.12, warrior.pelvisY - 0.06, warrior.footRestZOffset + 0.04);
    const anklePt = new THREE.Vector3(legX * 1.12, warrior.bootHeight, warrior.footRestZOffset);

    // Thigh (Cuisse)
    const thighLen = hipPt.distanceTo(kneePt);
    const thighGroup = new THREE.Group();
    kit.addBox(thighGroup, 0.145, thighLen, 0.155, 0, -thighLen / 2, 0, palette.steelMid);
    kit.addBox(thighGroup, 0.11, thighLen * 0.78, 0.04, 0, -thighLen / 2, -0.075, palette.steelLight);
    kit.addBox(thighGroup, 0.155, 0.03, 0.165, 0, -thighLen * 0.55, 0, palette.leatherDark);
    orientLimbSegment(thighGroup, hipPt, kneePt);
    lowerBody.add(thighGroup);

    // Articulated Knee Cop (Poleyn)
    const kneeGroup = new THREE.Group();
    kneeGroup.position.copy(kneePt);
    kit.addBox(kneeGroup, 0.155, 0.13, 0.16, 0, 0, -0.02, palette.steelLight);
    kit.addBox(kneeGroup, 0.165, 0.035, 0.165, 0, 0, -0.025, palette.brass);
    lowerBody.add(kneeGroup);

    // Lower Leg / Calf (Greave)
    const shinLen = kneePt.distanceTo(anklePt);
    const shinGroup = new THREE.Group();
    kit.addBox(shinGroup, 0.135, shinLen, 0.145, 0, -shinLen / 2, 0, palette.steelMid);
    kit.addBox(shinGroup, 0.105, shinLen * 0.86, 0.045, 0, -shinLen / 2, -0.065, palette.steelLight);
    kit.addBox(shinGroup, 0.142, 0.038, 0.152, 0, -shinLen + 0.03, 0, palette.brassDark);
    orientLimbSegment(shinGroup, kneePt, anklePt);
    lowerBody.add(shinGroup);

    // Steel Sabaton / Armored Boot planted FLAT on floor y = 0!
    const bootGroup = new THREE.Group();
    bootGroup.position.set(anklePt.x, 0, anklePt.z);
    kit.addBox(bootGroup, 0.145, 0.03, warrior.bootLength, 0, 0.015, -0.06, palette.leatherDark);
    kit.addBox(bootGroup, 0.14, 0.075, 0.14, 0, 0.065, 0.0, palette.steelDark);
    kit.addBox(bootGroup, 0.138, 0.062, 0.13, 0, 0.06, -0.11, palette.steelLight);
    kit.addBox(bootGroup, 0.148, 0.024, 0.035, 0, 0.088, -0.04, palette.brass);
    lowerBody.add(bootGroup);
    bootGroups.push(bootGroup);
  }

  // ---------------------------------------------------------------------------
  // 2. UPPER TORSO (CUIRASS, PAULDRONS, BELT, EMERALD SASH)
  // ---------------------------------------------------------------------------
  const torsoPivot = new THREE.Group();
  const baseTorsoY = warrior.pelvisY + 0.05;
  torsoPivot.position.set(0, baseTorsoY, 0.01);
  group.add(torsoPivot);

  kit.addBox(torsoPivot, 0.41, 0.065, 0.28, 0, 0.03, 0, palette.leatherDark);
  kit.addBox(torsoPivot, 0.09, 0.06, 0.04, 0, 0.03, -0.14, palette.brassHi);

  kit.addBox(torsoPivot, 0.40, 0.36, 0.26, 0, 0.24, 0, palette.steelMid);
  kit.addBox(torsoPivot, 0.34, 0.28, 0.05, 0, 0.26, -0.13, palette.steelLight);
  kit.addBox(torsoPivot, 0.36, 0.055, 0.28, 0, 0.42, 0, palette.brassDark);
  kit.addBox(torsoPivot, 0.24, 0.055, 0.24, 0, 0.46, 0, palette.steelDark);
  kit.addBox(torsoPivot, 0.10, 0.14, 0.03, 0, 0.28, -0.152, palette.emerald);
  kit.addBox(torsoPivot, 0.04, 0.08, 0.034, 0, 0.28, -0.156, palette.brassHi);

  kit.addBox(torsoPivot, 0.30, 0.26, 0.05, 0, 0.26, 0.13, palette.steelDark);
  kit.addBox(torsoPivot, 0.22, 0.36, 0.035, 0, 0.22, 0.155, palette.tunicForest);

  for (const side of [-1, 1] as const) {
    const px = side * warrior.shoulderSpreadX;
    kit.addBox(torsoPivot, 0.15, 0.14, 0.24, px, 0.41, 0, palette.steelLight, { rz: -side * 0.22 });
    kit.addBox(torsoPivot, 0.16, 0.045, 0.25, px + side * 0.01, 0.35, 0, palette.brass, { rz: -side * 0.18 });
  }

  // ---------------------------------------------------------------------------
  // 3. ARTICULATED CLOSE-HELM HEAD + EMERALD & BRASS PLUME CREST
  // ---------------------------------------------------------------------------
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.51, 0);
  torsoPivot.add(headPivot);

  kit.addBox(headPivot, 0.16, 0.07, 0.16, 0, 0.02, 0, palette.steelDark);
  kit.addBox(headPivot, 0.28, 0.29, 0.29, 0, 0.18, 0, palette.steelLight);
  kit.addBox(headPivot, 0.05, 0.07, 0.31, 0, 0.34, 0.01, palette.brass);
  kit.addBox(headPivot, 0.26, 0.11, 0.09, 0, 0.16, -0.15, palette.steelMid);
  kit.addBox(headPivot, 0.22, 0.032, 0.04, 0, 0.19, -0.185, palette.visorSlit);
  kit.addBox(headPivot, 0.03, 0.03, 0.02, -0.06, 0.12, -0.19, palette.visorSlit);
  kit.addBox(headPivot, 0.03, 0.03, 0.02, 0.06, 0.12, -0.19, palette.visorSlit);
  kit.addBox(headPivot, 0.295, 0.035, 0.305, 0, 0.25, -0.005, palette.brassHi);

  const plumeGroup = new THREE.Group();
  plumeGroup.position.set(0, 0.36, 0.11);
  kit.addBox(plumeGroup, 0.08, 0.10, 0.14, 0, 0.03, 0.04, palette.plumeEmerald);
  kit.addBox(plumeGroup, 0.07, 0.11, 0.14, 0, -0.02, 0.15, palette.emeraldBright);
  kit.addBox(plumeGroup, 0.055, 0.12, 0.10, 0, -0.10, 0.23, palette.plumeBrass);
  headPivot.add(plumeGroup);

  // ---------------------------------------------------------------------------
  // 4. 3D 2-BONE IK ARMS WITH PARENTED GAUNTLETS (ZERO DETACHMENT GUARANTEED!)
  // ---------------------------------------------------------------------------
  interface ArmRig {
    side: -1 | 1;
    upper: THREE.Group;
    lower: THREE.Group;
    hand: THREE.Group;
    shoulderLocal: THREE.Vector3;
    poleHint: THREE.Vector3;
  }

  let writingPen: THREE.Group | null = null;
  const arms: ArmRig[] = [];

  for (const side of [-1, 1] as const) {
    // Upper arm (rerebrace) extends along -Y from 0 to -upperArmLen
    const upper = new THREE.Group();
    kit.addBox(upper, 0.105, warrior.upperArmLen, 0.105, 0, -warrior.upperArmLen / 2, 0, palette.steelMid);
    // Articulated elbow cop (couter)
    kit.addBox(upper, 0.122, 0.068, 0.122, 0, -warrior.upperArmLen + 0.015, 0, palette.steelLight);
    kit.addBox(upper, 0.128, 0.024, 0.128, 0, -warrior.upperArmLen + 0.015, 0, palette.brassDark);
    torsoPivot.add(upper);

    // Forearm (vambrace) extends along -Y from 0 to -forearmLen
    const lower = new THREE.Group();
    kit.addBox(lower, 0.092, warrior.forearmLen, 0.092, 0, -warrior.forearmLen / 2, 0, palette.steelLight);
    // Brass wrist cuff right before gauntlet
    kit.addBox(lower, 0.102, 0.036, 0.102, 0, -warrior.forearmLen + 0.028, 0, palette.brass);
    torsoPivot.add(lower);

    // Articulated Steel Gauntlet PARENTED directly to forearm tip (0, -forearmLen, 0)!
    // Mathematically impossible to ever separate from the arm!
    const hand = new THREE.Group();
    hand.position.set(0, -warrior.forearmLen, 0);
    // Palm & dorsal armored plate extending forward along -Y (continuation of forearm!)
    kit.addBox(hand, 0.082, 0.082, 0.052, 0, -0.036, 0, palette.steelDark);
    kit.addBox(hand, 0.078, 0.055, 0.022, 0, -0.025, 0.028, palette.steelLight);
    // Articulated armored fingers curled gently at tip
    kit.addBox(hand, 0.072, 0.042, 0.026, 0, -0.085, -0.008, palette.steelMid, { rx: 0.35 });
    // Thumb block on inner side
    kit.addBox(hand, 0.026, 0.048, 0.026, -side * 0.046, -0.045, -0.012, palette.steelMid, { rz: side * 0.25 });
    lower.add(hand);

    // Brass Fountain Pen held inside the RIGHT gauntlet (visible ONLY when writing in Field Notes!)
    if (side === 1) {
      const pen = new THREE.Group();
      pen.position.set(-0.028, -0.082, -0.016);
      pen.rotation.set(0.75, 0.12, 0.25);
      kit.addBox(pen, 0.016, 0.20, 0.016, 0, 0.03, 0, palette.brassHi, { castShadow: false });
      kit.addBox(pen, 0.012, 0.042, 0.012, 0, -0.085, 0, palette.ink, { castShadow: false });
      pen.visible = false;
      hand.add(pen);
      writingPen = pen;
    }

    arms.push({
      side,
      upper,
      lower,
      hand,
      shoulderLocal: new THREE.Vector3(side * warrior.shoulderSpreadX, 0.39, 0.0),
      // Outward + downward + slight backward elbow pole for natural seated typing & writing
      poleHint: new THREE.Vector3(side * 0.78, -0.48, 0.42).normalize(),
    });
  }

  // ---------------------------------------------------------------------------
  // 5. DETERMINISTIC WORLD-SPACE HAND TARGETS & SMOOTH POSE INTERPOLATION
  // ---------------------------------------------------------------------------
  const thinkpadWorld = new THREE.Vector3(
    desk.pos[0] + stations.thinkpadOffset[0],
    desk.topY + 0.056,
    desk.pos[2] + stations.thinkpadOffset[2] + 0.01
  );
  const logbookWorld = new THREE.Vector3(
    desk.pos[0] + stations.logbookOffset[0],
    desk.topY + 0.068,
    desk.pos[2] + stations.logbookOffset[2]
  );
  const harnessWorld = new THREE.Vector3(
    desk.pos[0] + stations.robotArmOffset[0],
    desk.topY + 0.13,
    desk.pos[2] + stations.robotArmOffset[2] + 0.12
  );

  // Persistent smoothly-interpolated world wrist targets (eliminates instant snapping!)
  const curWorldL = new THREE.Vector3(thinkpadWorld.x - 0.11, thinkpadWorld.y, thinkpadWorld.z + 0.05);
  const curWorldR = new THREE.Vector3(thinkpadWorld.x + 0.11, thinkpadWorld.y, thinkpadWorld.z + 0.05);
  const goalWorldL = curWorldL.clone();
  const goalWorldR = curWorldR.clone();

  const localGoalL = new THREE.Vector3();
  const localGoalR = new THREE.Vector3();
  const tmpElbow = new THREE.Vector3();
  const tmpWrist = new THREE.Vector3();

  let prevZone = 'overview';
  let transitionLift = 0;

  const computeGoalTargets = (elapsed: number, ctx: EntityUpdateContext) => {
    const typing = ctx.motionEnabled && (ctx.activeZone === 'overview' || ctx.activeZone === 'thinkpad');
    const writing = ctx.activeZone === 'papers';
    const inspectingHarness = ctx.activeZone === 'harness';
    const browsingArchive = ctx.activeZone === 'archive';

    if (writing) {
      // Left gauntlet gently rests on the open logbook's lower-left margin;
      // Right gauntlet holds the brass fountain pen and writes smoothly across the RIGHT page lines!
      goalWorldL.set(
        logbookWorld.x - 0.08,
        logbookWorld.y + 0.006,
        logbookWorld.z + 0.15
      );
      const lineProgress = (elapsed * 0.55) % 1;
      const scribbleX = ctx.motionEnabled
        ? (lineProgress - 0.5) * 0.11 + Math.sin(elapsed * 12.0) * 0.008
        : 0.0;
      const scribbleZ = ctx.motionEnabled
        ? Math.sin(elapsed * 4.5) * 0.012 + (Math.floor(elapsed * 0.55) % 3) * 0.028 - 0.03
        : 0.0;
      goalWorldR.set(
        logbookWorld.x + 0.14 + scribbleX,
        logbookWorld.y + 0.038 + (ctx.motionEnabled ? Math.abs(Math.sin(elapsed * 9.5)) * 0.006 : 0),
        logbookWorld.z + 0.04 + scribbleZ
      );
    } else if (inspectingHarness) {
      // Left gauntlet rests calmly near desk front; right reaches smoothly toward the harness PCB
      goalWorldL.set(thinkpadWorld.x - 0.14, thinkpadWorld.y - 0.01, thinkpadWorld.z + 0.09);
      goalWorldR.set(
        harnessWorld.x - 0.24,
        harnessWorld.y + (ctx.motionEnabled ? Math.sin(elapsed * 2.2) * 0.02 : 0),
        harnessWorld.z + 0.12
      );
    } else if (browsingArchive) {
      // Relaxed seated posture while warrior glances left toward bookshelf
      goalWorldL.set(thinkpadWorld.x - 0.17, thinkpadWorld.y - 0.01, thinkpadWorld.z + 0.10);
      goalWorldR.set(thinkpadWorld.x + 0.13, thinkpadWorld.y - 0.01, thinkpadWorld.z + 0.09);
    } else if (typing) {
      const beatL = Math.sin(elapsed * 9.4);
      const beatR = Math.sin(elapsed * 9.4 + 2.1);
      goalWorldL.set(
        thinkpadWorld.x - 0.11 + Math.sin(elapsed * 2.7) * 0.05,
        thinkpadWorld.y + (beatL > 0.35 ? 0.022 : 0.0),
        thinkpadWorld.z + 0.03 + Math.cos(elapsed * 3.4) * 0.03
      );
      goalWorldR.set(
        thinkpadWorld.x + 0.11 + Math.cos(elapsed * 3.1) * 0.05,
        thinkpadWorld.y + (beatR > 0.35 ? 0.022 : 0.0),
        thinkpadWorld.z + 0.03 + Math.sin(elapsed * 2.9) * 0.03
      );
    } else {
      goalWorldL.set(thinkpadWorld.x - 0.11, thinkpadWorld.y, thinkpadWorld.z + 0.04);
      goalWorldR.set(thinkpadWorld.x + 0.11, thinkpadWorld.y, thinkpadWorld.z + 0.04);
    }
  };

  const applyIK = () => {
    group.updateMatrixWorld(true);
    torsoPivot.updateMatrixWorld(true);

    // Convert current world-space wrist positions cleanly into torsoPivot local coordinates
    localGoalL.copy(curWorldL);
    localGoalR.copy(curWorldR);
    torsoPivot.worldToLocal(localGoalL);
    torsoPivot.worldToLocal(localGoalR);

    const targets = [localGoalL, localGoalR];
    arms.forEach((arm, idx) => {
      const tgt = targets[idx];
      solveArmIK3D(
        arm.shoulderLocal,
        tgt,
        warrior.upperArmLen,
        warrior.forearmLen,
        arm.poleHint,
        tmpElbow,
        tmpWrist
      );
      orientLimbSegment(arm.upper, arm.shoulderLocal, tmpElbow);
      orientLimbSegment(arm.lower, tmpElbow, tmpWrist);
      // Hand is already parented to arm.lower at (0, -warrior.forearmLen, 0) -> zero detachment!
    });
  };

  // Initialize crisp resting pose on frame 0
  applyIK();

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
      return kit.computeCameraAnchorFromBounds(bounds, [0.95, 0.35, 1.45], [0, 0.1, 0], 42);
    },
    update(dt: number, elapsed: number, ctx: EntityUpdateContext) {
      if (ctx.activeZone !== prevZone) {
        prevZone = ctx.activeZone;
        transitionLift = 1.0;
      }

      // Smooth torso lean, shift & head gaze so warrior naturally leans toward active station!
      let targetHeadY = 0;
      let targetHeadX = 0.14;
      let targetTorsoY = 0;
      let targetTorsoX = 0.04;
      let targetTorsoShiftX = 0;
      let targetTorsoShiftZ = 0.01;

      if (ctx.activeZone === 'archive') {
        targetHeadY = 0.72;
        targetHeadX = 0.02;
        targetTorsoY = 0.24;
      } else if (ctx.activeZone === 'papers') {
        // Lean naturally forward & left toward Field Logbook so BOTH arms comfortably reach!
        targetHeadY = 0.36;
        targetHeadX = 0.28;
        targetTorsoY = 0.44;
        targetTorsoX = -0.14;
        targetTorsoShiftX = -0.15;
        targetTorsoShiftZ = -0.07;
      } else if (ctx.activeZone === 'harness') {
        targetHeadY = -0.46;
        targetHeadX = 0.10;
        targetTorsoY = -0.26;
        targetTorsoShiftX = 0.08;
        targetTorsoShiftZ = -0.03;
      } else if (ctx.activeZone === 'thinkpad') {
        targetHeadY = 0.0;
        targetHeadX = 0.22;
        targetTorsoY = 0.0;
        targetTorsoX = -0.05;
      } else if (ctx.motionEnabled) {
        targetHeadY = Math.sin(elapsed * 0.55) * 0.14;
        targetHeadX = 0.15 + Math.sin(elapsed * 0.9) * 0.04;
      }

      const bodyLerp = Math.min(1, dt * (ctx.motionEnabled ? 6.5 : 24));
      headPivot.rotation.y = THREE.MathUtils.lerp(headPivot.rotation.y, targetHeadY, bodyLerp);
      headPivot.rotation.x = THREE.MathUtils.lerp(headPivot.rotation.x, targetHeadX, bodyLerp);
      torsoPivot.rotation.y = THREE.MathUtils.lerp(torsoPivot.rotation.y, targetTorsoY, bodyLerp);
      torsoPivot.rotation.x = THREE.MathUtils.lerp(torsoPivot.rotation.x, targetTorsoX, bodyLerp);
      torsoPivot.position.x = THREE.MathUtils.lerp(torsoPivot.position.x, targetTorsoShiftX, bodyLerp);
      torsoPivot.position.z = THREE.MathUtils.lerp(torsoPivot.position.z, targetTorsoShiftZ, bodyLerp);

      const breathe = ctx.motionEnabled ? Math.sin(elapsed * 1.8) * 0.007 : 0;
      torsoPivot.position.y = baseTorsoY + breathe;

      if (ctx.motionEnabled) {
        plumeGroup.rotation.x = Math.sin(elapsed * 2.4) * 0.06;
        if (bootGroups[1]) {
          bootGroups[1].rotation.x = Math.max(0, Math.sin(elapsed * 2.8)) * 0.03;
        }
      }

      // Show brass fountain pen in right gauntlet while writing in Field Notes
      if (writingPen) {
        writingPen.visible = ctx.activeZone === 'papers';
      }

      // Smoothly interpolate hand targets with gentle lift arc when switching stations
      computeGoalTargets(elapsed, ctx);
      const handLerp = Math.min(1, dt * (ctx.motionEnabled ? 8.5 : 30));
      transitionLift = Math.max(0, transitionLift - dt * 2.6);
      const liftArcY = ctx.motionEnabled ? Math.sin(transitionLift * Math.PI) * 0.065 : 0;

      curWorldL.lerp(goalWorldL, handLerp);
      curWorldR.lerp(goalWorldR, handLerp);
      if (liftArcY > 0.001) {
        curWorldL.y = Math.max(curWorldL.y, goalWorldL.y + liftArcY);
        curWorldR.y = Math.max(curWorldR.y, goalWorldR.y + liftArcY);
      }

      applyIK();
    },
    dispose() {},
  };
}

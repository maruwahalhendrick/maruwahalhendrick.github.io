import * as THREE from 'three';
import { ATELIER_PARAMS } from '../params';
import type { VoxelKit } from '../primitives';
import type { CameraAnchor, EntityUpdateContext, VoxelEntity } from '../types';

/**
 * 3D 2-Bone Analytical Inverse Kinematics for the Armored Warrior's arms.
 * Ensures smooth, natural shoulder + elbow bends toward ThinkPad keys or logbook
 * with zero limb stretching or clipping.
 */
function solveArmIK3D(
  shoulderPos: THREE.Vector3,
  targetPos: THREE.Vector3,
  upperLen: number,
  lowerLen: number,
  poleHint: THREE.Vector3,
  outElbow: THREE.Vector3
): void {
  const dir = new THREE.Vector3().subVectors(targetPos, shoulderPos);
  const rawDist = dir.length();
  const minDist = Math.abs(upperLen - lowerLen) + 0.02;
  const maxDist = upperLen + lowerLen - 0.015;
  const d = THREE.MathUtils.clamp(rawDist, minDist, maxDist);

  dir.normalize();
  const cosAngle = THREE.MathUtils.clamp(
    (upperLen * upperLen + d * d - lowerLen * lowerLen) / (2 * upperLen * d),
    -1,
    1
  );
  const sinAngle = Math.sqrt(Math.max(0, 1 - cosAngle * cosAngle));

  // Orthogonalize pole hint against shoulder->target axis
  const bendDir = poleHint
    .clone()
    .addScaledVector(dir, -poleHint.dot(dir))
    .normalize();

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
  dir.normalize();
  const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir);
  segmentGroup.quaternion.copy(quat);
}

/**
 * Independent FULL-BODY Armored Warrior Rig.
 * Explicitly fixes the half-body cut-off anomaly from the reference HTML:
 * includes armored pelvis, cuisses (thighs), poleyn knee joints, greaves (shins),
 * ankle cuffs, and steel sabatons/boots firmly planted on floor y = 0!
 */
export function createSeatedWarriorRig(kit: VoxelKit): VoxelEntity {
  const { desk, chair, warrior, palette } = ATELIER_PARAMS;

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
  // Hip tassets (side armor plates)
  kit.addBox(lowerBody, 0.06, 0.16, 0.22, -0.21, warrior.pelvisY - 0.03, 0.0, palette.steelMid, { rz: 0.12 });
  kit.addBox(lowerBody, 0.06, 0.16, 0.22, 0.21, warrior.pelvisY - 0.03, 0.0, palette.steelMid, { rz: -0.12 });
  // Forest-emerald tabard cloth hanging neatly between knees
  kit.addBox(lowerBody, 0.14, 0.26, 0.04, 0, warrior.pelvisY - 0.11, -0.14, palette.tunicForest, { rx: 0.25 });
  kit.addBox(lowerBody, 0.10, 0.03, 0.045, 0, warrior.pelvisY - 0.22, -0.17, palette.brass);

  const bootGroups: THREE.Group[] = [];

  for (const side of [-1, 1] as const) {
    const legX = side * warrior.hipSpreadX;
    // Joint coordinates in local character space (floor = y 0, facing -Z toward desk)
    const hipPt = new THREE.Vector3(legX, warrior.pelvisY - 0.01, -0.02);
    const kneePt = new THREE.Vector3(legX * 1.12, warrior.pelvisY - 0.06, warrior.footRestZOffset + 0.04);
    const anklePt = new THREE.Vector3(legX * 1.12, warrior.bootHeight, warrior.footRestZOffset);

    // Thigh (Cuisse): oriented from hipPt to kneePt
    const thighLen = hipPt.distanceTo(kneePt);
    const thighGroup = new THREE.Group();
    kit.addBox(thighGroup, 0.145, thighLen, 0.155, 0, -thighLen / 2, 0, palette.steelMid);
    // Steel cuisse ridge plate + leather strap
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

    // Lower Leg / Calf (Greave): oriented from kneePt down to anklePt
    const shinLen = kneePt.distanceTo(anklePt);
    const shinGroup = new THREE.Group();
    kit.addBox(shinGroup, 0.135, shinLen, 0.145, 0, -shinLen / 2, 0, palette.steelMid);
    // Front armored greave shin plate + brass cuff at ankle
    kit.addBox(shinGroup, 0.105, shinLen * 0.86, 0.045, 0, -shinLen / 2, -0.065, palette.steelLight);
    kit.addBox(shinGroup, 0.142, 0.038, 0.152, 0, -shinLen + 0.03, 0, palette.brassDark);
    orientLimbSegment(shinGroup, kneePt, anklePt);
    lowerBody.add(shinGroup);

    // Steel Sabaton / Armored Boot planted FLAT on floor y = 0!
    const bootGroup = new THREE.Group();
    bootGroup.position.set(anklePt.x, 0, anklePt.z);
    // Sole sitting flush at y = 0..0.03
    kit.addBox(bootGroup, 0.145, 0.03, warrior.bootLength, 0, 0.015, -0.06, palette.leatherDark);
    // Heel & instep steel casing (y = 0.03..0.10)
    kit.addBox(bootGroup, 0.14, 0.075, 0.14, 0, 0.065, 0.0, palette.steelDark);
    // Armored toe cap (y = 0.03..0.09)
    kit.addBox(bootGroup, 0.138, 0.062, 0.13, 0, 0.06, -0.11, palette.steelLight);
    // Brass boot strap
    kit.addBox(bootGroup, 0.148, 0.024, 0.035, 0, 0.088, -0.04, palette.brass);
    lowerBody.add(bootGroup);
    bootGroups.push(bootGroup);
  }

  // ---------------------------------------------------------------------------
  // 2. UPPER TORSO (CUIRASS, PAULDRONS, BELT, CAPE-LET)
  // ---------------------------------------------------------------------------
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, warrior.pelvisY + 0.05, 0.01);
  group.add(torsoPivot);

  // Leather belt & brass buckle
  kit.addBox(torsoPivot, 0.41, 0.065, 0.28, 0, 0.03, 0, palette.leatherDark);
  kit.addBox(torsoPivot, 0.09, 0.06, 0.04, 0, 0.03, -0.14, palette.brassHi);

  // Sculpted Steel Cuirass
  kit.addBox(torsoPivot, 0.40, 0.36, 0.26, 0, 0.24, 0, palette.steelMid);
  // Breastplate bevel + Emerald diagonal sash + Brass gorget collar
  kit.addBox(torsoPivot, 0.34, 0.28, 0.05, 0, 0.26, -0.13, palette.steelLight);
  kit.addBox(torsoPivot, 0.36, 0.055, 0.28, 0, 0.42, 0, palette.brassDark);
  kit.addBox(torsoPivot, 0.24, 0.055, 0.24, 0, 0.46, 0, palette.steelDark);
  // Archival Risograph emerald emblem on chest
  kit.addBox(torsoPivot, 0.10, 0.14, 0.03, 0, 0.28, -0.152, palette.emerald);
  kit.addBox(torsoPivot, 0.04, 0.08, 0.034, 0, 0.28, -0.156, palette.brassHi);

  // Back plate ridge
  kit.addBox(torsoPivot, 0.30, 0.26, 0.05, 0, 0.26, 0.13, palette.steelDark);
  kit.addBox(torsoPivot, 0.22, 0.36, 0.035, 0, 0.22, 0.155, palette.tunicForest);

  // Layered Pauldrons (Shoulder Armor)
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

  // Neck gorget
  kit.addBox(headPivot, 0.16, 0.07, 0.16, 0, 0.02, 0, palette.steelDark);
  // Main steel helm dome
  kit.addBox(headPivot, 0.28, 0.29, 0.29, 0, 0.18, 0, palette.steelLight);
  // Top ridge comb
  kit.addBox(headPivot, 0.05, 0.07, 0.31, 0, 0.34, 0.01, palette.brass);
  // Pointed visor beak facing -Z
  kit.addBox(headPivot, 0.26, 0.11, 0.09, 0, 0.16, -0.15, palette.steelMid);
  // Visor eye slit (glows subtly in dark steel recess)
  kit.addBox(headPivot, 0.22, 0.032, 0.04, 0, 0.19, -0.185, palette.visorSlit);
  // Subtle breathing vents on lower visor
  kit.addBox(headPivot, 0.03, 0.03, 0.02, -0.06, 0.12, -0.19, palette.visorSlit);
  kit.addBox(headPivot, 0.03, 0.03, 0.02, 0.06, 0.12, -0.19, palette.visorSlit);
  // Brass brow crown strip
  kit.addBox(headPivot, 0.295, 0.035, 0.305, 0, 0.25, -0.005, palette.brassHi);

  // Plume Crest (Emerald & Brass layered voxel tail)
  const plumeGroup = new THREE.Group();
  plumeGroup.position.set(0, 0.36, 0.11);
  kit.addBox(plumeGroup, 0.08, 0.10, 0.14, 0, 0.03, 0.04, palette.plumeEmerald);
  kit.addBox(plumeGroup, 0.07, 0.11, 0.14, 0, -0.02, 0.15, palette.emeraldBright);
  kit.addBox(plumeGroup, 0.055, 0.12, 0.10, 0, -0.10, 0.23, palette.plumeBrass);
  headPivot.add(plumeGroup);

  // ---------------------------------------------------------------------------
  // 4. 3D 2-BONE IK ARMS & ARTICULATED GAUNTLETS
  // ---------------------------------------------------------------------------
  interface ArmRig {
    side: -1 | 1;
    upper: THREE.Group;
    lower: THREE.Group;
    hand: THREE.Group;
    shoulderLocal: THREE.Vector3;
    poleHint: THREE.Vector3;
  }

  const arms: ArmRig[] = [];
  for (const side of [-1, 1] as const) {
    const upper = new THREE.Group();
    kit.addBox(upper, 0.11, warrior.upperArmLen, 0.11, 0, -warrior.upperArmLen / 2, 0, palette.steelMid);
    kit.addBox(upper, 0.12, 0.05, 0.12, 0, -warrior.upperArmLen + 0.02, 0, palette.steelLight);
    torsoPivot.add(upper);

    const lower = new THREE.Group();
    kit.addBox(lower, 0.095, warrior.forearmLen, 0.095, 0, -warrior.forearmLen / 2, 0, palette.steelLight);
    kit.addBox(lower, 0.105, 0.04, 0.105, 0, -warrior.forearmLen + 0.04, 0, palette.brass);
    torsoPivot.add(lower);

    const hand = new THREE.Group();
    kit.addBox(hand, 0.085, 0.055, 0.105, 0, 0, -0.02, palette.steelDark);
    kit.addBox(hand, 0.078, 0.022, 0.06, 0, 0.02, -0.04, palette.steelLight);
    torsoPivot.add(hand);

    arms.push({
      side,
      upper,
      lower,
      hand,
      shoulderLocal: new THREE.Vector3(side * warrior.shoulderSpreadX, 0.39, 0.0),
      poleHint: new THREE.Vector3(side * 0.72, -0.45, 0.55).normalize(),
    });
  }

  // Reusable vectors for zero-GC per-frame IK solve
  const tmpTargetL = new THREE.Vector3();
  const tmpTargetR = new THREE.Vector3();
  const tmpElbow = new THREE.Vector3();

  // Compute keyboard rest targets in torsoPivot local space
  // Desk top = 0.78, torsoPivot base Y = pelvisY + 0.05 = 0.585 -> keyboard height in torso space ~ +0.23
  const kbY = desk.topY - (warrior.pelvisY + 0.05) + 0.045;
  const kbZ = -(chair.offsetFromDesk[2] - ATELIER_PARAMS.stations.thinkpadOffset[2] - 0.15);

  const solveBothArms = (elapsed: number, ctx: EntityUpdateContext) => {
    const typing = ctx.motionEnabled && (ctx.activeZone === 'overview' || ctx.activeZone === 'thinkpad');
    const writing = ctx.motionEnabled && ctx.activeZone === 'papers';
    const inspectingHarness = ctx.motionEnabled && ctx.activeZone === 'harness';

    if (writing) {
      // Lean slightly left toward Field Logbook & pen
      tmpTargetL.set(-0.46, kbY + 0.01, kbZ + 0.06);
      const writeX = -0.32 + Math.sin(elapsed * 5.2) * 0.045;
      const writeZ = kbZ + 0.03 + Math.cos(elapsed * 3.1) * 0.025;
      tmpTargetR.set(writeX, kbY + 0.025 + Math.abs(Math.sin(elapsed * 7.0)) * 0.012, writeZ);
    } else if (inspectingHarness) {
      // Right hand gestures near harness bench, left rests on keyboard
      tmpTargetL.set(-0.14, kbY + 0.01, kbZ);
      tmpTargetR.set(0.38, kbY + 0.09 + Math.sin(elapsed * 2.2) * 0.03, kbZ - 0.04);
    } else if (typing) {
      const beatL = Math.sin(elapsed * 9.4);
      const beatR = Math.sin(elapsed * 9.4 + 2.1);
      tmpTargetL.set(
        -0.11 + Math.sin(elapsed * 2.7) * 0.055,
        kbY + (beatL > 0.3 ? 0.028 : 0.0),
        kbZ + Math.cos(elapsed * 3.4) * 0.035
      );
      tmpTargetR.set(
        0.11 + Math.cos(elapsed * 3.1) * 0.055,
        kbY + (beatR > 0.3 ? 0.028 : 0.0),
        kbZ + Math.sin(elapsed * 2.9) * 0.035
      );
    } else {
      tmpTargetL.set(-0.12, kbY + 0.01, kbZ);
      tmpTargetR.set(0.12, kbY + 0.01, kbZ);
    }

    const targets = [tmpTargetL, tmpTargetR];
    arms.forEach((arm, idx) => {
      const tgt = targets[idx];
      solveArmIK3D(
        arm.shoulderLocal,
        tgt,
        warrior.upperArmLen,
        warrior.forearmLen,
        arm.poleHint,
        tmpElbow
      );
      orientLimbSegment(arm.upper, arm.shoulderLocal, tmpElbow);
      orientLimbSegment(arm.lower, tmpElbow, tgt);
      arm.hand.position.copy(tgt);
      arm.hand.rotation.set(0.12, -arm.side * 0.14, 0);
    });
  };

  // Run initial rest pose immediately so frame 0 looks crisp even if motion is Still
  solveBothArms(0, {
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
      return kit.computeCameraAnchorFromBounds(bounds, [0.95, 0.35, 1.45], [0, 0.1, 0], 42);
    },
    update(dt: number, elapsed: number, ctx: EntityUpdateContext) {
      // Smooth torso & head orientation toward currently active station
      let targetHeadY = 0;
      let targetHeadX = 0.14;
      let targetTorsoY = 0;

      if (ctx.activeZone === 'archive') {
        targetHeadY = 0.72;
        targetHeadX = 0.02;
        targetTorsoY = 0.22;
      } else if (ctx.activeZone === 'papers') {
        targetHeadY = 0.42;
        targetHeadX = 0.24;
        targetTorsoY = 0.18;
      } else if (ctx.activeZone === 'harness') {
        targetHeadY = -0.52;
        targetHeadX = 0.10;
        targetTorsoY = -0.16;
      } else if (ctx.activeZone === 'thinkpad') {
        targetHeadY = 0.0;
        targetHeadX = 0.22;
        targetTorsoY = 0.0;
      } else if (ctx.motionEnabled) {
        targetHeadY = Math.sin(elapsed * 0.55) * 0.16;
        targetHeadX = 0.15 + Math.sin(elapsed * 0.9) * 0.04;
      }

      const lerpAlpha = Math.min(1, dt * 6.0);
      headPivot.rotation.y = THREE.MathUtils.lerp(headPivot.rotation.y, targetHeadY, lerpAlpha);
      headPivot.rotation.x = THREE.MathUtils.lerp(headPivot.rotation.x, targetHeadX, lerpAlpha);
      torsoPivot.rotation.y = THREE.MathUtils.lerp(torsoPivot.rotation.y, targetTorsoY, lerpAlpha);

      if (ctx.motionEnabled) {
        // Subtle armored breathing heave
        torsoPivot.position.y = warrior.pelvisY + 0.05 + Math.sin(elapsed * 1.8) * 0.008;
        plumeGroup.rotation.x = Math.sin(elapsed * 2.4) * 0.06;
        // Subtle idle toe-tap on right armored boot while keeping heel planted on floor y = 0
        if (bootGroups[1]) {
          bootGroups[1].rotation.x = Math.max(0, Math.sin(elapsed * 2.8)) * 0.035;
        }
      }

      solveBothArms(elapsed, ctx);
    },
    dispose() {},
  };
}

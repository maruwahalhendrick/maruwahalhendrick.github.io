import type { ATELIER_PARAMS } from './params';

export interface Aabb3 {
  id: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export interface SpatialViolation {
  rule: 'interpenetration' | 'tabletop-containment' | 'grounding' | 'ik-reach';
  a: string;
  b?: string;
  detail: string;
  measuredM: number;
  requiredM: number;
}

export interface ClearanceSummary {
  ok: boolean;
  chestToDeskIdleCm: number;
  chestToDeskMaxLeanCm: number;
  kneeToApronCm: number;
  kneeToTabletopCm: number;
  backplateToChairBackCm: number;
  thinkpadReachRatio: number;
  papersReachRatio: number;
  violations: SpatialViolation[];
}

function boxFromCenter(id: string, cx: number, cy: number, cz: number, w: number, h: number, d: number): Aabb3 {
  return {
    id,
    minX: cx - w * 0.5,
    maxX: cx + w * 0.5,
    minY: cy - h * 0.5,
    maxY: cy + h * 0.5,
    minZ: cz - d * 0.5,
    maxZ: cz + d * 0.5,
  };
}

/**
 * Signed separation between two AABBs along each axis.
 * Positive = clean air gap (meters); Negative = overlap/interpenetration depth (meters).
 * Two 3D AABBs intersect iff sepX < 0 && sepY < 0 && sepZ < 0.
 */
function aabbSeparation(a: Aabb3, b: Aabb3): { sepX: number; sepY: number; sepZ: number; intersects: boolean; minPenetration: number } {
  const sepX = Math.max(a.minX - b.maxX, b.minX - a.maxX);
  const sepY = Math.max(a.minY - b.maxY, b.minY - a.maxY);
  const sepZ = Math.max(a.minZ - b.maxZ, b.minZ - a.maxZ);
  const intersects = sepX < 0 && sepY < 0 && sepZ < 0;
  const minPenetration = intersects ? Math.min(-sepX, -sepY, -sepZ) : 0;
  return { sepX, sepY, sepZ, intersects, minPenetration };
}

/**
 * Deterministic Spatial Clearance & Non-Interpenetration Validator.
 * Evaluates all desk-local rigid bodies, ergonomic clearances, tabletop containment,
 * floor grounding, and 2-bone IK arm reach directly from ATELIER_PARAMS.
 */
export function validateAtelierClearances(params: typeof ATELIER_PARAMS): ClearanceSummary {
  const { desk, chair, warrior, stations } = params;
  const violations: SpatialViolation[] = [];

  const deskBackZ = -desk.depth * 0.5;
  const deskFrontZ = desk.depth * 0.5;
  const deskUnderY = desk.topY - desk.topThickness;

  // 1. Solid Desk Volumes (Desk-Local Frame)
  const deskTop = boxFromCenter('desk_top', 0, desk.topY - desk.topThickness * 0.5, 0, desk.width, desk.topThickness, desk.depth);
  const deskPedestal = boxFromCenter('desk_pedestal', -1.25, deskUnderY * 0.5, 0, 0.42, deskUnderY, 0.96);
  const deskApron = boxFromCenter('desk_apron', 0.04, deskUnderY - 0.045, -0.44, 2.55, 0.09, 0.07);
  const deskLegBackR = boxFromCenter('desk_leg_back_r', 1.32, deskUnderY * 0.5, -0.42, 0.12, deskUnderY, 0.12);
  const deskLegFrontR = boxFromCenter('desk_leg_front_r', 1.32, deskUnderY * 0.5, 0.42, 0.12, deskUnderY, 0.12);

  // 2. Chair Volumes
  const [cx, , cz] = chair.deskLocalPos;
  const chairSeat = boxFromCenter('chair_seat', cx, chair.seatY, cz, chair.seatWidth, 0.06, chair.seatDepth);
  const chairBack = boxFromCenter('chair_backrest', cx, chair.seatY + 0.46, cz - 0.24, 0.52, chair.backHeight, 0.06);

  // 3. Sculpted Close-Helm Knight Volumes (Idle & Max Forward Lean envelopes!)
  const [wx, , wz] = warrior.deskLocalPos;
  const torsoBaseY = warrior.pelvisY + 0.20;
  const cuirassHalfW = warrior.shoulderSpreadX + 0.13;
  // Idle lean tx = 0.06 -> front shift ~0.023m; Max lean (papers pose: tx = 0.12, sz = 0.04) -> front shift ~0.085m
  const warriorTorsoIdle: Aabb3 = {
    id: 'warrior_torso_idle',
    minX: wx - cuirassHalfW,
    maxX: wx + cuirassHalfW,
    minY: torsoBaseY,
    maxY: torsoBaseY + 0.55,
    minZ: wz - 0.19,
    maxZ: wz + 0.205 + 0.023,
  };
  const warriorTorsoMaxLean: Aabb3 = {
    id: 'warrior_torso_max_lean',
    minX: wx - cuirassHalfW,
    maxX: wx + cuirassHalfW,
    minY: torsoBaseY,
    maxY: torsoBaseY + 0.55,
    minZ: wz - 0.19 + 0.01,
    maxZ: wz + 0.205 + 0.053 + 0.01,
  };
  const warriorKnees: Aabb3 = {
    id: 'warrior_knees_thighs',
    minX: wx - warrior.hipSpreadX * 1.06 - 0.09,
    maxX: wx + warrior.hipSpreadX * 1.06 + 0.09,
    minY: warrior.kneeY - 0.085,
    maxY: warrior.kneeY + 0.085,
    minZ: wz + 0.02,
    maxZ: wz + warrior.kneeZ + 0.09,
  };
  const warriorBoots: Aabb3 = {
    id: 'warrior_shins_boots',
    minX: wx - warrior.hipSpreadX * 1.06 - 0.07,
    maxX: wx + warrior.hipSpreadX * 1.06 + 0.07,
    minY: 0,
    maxY: warrior.kneeY - 0.05,
    minZ: wz + warrior.kneeZ - 0.06,
    maxZ: wz + warrior.kneeZ + 0.22,
  };

  // 4. Tabletop Prop Footprints (Y sits flush on desk.topY)
  const [tpX, tpY, tpZ] = stations.thinkpadDeskLocal;
  const [mgX, mgY, mgZ] = stations.mugDeskLocal;
  const [lbX, lbY, lbZ] = stations.logbookDeskLocal;
  const [lmX, lmY, lmZ] = stations.lampDeskLocal;
  const [rbX, rbY, rbZ] = stations.robotArmDeskLocal;
  const [osX, osY, osZ] = stations.oscilloscopeDeskLocal;

  const props: Aabb3[] = [
    boxFromCenter('prop_thinkpad', tpX, tpY + 0.22, tpZ, 0.62, 0.44, 0.44),
    boxFromCenter('prop_mug', mgX + 0.02, mgY + 0.095, mgZ, 0.20, 0.19, 0.16),
    boxFromCenter('prop_logbook', lbX, lbY + 0.03, lbZ, 0.58, 0.06, 0.42),
    // Paper stack lives at (-0.52, 0, +0.28) relative to logbookDeskLocal (front-left under lamp!)
    boxFromCenter('prop_paper_stack', lbX - 0.52, lbY + 0.04, lbZ + 0.28, 0.36, 0.08, 0.28),
    boxFromCenter('prop_lamp_base', lmX, lmY + 0.05, lmZ, 0.27, 0.10, 0.27),
    boxFromCenter('prop_robot_arm_base', rbX, rbY + 0.14, rbZ, 0.34, 0.28, 0.34),
    boxFromCenter('prop_oscilloscope', osX, osY + 0.21, osZ, 0.66, 0.42, 0.48),
  ];

  // --- INVARIANT A: Zero Interpenetration for Critical Rigid Body Pairs ---
  const mustNotOverlap: [Aabb3, Aabb3, number][] = [
    [warriorTorsoIdle, deskTop, 0.05],
    [warriorTorsoMaxLean, deskTop, 0.02],
    [warriorTorsoIdle, chairBack, 0.02],
    [warriorKnees, deskTop, 0.10],
    [warriorKnees, deskApron, 0.08],
    [warriorKnees, deskPedestal, 0.10],
    [warriorBoots, deskPedestal, 0.10],
    [warriorBoots, deskLegBackR, 0.10],
    [warriorBoots, deskLegFrontR, 0.10],
    [chairSeat, deskTop, 0.05],
  ];

  for (const [a, b, minGap] of mustNotOverlap) {
    const sep = aabbSeparation(a, b);
    const maxAxisGap = Math.max(sep.sepX, sep.sepY, sep.sepZ);
    if (sep.intersects || maxAxisGap < minGap) {
      violations.push({
        rule: 'interpenetration',
        a: a.id,
        b: b.id,
        detail: sep.intersects
          ? `${a.id} clips into ${b.id} by ${(sep.minPenetration * 100).toFixed(1)} cm`
          : `${a.id} too close to ${b.id} (${(maxAxisGap * 100).toFixed(1)} cm < ${(minGap * 100).toFixed(1)} cm)`,
        measuredM: maxAxisGap,
        requiredM: minGap,
      });
    }
  }

  // Pairwise Tabletop Prop Separation (paper stack sits cleanly behind open logbook -> allow 1 cm)
  for (let i = 0; i < props.length; i++) {
    for (let j = i + 1; j < props.length; j++) {
      const a = props[i];
      const b = props[j];
      const sep = aabbSeparation(a, b);
      const planarGap = Math.max(sep.sepX, sep.sepZ);
      const minGap =
        (a.id === 'prop_logbook' && b.id === 'prop_paper_stack') ||
        (a.id === 'prop_paper_stack' && b.id === 'prop_lamp_base')
          ? 0.01
          : 0.02;
      if (sep.intersects || planarGap < minGap) {
        violations.push({
          rule: 'interpenetration',
          a: a.id,
          b: b.id,
          detail: sep.intersects
            ? `${a.id} overlaps ${b.id} by ${(sep.minPenetration * 100).toFixed(1)} cm`
            : `${a.id} too close to ${b.id} (${(planarGap * 100).toFixed(1)} cm < ${(minGap * 100).toFixed(1)} cm)`,
          measuredM: planarGap,
          requiredM: minGap,
        });
      }
    }
  }

  // --- INVARIANT B: Every Tabletop Prop Contained Inside Desk Footprint ---
  const margin = 0.025;
  for (const p of props) {
    if (
      p.minX < deskTop.minX + margin ||
      p.maxX > deskTop.maxX - margin ||
      p.minZ < deskBackZ + margin ||
      p.maxZ > deskFrontZ - margin
    ) {
      const worstOverhang = Math.min(
        p.minX - deskTop.minX,
        deskTop.maxX - p.maxX,
        p.minZ - deskBackZ,
        deskFrontZ - p.maxZ
      );
      violations.push({
        rule: 'tabletop-containment',
        a: p.id,
        b: 'desk_top',
        detail: `${p.id} edge margin ${(worstOverhang * 100).toFixed(1)} cm < ${(margin * 100).toFixed(1)} cm`,
        measuredM: worstOverhang,
        requiredM: margin,
      });
    }
  }

  // --- INVARIANT C: Grounding (Props flush on desk top, pelvis on chair seat) ---
  for (const [name, y] of [
    ['thinkpad', tpY],
    ['mug', mgY],
    ['logbook', lbY],
    ['lamp', lmY],
    ['robotArm', rbY],
    ['oscilloscope', osY],
  ] as const) {
    const delta = Math.abs(y - (desk.topY + 0.008));
    if (delta > 0.015) {
      violations.push({
        rule: 'grounding',
        a: name,
        b: 'desk_top',
        detail: `${name} y=${y.toFixed(3)} drifts ${(delta * 100).toFixed(1)} cm from desk surface ${(desk.topY + 0.008).toFixed(3)}`,
        measuredM: delta,
        requiredM: 0.015,
      });
    }
  }

  // --- INVARIANT D: Ergonomic 2-Bone IK Arm Reach Ratio ---
  const maxReach = warrior.upperArmLen + warrior.forearmLen;
  const shoulderIdleY = torsoBaseY + 0.43;
  const shoulderIdleZ = wz + 0.02 + 0.025;
  const kbY = tpY + 0.10;
  const kbZ = tpZ - 0.11;
  const tpDist = Math.hypot(warrior.shoulderSpreadX - 0.13, shoulderIdleY - kbY, kbZ - shoulderIdleZ);
  const thinkpadReachRatio = tpDist / maxReach;

  const papersShoulderX = wx - 0.03 - 0.43 * Math.sin(0.12) - warrior.shoulderSpreadX * Math.cos(0.28);
  const papersShoulderZ = wz + 0.01 + 0.43 * Math.sin(0.14) + warrior.shoulderSpreadX * Math.sin(0.28);
  const papersTargetX = lbX + 0.14;
  const papersTargetY = lbY + 0.11;
  const papersTargetZ = lbZ - 0.06;
  const papersDist = Math.hypot(papersTargetX - papersShoulderX, papersTargetY - (shoulderIdleY - 0.02), papersTargetZ - papersShoulderZ);
  const papersReachRatio = papersDist / maxReach;

  if (thinkpadReachRatio > 0.92 || thinkpadReachRatio < 0.45) {
    violations.push({
      rule: 'ik-reach',
      a: 'warrior_arms',
      b: 'prop_thinkpad',
      detail: `ThinkPad typing reach ratio ${(thinkpadReachRatio * 100).toFixed(1)}% outside [45%, 92%]`,
      measuredM: thinkpadReachRatio,
      requiredM: 0.92,
    });
  }
  if (papersReachRatio > 0.94 || papersReachRatio < 0.45) {
    violations.push({
      rule: 'ik-reach',
      a: 'warrior_right_arm',
      b: 'prop_logbook',
      detail: `Logbook writing reach ratio ${(papersReachRatio * 100).toFixed(1)}% outside [45%, 94%]`,
      measuredM: papersReachRatio,
      requiredM: 0.94,
    });
  }

  return {
    ok: violations.length === 0,
    chestToDeskIdleCm: Number(((deskBackZ - warriorTorsoIdle.maxZ) * 100).toFixed(1)),
    chestToDeskMaxLeanCm: Number(((deskBackZ - warriorTorsoMaxLean.maxZ) * 100).toFixed(1)),
    kneeToApronCm: Number(((deskApron.minY - warriorKnees.maxY) * 100).toFixed(1)),
    kneeToTabletopCm: Number(((deskTop.minY - warriorKnees.maxY) * 100).toFixed(1)),
    backplateToChairBackCm: Number(((warriorTorsoIdle.minZ - chairBack.maxZ) * 100).toFixed(1)),
    thinkpadReachRatio: Number(thinkpadReachRatio.toFixed(3)),
    papersReachRatio: Number(papersReachRatio.toFixed(3)),
    violations,
  };
}

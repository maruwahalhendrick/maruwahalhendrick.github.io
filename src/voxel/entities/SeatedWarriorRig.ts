import * as THREE from 'three';
import { ATELIER_PARAMS, deskLocalToWorld } from '../params';
import type { VoxelKit } from '../primitives';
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

const WARRIOR_POSES: Record<string, [number, number, number, number, number, number, number]> = {
  archive: [-0.68, 0.04, -0.22, 0.06, 0, 0, 0],
  papers: [-0.44, 0.30, -0.28, 0.14, -0.03, 0.01, 0.12],
  harness: [0.54, 0.12, 0.24, 0.06, 0.02, 0, -0.06],
  thinkpad: [0, 0.28, 0, 0.08, 0, 0, 0],
};

function orientBoneInto(dir: THREE.Vector3, hintZ: THREE.Vector3, outQ: THREE.Quaternion): void {
  _y.copy(dir).negate().normalize();
  _x.crossVectors(_y, hintZ);
  if (_x.lengthSq() < 1e-5) _x.set(1, 0, 0);
  _x.normalize();
  _z.crossVectors(_x, _y).normalize();
  outQ.setFromRotationMatrix(_basis.makeBasis(_x, _y, _z));
}

function solveArmIK(
  S: THREE.Vector3,
  W: THREE.Vector3,
  L1: number,
  L2: number,
  pole: THREE.Vector3,
  outE: THREE.Vector3,
  outW: THREE.Vector3
): void {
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

/**
 * Generates a crisp weathered-steel visor/bevor texture with punched round ventilation
 * breather holes + brow rivets + dark recessed eye-slit matching the character sheet.
 */
function createCloseHelmFaceMaterial(kit: VoxelKit): THREE.MeshStandardMaterial {
  const { ctx, texture } = kit.createCanvasTexture(256, 160, 2);
  const w = 256, h = 160;
  // Base brushed steel + subtle warm rust patina
  const grad = ctx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, '#6a6e6c');
  grad.addColorStop(0.25, '#9ea29d');
  grad.addColorStop(0.5, '#c4c7c0');
  grad.addColorStop(0.75, '#9ea29d');
  grad.addColorStop(1, '#6a6e6c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle horizontal brushed lines + patina spots
  ctx.fillStyle = 'rgba(90, 62, 38, 0.14)';
  for (let i = 0; i < 18; i++) {
    ctx.beginPath();
    ctx.arc((i * 47) % w, (i * 31) % h, 5 + (i % 6) * 2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Upper brow rivets line
  for (let i = 0; i < 9; i++) {
    const rx = 28 + i * 25;
    ctx.fillStyle = '#363938';
    ctx.beginPath();
    ctx.arc(rx, 24, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d4d6d0';
    ctx.beginPath();
    ctx.arc(rx - 0.8, 23.2, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Dark narrow visor eye-slit across upper middle (split by central prow ridge)
  ctx.fillStyle = '#0c0e10';
  ctx.fillRect(36, 46, 86, 12);
  ctx.fillRect(134, 46, 86, 12);
  // Highlight edge beneath eye-slit
  ctx.fillStyle = 'rgba(235, 238, 232, 0.45)';
  ctx.fillRect(36, 58, 86, 2);
  ctx.fillRect(134, 58, 86, 2);

  // Central medial prow highlight line
  ctx.fillStyle = 'rgba(245, 247, 242, 0.5)';
  ctx.fillRect(126, 12, 4, h - 22);

  // Matrix of punched circular breather holes on left & right angled cheeks (matches sheet!)
  const drawCheekHoles = (cxStart: number, dir: 1 | -1) => {
    for (let row = 0; row < 5; row++) {
      const cols = row === 4 ? 3 : 4;
      for (let col = 0; col < cols; col++) {
        const hx = cxStart + dir * (16 + col * 14 + (row % 2) * 3);
        const hy = 76 + row * 14;
        ctx.fillStyle = '#111415';
        ctx.beginPath();
        ctx.arc(hx, hy, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(220, 224, 218, 0.35)';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
    }
  };
  drawCheekHoles(128, -1);
  drawCheekHoles(128, 1);

  texture.needsUpdate = true;
  return kit.trackMaterial(
    new THREE.MeshStandardMaterial({
      map: texture,
      metalness: 0.76,
      roughness: 0.44,
      envMapIntensity: 0.88,
    })
  );
}

/**
 * Sculpted European Close-Helm Knight built from the official Character Sheet
 * using procedural curved geometry (LatheGeometry, ExtrudeGeometry, SphereGeometry,
 * CylinderGeometry, TorusGeometry) + weathered brushed-steel & chainmail PBR materials,
 * preserving zero-GC 2-bone analytical IK and 10 articulated gauntlet fingers!
 */
export function createSeatedWarriorRig(kit: VoxelKit): VoxelEntity {
  const { desk, warrior, stations } = ATELIER_PARAMS;
  const group = new THREE.Group();
  group.name = 'SculptedArmoredKnight';
  const [wx, , wz] = deskLocalToWorld(warrior.deskLocalPos[0], 0, warrior.deskLocalPos[2]);
  group.position.set(wx, 0, wz);
  group.rotation.y = desk.rotY + warrior.deskLocalRotY;

  const steelMat = kit.getPbrMaterial('steel');
  const steelDarkMat = kit.getPbrMaterial('steelDark');
  const steelHiMat = kit.getPbrMaterial('steelHi');
  const chainMat = kit.getPbrMaterial('chainmail');
  const leatherMat = kit.getPbrMaterial('leather');
  const brassMat = kit.getPbrMaterial('brass');
  const darkInnerMat = kit.trackMaterial(new THREE.MeshStandardMaterial({ color: 0x16181a, roughness: 0.9, metalness: 0.1 }));

  const addMesh = (
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x = 0,
    y = 0,
    z = 0,
    rx = 0,
    ry = 0,
    rz = 0,
    sx = 1,
    sy = 1,
    sz = 1
  ) => {
    const m = new THREE.Mesh(kit.trackGeometry(geo), mat);
    m.position.set(x, y, z);
    if (rx || ry || rz) m.rotation.set(rx, ry, rz);
    if (sx !== 1 || sy !== 1 || sz !== 1) m.scale.set(sx, sy, sz);
    parent.add(m);
    return m;
  };

  // =========================================================================
  // 1. LOWER BODY: Faulds/Tassets, Chainmail Skirt, Cuisses, Poleyns, Greaves, Sabatons
  // =========================================================================
  const pelvis = new THREE.Group();
  pelvis.position.set(0, warrior.pelvisY, 0);
  group.add(pelvis);

  // Chainmail skirt + solid waist core bridging pelvis smoothly into torso (zero waist seam when leaning!)
  addMesh(pelvis, new THREE.CylinderGeometry(0.18, 0.22, 0.20, 14), chainMat, 0, 0.04, 0, 0, 0, 0, 1.18, 1, 0.85);
  addMesh(pelvis, new THREE.CylinderGeometry(0.168, 0.178, 0.14, 14), chainMat, 0, 0.19, 0.01, 0, 0, 0, 1.08, 1, 0.78);
  // 3 overlapping articulated steel fauld rings + waist belt
  addMesh(pelvis, new THREE.CylinderGeometry(0.19, 0.21, 0.075, 14), steelMat, 0, 0.11, 0, 0, 0, 0, 1.16, 1, 0.84);
  addMesh(pelvis, new THREE.CylinderGeometry(0.20, 0.22, 0.07, 14), steelDarkMat, 0, 0.045, 0, 0, 0, 0, 1.18, 1, 0.86);
  // Leather waist belt + front hanging strap + angled buckle
  addMesh(pelvis, new THREE.CylinderGeometry(0.202, 0.202, 0.055, 16), leatherMat, 0, 0.165, 0, 0, 0, 0, 1.15, 1, 0.85);
  addMesh(pelvis, new THREE.BoxGeometry(0.068, 0.065, 0.03), steelHiMat, -0.02, 0.165, 0.175, 0, 0, 0.08);
  addMesh(pelvis, new THREE.BoxGeometry(0.045, 0.16, 0.02), leatherMat, -0.02, 0.07, 0.182, 0.08, 0, 0.06);

  // Left & Right laminated steel hip tassets (3 curved plates per hip)
  for (const side of [-1, 1] as const) {
    for (let t = 0; t < 3; t++) {
      addMesh(
        pelvis,
        new THREE.CylinderGeometry(0.13, 0.145, 0.055, 10, 1, true, -0.55, 1.1),
        t % 2 === 0 ? steelMat : steelHiMat,
        side * 0.11,
        0.10 - t * 0.052,
        0.06 + t * 0.01,
        0.12,
        side * 0.35,
        side * -0.14
      );
    }
  }

  // Full seated legs -> Cuisses -> Domed Poleyn knees -> Greaves -> Pointed Sabatons @ y = 0
  const boots: THREE.Group[] = [];
  for (const side of [-1, 1] as const) {
    const lx = side * warrior.hipSpreadX;
    const hip = new THREE.Vector3(lx, warrior.pelvisY + 0.02, 0.04);
    const knee = new THREE.Vector3(lx * 1.06, warrior.kneeY, warrior.kneeZ);
    const ankle = new THREE.Vector3(lx * 1.06, warrior.ankleY, warrior.kneeZ + 0.04);

    const tLen = hip.distanceTo(knee);
    // Chainmail hip ball socket bridging pelvis seamlessly into thigh cuisse
    addMesh(group, new THREE.SphereGeometry(0.084, 10, 8), chainMat, hip.x, hip.y, hip.z);
    const thigh = new THREE.Group();
    addMesh(thigh, new THREE.CylinderGeometry(0.082, 0.070, tLen, 12), steelDarkMat, 0, -tLen / 2, 0);
    addMesh(thigh, new THREE.CylinderGeometry(0.085, 0.073, tLen * 0.82, 10, 1, true, -1.1, 2.2), steelMat, 0, -tLen / 2, 0.008);
    orientLeg(thigh, hip, knee);
    group.add(thigh);

    // Domed Poleyn knee cop + side protective wing + leather strap
    const kGrp = new THREE.Group();
    kGrp.position.copy(knee);
    addMesh(kGrp, new THREE.SphereGeometry(0.082, 12, 10), steelHiMat, 0, 0, 0.018, 0, 0, 0, 0.98, 1.08, 1.05);
    addMesh(kGrp, new THREE.CylinderGeometry(0.05, 0.05, 0.022, 8), steelMat, side * 0.072, 0, 0.0, 0, 0, Math.PI * 0.5);
    addMesh(kGrp, new THREE.TorusGeometry(0.076, 0.013, 6, 14), leatherMat, 0, 0, 0, Math.PI * 0.5, 0, 0);
    group.add(kGrp);

    const sLen = knee.distanceTo(ankle);
    const shin = new THREE.Group();
    addMesh(shin, new THREE.CylinderGeometry(0.072, 0.054, sLen, 12), steelMat, 0, -sLen / 2, 0);
    addMesh(shin, new THREE.CylinderGeometry(0.075, 0.057, sLen * 0.85, 8, 1, true, -0.7, 1.4), steelHiMat, 0, -sLen / 2, 0.006);
    addMesh(shin, new THREE.TorusGeometry(0.064, 0.012, 6, 12), leatherMat, 0, -sLen * 0.25, 0, Math.PI * 0.5, 0, 0);
    addMesh(shin, new THREE.TorusGeometry(0.058, 0.012, 6, 12), leatherMat, 0, -sLen * 0.78, 0, Math.PI * 0.5, 0, 0);
    orientLeg(shin, knee, ankle);
    group.add(shin);
    // Ankle joint ball bridging greave into sabaton cleanly during boot tap
    addMesh(group, new THREE.SphereGeometry(0.052, 10, 8), steelDarkMat, ankle.x, ankle.y, ankle.z);

    // Pointed laminated steel sabatons resting flat on y = 0
    const boot = new THREE.Group();
    if (side === -1) boot.userData.dynamic = true;
    boot.position.set(ankle.x, 0, ankle.z);
    addMesh(boot, new THREE.BoxGeometry(0.125, 0.026, 0.24), leatherMat, 0, 0.013, 0.06);
    addMesh(boot, new THREE.SphereGeometry(0.068, 10, 8), steelDarkMat, 0, 0.062, 0.0, 0, 0, 0, 1.0, 0.85, 1.15);
    // Pointed armored toe cone
    addMesh(boot, new THREE.ConeGeometry(0.062, 0.16, 10), steelHiMat, 0, 0.048, 0.13, Math.PI * 0.5, 0, 0, 1.05, 1.0, 0.72);
    group.add(boot);
    boots.push(boot);
  }

  // =========================================================================
  // 2. GLOBOSE SCULPTED CUIRASS + BACKPLATE + CLOSE-HELM (From Sheet!)
  // =========================================================================
  const torso = new THREE.Group();
  torso.userData.dynamic = true;
  torso.position.set(0, 0.2, 0);
  pelvis.add(torso);

  // Globose breastplate profile via LatheGeometry (extends smoothly into leather waist belt!)
  const cuirassPts = [
    new THREE.Vector2(0.172, -0.045),
    new THREE.Vector2(0.178, 0.02),
    new THREE.Vector2(0.198, 0.11),
    new THREE.Vector2(0.240, 0.25),
    new THREE.Vector2(0.262, 0.38),
    new THREE.Vector2(0.238, 0.48),
    new THREE.Vector2(0.145, 0.53),
  ];
  addMesh(torso, new THREE.LatheGeometry(cuirassPts, 18), steelMat, 0, 0.0, 0.01, 0, 0, 0, 1.08, 1.0, 0.72);

  // Crisp central medial sternum ridge (signature feature on front breastplate!)
  addMesh(torso, new THREE.ConeGeometry(0.062, 0.44, 4), steelHiMat, 0, 0.29, 0.155, 0, Math.PI * 0.25, 0, 1.25, 1.0, 0.42);
  // Rolled steel gorget collar + Draped Chainmail Aventail Mantle (parented to TORSO so collar rests solidly on shoulders!)
  addMesh(torso, new THREE.TorusGeometry(0.148, 0.020, 8, 18), steelHiMat, 0, 0.525, 0.015, Math.PI * 0.5, 0, 0, 1.05, 0.88, 1);
  const aventailPts = [
    new THREE.Vector2(0.168, 0.52),
    new THREE.Vector2(0.142, 0.58),
    new THREE.Vector2(0.116, 0.65),
  ];
  addMesh(torso, new THREE.LatheGeometry(aventailPts, 16), chainMat, 0, 0.0, 0.016, 0, 0, 0, 1.05, 1.0, 0.94);
  addMesh(torso, new THREE.TorusGeometry(0.164, 0.012, 6, 16), leatherMat, 0, 0.525, 0.016, Math.PI * 0.5, 0, 0, 1.05, 0.94, 1);

  // Signature Front & Back Vertical Leather Straps + Steel Buckles (Front & Back views of sheet!)
  addMesh(torso, new THREE.BoxGeometry(0.044, 0.22, 0.018), leatherMat, 0, 0.36, 0.188, -0.06, 0, 0);
  addMesh(torso, new THREE.BoxGeometry(0.062, 0.052, 0.024), steelHiMat, 0, 0.39, 0.193);
  addMesh(torso, new THREE.BoxGeometry(0.042, 0.24, 0.018), leatherMat, 0, 0.35, -0.172, 0.06, 0, 0);
  addMesh(torso, new THREE.BoxGeometry(0.058, 0.050, 0.024), steelHiMat, 0, 0.37, -0.176);
  // Back shoulder diagonal leather harness straps
  addMesh(torso, new THREE.BoxGeometry(0.034, 0.18, 0.016), leatherMat, -0.11, 0.44, -0.145, 0.12, 0, 0.55);
  addMesh(torso, new THREE.BoxGeometry(0.034, 0.18, 0.016), leatherMat, 0.11, 0.44, -0.145, 0.12, 0, -0.55);

  // SCULPTED EUROPEAN CLOSE-HELM (Pivots cleanly inside the torso's draped chainmail aventail!)
  const head = new THREE.Group();
  head.userData.dynamic = true;
  head.position.set(0, 0.58, 0.02);
  torso.add(head);

  // Inner chainmail neck column + spherical neck pivot so head turns/tilts with ZERO gap or lifted collar rim!
  addMesh(head, new THREE.CylinderGeometry(0.102, 0.116, 0.16, 14), chainMat, 0, 0.075, -0.005);
  addMesh(head, new THREE.SphereGeometry(0.108, 12, 10), chainMat, 0, 0.02, -0.005);

  // Domed Close-Helm Skull
  addMesh(head, new THREE.SphereGeometry(0.172, 18, 14), steelMat, 0, 0.255, -0.01, 0, 0, 0, 0.98, 1.06, 1.08);
  // Solid sculpted rear nape guard tucked seamlessly behind skull (no open-edge sliver!)
  addMesh(head, new THREE.CylinderGeometry(0.130, 0.148, 0.105, 14), steelDarkMat, 0, 0.132, -0.032, 0.12, 0, 0, 0.96, 1, 0.92);

  // Prominent Central Medial Comb / Crest Ridge sweeping over top of skull
  const combShape = new THREE.Shape();
  combShape.moveTo(-0.17, 0.0);
  combShape.quadraticCurveTo(0, 0.14, 0.17, 0.02);
  combShape.lineTo(0.15, -0.02);
  combShape.quadraticCurveTo(0, 0.06, -0.15, -0.03);
  combShape.closePath();
  const combGeo = new THREE.ExtrudeGeometry(combShape, { depth: 0.024, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2 });
  combGeo.center();
  addMesh(head, combGeo, steelHiMat, 0, 0.395, -0.01, 0, Math.PI * 0.5, 0);

  // Sculpted Pointed Visor + Prow Bevor with Punched Breather Holes Texture!
  const faceMat = createCloseHelmFaceMaterial(kit);
  // Tightly tucked 12-sided tapered prow shell facing +Z with sharp central spine
  const visorGeo = new THREE.CylinderGeometry(0.158, 0.124, 0.215, 12, 1, true, -Math.PI * 0.40, Math.PI * 0.80);
  // Push center vertices (+Z) forward into a crisp medieval close-helm prow/snout!
  const vPos = visorGeo.attributes.position;
  for (let i = 0; i < vPos.count; i++) {
    const vx = vPos.getX(i);
    const vy = vPos.getY(i);
    const vz = vPos.getZ(i);
    if (vz > 0) {
      const prowFactor = Math.max(0, 1 - Math.abs(vx) / 0.155);
      // Pronounced snout near eye-slit / nose level, tapering cleanly at chin
      const heightBump = vy > -0.04 ? 1.0 : 0.72;
      vPos.setZ(i, vz + prowFactor * 0.072 * heightBump);
    }
  }
  visorGeo.computeVertexNormals();
  addMesh(head, visorGeo, faceMat, 0, 0.205, 0.022);

  // Sloping Angular Brow Overhang Plate (casts crisp shadow over eye-slit, tucked flush at cheeks)
  const browGeo = new THREE.CylinderGeometry(0.164, 0.171, 0.064, 12, 1, true, -Math.PI * 0.40, Math.PI * 0.80);
  const bPos = browGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const vx = bPos.getX(i);
    const vz = bPos.getZ(i);
    if (vz > 0) {
      const prow = Math.max(0, 1 - Math.abs(vx) / 0.164);
      bPos.setZ(i, vz + prow * 0.056);
    }
  }
  browGeo.computeVertexNormals();
  addMesh(head, browGeo, steelHiMat, 0, 0.302, 0.020, 0.16, 0, 0);

  // Dark inner core behind eye-slit so nothing ever clips through
  addMesh(head, new THREE.SphereGeometry(0.14, 10, 8), darkInnerMat, 0, 0.22, 0.01);

  // Left & Right Visor Hinge Pivot Rivets
  for (const side of [-1, 1] as const) {
    addMesh(head, new THREE.CylinderGeometry(0.026, 0.026, 0.022, 10), steelHiMat, side * 0.158, 0.24, 0.01, 0, 0, Math.PI * 0.5);
    addMesh(head, new THREE.CylinderGeometry(0.011, 0.011, 0.028, 8), brassMat, side * 0.162, 0.24, 0.01, 0, 0, Math.PI * 0.5);
  }

  // =========================================================================
  // 3. LAYERED SWEPT PAULDRONS + 2-BONE IK ARMS + 10 ARTICULATED FINGERS
  // =========================================================================
  const L1 = warrior.upperArmLen;
  const L2 = warrior.forearmLen;
  let writingPen: THREE.Group | null = null;

  // Single InstancedMesh for ALL 30 articulated gauntlet finger segments across both hands!
  const fingerInst = kit.trackInstanced(
    new THREE.InstancedMesh(kit.unitBox, steelHiMat, 30)
  );
  fingerInst.userData.dynamic = true;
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

    // 1. Pauldron Cap Pivot (rides smoothly ~36% of upper-arm pitch so shoulder cap tracks reach without clipping!)
    const pauldronPivot = new THREE.Group();
    pauldronPivot.userData.dynamic = true;
    pauldronPivot.position.copy(sp);
    // Main curved shoulder dome (sleeker European proportion matching sheet)
    addMesh(pauldronPivot, new THREE.SphereGeometry(0.126, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), steelMat, s * 0.008, 0.024, 0, 0, 0, -s * 0.30, 1.02, 0.92, 1.04);
    // Solid forged haute-piece neck-guard flange rising smoothly from the inner pauldron rim
    const hpShape = new THREE.Shape();
    hpShape.moveTo(-0.084, 0);
    hpShape.quadraticCurveTo(0, 0.064, 0.084, 0);
    hpShape.lineTo(0.072, -0.026);
    hpShape.quadraticCurveTo(0, 0.016, -0.072, -0.026);
    hpShape.closePath();
    const hpGeo = new THREE.ExtrudeGeometry(hpShape, { depth: 0.020, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.005, bevelSegments: 2 });
    hpGeo.center();
    addMesh(pauldronPivot, hpGeo, steelHiMat, -s * 0.050, 0.114, 0.0, 0, s > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, -s * 0.22);
    torso.add(pauldronPivot);

    // 2. Upper Arm Bone (Deltoid Chainmail Ball Socket + 3 Articulated Upper-Arm Lames + Bicep Strap!)
    // Parenting the 3 lames & bicep strap directly to upperArm guarantees they follow the bicep bone with ZERO clipping!
    const upperArm = new THREE.Group();
    upperArm.userData.dynamic = true;
    upperArm.position.copy(sp);
    // Solid chainmail deltoid ball joint bridging cuirass armhole cleanly at all rotations
    addMesh(upperArm, new THREE.SphereGeometry(0.086, 12, 10), chainMat, 0, 0, 0);
    // Chainmail inner sleeve from shoulder down to elbow
    addMesh(upperArm, new THREE.CylinderGeometry(0.066, 0.058, L1 * 0.96, 12), chainMat, 0, -L1 * 0.5, 0);
    // 3 overlapping articulated steel upper-arm lames strapped around the bicep
    for (let l = 0; l < 3; l++) {
      addMesh(
        upperArm,
        new THREE.CylinderGeometry(0.098 - l * 0.007, 0.092 - l * 0.007, 0.044, 12),
        l % 2 === 0 ? steelDarkMat : steelMat,
        0,
        -0.048 - l * 0.042,
        0
      );
    }
    // Brown leather bicep strap securing the lowest lame around the upper arm
    addMesh(upperArm, new THREE.TorusGeometry(0.080, 0.011, 6, 12), leatherMat, 0, -0.158, 0, Math.PI * 0.5, 0, 0);
    torso.add(upperArm);

    // 3. Forearm Bone (Centered Couter Elbow Dome + Outer Wing + Tapered Vambrace + Flared Gauntlet Cuff)
    const forearm = new THREE.Group();
    forearm.userData.dynamic = true;
    forearm.position.set(0, -L1, 0);
    addMesh(forearm, new THREE.SphereGeometry(0.070, 12, 10), steelHiMat, 0, 0, 0, 0, 0, 0, 1.0, 1.04, 1.04);
    addMesh(forearm, new THREE.CylinderGeometry(0.046, 0.046, 0.018, 8), steelMat, s * 0.064, 0, 0, 0, 0, Math.PI * 0.5);
    addMesh(forearm, new THREE.CylinderGeometry(0.060, 0.047, L2 * 0.86, 12), steelMat, 0, -L2 * 0.48, 0);
    addMesh(forearm, new THREE.TorusGeometry(0.053, 0.011, 6, 12), leatherMat, 0, -L2 * 0.72, 0, Math.PI * 0.5, 0, 0);
    // Flared steel gauntlet cuff
    addMesh(forearm, new THREE.CylinderGeometry(0.066, 0.050, 0.075, 12), steelHiMat, 0, -L2 + 0.036, 0);
    upperArm.add(forearm);

    // 4. Articulated Gauntlet Hand (Leather Wrist Ball Joint + Plated Backhand + Brass Knuckle Bar)
    const hand = new THREE.Group();
    hand.userData.dynamic = true;
    hand.position.set(0, -L2, 0);
    addMesh(hand, new THREE.SphereGeometry(0.045, 10, 8), leatherMat, 0, 0, 0);
    addMesh(hand, new THREE.BoxGeometry(0.118, 0.088, 0.028), steelMat, 0, -0.045, 0.014);
    addMesh(hand, new THREE.BoxGeometry(0.112, 0.084, 0.034), leatherMat, 0, -0.045, -0.012);
    addMesh(hand, new THREE.CylinderGeometry(0.012, 0.012, 0.122, 8), steelHiMat, 0, -0.086, 0.018, 0, 0, Math.PI * 0.5);
    forearm.add(hand);

    const fingers = [
      [-s * 0.064, -0.036, -0.012, 0.046, 0.040, 0.022, s * 0.24],
      [-s * 0.044, -0.092, 0.004, 0.054, 0.044, 0.020, s * 0.04],
      [-s * 0.014, -0.095, 0.005, 0.060, 0.048, 0.020, 0],
      [s * 0.016, -0.092, 0.004, 0.054, 0.042, 0.019, -s * 0.04],
      [s * 0.044, -0.087, 0.002, 0.044, 0.036, 0.017, -s * 0.08],
    ].map(([fx, fy, fz, l1, l2, th, rz], idx) => {
      const prox = new THREE.Group();
      prox.userData.dynamic = true;
      prox.position.set(fx, fy, fz);
      prox.rotation.z = rz;
      addFingerInst(prox, th, l1, th, 0, -l1 * 0.5, 0.003, idx === 0 ? 0x5a3622 : 0xb2b5ae);
      addFingerInst(prox, th * 0.9, 0.012, th * 0.9, 0, -l1, 0, 0x26292a);
      const dist = new THREE.Group();
      dist.userData.dynamic = true;
      dist.position.set(0, -l1, 0);
      addFingerInst(dist, th * 0.86, l2, th * 0.86, 0, -l2 * 0.5, 0, 0x8e928d);
      prox.add(dist);
      hand.add(prox);
      return { prox, dist, idx, isThumb: idx === 0 };
    });

    if (side === 'R') {
      const pen = new THREE.Group();
      pen.userData.dynamic = true;
      pen.position.set(0.032, -0.095, -0.018);
      pen.rotation.set(0.65, -0.15, -0.22);
      addMesh(pen, new THREE.CylinderGeometry(0.009, 0.009, 0.21, 8), brassMat, 0, 0.02, 0);
      addMesh(pen, new THREE.ConeGeometry(0.009, 0.036, 8), darkInnerMat, 0, -0.10, 0, Math.PI, 0, 0);
      pen.visible = false;
      hand.add(pen);
      writingPen = pen;
    }

    return { side, s, sp, pauldronPivot, upperArm, forearm, fingers, pole: new THREE.Vector3(s * 0.72, -0.36, -0.58).normalize() };
  });
  if (fingerInst.instanceColor) fingerInst.instanceColor.needsUpdate = true;
  torso.add(fingerInst);

  // =========================================================================
  // 4. ZERO-GC WORLD-SPACE 2-BONE ANALYTICAL IK SOLVER
  // =========================================================================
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
      // Drive Pauldron Cap organically (~36% of arm forward pitch + subtle outward lift) with zero roll twist!
      const armPitch = Math.atan2(_dirA.z, Math.max(0.05, -_dirA.y));
      const armAbduct = Math.atan2(arm.s * _dirA.x, Math.max(0.05, -_dirA.y));
      arm.pauldronPivot.rotation.set(
        -THREE.MathUtils.clamp(armPitch * 0.36, -0.25, 0.45),
        0,
        arm.s * THREE.MathUtils.clamp(armAbduct * 0.25, -0.10, 0.26)
      );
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
    getCameraAnchor(): CameraAnchor {
      return kit.computeCameraAnchorFromBounds(new THREE.Box3().setFromObject(group), [0.9, 0.3, 1.5], [0, 0.1, 0], 34);
    },
    update(dt: number, elapsed: number, ctx: EntityUpdateContext) {
      if (ctx.activeZone !== prevZone) { prevZone = ctx.activeZone; lift = 1; }
      const z = ctx.activeZone;
      const [hy, hx, ty, tx, sx, sz, tz] = WARRIOR_POSES[z] ?? [
        ctx.motionEnabled ? Math.sin(elapsed * 0.55) * 0.14 : 0,
        0.22 + (ctx.motionEnabled ? Math.sin(elapsed * 0.9) * 0.04 : 0),
        0,
        0.06,
        0,
        0,
        0,
      ];
      const bl = Math.min(1, dt * (ctx.motionEnabled ? 6 : 24));
      head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, hy, bl);
      head.rotation.x = THREE.MathUtils.lerp(head.rotation.x, hx, bl);
      torso.rotation.y = THREE.MathUtils.lerp(torso.rotation.y, ty, bl);
      torso.rotation.x = THREE.MathUtils.lerp(torso.rotation.x, tx, bl);
      torso.rotation.z = THREE.MathUtils.lerp(torso.rotation.z, tz, bl);
      torso.position.set(
        THREE.MathUtils.lerp(torso.position.x, sx, bl),
        0.2 + (ctx.motionEnabled ? Math.sin(elapsed * 1.8) * 0.007 : 0),
        THREE.MathUtils.lerp(torso.position.z, sz, bl)
      );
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
        goalL.copy(tpW).addScaledVector(dRight, 0.14).addScaledVector(dFwd, -0.12);
        goalL.y = kbY;
        goalR.copy(tpW).addScaledVector(dRight, -0.14).addScaledVector(dFwd, -0.12);
        goalR.y = kbY;
      }

      const hl = Math.min(1, dt * (ctx.motionEnabled ? 8 : 28));
      lift = Math.max(0, lift - dt * 2.5);
      const arc = ctx.motionEnabled ? Math.sin(lift * Math.PI) * 0.07 : 0;
      curL.lerp(goalL, hl);
      curR.lerp(goalR, hl);
      if (arc > 0.001) {
        curL.y = Math.max(curL.y, goalL.y + arc);
        curR.y = Math.max(curR.y, goalR.y + arc);
      }
      solveAll(elapsed, ctx);
    },
    dispose() {},
  };
}

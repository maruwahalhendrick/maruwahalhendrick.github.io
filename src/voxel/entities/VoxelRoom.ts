import * as THREE from 'three';
import { ATELIER_PARAMS, createSeededRng } from '../params';
import type { BoxSpec, VoxelKit } from '../primitives';
import type { CameraAnchor, EntityUpdateContext, VoxelEntity } from '../types';

interface VerletCurtain {
  cols: number;
  rows: number;
  geo: THREE.PlaneGeometry;
  curr: Float32Array;
  prev: Float32Array;
  restX: number;
  restY: number;
  phase: number;
}

function createVerletCurtain(
  kit: VoxelKit,
  width: number,
  height: number,
  x: number,
  topY: number,
  z: number,
  color: number,
  phase: number
): { mesh: THREE.Mesh; cloth: VerletCurtain } {
  const cols = 6;
  const rows = 10;
  const geo = kit.trackGeometry(new THREE.PlaneGeometry(width, height, cols - 1, rows - 1));
  const pos = geo.attributes.position as THREE.BufferAttribute;
  // Shift so top row sits at local y = 0 and hangs down to -height, with subtle curtain pleats
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const px = pos.getX(idx);
      const py = pos.getY(idx) - height * 0.5;
      const pleatZ = Math.sin((c / (cols - 1)) * Math.PI * 3) * 0.032;
      pos.setXYZ(idx, px, py, pleatZ);
    }
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();

  const arr = pos.array as Float32Array;
  const curr = new Float32Array(arr);
  const prev = new Float32Array(arr);

  const mat = kit.trackMaterial(
    new THREE.MeshLambertMaterial({
      color,
      side: THREE.DoubleSide,
    })
  );
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, topY, z);
  mesh.userData.dynamic = true;

  return {
    mesh,
    cloth: {
      cols,
      rows,
      geo,
      curr,
      prev,
      restX: width / (cols - 1),
      restY: height / (rows - 1),
      phase,
    },
  };
}

function stepVerletCloth(c: VerletCurtain, dt: number, elapsed: number): void {
  const { cols, rows, curr, prev, restX, restY, phase } = c;
  const n = cols * rows;
  const stepDt = Math.min(0.035, dt);
  const dt2 = stepDt * stepDt;
  const damp = 0.96;

  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / cols);
    if (r === 0) continue; // pinned to curtain rod
    const col = i % cols;
    const i3 = i * 3;
    const x = curr[i3], y = curr[i3 + 1], z = curr[i3 + 2];
    const vx = (x - prev[i3]) * damp;
    const vy = (y - prev[i3 + 1]) * damp;
    const vz = (z - prev[i3 + 2]) * damp;
    prev[i3] = x; prev[i3 + 1] = y; prev[i3 + 2] = z;

    // Gentle golden-hour window breeze + gravity
    const rowFactor = r / (rows - 1);
    const windZ = (0.34 + 0.24 * Math.sin(elapsed * 1.35 + phase + col * 0.55 + r * 0.22)) * rowFactor;
    const windX = 0.10 * Math.cos(elapsed * 0.9 + phase + r * 0.35) * rowFactor;
    curr[i3] = x + vx + windX * dt2;
    curr[i3 + 1] = y + vy - 3.6 * dt2;
    curr[i3 + 2] = z + vz + windZ * dt2;
  }

  // 2 relaxation iterations for taut, crisp linen behavior
  for (let iter = 0; iter < 2; iter++) {
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const a = r * cols + col;
        // Vertical constraint
        if (r + 1 < rows) {
          const b = (r + 1) * cols + col;
          const a3 = a * 3, b3 = b * 3;
          const dx = curr[b3] - curr[a3];
          const dy = curr[b3 + 1] - curr[a3 + 1];
          const dz = curr[b3 + 2] - curr[a3 + 2];
          const dist = Math.hypot(dx, dy, dz) || 0.0001;
          const diff = (dist - restY) / dist;
          if (r === 0) {
            curr[b3] -= dx * diff;
            curr[b3 + 1] -= dy * diff;
            curr[b3 + 2] -= dz * diff;
          } else {
            const h = diff * 0.5;
            curr[a3] += dx * h; curr[a3 + 1] += dy * h; curr[a3 + 2] += dz * h;
            curr[b3] -= dx * h; curr[b3 + 1] -= dy * h; curr[b3 + 2] -= dz * h;
          }
        }
        // Horizontal constraint
        if (col + 1 < cols && r > 0) {
          const b = r * cols + (col + 1);
          const a3 = a * 3, b3 = b * 3;
          const dx = curr[b3] - curr[a3];
          const dy = curr[b3 + 1] - curr[a3 + 1];
          const dz = curr[b3 + 2] - curr[a3 + 2];
          const dist = Math.hypot(dx, dy, dz) || 0.0001;
          const h = ((dist - restX) / dist) * 0.35;
          curr[a3] += dx * h; curr[a3 + 1] += dy * h; curr[a3 + 2] += dz * h;
          curr[b3] -= dx * h; curr[b3 + 1] -= dy * h; curr[b3 + 2] -= dz * h;
        }
      }
    }
  }

  const pos = c.geo.attributes.position as THREE.BufferAttribute;
  (pos.array as Float32Array).set(curr);
  pos.needsUpdate = true;
  c.geo.computeVertexNormals();
}

export function createVoxelRoom(kit: VoxelKit): VoxelEntity {
  const { room, palette, seed } = ATELIER_PARAMS;
  const rng = createSeededRng(seed ^ 0x51a9c3);
  const group = new THREE.Group();
  group.name = 'VoxelRoom';

  const lights: THREE.Light[] = [];
  const cz = room.backWallZ + room.depth / 2;
  const winX = room.windowCenterX;
  const noCast = { castShadow: false };
  const metal = { metal: true };

  // 1. Procedural Golden-Hour Sky Dome (1 SphereGeometry gradient shader, 1 draw call!)
  const skyDomeMat = kit.trackMaterial(
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTop: { value: new THREE.Color(0x6da8d4) },
        uMid: { value: new THREE.Color(0xc5dce8) },
        uHoriz: { value: new THREE.Color(0xfce3b6) },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTop;
        uniform vec3 uMid;
        uniform vec3 uHoriz;
        varying vec3 vWorldPos;
        void main() {
          float h = clamp((normalize(vWorldPos).y + 0.08) * 1.45, 0.0, 1.0);
          vec3 col = mix(uHoriz, uMid, smoothstep(0.0, 0.42, h));
          col = mix(col, uTop, smoothstep(0.35, 1.0, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  );
  const skyDome = new THREE.Mesh(kit.trackGeometry(new THREE.SphereGeometry(18, 20, 12)), skyDomeMat);
  skyDome.userData.dynamic = true;
  group.add(skyDome);

  // 2. Domain-Warped Animated Golden-Hour Cloud Shader Plane (outside arched window, 1 draw call!)
  const cloudMat = kit.trackMaterial(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vUv;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }
        float fbm(vec2 p) {
          float v = 0.0, a = 0.5;
          for (int i = 0; i < 3; i++) { v += a * noise(p); p *= 2.05; a *= 0.5; }
          return v;
        }
        void main() {
          vec2 uv = vUv * vec2(3.6, 2.2) + vec2(uTime * 0.032, 0.0);
          vec2 warp = vec2(fbm(uv + vec2(1.4, 2.1)), fbm(uv + vec2(4.2, 0.8)));
          float n = fbm(uv + warp * 0.72);
          float edge = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
          float alpha = smoothstep(0.46, 0.78, n) * edge * 0.84;
          vec3 col = mix(vec3(0.99, 0.88, 0.72), vec3(1.0, 0.98, 0.93), smoothstep(0.45, 0.85, n));
          gl_FragColor = vec4(col, alpha);
        }
      `,
    })
  );
  const cloudPlane = new THREE.Mesh(kit.trackGeometry(new THREE.PlaneGeometry(14, 5.2)), cloudMat);
  cloudPlane.position.set(1.2, 3.3, -7.2);
  cloudPlane.userData.dynamic = true;
  group.add(cloudPlane);

  // 3. Floor, Walls, Ceiling, Timber Pillar & Multi-Pane Arched Terracotta Window Frame
  const shell: BoxSpec[] = [
    [room.width + 0.3, 0.1, room.depth, 0.12, -0.05, cz, palette.woodFloor, noCast],
    [0.18, room.height, room.depth, room.leftWallX, room.height / 2, cz, palette.wallCream, noCast],
    [0.06, 0.16, room.depth - 0.1, room.leftWallX + 0.11, 0.08, cz, 0x6e4528],
    [0.18, room.height, room.depth, room.rightWallX, room.height / 2, cz, 0xc6b48c, noCast],
    [0.06, 0.16, room.depth - 0.1, room.rightWallX - 0.11, 0.08, cz, 0x6e4528],
    [3.1, room.height, 0.18, -1.45, room.height / 2, room.backWallZ, palette.wallCreamBack, noCast],
    [1.18, room.height, 0.18, 2.75, room.height / 2, room.backWallZ, 0xcdbb93, noCast],
    [2.15, room.windowSillY, 0.18, winX, room.windowSillY / 2, room.backWallZ, palette.wallCreamWarm, noCast],
    [2.15, 0.48, 0.18, winX, 3.68, room.backWallZ, palette.wallCreamWarm, noCast],
    [2.24, 0.1, 0.28, winX, 1.03, room.backWallZ + 0.11, 0x6c4c30],
    [0.07, 2.38, 0.08, winX, 2.22, room.backWallZ + 0.01, 0x5a3e26],
    [0.04, 2.2, 0.06, winX - 0.48, 2.15, room.backWallZ + 0.01, 0x745436],
    [0.04, 2.2, 0.06, winX + 0.48, 2.15, room.backWallZ + 0.01, 0x745436],
    [2.02, 0.07, 0.08, winX, 2.68, room.backWallZ + 0.01, 0x5a3e26],
    [2.02, 0.04, 0.06, winX, 2.1, room.backWallZ + 0.01, 0x745436],
    [2.02, 0.04, 0.06, winX, 1.56, room.backWallZ + 0.01, 0x745436],
    [room.width + 0.4, 0.14, room.depth, 0.15, room.height, cz, palette.woodCeiling, noCast],
    [0.22, 3.82, 0.22, -0.32, 1.92, -2.08, palette.woodMid],
    [2.75, 0.045, 0.045, winX, 3.55, -2.02, 0x423a32, metal],
    [0.09, 0.09, 0.09, -0.24, 3.55, -2.02, 0x423a32, metal],
    [0.09, 0.09, 0.09, 2.54, 3.55, -2.02, 0x423a32, metal],
  ];
  for (let i = -12; i <= 12; i++) shell.push([0.015, 0.008, room.depth - 0.1, i * 0.26, 0.004, cz, palette.woodFloorPlank, noCast]);
  for (let z = -2; z <= 2.4; z += 0.95) shell.push([room.width + 0.2, 0.18, 0.16, 0.15, room.height - 0.14, z, palette.woodBeam]);
  for (let s = 0; s < 5; s++) shell.push([0.14, 0.14, 0.18, -0.45 - s * 0.08, 3.15 + s * 0.11, -2.08, 0x7c5030]);
  for (let i = 0; i < 10; i++) {
    const am = ((i + 0.5) / 10) * Math.PI;
    const ax = winX + Math.cos(am) * (room.windowHalfW + 0.06);
    const ay = room.windowArchY + Math.sin(am) * 0.72;
    const fillH = Math.max(0.05, 3.46 - (ay + 0.08));
    shell.push([0.24, 0.16, 0.26, ax, ay, room.backWallZ + 0.05, i % 2 === 0 ? palette.terracotta : 0xa06e52]);
    shell.push([0.26, fillH, 0.18, ax, ay + 0.08 + fillH * 0.5, room.backWallZ, palette.wallCreamWarm, noCast]);
  }
  for (let r = 0; r < 12; r++) {
    const c = r % 2 === 0 ? palette.terracotta : palette.terracottaDark;
    const by = 1.08 + r * 0.145;
    shell.push([0.14, 0.13, 0.26, winX - room.windowHalfW - 0.04, by, room.backWallZ + 0.05, c]);
    shell.push([0.14, 0.13, 0.26, winX + room.windowHalfW + 0.04, by, room.backWallZ + 0.05, c]);
  }

  // Outside European Skyline + Cathedral Dome
  const skyEmit = { emissive: 0x3a3228, emissiveIntensity: 0.42, castShadow: false, receiveShadow: false };
  shell.push(
    [0.72, 1.25, 0.72, 2.25, 1.45, -5.8, 0xd8d2c6, skyEmit],
    [0.64, 0.28, 0.64, 2.25, 2.22, -5.8, 0xbfd0d6, skyEmit],
    [0.44, 0.24, 0.44, 2.25, 2.46, -5.8, 0xc6d8dc, skyEmit],
    [0.1, 0.42, 0.1, 2.25, 2.74, -5.8, 0xa8bcc4, skyEmit]
  );
  for (const [x, z, w, h, d, wall, roof] of [
    [0.25, -4.4, 0.85, 1.55, 0.75, 0xe4c8a8, 0xc48668],
    [0.95, -4.9, 0.78, 1.35, 0.72, 0xe8ccac, 0xcc8c6c],
    [1.68, -4.6, 0.92, 1.42, 0.78, 0xeed2b2, 0xd08e6e],
    [2.65, -4.8, 0.85, 1.52, 0.76, 0xe2c6a6, 0xc08264],
  ]) {
    shell.push(
      [w, h, d, x, h * 0.5 + 0.1, z, wall, skyEmit],
      [w + 0.1, 0.16, d + 0.1, x, h + 0.18, z, roof, skyEmit],
      [w * 0.75, 0.14, d * 0.75, x, h + 0.32, z, roof, skyEmit],
      [w * 0.45, 0.12, d * 0.45, x, h + 0.44, z, roof, skyEmit],
      [0.12, 0.18, 0.04, x - 0.18, h - 0.25, z + d * 0.51, 0x947a62, skyEmit],
      [0.12, 0.18, 0.04, x + 0.18, h - 0.25, z + d * 0.51, 0x947a62, skyEmit]
    );
  }
  kit.addBoxes(group, shell);

  // Smooth Curved Ceiling Cables (TubeGeometry instead of stepped voxel cubes!)
  const cableMat = kit.trackMaterial(new THREE.MeshStandardMaterial({ color: 0x26292c, roughness: 0.7, metalness: 0.2 }));
  for (const pts of [
    [new THREE.Vector3(-2.85, 3.25, 1.3), new THREE.Vector3(-2.55, 2.78, 0.6), new THREE.Vector3(-2.15, 3.78, -0.2)],
    [new THREE.Vector3(-2.85, 3.05, 1.5), new THREE.Vector3(-2.45, 2.62, 0.8), new THREE.Vector3(-1.75, 3.78, -0.1)],
    [new THREE.Vector3(1.95, 3.78, -0.8), new THREE.Vector3(2.55, 3.05, 0.1), new THREE.Vector3(3.15, 3.55, 1.1)],
  ]) {
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(kit.trackGeometry(new THREE.TubeGeometry(curve, 14, 0.015, 6, false)), cableMat);
    group.add(tube);
  }

  // 4. Real-Time Verlet Cloth Window Curtains (Left & Right draped linen)
  const leftCurtain = createVerletCurtain(kit, 0.42, 2.52, 0.04, 3.52, -1.96, palette.curtainLight, 0.0);
  const rightCurtain = createVerletCurtain(kit, 0.42, 2.52, 2.24, 3.52, -1.96, palette.curtainDark, 2.1);
  group.add(leftCurtain.mesh, rightCurtain.mesh);
  const curtains = [leftCurtain.cloth, rightCurtain.cloth];

  // 5. Golden-Hour Volumetric Sunbeams + 44 Floating Sunlit Dust Motes
  const beamMat = kit.trackMaterial(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: new THREE.Color(0xffe1a4) },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        varying vec2 vUv;
        void main() {
          float edgeX = sin(vUv.x * 3.14159);
          float fadeY = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
          float alpha = edgeX * edgeX * fadeY * 0.085;
          gl_FragColor = vec4(uColor, alpha);
        }
      `,
    })
  );
  const beamGeo = kit.trackGeometry(new THREE.PlaneGeometry(1.15, 3.4));
  for (const [bx, by, bz, ry] of [
    [0.52, 1.85, -0.78, 0.22],
    [1.12, 1.92, -0.82, 0.16],
    [1.64, 1.78, -0.86, 0.10],
  ]) {
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.set(bx, by, bz);
    beam.rotation.set(0.46, ry, 0.34);
    beam.userData.dynamic = true;
    group.add(beam);
  }

  const moteCount = 44;
  const motePos = new Float32Array(moteCount * 3);
  const moteSeeds = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = -0.8 + rng() * 3.0;
    motePos[i * 3 + 1] = 0.7 + rng() * 2.4;
    motePos[i * 3 + 2] = -1.7 + rng() * 2.4;
    moteSeeds[i * 3] = rng() * Math.PI * 2;
    moteSeeds[i * 3 + 1] = 0.04 + rng() * 0.07;
    moteSeeds[i * 3 + 2] = 0.4 + rng() * 0.8;
  }
  const moteGeo = kit.trackGeometry(new THREE.BufferGeometry());
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = kit.trackMaterial(
    new THREE.PointsMaterial({
      color: 0xffedc0,
      size: 0.032,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const dustMotes = new THREE.Points(moteGeo, moteMat);
  dustMotes.userData.dynamic = true;
  group.add(dustMotes);

  // 6. Left Pinboard + Right Framed Map + Right Wooden Cabinet (with Lathe Ceramic Vessels!)
  const pb = new THREE.Group();
  pb.position.set(-2.83, 1.88, 0.95);
  pb.rotation.y = Math.PI * 0.5;
  kit.addBoxes(pb, [
    [0.78, 0.92, 0.05, 0, 0, 0, 0x6a4428],
    [0.68, 0.82, 0.03, 0, 0, 0.02, 0xc2ae86],
    [0.2, 0.26, 0.012, -0.15, 0.16, 0.04, 0xe8d6a2],
    [0.22, 0.24, 0.012, 0.14, -0.08, 0.04, 0xe2ce9a],
    [0.16, 0.16, 0.012, -0.1, -0.2, 0.045, 0xf0d884],
  ]);
  group.add(pb);

  const mapGrp = new THREE.Group();
  mapGrp.position.set(2.72, 2.02, -2.14);
  kit.addBoxes(mapGrp, [
    [0.86, 0.98, 0.05, 0, 0, 0, 0x6a4428],
    [0.74, 0.86, 0.03, 0, 0, 0.02, 0xded0b2],
    [0.28, 0.24, 0.01, -0.14, 0.14, 0.04, 0xc0bca2],
    [0.28, 0.28, 0.01, 0.14, -0.04, 0.04, 0xccb088],
    [0.24, 0.22, 0.01, -0.1, -0.18, 0.04, 0xc6b898],
    [0.66, 0.02, 0.008, 0, 0.02, 0.045, 0x685842],
    [0.02, 0.74, 0.008, -0.04, 0, 0.045, 0x685842],
  ]);
  group.add(mapGrp);

  const cab = new THREE.Group();
  cab.position.set(2.58, 0, -1.62);
  kit.addBoxes(cab, [
    [1.04, 0.96, 0.66, 0, 0.48, 0, 0x7a502e],
    [1.12, 0.06, 0.74, 0, 0.98, 0, 0x94663e],
    [0.92, 0.18, 0.02, 0, 0.82, 0.335, 0x704828],
    [0.14, 0.03, 0.03, 0, 0.82, 0.355, 0xd0a44c, metal],
    [0.42, 0.54, 0.02, -0.24, 0.42, 0.335, 0x6e4626],
    [0.42, 0.54, 0.02, 0.24, 0.42, 0.335, 0x6e4626],
    [0.03, 0.12, 0.03, -0.06, 0.48, 0.355, 0xd0a44c, metal],
    [0.03, 0.12, 0.03, 0.06, 0.48, 0.355, 0xd0a44c, metal],
    [0.02, 0.18, 0.02, -0.36, 1.24, 0.04, 0x805c3e],
    [0.025, 0.2, 0.025, -0.31, 1.26, 0.06, 0x946c44],
    [0.12, 0.1, 0.12, -0.08, 1.25, 0, 0x347c3e],
    [0.12, 0.1, 0.12, -0.02, 1.34, 0.04, 0x428e4a],
    [0.12, 0.1, 0.12, 0.06, 1.38, 0.02, 0x347c3e],
    [0.12, 0.1, 0.12, 0.14, 1.32, 0.06, 0x428e4a],
    [0.12, 0.1, 0.12, 0.18, 1.22, 0.08, 0x347c3e],
    [0.12, 0.1, 0.12, -0.14, 1.3, -0.04, 0x428e4a],
  ]);
  // Turned cylindrical/lathe vessels on cabinet top!
  const tealCeramic = kit.trackMaterial(new THREE.MeshStandardMaterial({ color: 0x3a7e68, roughness: 0.22, metalness: 0.08 }));
  const terraPot = kit.trackMaterial(new THREE.MeshStandardMaterial({ color: 0x8a5838, roughness: 0.72, metalness: 0.02 }));
  const sageGlass = kit.trackMaterial(new THREE.MeshStandardMaterial({ color: 0x80ae7a, roughness: 0.14, metalness: 0.1, transparent: true, opacity: 0.82 }));
  const pot1 = new THREE.Mesh(kit.trackGeometry(new THREE.CylinderGeometry(0.072, 0.062, 0.18, 12)), tealCeramic);
  pot1.position.set(-0.34, 1.10, 0.05);
  const pot2 = new THREE.Mesh(kit.trackGeometry(new THREE.CylinderGeometry(0.11, 0.085, 0.19, 12)), terraPot);
  pot2.position.set(-0.08, 1.10, -0.02);
  const vasePts = [new THREE.Vector2(0.05, 0), new THREE.Vector2(0.075, 0.09), new THREE.Vector2(0.045, 0.18), new THREE.Vector2(0.052, 0.24)];
  const vase = new THREE.Mesh(kit.trackGeometry(new THREE.LatheGeometry(vasePts, 12)), sageGlass);
  vase.position.set(0.18, 1.01, 0.10);
  const jar = new THREE.Mesh(kit.trackGeometry(new THREE.CylinderGeometry(0.088, 0.088, 0.23, 12)), kit.getPbrMaterial('steel'));
  jar.position.set(0.38, 1.13, 0.02);
  cab.add(pot1, pot2, vase, jar);

  kit.addBakedShadow(cab, 1.32, 0.90, -0.04, 0.011, 0.06, 'contact');
  kit.addBakedShadow(cab, 0.24, 0.24, -0.34, 1.014, 0.05, 'contact');
  kit.addBakedShadow(cab, 0.30, 0.28, -0.08, 1.014, -0.02, 'contact');
  kit.addBakedShadow(cab, 0.22, 0.22, 0.18, 1.014, 0.10, 'contact');
  kit.addBakedShadow(cab, 0.26, 0.26, 0.38, 1.014, 0.02, 'contact');
  group.add(cab);

  kit.addBakedShadow(group, room.width + 0.1, 0.55, 0.12, 0.010, room.backWallZ + 0.22, 'soft');
  kit.addBakedShadow(group, 0.55, room.depth, room.leftWallX + 0.26, 0.010, cz, 'soft');
  kit.addBakedShadow(group, 0.55, room.depth, room.rightWallX - 0.26, 0.010, cz, 'soft');

  // 7. Hanging Brass Lantern + Fake-Bloom Glow Sprite
  const lantern = new THREE.Group();
  lantern.userData.dynamic = true;
  lantern.position.set(-0.95, 2.85, -1.15);
  const lanternBoxes: BoxSpec[] = [
    [0.22, 0.06, 0.22, 0, 0.12, 0, palette.brass, metal],
    [0.34, 0.07, 0.34, 0, 0.06, 0, 0xb88836, metal],
    [0.2, 0.24, 0.2, 0, -0.09, 0, 0xfff2bc, { emissive: 0xffdc78, emissiveIntensity: 1.2, castShadow: false }],
    [0.24, 0.07, 0.24, 0, -0.24, 0, palette.brassDark, metal],
    [0.03, 0.26, 0.03, -0.11, -0.09, -0.11, 0x986e2e, metal],
    [0.03, 0.26, 0.03, 0.11, -0.09, -0.11, 0x986e2e, metal],
    [0.03, 0.26, 0.03, -0.11, -0.09, 0.11, 0x986e2e, metal],
    [0.03, 0.26, 0.03, 0.11, -0.09, 0.11, 0x986e2e, metal],
  ];
  for (let i = 0; i < 9; i++) lanternBoxes.push([0.04, 0.07, 0.04, 0, 0.18 + i * 0.1, 0, 0x42362a, metal]);
  kit.addBoxes(lantern, lanternBoxes);
  kit.bakeStatic(lantern);
  kit.addGlowSprite(lantern, 0xffd67a, 0.92, 0, -0.09, 0, 0.42);
  const lanternLight = new THREE.PointLight(0xffca66, 0.95, 5.4, 1.5);
  lanternLight.position.set(0, -0.1, 0);
  lantern.add(lanternLight);
  lights.push(lanternLight);
  group.add(lantern);

  return {
    id: 'room',
    group,
    hitMeshes: [],
    lights,
    getWorldBounds() {
      group.updateMatrixWorld(true);
      return new THREE.Box3().setFromObject(group);
    },
    getCameraAnchor(): CameraAnchor {
      const ov = ATELIER_PARAMS.camera.overview;
      return { pos: new THREE.Vector3(...ov.pos), look: new THREE.Vector3(...ov.look), fov: ov.fov };
    },
    update(dt: number, elapsed: number, ctx: EntityUpdateContext) {
      if (!ctx.motionEnabled) return;
      cloudMat.uniforms.uTime.value = elapsed;
      lantern.rotation.z = Math.sin(elapsed * 0.9) * 0.016;
      for (const c of curtains) stepVerletCloth(c, dt, elapsed);

      const posAttr = moteGeo.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < moteCount; i++) {
        const ph = moteSeeds[i * 3];
        const spd = moteSeeds[i * 3 + 1];
        arr[i * 3] += Math.sin(elapsed * 0.6 + ph) * 0.0012;
        arr[i * 3 + 1] += spd * dt;
        if (arr[i * 3 + 1] > 3.15) arr[i * 3 + 1] = 0.72;
      }
      posAttr.needsUpdate = true;
    },
    dispose() {},
  };
}

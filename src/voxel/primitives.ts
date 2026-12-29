import * as THREE from 'three';
import type { CameraAnchor, StudioZoneId } from './types';

export interface BoxOptions {
  metal?: boolean;
  shininess?: number;
  emissive?: number;
  emissiveIntensity?: number;
  opacity?: number;
  castShadow?: boolean;
  receiveShadow?: boolean;
  name?: string;
  rx?: number;
  ry?: number;
  rz?: number;
  uniqueMat?: boolean;
}

export type BoxSpec = [
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  color: number,
  opts?: BoxOptions
];

export type PbrKind =
  | 'steel'
  | 'steelDark'
  | 'steelHi'
  | 'chainmail'
  | 'leather'
  | 'brass'
  | 'woodWalnut'
  | 'ceramic';

function makeSeeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * High-performance Procedural Geometry, PBR Texture, Glow Sprite & InstancedMesh Batcher.
 * - Zero external textures or .glb models: generates weathered steel, chainmail, leather,
 *   walnut wood-grain PBR maps, soft contact-AO decals, and additive glow sprites in-memory.
 * - `bakeStatic(root)` merges static voxel meshes + baked shadow decals into minimal InstancedMeshes.
 */
export class VoxelKit {
  public readonly unitBox = new THREE.BoxGeometry(1, 1, 1);
  public maxAnisotropy = 4;
  private readonly materials = new Map<string, THREE.Material>();
  private readonly instMaterials = new Map<string, THREE.Material>();
  private readonly pbrMaterials = new Map<PbrKind, THREE.MeshStandardMaterial>();
  private readonly extraGeometries: THREE.BufferGeometry[] = [];
  private readonly extraMaterials: THREE.Material[] = [];
  private readonly textures: THREE.Texture[] = [];
  private readonly instancedMeshes: THREE.InstancedMesh[] = [];
  private shadowPlaneGeo: THREE.PlaneGeometry | null = null;
  private shadowTex: THREE.CanvasTexture | null = null;
  private glowTex: THREE.CanvasTexture | null = null;
  private envRT: THREE.WebGLRenderTarget | null = null;

  /**
   * Builds a lightweight procedural Golden-Hour Studio PMREM environment map
   * so PBR weathered steel armor & brass gears reflect warm window light + walnut floor bounce
   * without downloading any external HDRI!
   */
  public initGoldenHourEnvironment(scene: THREE.Scene, renderer: THREE.WebGLRenderer): void {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x524436);

    // Warm golden sunlit window bright panel (-Z / +X side)
    const winGeo = new THREE.PlaneGeometry(10, 8);
    const winMat = new THREE.MeshBasicMaterial({ color: 0xfff0cc, side: THREE.DoubleSide });
    const winPanel = new THREE.Mesh(winGeo, winMat);
    winPanel.position.set(4, 3.5, -6);
    winPanel.lookAt(0, 0, 0);
    envScene.add(winPanel);

    // Cool sky fill panel
    const skyMat = new THREE.MeshBasicMaterial({ color: 0x9ec4dc, side: THREE.DoubleSide });
    const skyPanel = new THREE.Mesh(winGeo, skyMat);
    skyPanel.position.set(-5, 6, -4);
    skyPanel.lookAt(0, 0, 0);
    envScene.add(skyPanel);

    // Warm desk lamp & walnut floor bounce
    const bounceMat = new THREE.MeshBasicMaterial({ color: 0xb88648, side: THREE.DoubleSide });
    const bouncePanel = new THREE.Mesh(winGeo, bounceMat);
    bouncePanel.position.set(-4, -3, 5);
    bouncePanel.lookAt(0, 0, 0);
    envScene.add(bouncePanel);

    // Soft neutral-sage studio bounce on right (avoid casting green spots onto steel armor)
    const crtMat = new THREE.MeshBasicMaterial({ color: 0x6c7568, side: THREE.DoubleSide });
    const crtPanel = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), crtMat);
    crtPanel.position.set(6, -1, 4);
    crtPanel.lookAt(0, 0, 0);
    envScene.add(crtPanel);

    this.envRT = pmrem.fromScene(envScene, 0.04);
    scene.environment = this.envRT.texture;
    winGeo.dispose();
    winMat.dispose();
    skyMat.dispose();
    bounceMat.dispose();
    crtMat.dispose();
    crtPanel.geometry.dispose();
    pmrem.dispose();
  }

  /**
   * Procedural PBR materials with in-memory brushed-steel, chainmail, leather, walnut & ceramic maps.
   */
  public getPbrMaterial(kind: PbrKind): THREE.MeshStandardMaterial {
    const cached = this.pbrMaterials.get(kind);
    if (cached) return cached;

    const makeTex = (draw: (ctx: CanvasRenderingContext2D, s: number) => void, size = 128, srgb = true, repeat = 1) => {
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const ctx = c.getContext('2d')!;
      draw(ctx, size);
      const t = new THREE.CanvasTexture(c);
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      if (repeat !== 1) t.repeat.set(repeat, repeat);
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = Math.min(4, this.maxAnisotropy);
      this.textures.push(t);
      return t;
    };

    const rng = makeSeeded(kind.length * 9187 + 1337);
    let mat: THREE.MeshStandardMaterial;

    if (kind === 'steel' || kind === 'steelDark' || kind === 'steelHi') {
      const base = kind === 'steelHi' ? '#b8bbb5' : kind === 'steelDark' ? '#5c605f' : '#8d918d';
      const patina = kind === 'steelDark' ? 'rgba(66,46,30,0.16)' : 'rgba(96,70,46,0.13)';
      const map = makeTex((ctx, s) => {
        ctx.fillStyle = base;
        ctx.fillRect(0, 0, s, s);
        // Fine painterly hammered/stippled steel grain (no bold full-width stripes that band on spheres!)
        for (let i = 0; i < 240; i++) {
          ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,252,0.032)' : 'rgba(18,20,18,0.038)';
          ctx.beginPath();
          ctx.arc(rng() * s, rng() * s, 2 + rng() * 6, 0, Math.PI * 2);
          ctx.fill();
        }
        // Subtle warm oxidation patina flecks matching the character sheet
        for (let i = 0; i < 36; i++) {
          ctx.fillStyle = patina;
          ctx.beginPath();
          ctx.arc(rng() * s, rng() * s, 2.5 + rng() * 7.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = 'rgba(240,244,238,0.11)';
        ctx.lineWidth = 0.7;
        for (let i = 0; i < 24; i++) {
          const x = rng() * s, y = rng() * s;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + (rng() - 0.5) * 18, y + (rng() - 0.5) * 12);
          ctx.stroke();
        }
      }, 128, true);

      const rough = makeTex((ctx, s) => {
        ctx.fillStyle = kind === 'steelHi' ? '#686868' : kind === 'steelDark' ? '#9e9e9e' : '#848484';
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 140; i++) {
          const v = 96 + Math.floor(rng() * 58);
          ctx.fillStyle = `rgb(${v},${v},${v})`;
          ctx.beginPath();
          ctx.arc(rng() * s, rng() * s, 3 + rng() * 9, 0, Math.PI * 2);
          ctx.fill();
        }
      }, 128, false);

      mat = new THREE.MeshStandardMaterial({
        map,
        roughnessMap: rough,
        bumpMap: rough,
        bumpScale: 0.004,
        metalness: kind === 'steelHi' ? 0.78 : kind === 'steelDark' ? 0.66 : 0.72,
        roughness: kind === 'steelHi' ? 0.40 : kind === 'steelDark' ? 0.60 : 0.50,
        envMapIntensity: 0.88,
      });
    } else if (kind === 'chainmail') {
      const map = makeTex((ctx, s) => {
        ctx.fillStyle = '#242728';
        ctx.fillRect(0, 0, s, s);
        const step = 10;
        ctx.lineWidth = 2.1;
        for (let row = 0; row <= s / step + 1; row++) {
          for (let col = 0; col <= s / step + 1; col++) {
            const cx = col * step + (row % 2 ? step * 0.5 : 0);
            const cy = row * step;
            ctx.strokeStyle = row % 2 ? '#767b7a' : '#5e6362';
            ctx.beginPath();
            ctx.arc(cx, cy, 4.1, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }, 128, true, 3);
      mat = new THREE.MeshStandardMaterial({
        map,
        bumpMap: map,
        bumpScale: 0.018,
        metalness: 0.68,
        roughness: 0.56,
        envMapIntensity: 0.85,
      });
    } else if (kind === 'leather') {
      const map = makeTex((ctx, s) => {
        ctx.fillStyle = '#5a3622';
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 240; i++) {
          ctx.fillStyle = rng() > 0.5 ? 'rgba(130,82,48,0.14)' : 'rgba(26,14,8,0.18)';
          ctx.fillRect(rng() * s, rng() * s, 3 + rng() * 6, 2 + rng() * 4);
        }
      }, 128, true);
      mat = new THREE.MeshStandardMaterial({
        map,
        bumpMap: map,
        bumpScale: 0.008,
        metalness: 0.06,
        roughness: 0.78,
      });
    } else if (kind === 'brass') {
      mat = new THREE.MeshStandardMaterial({
        color: 0xd4a644,
        metalness: 0.86,
        roughness: 0.30,
        envMapIntensity: 1.15,
      });
    } else if (kind === 'woodWalnut') {
      const map = makeTex((ctx, s) => {
        ctx.fillStyle = '#84522e';
        ctx.fillRect(0, 0, s, s);
        for (let y = 0; y < s; y += 2) {
          const wave = Math.sin(y * 0.14) * 14;
          ctx.fillStyle = y % 6 === 0 ? 'rgba(42,22,10,0.22)' : 'rgba(166,110,64,0.12)';
          ctx.fillRect(0, y, s, 1.5);
          ctx.fillStyle = 'rgba(52,28,14,0.10)';
          ctx.fillRect((y * 7 + wave) % s, y, 28, 2);
        }
      }, 128, true, 2);
      mat = new THREE.MeshStandardMaterial({
        map,
        bumpMap: map,
        bumpScale: 0.006,
        metalness: 0.04,
        roughness: 0.62,
        envMapIntensity: 0.55,
      });
    } else {
      mat = new THREE.MeshStandardMaterial({
        color: 0xeeeae0,
        metalness: 0.05,
        roughness: 0.20,
        envMapIntensity: 0.85,
      });
    }

    this.pbrMaterials.set(kind, mat);
    return mat;
  }

  /**
   * Fake Bloom: ultra-lightweight additive radial glow sprite (zero full-screen post-processing pass!).
   */
  public addGlowSprite(
    parent: THREE.Object3D,
    colorHex: number,
    scale: number,
    x: number,
    y: number,
    z: number,
    opacity = 0.45
  ): THREE.Sprite {
    if (!this.glowTex) {
      const s = 64;
      const c = document.createElement('canvas');
      c.width = s;
      c.height = s;
      const ctx = c.getContext('2d')!;
      const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.28, 'rgba(255,255,255,0.55)');
      g.addColorStop(0.65, 'rgba(255,255,255,0.12)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s, s);
      const tex = new THREE.CanvasTexture(c);
      tex.generateMipmaps = false;
      tex.minFilter = THREE.LinearFilter;
      this.textures.push(tex);
      this.glowTex = tex;
    }
    const mat = this.trackMaterial(
      new THREE.SpriteMaterial({
        map: this.glowTex,
        color: colorHex,
        transparent: true,
        opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const sp = new THREE.Sprite(mat);
    sp.position.set(x, y, z);
    sp.scale.set(scale, scale, 1);
    sp.userData.dynamic = true;
    parent.add(sp);
    return sp;
  }

  public getMaterial(color: number, opts: BoxOptions = {}): THREE.Material {
    const metal = Boolean(opts.metal);
    const rawShine = opts.shininess ?? (metal ? 78 : 12);
    const shininess = rawShine <= 20 ? 12 : rawShine < 62 ? 45 : rawShine < 105 ? 80 : 120;
    const emissive = opts.emissive ?? 0x000000;
    const emissiveIntensity = opts.emissiveIntensity ?? (emissive ? 0.85 : 0);
    const opacity = opts.opacity ?? 1;

    const build = () =>
      metal || shininess > 20
        ? new THREE.MeshPhongMaterial({
            color,
            shininess,
            specular: metal ? 0xcfd4d0 : 0x555555,
            emissive,
            emissiveIntensity,
            flatShading: true,
            transparent: opacity < 1,
            opacity,
          })
        : new THREE.MeshLambertMaterial({
            color,
            emissive,
            emissiveIntensity,
            transparent: opacity < 1,
            opacity,
          });

    if (opts.uniqueMat) {
      const m = build();
      this.extraMaterials.push(m);
      return m;
    }

    const key = `${color}_${metal ? 1 : 0}_${shininess}_${emissive}_${emissiveIntensity.toFixed(2)}_${opacity.toFixed(2)}`;
    let mat = this.materials.get(key);
    if (!mat) {
      mat = build();
      this.materials.set(key, mat);
    }
    return mat;
  }

  public addBox(
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    color: number,
    opts: BoxOptions = {}
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(this.unitBox, this.getMaterial(color, opts));
    mesh.scale.set(w, h, d);
    mesh.position.set(x, y, z);
    if (opts.rx) mesh.rotation.x = opts.rx;
    if (opts.ry) mesh.rotation.y = opts.ry;
    if (opts.rz) mesh.rotation.z = opts.rz;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    if (opts.name) mesh.name = opts.name;
    parent.add(mesh);
    return mesh;
  }

  public addBakedShadow(
    parent: THREE.Object3D,
    w: number,
    d: number,
    x: number,
    y: number,
    z: number,
    strength: 'soft' | 'contact' = 'contact',
    ry = 0
  ): void {
    const marker = new THREE.Object3D();
    marker.position.set(x, y, z);
    marker.rotation.set(-Math.PI * 0.5, 0, 0);
    if (ry) {
      marker.rotation.set(0, ry, 0);
      marker.rotateX(-Math.PI * 0.5);
    }
    marker.scale.set(w, d, 1);
    marker.userData.bakedShadow = strength;
    parent.add(marker);
  }

  private getBakedShadowResources(): { geo: THREE.PlaneGeometry; tex: THREE.CanvasTexture } {
    if (!this.shadowPlaneGeo) {
      this.shadowPlaneGeo = this.trackGeometry(new THREE.PlaneGeometry(1, 1));
    }
    if (!this.shadowTex) {
      const size = 128;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d')!;
      const img = ctx.createImageData(size, size);
      const data = img.data;
      for (let py = 0; py < size; py++) {
        const ny = (py / (size - 1)) * 2 - 1;
        for (let px = 0; px < size; px++) {
          const nx = (px / (size - 1)) * 2 - 1;
          const dist = Math.pow(Math.pow(Math.abs(nx), 3.2) + Math.pow(Math.abs(ny), 3.2), 1 / 3.2);
          const falloff = Math.max(0, 1 - dist);
          const alpha = falloff * falloff * (3 - 2 * falloff);
          const idx = (py * size + px) * 4;
          data[idx] = 24;
          data[idx + 1] = 16;
          data[idx + 2] = 10;
          data[idx + 3] = Math.round(alpha * 255);
        }
      }
      ctx.putImageData(img, 0, 0);
      const tex = new THREE.CanvasTexture(canvas);
      tex.generateMipmaps = false;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      this.textures.push(tex);
      this.shadowTex = tex;
    }
    return { geo: this.shadowPlaneGeo, tex: this.shadowTex };
  }

  public addBoxes(parent: THREE.Object3D, specs: BoxSpec[]): void {
    for (const [w, h, d, x, y, z, col, opts] of specs) {
      this.addBox(parent, w, h, d, x, y, z, col, opts);
    }
  }

  public bakeStatic(root: THREE.Object3D): void {
    root.updateMatrixWorld(true);
    const invRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();
    const buckets = new Map<
      string,
      {
        baseMat: THREE.Material;
        matrices: THREE.Matrix4[];
        colors: THREE.Color[];
        meshes: THREE.Mesh[];
      }
    >();

    const getInstBaseMat = (m: THREE.Material): { key: string; mat: THREE.Material } | null => {
      if (m instanceof THREE.MeshPhongMaterial) {
        const k = `P_${m.shininess}_${m.specular.getHex()}_${m.emissive.getHex()}_${m.emissiveIntensity.toFixed(2)}_${m.transparent ? 1 : 0}_${m.opacity.toFixed(2)}`;
        let bm = this.instMaterials.get(k);
        if (!bm) {
          bm = new THREE.MeshPhongMaterial({
            color: 0xffffff,
            shininess: m.shininess,
            specular: m.specular.clone(),
            emissive: m.emissive.clone(),
            emissiveIntensity: m.emissiveIntensity,
            flatShading: m.flatShading,
            transparent: m.transparent,
            opacity: m.opacity,
          });
          this.instMaterials.set(k, bm);
        }
        return { key: k, mat: bm };
      }
      if (m instanceof THREE.MeshLambertMaterial) {
        const k = `L_${m.emissive.getHex()}_${m.emissiveIntensity.toFixed(2)}_${m.transparent ? 1 : 0}_${m.opacity.toFixed(2)}`;
        let bm = this.instMaterials.get(k);
        if (!bm) {
          bm = new THREE.MeshLambertMaterial({
            color: 0xffffff,
            emissive: m.emissive.clone(),
            emissiveIntensity: m.emissiveIntensity,
            transparent: m.transparent,
            opacity: m.opacity,
          });
          this.instMaterials.set(k, bm);
        }
        return { key: k, mat: bm };
      }
      return null;
    };

    const shadowBuckets: Record<'soft' | 'contact', { matrices: THREE.Matrix4[]; nodes: THREE.Object3D[] }> = {
      soft: { matrices: [], nodes: [] },
      contact: { matrices: [], nodes: [] },
    };

    const collect = (obj: THREE.Object3D) => {
      if (obj.userData?.dynamic || !obj.visible) return;
      const sh = obj.userData?.bakedShadow as 'soft' | 'contact' | undefined;
      if (sh && shadowBuckets[sh]) {
        shadowBuckets[sh].matrices.push(new THREE.Matrix4().multiplyMatrices(invRoot, obj.matrixWorld));
        shadowBuckets[sh].nodes.push(obj);
        return;
      }
      if (obj instanceof THREE.Mesh && obj.geometry === this.unitBox && !Array.isArray(obj.material)) {
        if (obj.userData?.hitType) return;
        const info = getInstBaseMat(obj.material);
        if (!info) return;
        const key = info.key;
        let bucket = buckets.get(key);
        if (!bucket) {
          bucket = { baseMat: info.mat, matrices: [], colors: [], meshes: [] };
          buckets.set(key, bucket);
        }
        bucket.matrices.push(new THREE.Matrix4().multiplyMatrices(invRoot, obj.matrixWorld));
        bucket.colors.push((obj.material as THREE.MeshLambertMaterial).color.clone());
        bucket.meshes.push(obj);
        return;
      }
      for (const child of [...obj.children]) collect(child);
    };

    for (const child of [...root.children]) collect(child);

    for (const b of buckets.values()) {
      if (b.meshes.length < 2) continue;
      const inst = new THREE.InstancedMesh(this.unitBox, b.baseMat, b.meshes.length);
      inst.castShadow = false;
      inst.receiveShadow = false;
      for (let i = 0; i < b.matrices.length; i++) {
        inst.setMatrixAt(i, b.matrices[i]);
        inst.setColorAt(i, b.colors[i]);
      }
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      inst.computeBoundingSphere();
      this.instancedMeshes.push(inst);
      root.add(inst);
      for (const m of b.meshes) m.parent?.remove(m);
    }

    for (const [tier, opacity] of [['soft', 0.24], ['contact', 0.42]] as const) {
      const sb = shadowBuckets[tier];
      if (!sb.matrices.length) continue;
      const { geo, tex } = this.getBakedShadowResources();
      const mat = this.trackMaterial(
        new THREE.MeshBasicMaterial({
          map: tex,
          transparent: true,
          opacity,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2,
        })
      );
      const inst = new THREE.InstancedMesh(geo, mat, sb.matrices.length);
      inst.renderOrder = 2;
      for (let i = 0; i < sb.matrices.length; i++) inst.setMatrixAt(i, sb.matrices[i]);
      inst.instanceMatrix.needsUpdate = true;
      inst.computeBoundingSphere();
      this.instancedMeshes.push(inst);
      root.add(inst);
      for (const n of sb.nodes) n.parent?.remove(n);
    }
  }

  public trackInstanced<T extends THREE.InstancedMesh>(inst: T): T {
    this.instancedMeshes.push(inst);
    return inst;
  }

  public trackGeometry<T extends THREE.BufferGeometry>(geo: T): T {
    this.extraGeometries.push(geo);
    return geo;
  }

  public trackMaterial<T extends THREE.Material>(mat: T): T {
    this.extraMaterials.push(mat);
    return mat;
  }

  public createCanvasTexture(width: number, height: number, scale = 2, dynamic = false) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const ctx = canvas.getContext('2d')!;
    ctx.scale(scale, scale);
    ctx.imageSmoothingEnabled = true;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.generateMipmaps = !dynamic;
    texture.minFilter = dynamic ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.anisotropy = dynamic ? 1 : this.maxAnisotropy;
    this.textures.push(texture);
    return { canvas, ctx, texture };
  }

  public createAutoHitbox(
    entityGroup: THREE.Group,
    zoneId: StudioZoneId,
    padding: [number, number, number] = [0.08, 0.08, 0.08]
  ): THREE.Mesh {
    entityGroup.updateMatrixWorld(true);
    const localBox = new THREE.Box3()
      .setFromObject(entityGroup)
      .applyMatrix4(new THREE.Matrix4().copy(entityGroup.matrixWorld).invert());
    const size = localBox.getSize(new THREE.Vector3());
    const center = localBox.getCenter(new THREE.Vector3());
    const hitMesh = new THREE.Mesh(
      this.unitBox,
      this.trackMaterial(new THREE.MeshBasicMaterial({ visible: false }))
    );
    hitMesh.scale.set(
      Math.max(0.25, size.x + padding[0] * 2),
      Math.max(0.25, size.y + padding[1] * 2),
      Math.max(0.25, size.z + padding[2] * 2)
    );
    hitMesh.position.copy(center);
    hitMesh.userData = { hitType: 'zone', zoneId };
    entityGroup.add(hitMesh);
    return hitMesh;
  }

  public computeCameraAnchorFromBounds(
    bounds: THREE.Box3,
    offsetLocal: [number, number, number],
    lookOffset: [number, number, number] = [0, 0, 0],
    fov = 40
  ): CameraAnchor {
    const center = bounds.getCenter(new THREE.Vector3());
    return {
      pos: center.clone().add(new THREE.Vector3(...offsetLocal)),
      look: center.clone().add(new THREE.Vector3(...lookOffset)),
      fov,
    };
  }

  public dispose(): void {
    this.instancedMeshes.forEach((inst) => inst.dispose());
    this.instancedMeshes.length = 0;
    this.unitBox.dispose();
    this.materials.forEach((m) => m.dispose());
    this.materials.clear();
    this.instMaterials.forEach((m) => m.dispose());
    this.instMaterials.clear();
    this.pbrMaterials.forEach((m) => m.dispose());
    this.pbrMaterials.clear();
    this.extraGeometries.forEach((g) => g.dispose());
    this.extraMaterials.forEach((m) => m.dispose());
    this.textures.forEach((t) => t.dispose());
    this.envRT?.dispose();
    this.envRT = null;
    this.extraGeometries.length = 0;
    this.extraMaterials.length = 0;
    this.textures.length = 0;
  }
}

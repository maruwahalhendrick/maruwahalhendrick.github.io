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

/**
 * Shared voxel primitive & resource manager per engine instance.
 * Supports crisp flat-shaded MeshPhongMaterial specular highlights for weathered steel,
 * brass, ceramic, and glass alongside matte MeshLambertMaterial for wood & plaster.
 * Tracks every geometry, material, and CanvasTexture for clean React unmount disposal.
 */
export class VoxelKit {
  public readonly unitBox: THREE.BoxGeometry;
  private readonly materials = new Map<string, THREE.Material>();
  private readonly extraGeometries: THREE.BufferGeometry[] = [];
  private readonly extraMaterials: THREE.Material[] = [];
  private readonly textures: THREE.Texture[] = [];

  constructor() {
    this.unitBox = new THREE.BoxGeometry(1, 1, 1);
  }

  public getMaterial(color: number, opts: BoxOptions = {}): THREE.Material {
    const metal = Boolean(opts.metal);
    const shininess = opts.shininess ?? (metal ? 78 : 12);
    const emissive = opts.emissive ?? 0x000000;
    const emissiveIntensity = opts.emissiveIntensity ?? (emissive ? 0.85 : 0);
    const opacity = opts.opacity ?? 1;

    const createMat = () => {
      if (metal || shininess > 20) {
        return new THREE.MeshPhongMaterial({
          color,
          shininess,
          specular: metal ? 0xcfd4d0 : 0x555555,
          emissive,
          emissiveIntensity,
          flatShading: true,
          transparent: opacity < 1,
          opacity,
        });
      }
      return new THREE.MeshLambertMaterial({
        color,
        emissive,
        emissiveIntensity,
        transparent: opacity < 1,
        opacity,
      });
    };

    if (opts.uniqueMat) {
      const m = createMat();
      this.extraMaterials.push(m);
      return m;
    }

    const key = `${color}_${metal ? 1 : 0}_${shininess}_${emissive}_${emissiveIntensity.toFixed(2)}_${opacity.toFixed(2)}`;
    const existing = this.materials.get(key);
    if (existing) return existing;
    const mat = createMat();
    this.materials.set(key, mat);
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
    const mat = this.getMaterial(color, opts);
    const mesh = new THREE.Mesh(this.unitBox, mat);
    mesh.scale.set(w, h, d);
    mesh.position.set(x, y, z);
    if (opts.rx) mesh.rotation.x = opts.rx;
    if (opts.ry) mesh.rotation.y = opts.ry;
    if (opts.rz) mesh.rotation.z = opts.rz;
    mesh.castShadow = opts.castShadow ?? true;
    mesh.receiveShadow = opts.receiveShadow ?? true;
    if (opts.name) mesh.name = opts.name;
    parent.add(mesh);
    return mesh;
  }

  public trackGeometry<T extends THREE.BufferGeometry>(geo: T): T {
    this.extraGeometries.push(geo);
    return geo;
  }

  public trackMaterial<T extends THREE.Material>(mat: T): T {
    this.extraMaterials.push(mat);
    return mat;
  }

  public createCanvasTexture(
    width: number,
    height: number
  ): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; texture: THREE.CanvasTexture } {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d')!;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestFilter;
    this.textures.push(texture);
    return { canvas, ctx, texture };
  }

  /**
   * Builds a raycast hitbox automatically derived from an independent entity's
   * real rendered geometry bounding box (in local space of the entity group).
   */
  public createAutoHitbox(
    entityGroup: THREE.Group,
    zoneId: StudioZoneId,
    padding: [number, number, number] = [0.08, 0.08, 0.08]
  ): THREE.Mesh {
    entityGroup.updateMatrixWorld(true);
    const worldBox = new THREE.Box3().setFromObject(entityGroup);
    const invMatrix = new THREE.Matrix4().copy(entityGroup.matrixWorld).invert();
    const localBox = worldBox.clone().applyMatrix4(invMatrix);

    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    localBox.getSize(size);
    localBox.getCenter(center);

    const hitMat = this.trackMaterial(
      new THREE.MeshBasicMaterial({
        visible: false,
      })
    );
    const hitMesh = new THREE.Mesh(this.unitBox, hitMat);
    hitMesh.scale.set(
      Math.max(0.25, size.x + padding[0] * 2),
      Math.max(0.25, size.y + padding[1] * 2),
      Math.max(0.25, size.z + padding[2] * 2)
    );
    hitMesh.position.copy(center);
    hitMesh.userData = {
      hitType: 'zone',
      zoneId,
    };
    entityGroup.add(hitMesh);
    return hitMesh;
  }

  public computeCameraAnchorFromBounds(
    bounds: THREE.Box3,
    offsetLocal: [number, number, number],
    lookOffset: [number, number, number] = [0, 0, 0],
    fov = 40
  ): CameraAnchor {
    const center = new THREE.Vector3();
    bounds.getCenter(center);
    const look = center.clone().add(new THREE.Vector3(...lookOffset));
    const pos = center.clone().add(new THREE.Vector3(...offsetLocal));
    return { pos, look, fov };
  }

  public dispose(): void {
    this.unitBox.dispose();
    this.materials.forEach((m) => m.dispose());
    this.materials.clear();
    this.extraGeometries.forEach((g) => g.dispose());
    this.extraGeometries.length = 0;
    this.extraMaterials.forEach((m) => m.dispose());
    this.extraMaterials.length = 0;
    this.textures.forEach((t) => t.dispose());
    this.textures.length = 0;
  }
}

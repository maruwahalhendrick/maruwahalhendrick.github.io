import * as THREE from 'three';
import { ATELIER_PARAMS } from './params';
import { VoxelKit } from './primitives';
import { createVoxelRoom } from './entities/VoxelRoom';
import { createWorkbench } from './entities/Workbench';
import { createSeatedWarriorRig } from './entities/SeatedWarriorRig';
import { createArchiveShelf, type ArchiveShelfEntity } from './entities/ArchiveShelf';
import { createFieldLogbookLamp, type FieldLogbookEntity } from './entities/FieldLogbookLamp';
import { createThinkPadMug } from './entities/ThinkPadMug';
import { createRoboticHarnessOsc } from './entities/RoboticHarnessOsc';
import type {
  AtelierManifest,
  BookRecord,
  CameraAnchor,
  CameraFocusId,
  EntityUpdateContext,
  FpsCap,
  RenderMode,
  StudioZoneId,
  VoxelEntity,
} from './types';
import type { Lang } from '../types/content';

export interface HoverTelemetry {
  type: 'zone' | 'book';
  zoneId: StudioZoneId;
  book?: BookRecord;
  screenX: number;
  screenY: number;
}

export interface VoxelEngineCallbacks {
  onHoverChange?: (hover: HoverTelemetry | null) => void;
  onSelectZone?: (zone: StudioZoneId) => void;
  onSelectBook?: (book: BookRecord) => void;
  onReady?: () => void;
  onError?: (message: string) => void;
}

export interface VoxelEngineState {
  activeZone: CameraFocusId;
  activeBookId: string | null;
  logIndex: number;
  thinkpadPageIndex: number;
  oscModeIndex: number;
  lampOn: boolean;
  motionEnabled: boolean;
  freeOrbit: boolean;
  renderMode: RenderMode;
  fpsCap: FpsCap;
  lang: Lang;
}

export class VoxelAtelierEngine {
  private readonly container: HTMLElement;
  private readonly manifest: AtelierManifest;
  private readonly callbacks: VoxelEngineCallbacks;
  private readonly kit: VoxelKit;

  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly renderer: THREE.WebGLRenderer;

  private readonly entities: VoxelEntity[] = [];
  private readonly zoneEntities = new Map<StudioZoneId, VoxelEntity>();
  private readonly archiveShelf: ArchiveShelfEntity;
  private readonly fieldLogbook: FieldLogbookEntity;
  private readonly allHitMeshes: THREE.Object3D[] = [];

  private readonly raycaster = new THREE.Raycaster();
  private readonly pointerNdc = new THREE.Vector2(0, 0);

  private state: VoxelEngineState;
  private disposed = false;
  private rafId: number | null = null;
  private lastRafTime = 0;
  private frameAccum = 0;
  private elapsed = 0;
  private textureAccum = 0;

  // Camera transition state (Quadratic Bezier curve)
  private camStartPos = new THREE.Vector3();
  private camCtrlPos = new THREE.Vector3();
  private camEndPos = new THREE.Vector3();
  private camStartLook = new THREE.Vector3();
  private camEndLook = new THREE.Vector3();
  private camStartFov = 43;
  private camEndFov = 43;
  private camT = 1;
  private camCurrentPos = new THREE.Vector3();
  private camCurrentLook = new THREE.Vector3();

  // Smooth Free Orbit spherical state (derived from current camera on entry!)
  private orbitTarget = new THREE.Vector3();
  private orbitYaw = 0;
  private orbitPitch = 0.35;
  private orbitDist = 4.2;
  private isDraggingOrbit = false;
  private dragMoved = false;
  private pointerDownOnCanvas = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Pointer parallax & hover cache
  private parallaxX = 0;
  private parallaxY = 0;
  private lastHoverKey = '';

  constructor(
    container: HTMLElement,
    manifest: AtelierManifest,
    initialState: Partial<VoxelEngineState>,
    callbacks: VoxelEngineCallbacks = {}
  ) {
    this.container = container;
    this.manifest = manifest;
    this.callbacks = callbacks;
    this.kit = new VoxelKit();

    this.state = {
      activeZone: 'overview',
      activeBookId: null,
      logIndex: 0,
      thinkpadPageIndex: 0,
      oscModeIndex: 0,
      lampOn: ATELIER_PARAMS.defaults.lampOn,
      motionEnabled: ATELIER_PARAMS.defaults.motionEnabled,
      freeOrbit: false,
      renderMode: ATELIER_PARAMS.defaults.renderMode,
      fpsCap: ATELIER_PARAMS.defaults.fpsCap,
      lang: 'en',
      ...initialState,
    };

    // 1. Scene & Sunlit Atelier Atmosphere
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(ATELIER_PARAMS.palette.sky);
    this.scene.fog = new THREE.Fog(ATELIER_PARAMS.palette.fog, 8.5, 19.5);

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(ATELIER_PARAMS.camera.overview.fov, w / h, 0.1, 40);

    // 2. Renderer (lightweight, crisp shadows, hardware-friendly on ThinkPad E430)
    this.renderer = new THREE.WebGLRenderer({
      antialias: this.state.renderMode === 'sharp',
      powerPreference: 'default',
      alpha: false,
    });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.BasicShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.domElement.className = 'mh-voxel-canvas';
    this.renderer.domElement.setAttribute('aria-label', 'Interactive 3D Open R&D Atelier');
    container.appendChild(this.renderer.domElement);

    // 3. Reference-Grade Sunlit Warm Atelier Lighting
    const hemiLight = new THREE.HemisphereLight(0xfff3dc, 0x6e4e34, 0.74);
    this.scene.add(hemiLight);

    // Warm sunlight streaming from arched window (back-right -> front-left)
    const sunLight = new THREE.DirectionalLight(0xffe7ba, 1.08);
    sunLight.position.set(3.2, 4.2, -3.5);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 0.5;
    sunLight.shadow.camera.far = 14;
    sunLight.shadow.camera.left = -4.5;
    sunLight.shadow.camera.right = 4.5;
    sunLight.shadow.camera.top = 4.5;
    sunLight.shadow.camera.bottom = -4.5;
    sunLight.shadow.bias = -0.002;
    this.scene.add(sunLight);

    // Warm front specular fill so Armored Warrior's steel helm, breastplate & bookshelf pop crisply
    const frontFill = new THREE.DirectionalLight(0xffe4c0, 0.42);
    frontFill.position.set(-1.2, 2.4, 3.8);
    this.scene.add(frontFill);

    // 4. Assemble all 7 Independent Modular Voxel Entities
    const room = createVoxelRoom(this.kit);
    const workbench = createWorkbench(this.kit);
    const warrior = createSeatedWarriorRig(this.kit);
    this.archiveShelf = createArchiveShelf(this.kit, this.manifest);
    this.fieldLogbook = createFieldLogbookLamp(this.kit, this.manifest);
    const thinkpadMug = createThinkPadMug(this.kit, this.manifest);
    const roboticHarness = createRoboticHarnessOsc(this.kit);

    const ordered: VoxelEntity[] = [
      room,
      workbench,
      warrior,
      this.archiveShelf,
      this.fieldLogbook,
      thinkpadMug,
      roboticHarness,
    ];

    for (const ent of ordered) {
      this.entities.push(ent);
      this.scene.add(ent.group);
      if (ent.zoneId) {
        this.zoneEntities.set(ent.zoneId, ent);
      }
      this.allHitMeshes.push(...ent.hitMeshes);
    }

    // 5. Set Initial Camera Pose
    const initAnchor = this.getCameraAnchorFor(this.state.activeZone);
    this.camCurrentPos.copy(initAnchor.pos);
    this.camCurrentLook.copy(initAnchor.look);
    this.camEndPos.copy(initAnchor.pos);
    this.camEndLook.copy(initAnchor.look);
    this.camera.position.copy(initAnchor.pos);
    this.camera.fov = initAnchor.fov;
    this.camera.lookAt(initAnchor.look);
    this.camera.updateProjectionMatrix();

    this.applyRenderResolution();
    this.bindEvents();
    this.renderOnce(0.016, true);
    this.startLoop();

    this.callbacks.onReady?.();
  }

  private getCameraAnchorFor(focus: CameraFocusId): CameraAnchor {
    if (focus === 'overview') {
      const ov = ATELIER_PARAMS.camera.overview;
      return {
        pos: new THREE.Vector3(...ov.pos),
        look: new THREE.Vector3(...ov.look),
        fov: ov.fov,
      };
    }
    const entity = this.zoneEntities.get(focus);
    if (entity) return entity.getCameraAnchor();
    const ov = ATELIER_PARAMS.camera.overview;
    return {
      pos: new THREE.Vector3(...ov.pos),
      look: new THREE.Vector3(...ov.look),
      fov: ov.fov,
    };
  }

  public syncState(patch: Partial<VoxelEngineState>): void {
    const prevZone = this.state.activeZone;
    const prevOrbit = this.state.freeOrbit;
    const prevRender = this.state.renderMode;
    const prevLog = this.state.logIndex;

    this.state = { ...this.state, ...patch };

    if (patch.freeOrbit !== undefined && patch.freeOrbit !== prevOrbit) {
      if (patch.freeOrbit) {
        this.enterFreeOrbitSmoothly();
      } else {
        this.startCameraTransition(
          this.getCameraAnchorFor(this.state.activeZone),
          this.state.activeZone === 'thinkpad' ? 0.55 : 0.25
        );
      }
    } else if (patch.activeZone !== undefined && patch.activeZone !== prevZone) {
      if (this.state.freeOrbit) {
        this.state.freeOrbit = false;
      }
      const arcLift = patch.activeZone === 'thinkpad' || prevZone === 'thinkpad' ? 0.55 : 0.25;
      this.startCameraTransition(this.getCameraAnchorFor(patch.activeZone), arcLift);
    }

    if (patch.renderMode !== undefined && patch.renderMode !== prevRender) {
      this.applyRenderResolution();
    }

    if (patch.logIndex !== undefined && patch.logIndex !== prevLog) {
      this.fieldLogbook.triggerPageFlip();
    }
  }

  public flipActiveBookPage(): void {
    this.archiveShelf.flipActiveBookPage();
  }

  public triggerLogbookFlip(): void {
    this.fieldLogbook.triggerPageFlip();
  }

  /**
   * Fixes the jarring Free Orbit snap anomaly from the reference HTML:
   * computes exact spherical coordinates (yaw, pitch, dist) directly from
   * current camera position and look-at target!
   */
  private enterFreeOrbitSmoothly(): void {
    this.orbitTarget.copy(this.camCurrentLook);
    const offset = new THREE.Vector3().subVectors(this.camCurrentPos, this.orbitTarget);
    const { minDist, maxDist, minPitch, maxPitch } = ATELIER_PARAMS.camera.orbit;
    this.orbitDist = THREE.MathUtils.clamp(offset.length(), minDist, maxDist);
    this.orbitYaw = Math.atan2(offset.x, offset.z);
    const horiz = Math.hypot(offset.x, offset.z);
    this.orbitPitch = THREE.MathUtils.clamp(Math.atan2(offset.y, horiz), minPitch, maxPitch);
  }

  /**
   * Programmatic orbit inspection helper (also handy for keyboard/test camera sweeps).
   */
  public setFreeOrbitAngles(
    yaw: number,
    pitch: number,
    dist?: number,
    target?: [number, number, number]
  ): void {
    if (!this.state.freeOrbit) {
      this.state.freeOrbit = true;
      this.enterFreeOrbitSmoothly();
    }
    if (target) {
      this.orbitTarget.set(target[0], target[1], target[2]);
    }
    const { minDist, maxDist, minPitch, maxPitch } = ATELIER_PARAMS.camera.orbit;
    this.orbitYaw = yaw;
    this.orbitPitch = THREE.MathUtils.clamp(pitch, minPitch, maxPitch);
    if (dist !== undefined) {
      this.orbitDist = THREE.MathUtils.clamp(dist, minDist, maxDist);
    }
  }

  private startCameraTransition(target: CameraAnchor, arcLift = 0.25): void {
    this.camStartPos.copy(this.camCurrentPos);
    this.camEndPos.copy(target.pos);
    // Outward curved Bezier arc so Over-the-Shoulder transitions glide smoothly above Warrior's helm!
    this.camCtrlPos
      .addVectors(this.camStartPos, this.camEndPos)
      .multiplyScalar(0.5);
    this.camCtrlPos.y += arcLift;
    this.camCtrlPos.z += 0.22;

    this.camStartLook.copy(this.camCurrentLook);
    this.camEndLook.copy(target.look);
    this.camStartFov = this.camera.fov;
    this.camEndFov = target.fov;
    this.camT = this.state.motionEnabled ? 0 : 1;
    if (this.camT >= 1) {
      this.camCurrentPos.copy(this.camEndPos);
      this.camCurrentLook.copy(this.camEndLook);
      this.camera.fov = this.camEndFov;
      this.camera.updateProjectionMatrix();
    }
  }

  private applyRenderResolution(): void {
    const cw = Math.max(1, this.container.clientWidth);
    const ch = Math.max(1, this.container.clientHeight);
    const aspect = cw / ch;
    const preset = ATELIER_PARAMS.renderTargets[this.state.renderMode];

    let targetW: number;
    let targetH: number;
    if (this.state.renderMode === 'sharp') {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      targetW = Math.min(preset.width, Math.round(cw * dpr));
      targetH = Math.min(preset.height, Math.round(ch * dpr));
    } else {
      targetH = preset.height;
      targetW = Math.max(320, Math.round(targetH * aspect));
    }

    this.renderer.setPixelRatio(1);
    this.renderer.setSize(targetW, targetH, false);
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.imageRendering =
      this.state.renderMode === 'sharp' ? 'auto' : 'pixelated';

    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  private performRaycast(clientX: number, clientY: number): HoverTelemetry | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;

    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.allHitMeshes, false);
    if (hits.length === 0) return null;

    // Prefer direct book hits when zoomed into archive or hovering an individual spine
    const bookHit = hits.find((h) => h.object.userData?.hitType === 'book');
    if (bookHit && (this.state.activeZone === 'archive' || this.state.freeOrbit)) {
      const bookId = bookHit.object.userData.bookId as string;
      const book = this.archiveShelf.getBookById(bookId);
      if (book) {
        return {
          type: 'book',
          zoneId: 'archive',
          book,
          screenX: clientX - rect.left,
          screenY: clientY - rect.top,
        };
      }
    }

    const zoneHit = hits.find((h) => h.object.userData?.hitType === 'zone');
    if (zoneHit) {
      return {
        type: 'zone',
        zoneId: zoneHit.object.userData.zoneId as StudioZoneId,
        screenX: clientX - rect.left,
        screenY: clientY - rect.top,
      };
    }

    if (bookHit) {
      const bookId = bookHit.object.userData.bookId as string;
      const book = this.archiveShelf.getBookById(bookId);
      if (book) {
        return {
          type: 'book',
          zoneId: 'archive',
          book,
          screenX: clientX - rect.left,
          screenY: clientY - rect.top,
        };
      }
    }

    return null;
  }

  private readonly onResize = () => {
    this.applyRenderResolution();
  };

  private readonly onPointerMove = (e: PointerEvent) => {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      this.parallaxX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      this.parallaxY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    }

    if (this.isDraggingOrbit && this.state.freeOrbit) {
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      if (Math.abs(dx) + Math.abs(dy) > 2) this.dragMoved = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;

      const { minPitch, maxPitch } = ATELIER_PARAMS.camera.orbit;
      this.orbitYaw -= dx * 0.0068;
      this.orbitPitch = THREE.MathUtils.clamp(this.orbitPitch + dy * 0.0055, minPitch, maxPitch);
      return;
    }

    const hit = this.performRaycast(e.clientX, e.clientY);
    this.renderer.domElement.style.cursor = this.state.freeOrbit
      ? 'grab'
      : hit
        ? 'pointer'
        : 'default';

    const key = hit ? `${hit.type}:${hit.zoneId}:${hit.book?.id ?? ''}` : '';
    if (key !== this.lastHoverKey || hit) {
      this.lastHoverKey = key;
      this.callbacks.onHoverChange?.(hit);
    }
  };

  private readonly onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0 || e.target !== this.renderer.domElement) return;
    this.pointerDownOnCanvas = true;
    this.dragMoved = false;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    if (this.state.freeOrbit) {
      this.isDraggingOrbit = true;
      this.renderer.domElement.style.cursor = 'grabbing';
    }
  };

  private readonly onPointerUp = (e: PointerEvent) => {
    const startedOnCanvas = this.pointerDownOnCanvas;
    const wasDragging = this.isDraggingOrbit && this.dragMoved;
    this.pointerDownOnCanvas = false;
    this.isDraggingOrbit = false;
    if (this.state.freeOrbit) {
      this.renderer.domElement.style.cursor = 'grab';
    }
    if (!startedOnCanvas || wasDragging || e.target !== this.renderer.domElement) return;

    const hit = this.performRaycast(e.clientX, e.clientY);
    if (!hit) return;

    if (hit.type === 'book' && hit.book) {
      this.callbacks.onSelectBook?.(hit.book);
    } else if (hit.type === 'zone') {
      this.callbacks.onSelectZone?.(hit.zoneId);
    }
  };

  private readonly onPointerLeave = () => {
    this.isDraggingOrbit = false;
    this.lastHoverKey = '';
    this.callbacks.onHoverChange?.(null);
  };

  private readonly onWheel = (e: WheelEvent) => {
    if (!this.state.freeOrbit) return;
    e.preventDefault();
    const { minDist, maxDist } = ATELIER_PARAMS.camera.orbit;
    this.orbitDist = THREE.MathUtils.clamp(
      this.orbitDist + Math.sign(e.deltaY) * 0.28,
      minDist,
      maxDist
    );
  };

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    window.addEventListener('resize', this.onResize);
    dom.addEventListener('pointermove', this.onPointerMove);
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('pointerleave', this.onPointerLeave);
    dom.addEventListener('wheel', this.onWheel, { passive: false });
  }

  private renderOnce(dt: number, forceTextureTick = false): void {
    this.elapsed += dt;
    this.textureAccum += dt;
    const textureInterval = 1 / ATELIER_PARAMS.defaults.textureHz;
    const textureTick = forceTextureTick || this.textureAccum >= textureInterval;
    if (this.textureAccum >= textureInterval) {
      this.textureAccum = 0;
    }

    // Update camera
    if (this.state.freeOrbit) {
      const cosP = Math.cos(this.orbitPitch);
      this.camCurrentPos.set(
        this.orbitTarget.x + Math.sin(this.orbitYaw) * cosP * this.orbitDist,
        Math.max(0.22, this.orbitTarget.y + Math.sin(this.orbitPitch) * this.orbitDist),
        this.orbitTarget.z + Math.cos(this.orbitYaw) * cosP * this.orbitDist
      );
      this.camCurrentLook.copy(this.orbitTarget);
      this.camera.position.copy(this.camCurrentPos);
      this.camera.lookAt(this.camCurrentLook);
    } else {
      if (this.camT < 1) {
        this.camT = Math.min(1, this.camT + dt / ATELIER_PARAMS.camera.transitionDuration);
        const e =
          this.camT < 0.5
            ? 4 * this.camT * this.camT * this.camT
            : 1 - Math.pow(-2 * this.camT + 2, 3) / 2;
        const oneMinus = 1 - e;
        this.camCurrentPos.set(
          oneMinus * oneMinus * this.camStartPos.x +
            2 * oneMinus * e * this.camCtrlPos.x +
            e * e * this.camEndPos.x,
          oneMinus * oneMinus * this.camStartPos.y +
            2 * oneMinus * e * this.camCtrlPos.y +
            e * e * this.camEndPos.y,
          oneMinus * oneMinus * this.camStartPos.z +
            2 * oneMinus * e * this.camCtrlPos.z +
            e * e * this.camEndPos.z
        );
        this.camCurrentLook.lerpVectors(this.camStartLook, this.camEndLook, e);
        this.camera.fov = THREE.MathUtils.lerp(this.camStartFov, this.camEndFov, e);
        this.camera.updateProjectionMatrix();
      }

      const px = this.state.motionEnabled ? this.parallaxX * ATELIER_PARAMS.camera.parallaxX : 0;
      const py = this.state.motionEnabled ? -this.parallaxY * ATELIER_PARAMS.camera.parallaxY : 0;
      this.camera.position.set(
        this.camCurrentPos.x + px,
        this.camCurrentPos.y + py,
        this.camCurrentPos.z
      );
      this.camera.lookAt(this.camCurrentLook);
    }

    // Update all independent entities
    const ctx: EntityUpdateContext = {
      activeZone: this.state.activeZone,
      activeBookId: this.state.activeBookId,
      logIndex: this.state.logIndex,
      thinkpadPageIndex: this.state.thinkpadPageIndex,
      oscModeIndex: this.state.oscModeIndex,
      lampOn: this.state.lampOn,
      motionEnabled: this.state.motionEnabled,
      textureTick,
      lang: this.state.lang,
    };

    for (const ent of this.entities) {
      ent.update?.(dt, this.elapsed, ctx);
    }

    this.renderer.render(this.scene, this.camera);
  }

  private startLoop(): void {
    const tick = (now: number) => {
      if (this.disposed) return;
      this.rafId = requestAnimationFrame(tick);

      if (this.lastRafTime === 0) {
        this.lastRafTime = now;
        return;
      }

      const rawDt = Math.min(0.1, (now - this.lastRafTime) / 1000);
      this.lastRafTime = now;
      this.frameAccum += rawDt;

      const minStep = 1 / this.state.fpsCap;
      if (this.frameAccum + 0.0005 < minStep) return;

      const stepDt = Math.min(0.08, this.frameAccum);
      this.frameAccum = 0;
      this.renderOnce(stepDt, false);
    };

    this.rafId = requestAnimationFrame(tick);
  }

  public getRenderStats(): { calls: number; triangles: number; geometries: number; textures: number } {
    return {
      calls: this.renderer.info.render.calls,
      triangles: this.renderer.info.render.triangles,
      geometries: this.renderer.info.memory.geometries,
      textures: this.renderer.info.memory.textures,
    };
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    const dom = this.renderer.domElement;
    window.removeEventListener('resize', this.onResize);
    dom.removeEventListener('pointermove', this.onPointerMove);
    dom.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('pointerleave', this.onPointerLeave);
    dom.removeEventListener('wheel', this.onWheel);

    for (const ent of this.entities) {
      ent.dispose();
    }
    this.kit.dispose();
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}

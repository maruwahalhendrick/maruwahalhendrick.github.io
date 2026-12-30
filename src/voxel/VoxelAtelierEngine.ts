import * as THREE from 'three';
import { ATELIER_PARAMS, deskLocalToWorld } from './params';
import { validateAtelierClearances } from './spatialGuard';
import { VoxelKit } from './primitives';
import { createVoxelRoom } from './entities/VoxelRoom';
import { createWorkbench } from './entities/Workbench';
import { createSeatedWarriorRig } from './entities/SeatedWarriorRig';
import { createArchiveShelf, type ArchiveShelfEntity } from './entities/ArchiveShelf';
import { createFieldLogbookLamp, type FieldLogbookEntity } from './entities/FieldLogbookLamp';
import { createThinkPadMug } from './entities/ThinkPadMug';
import { createRoboticHarnessOsc } from './entities/RoboticHarnessOsc';
import { createBlueprintNotebooksBin } from './entities/BlueprintNotebooksBin';
import { AtelierAudioSynth } from './AudioSynth';
import type { AtelierManifest, BookRecord, CameraAnchor, CameraFocusId, FpsCap, StudioZoneId, VoxelEntity } from './types';
import type { Lang } from '../types/content';

export interface HoverTelemetry {
  type: 'zone' | 'book';
  zoneId: StudioZoneId;
  book?: BookRecord;
  screenX: number;
  screenY: number;
}

export interface StationScreenPoint {
  x: number;
  y: number;
  visible: boolean;
}

export interface VoxelEngineCallbacks {
  onSelectZone?: (zone: StudioZoneId) => void;
  onSelectBook?: (book: BookRecord) => void;
  onAnchorsFrame?: (pts: Record<StudioZoneId, StationScreenPoint>) => void;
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
  fpsCap: FpsCap;
  lang: Lang;
}

export class VoxelAtelierEngine {
  private readonly container: HTMLElement;
  private readonly callbacks: VoxelEngineCallbacks;
  private readonly kit = new VoxelKit();
  private readonly scene = new THREE.Scene();
  private readonly camera: THREE.PerspectiveCamera;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly entities: VoxelEntity[] = [];
  private readonly zoneEntities = new Map<StudioZoneId, VoxelEntity>();
  private readonly archiveShelf: ArchiveShelfEntity;
  private readonly fieldLogbook: FieldLogbookEntity;
  private readonly allHitMeshes: THREE.Object3D[] = [];
  private readonly raycaster = new THREE.Raycaster();
  private readonly ndc = new THREE.Vector2();
  private readonly audio = new AtelierAudioSynth();

  private state: VoxelEngineState;
  private disposed = false;
  private contextLost = false;
  private stillFrames = 4;
  private cachedW = 1;
  private cachedH = 1;
  private rafId: number | null = null;
  private lastRaf = 0;
  private frameAccum = 0;
  private elapsed = 0;
  private texAccum = 0;

  private camStart = new THREE.Vector3();
  private camCtrl = new THREE.Vector3();
  private camEnd = new THREE.Vector3();
  private lookStart = new THREE.Vector3();
  private lookEnd = new THREE.Vector3();
  private camPos = new THREE.Vector3();
  private camLook = new THREE.Vector3();
  private fovStart = 38;
  private fovEnd = 38;
  private camT = 1;

  private orbitTarget = new THREE.Vector3();
  private orbitYaw = 0;
  private orbitPitch = 0.3;
  private orbitDist = 4.2;
  private dragging = false;
  private dragMoved = false;
  private downOnCanvas = false;
  private lastX = 0;
  private lastY = 0;
  private parallaxX = 0;
  private parallaxY = 0;
  private readonly calloutWorld: Record<StudioZoneId, THREE.Vector3>;
  private readonly tmpProj = new THREE.Vector3();

  constructor(container: HTMLElement, manifest: AtelierManifest, initial: Partial<VoxelEngineState>, callbacks: VoxelEngineCallbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;
    this.state = {
      activeZone: 'overview',
      activeBookId: null,
      logIndex: 0,
      thinkpadPageIndex: 0,
      oscModeIndex: 0,
      lampOn: ATELIER_PARAMS.defaults.lampOn,
      motionEnabled: ATELIER_PARAMS.defaults.motionEnabled,
      freeOrbit: false,
      fpsCap: ATELIER_PARAMS.defaults.fpsCap,
      lang: 'en',
      ...initial,
    };

    this.scene.background = new THREE.Color(ATELIER_PARAMS.palette.sky);
    this.scene.fog = new THREE.Fog(ATELIER_PARAMS.palette.fog, 9.6, 22.5);
    this.camera = new THREE.PerspectiveCamera(ATELIER_PARAMS.camera.overview.fov, Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight), 0.1, 45);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'default' });
    this.kit.maxAnisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    // Zero live shadow-map pass: all furniture & desk props use baked soft contact-AO decals!
    this.renderer.shadowMap.enabled = false;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.domElement.className = 'mh-voxel-canvas';
    this.renderer.domElement.setAttribute('aria-label', 'Interactive 3D Open R&D Atelier');
    container.appendChild(this.renderer.domElement);

    // Procedural Golden-Hour Studio PMREM Environment for PBR weathered steel & brass highlights
    this.kit.initGoldenHourEnvironment(this.scene, this.renderer);

    // Sunlit Warm Atelier Lighting (zero dynamic shadow depth pass -> ~4x fewer GPU draw calls!)
    this.scene.add(new THREE.HemisphereLight(0xfff3dc, 0x6e4e34, 0.78));
    const sun = new THREE.DirectionalLight(0xffe7ba, 1.05);
    sun.position.set(3.2, 4.2, -3.5);
    sun.castShadow = false;
    this.scene.add(sun);
    const fill = new THREE.DirectionalLight(0xffe4c0, 0.40);
    fill.position.set(-1.2, 2.4, 3.8);
    this.scene.add(fill);

    // Assemble Independent Modular Entities
    this.archiveShelf = createArchiveShelf(this.kit, manifest);
    this.fieldLogbook = createFieldLogbookLamp(this.kit, manifest);
    const ordered: VoxelEntity[] = [
      createVoxelRoom(this.kit),
      createWorkbench(this.kit),
      createSeatedWarriorRig(this.kit),
      this.archiveShelf,
      this.fieldLogbook,
      createThinkPadMug(this.kit, manifest),
      createRoboticHarnessOsc(this.kit, manifest),
      createBlueprintNotebooksBin(this.kit, manifest),
    ];
    for (const ent of ordered) {
      this.entities.push(ent);
      this.scene.add(ent.group);
      if (ent.zoneId) this.zoneEntities.set(ent.zoneId, ent);
      this.allHitMeshes.push(...ent.hitMeshes);
    }
    // Single global InstancedMesh bake across ALL 7 static entities -> ~6-8 global draw calls!
    this.kit.bakeStatic(this.scene);

    const init = this.getAnchor(this.state.activeZone);
    this.camPos.copy(init.pos);
    this.camLook.copy(init.look);
    this.camEnd.copy(init.pos);
    this.lookEnd.copy(init.look);
    this.camera.position.copy(init.pos);
    this.camera.fov = init.fov;
    this.camera.lookAt(init.look);

    const { stations } = ATELIER_PARAMS;
    const [lx, ly, lz] = deskLocalToWorld(stations.logbookDeskLocal[0] - 0.04, stations.logbookDeskLocal[1] + 0.34, stations.logbookDeskLocal[2] - 0.02);
    const [tx, ty, tz] = deskLocalToWorld(stations.thinkpadDeskLocal[0] - 0.02, stations.thinkpadDeskLocal[1] + 0.04, stations.thinkpadDeskLocal[2] + 0.50);
    const [hx, hy, hz] = deskLocalToWorld(stations.robotArmDeskLocal[0] + 0.08, stations.robotArmDeskLocal[1] + 0.90, stations.robotArmDeskLocal[2] + 0.08);
    this.calloutWorld = {
      archive: new THREE.Vector3(-1.72, 2.02, -0.20),
      papers: new THREE.Vector3(lx, ly, lz),
      thinkpad: new THREE.Vector3(tx, ty, tz),
      harness: new THREE.Vector3(hx, hy, hz),
      notebooks: new THREE.Vector3(-1.56, 1.18, 0.72),
    };

    this.applyResolution();
    this.bindEvents();
    this.renderOnce(0.016, true);
    this.startLoop();
    this.callbacks.onReady?.();
  }

  private getAnchor(focus: CameraFocusId): CameraAnchor {
    if (focus !== 'overview') {
      const ent = this.zoneEntities.get(focus);
      if (ent) return ent.getCameraAnchor();
    }
    const ov = ATELIER_PARAMS.camera.overview;
    return { pos: new THREE.Vector3(...ov.pos), look: new THREE.Vector3(...ov.look), fov: ov.fov };
  }

  public syncState(patch: Partial<VoxelEngineState>): void {
    const prev = this.state;
    this.state = { ...prev, ...patch };
    this.stillFrames = 6;
    if (patch.freeOrbit !== undefined && patch.freeOrbit !== prev.freeOrbit) {
      if (patch.freeOrbit) this.enterOrbitSmoothly();
      else this.transitionTo(this.getAnchor(this.state.activeZone), this.state.activeZone === 'thinkpad' ? 0.55 : 0.25);
    } else if (patch.activeZone !== undefined && patch.activeZone !== prev.activeZone) {
      this.state.freeOrbit = false;
      this.transitionTo(this.getAnchor(patch.activeZone), patch.activeZone === 'thinkpad' || prev.activeZone === 'thinkpad' ? 0.55 : 0.25);
      this.audio.playStationFocus();
    }
    if (patch.logIndex !== undefined && patch.logIndex !== prev.logIndex) {
      this.fieldLogbook.triggerPageFlip();
      this.audio.playPageFlip();
    }
  }

  public setAudioEnabled(on: boolean): void {
    this.audio.setEnabled(on);
  }

  public flipActiveBookPage(): void {
    this.stillFrames = 12;
    this.archiveShelf.flipActiveBookPage();
    this.audio.playPageFlip();
  }

  private enterOrbitSmoothly(): void {
    this.orbitTarget.copy(this.camLook);
    const off = new THREE.Vector3().subVectors(this.camPos, this.orbitTarget);
    const { minDist, maxDist, minPitch, maxPitch } = ATELIER_PARAMS.camera.orbit;
    this.orbitDist = THREE.MathUtils.clamp(off.length(), minDist, maxDist);
    this.orbitYaw = Math.atan2(off.x, off.z);
    this.orbitPitch = THREE.MathUtils.clamp(Math.atan2(off.y, Math.hypot(off.x, off.z)), minPitch, maxPitch);
  }

  public setFreeOrbitAngles(yaw: number, pitch: number, dist?: number, target?: [number, number, number]): void {
    if (!this.state.freeOrbit) {
      this.state.freeOrbit = true;
      this.enterOrbitSmoothly();
    }
    if (target) this.orbitTarget.set(...target);
    const { minDist, maxDist, minPitch, maxPitch } = ATELIER_PARAMS.camera.orbit;
    this.orbitYaw = yaw;
    this.orbitPitch = THREE.MathUtils.clamp(pitch, minPitch, maxPitch);
    if (dist !== undefined) this.orbitDist = THREE.MathUtils.clamp(dist, minDist, maxDist);
    this.stillFrames = 4;
  }

  private transitionTo(target: CameraAnchor, arcLift = 0.25): void {
    this.camStart.copy(this.camPos);
    this.camEnd.copy(target.pos);
    this.camCtrl.addVectors(this.camStart, this.camEnd).multiplyScalar(0.5);
    this.camCtrl.y += arcLift;
    this.camCtrl.z += 0.22;
    this.lookStart.copy(this.camLook);
    this.lookEnd.copy(target.look);
    this.fovStart = this.camera.fov;
    this.fovEnd = target.fov;
    this.camT = this.state.motionEnabled ? 0 : 1;
    if (this.camT >= 1) {
      this.camPos.copy(target.pos);
      this.camLook.copy(target.look);
      this.camera.fov = target.fov;
      this.camera.updateProjectionMatrix();
    }
  }

  private applyResolution(): void {
    const cw = Math.max(1, this.container.clientWidth);
    const ch = Math.max(1, this.container.clientHeight);
    this.cachedW = cw;
    this.cachedH = ch;
    this.stillFrames = 4;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(cw, ch, false);
    this.renderer.domElement.style.cssText = 'width:100%;height:100%;image-rendering:auto';
    this.camera.aspect = cw / ch;
    this.camera.updateProjectionMatrix();
  }

  private raycast(cx: number, cy: number): HoverTelemetry | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    this.ndc.set(((cx - rect.left) / rect.width) * 2 - 1, -((cy - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(this.ndc, this.camera);
    const hits = this.raycaster.intersectObjects(this.allHitMeshes, false);
    if (!hits.length) return null;

    const bookHit = hits.find((h) => h.object.userData?.hitType === 'book');
    const zoneHit = hits.find((h) => h.object.userData?.hitType === 'zone');
    const pickBook = bookHit && (this.state.activeZone === 'archive' || this.state.freeOrbit || !zoneHit);
    if (pickBook) {
      const book = this.archiveShelf.getBookById(bookHit.object.userData.bookId as string);
      if (book) return { type: 'book', zoneId: 'archive', book, screenX: cx - rect.left, screenY: cy - rect.top };
    }
    if (zoneHit) return { type: 'zone', zoneId: zoneHit.object.userData.zoneId as StudioZoneId, screenX: cx - rect.left, screenY: cy - rect.top };
    return null;
  }

  private readonly onResize = () => this.applyResolution();
  private readonly onContextLost = (e: Event) => {
    e.preventDefault();
    this.contextLost = true;
  };
  private readonly onContextRestored = () => {
    this.contextLost = false;
    this.stillFrames = 4;
    this.applyResolution();
    this.renderOnce(0.016, true);
  };
  private readonly onMove = (e: PointerEvent) => {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      this.parallaxX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      this.parallaxY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    }
    if (this.state.freeOrbit) {
      if (this.dragging) {
        const dx = e.clientX - this.lastX;
        const dy = e.clientY - this.lastY;
        if (Math.abs(dx) + Math.abs(dy) > 2) this.dragMoved = true;
        this.lastX = e.clientX;
        this.lastY = e.clientY;
        const { minPitch, maxPitch } = ATELIER_PARAMS.camera.orbit;
        this.orbitYaw -= dx * 0.0068;
        this.orbitPitch = THREE.MathUtils.clamp(this.orbitPitch + dy * 0.0055, minPitch, maxPitch);
        this.stillFrames = 4;
      }
      this.renderer.domElement.style.cursor = this.dragging ? 'grabbing' : 'grab';
      return;
    }
    const hit = this.raycast(e.clientX, e.clientY);
    this.renderer.domElement.style.cursor = hit ? 'pointer' : 'default';
  };
  private readonly onDown = (e: PointerEvent) => {
    if (e.button !== 0 || e.target !== this.renderer.domElement) return;
    this.downOnCanvas = true;
    this.dragMoved = false;
    this.lastX = e.clientX;
    this.lastY = e.clientY;
    if (this.state.freeOrbit) {
      this.dragging = true;
      this.renderer.domElement.style.cursor = 'grabbing';
    }
  };
  private readonly onUp = (e: PointerEvent) => {
    const ok = this.downOnCanvas && !(this.dragging && this.dragMoved) && e.target === this.renderer.domElement;
    this.downOnCanvas = false;
    this.dragging = false;
    if (this.state.freeOrbit) this.renderer.domElement.style.cursor = 'grab';
    if (!ok) return;
    const hit = this.raycast(e.clientX, e.clientY);
    if (hit?.type === 'book' && hit.book) this.callbacks.onSelectBook?.(hit.book);
    else if (hit?.type === 'zone') this.callbacks.onSelectZone?.(hit.zoneId);
  };
  private readonly onLeave = () => {
    this.dragging = false;
  };
  private readonly onWheel = (e: WheelEvent) => {
    if (!this.state.freeOrbit) return;
    e.preventDefault();
    const { minDist, maxDist } = ATELIER_PARAMS.camera.orbit;
    this.orbitDist = THREE.MathUtils.clamp(this.orbitDist + Math.sign(e.deltaY) * 0.28, minDist, maxDist);
    this.stillFrames = 4;
  };

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    window.addEventListener('resize', this.onResize);
    window.addEventListener('pointerup', this.onUp);
    dom.addEventListener('pointermove', this.onMove);
    dom.addEventListener('pointerdown', this.onDown);
    dom.addEventListener('pointerleave', this.onLeave);
    dom.addEventListener('wheel', this.onWheel, { passive: false });
    dom.addEventListener('webglcontextlost', this.onContextLost, false);
    dom.addEventListener('webglcontextrestored', this.onContextRestored, false);
  }

  private renderOnce(dt: number, forceTex = false): void {
    this.elapsed += dt;
    this.texAccum += dt;
    const texStep = 1 / ATELIER_PARAMS.defaults.textureHz;
    const textureTick = forceTex || this.texAccum >= texStep;
    if (this.texAccum >= texStep) this.texAccum = 0;

    if (this.state.freeOrbit) {
      const cp = Math.cos(this.orbitPitch);
      this.camPos.set(
        this.orbitTarget.x + Math.sin(this.orbitYaw) * cp * this.orbitDist,
        Math.max(0.22, this.orbitTarget.y + Math.sin(this.orbitPitch) * this.orbitDist),
        this.orbitTarget.z + Math.cos(this.orbitYaw) * cp * this.orbitDist
      );
      this.camLook.copy(this.orbitTarget);
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);
    } else {
      if (this.camT < 1) {
        this.camT = Math.min(1, this.camT + dt / ATELIER_PARAMS.camera.transitionDuration);
        const e = this.camT < 0.5 ? 4 * this.camT ** 3 : 1 - Math.pow(-2 * this.camT + 2, 3) / 2;
        const m = 1 - e;
        this.camPos.set(
          m * m * this.camStart.x + 2 * m * e * this.camCtrl.x + e * e * this.camEnd.x,
          m * m * this.camStart.y + 2 * m * e * this.camCtrl.y + e * e * this.camEnd.y,
          m * m * this.camStart.z + 2 * m * e * this.camCtrl.z + e * e * this.camEnd.z
        );
        this.camLook.lerpVectors(this.lookStart, this.lookEnd, e);
        this.camera.fov = THREE.MathUtils.lerp(this.fovStart, this.fovEnd, e);
        this.camera.updateProjectionMatrix();
      }
      const px = this.state.motionEnabled ? this.parallaxX * ATELIER_PARAMS.camera.parallaxX : 0;
      const py = this.state.motionEnabled ? -this.parallaxY * ATELIER_PARAMS.camera.parallaxY : 0;
      this.camera.position.set(this.camPos.x + px, this.camPos.y + py, this.camPos.z);
      this.camera.lookAt(this.camLook);
    }

    const ctx = { ...this.state, textureTick };
    for (const ent of this.entities) ent.update?.(dt, this.elapsed, ctx);
    this.audio.tickTyping(
      this.elapsed,
      this.state.motionEnabled && (this.state.activeZone === 'overview' || this.state.activeZone === 'thinkpad')
    );
    this.renderer.render(this.scene, this.camera);

    if (this.callbacks.onAnchorsFrame && this.state.activeZone === 'overview' && !this.state.freeOrbit) {
      const cw = this.cachedW;
      const ch = this.cachedH;
      const pts = {} as Record<StudioZoneId, StationScreenPoint>;
      (['archive', 'papers', 'thinkpad', 'harness', 'notebooks'] as StudioZoneId[]).forEach((z) => {
        this.tmpProj.copy(this.calloutWorld[z]).project(this.camera);
        pts[z] = {
          x: (this.tmpProj.x * 0.5 + 0.5) * cw,
          y: (-this.tmpProj.y * 0.5 + 0.5) * ch,
          visible: this.tmpProj.z < 1 && this.tmpProj.z > -1,
        };
      });
      this.callbacks.onAnchorsFrame(pts);
    }
  }

  private startLoop(): void {
    const tick = (now: number) => {
      if (this.disposed) return;
      this.rafId = requestAnimationFrame(tick);
      if (this.contextLost) return;
      if (!this.lastRaf) { this.lastRaf = now; return; }
      const rawDt = Math.min(0.1, (now - this.lastRaf) / 1000);
      this.lastRaf = now;
      this.frameAccum += rawDt;
      if (this.frameAccum + 0.0005 < 1 / this.state.fpsCap) return;
      const step = Math.min(0.08, this.frameAccum);
      this.frameAccum = 0;
      if (!this.state.motionEnabled && this.camT >= 1 && !this.state.freeOrbit && this.stillFrames <= 0) {
        return;
      }
      if (this.stillFrames > 0) this.stillFrames--;
      this.renderOnce(step);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public getRenderStats() {
    return {
      calls: this.renderer.info.render.calls,
      triangles: this.renderer.info.render.triangles,
      geometries: this.renderer.info.memory.geometries,
      textures: this.renderer.info.memory.textures,
      clearances: validateAtelierClearances(ATELIER_PARAMS),
    };
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    const dom = this.renderer.domElement;
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('pointerup', this.onUp);
    dom.removeEventListener('pointermove', this.onMove);
    dom.removeEventListener('pointerdown', this.onDown);
    dom.removeEventListener('pointerleave', this.onLeave);
    dom.removeEventListener('wheel', this.onWheel);
    dom.removeEventListener('webglcontextlost', this.onContextLost);
    dom.removeEventListener('webglcontextrestored', this.onContextRestored);
    this.audio.dispose();
    this.entities.forEach((e) => e.dispose());
    this.kit.dispose();
    this.renderer.dispose();
    if (dom.parentElement === this.container) this.container.removeChild(dom);
  }
}

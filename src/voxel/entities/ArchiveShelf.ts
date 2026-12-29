import * as THREE from 'three';
import { ATELIER_PARAMS } from '../params';
import type { VoxelKit } from '../primitives';
import type {
  AtelierManifest,
  BookRecord,
  CameraAnchor,
  EntityUpdateContext,
  VoxelEntity,
} from '../types';
import type { Lang } from '../../types/content';

interface ArticulatedBook {
  record: BookRecord;
  pivot: THREE.Group;
  frontCover: THREE.Group;
  backCover: THREE.Group;
  midPage: THREE.Group;
  spineHitMesh: THREE.Mesh;
  homePos: THREE.Vector3;
  pullProgress: number; // 0 = shelved, 1 = open in inspection pose
  flipProgress: number; // 0..1 page turn animation
  flipDir: number;
  pageSide: number;
  leftTex?: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; texture: THREE.CanvasTexture };
  rightTex?: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; texture: THREE.CanvasTexture };
}

export interface ArchiveShelfEntity extends VoxelEntity {
  flipActiveBookPage(): void;
  getBookById(id: string): BookRecord | undefined;
}

function drawBookInnerCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  book: BookRecord,
  side: 'left' | 'right',
  lang: Lang,
  pageSpread: number
): void {
  // Archival Risograph parchment page
  ctx.fillStyle = '#F4EFE3';
  ctx.fillRect(0, 0, w, h);

  // Subtle margin rules
  ctx.strokeStyle = 'rgba(14, 43, 26, 0.16)';
  ctx.lineWidth = 2;
  ctx.strokeRect(12, 12, w - 24, h - 24);

  // Header strip
  ctx.fillStyle = '#0E2B1A';
  ctx.font = 'bold 13px monospace';
  ctx.fillText(`${book.code} // ${book.date}`, 20, 32);

  ctx.fillStyle = '#086B3E';
  ctx.fillRect(20, 40, w - 40, 3);

  if (side === 'left') {
    // Title & Summary text block
    ctx.fillStyle = '#0A180F';
    ctx.font = 'bold 17px Georgia, serif';
    const title = book.title[lang];
    const words = title.split(' ');
    let line = '';
    let y = 66;
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > w - 42 && line) {
        ctx.fillText(line, 20, y);
        line = word;
        y += 22;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, 20, y);

    // Headline stat pill
    y += 14;
    ctx.fillStyle = '#0E2B1A';
    ctx.fillRect(20, y, w - 40, 26);
    ctx.fillStyle = '#DFBA78';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(book.headlineStat.slice(0, 28), 28, y + 17);

    // Summary excerpt lines
    y += 42;
    ctx.fillStyle = '#29382E';
    ctx.font = '12px monospace';
    const summaryWords = book.summary[lang].split(' ');
    let sLine = '';
    for (const word of summaryWords) {
      if (y > h - 34) break;
      const test = sLine ? `${sLine} ${word}` : word;
      if (ctx.measureText(test).width > w - 42 && sLine) {
        ctx.fillText(sLine, 20, y);
        sLine = word;
        y += 17;
      } else {
        sLine = test;
      }
    }
    if (sLine && y <= h - 34) ctx.fillText(sLine, 20, y);

    ctx.fillStyle = '#6B4815';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(`PAGE ${pageSpread * 2 + 1}`, 20, h - 18);
  } else {
    // Right page: Deterministic technical diagram + real key metrics
    ctx.fillStyle = '#6B4815';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(`FIG ${book.code} · ${book.diagramKind.toUpperCase()}`, 20, 60);

    // Diagram box (crisp white plate)
    const dx = 20;
    const dy = 70;
    const dw = w - 40;
    const dh = 112;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(dx, dy, dw, dh);
    ctx.strokeStyle = '#0E2B1A';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(dx, dy, dw, dh);

    if (book.diagramKind === 'ram' || book.diagramKind === 'compare') {
      // Bar chart figure
      const bars = book.diagramKind === 'compare' ? [0.95, 0.78, 0.42, 0.88] : [0.82, 0.56, 0.48, 0.41];
      const colors = ['#086B3E', '#0E2B1A', '#B78946', '#158B55'];
      bars.forEach((v, i) => {
        const bw = 28;
        const bx = dx + 18 + i * 44;
        const bh = Math.round(v * (dh - 28));
        ctx.fillStyle = colors[i % colors.length];
        ctx.fillRect(bx, dy + dh - 14 - bh, bw, bh);
      });
    } else if (book.diagramKind === 'three-layer') {
      // Three-layer architecture stack
      const labels = ['L1 GUARD', 'L2 ZERO-RAM', 'L3 PROXY'];
      labels.forEach((lbl, i) => {
        ctx.fillStyle = i === 1 ? '#B78946' : '#086B3E';
        ctx.fillRect(dx + 14, dy + 12 + i * 30, dw - 28, 22);
        ctx.fillStyle = '#F4EFE3';
        ctx.font = 'bold 11px monospace';
        ctx.fillText(lbl, dx + 22, dy + 27 + i * 30);
      });
    } else {
      // Grid / wireframe schematic
      ctx.strokeStyle = '#086B3E';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(dx + 14, dy + 14, dw - 28, 22);
      ctx.strokeRect(dx + 14, dy + 44, (dw - 36) / 2, 54);
      ctx.strokeRect(dx + 22 + (dw - 36) / 2, dy + 44, (dw - 36) / 2, 54);
      ctx.fillStyle = '#B78946';
      ctx.fillRect(dx + 20, dy + 20, 48, 10);
    }

    // Key metrics rows
    let my = dy + dh + 22;
    book.metrics.slice(0, 3).forEach((m) => {
      ctx.fillStyle = '#6B4815';
      ctx.font = '10px monospace';
      ctx.fillText(m.label[lang].toUpperCase().slice(0, 24), 20, my);
      ctx.fillStyle = '#0A180F';
      ctx.font = 'bold 13px monospace';
      ctx.fillText(m.value.slice(0, 24), 20, my + 14);
      my += 30;
    });

    ctx.fillStyle = '#6B4815';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(`PAGE ${pageSpread * 2 + 2}`, w - 74, h - 18);
  }
}

/**
 * Independent 4-Tier Archive Bookshelf populated 100% deterministically
 * from real Open R&D Works + all 19 synced GitHub Repositories.
 * Every volume can be clicked individually to slide out, rotate 180°,
 * spread open 2 hinged covers, and flip inner pages!
 */
export function createArchiveShelf(
  kit: VoxelKit,
  manifest: AtelierManifest
): ArchiveShelfEntity {
  const { shelf, palette } = ATELIER_PARAMS;

  const group = new THREE.Group();
  group.name = 'ArchiveBookshelf';
  group.position.set(...shelf.pos);
  group.rotation.y = shelf.rotY;

  const hitMeshes: THREE.Object3D[] = [];
  const articulatedBooks: ArticulatedBook[] = [];
  const bookMap = new Map<string, ArticulatedBook>();

  // 1. Reference-Grade 4-Tier Oak Bookcase Frame + Sticky Notes + Specimen Props
  kit.addBox(group, shelf.width, shelf.height, 0.05, 0, shelf.height / 2, -0.17, 0x4a301c); // Back panel
  kit.addBox(group, 0.08, shelf.height, shelf.depth, -0.72, shelf.height / 2, 0, 0x684226); // Left side
  kit.addBox(group, 0.08, shelf.height, shelf.depth, 0.72, shelf.height / 2, 0, 0x7a4e2c); // Right side
  kit.addBox(group, shelf.width + 0.06, 0.07, shelf.depth + 0.04, 0, shelf.height - 0.03, 0.01, 0x845632); // Top crown
  kit.addBox(group, shelf.width, 0.16, shelf.depth, 0, 0.08, 0, 0x603c22); // Base plinth

  // 4 horizontal shelf planks
  for (const tierY of shelf.tierYs) {
    kit.addBox(group, 1.38, 0.05, 0.38, 0, tierY - 0.03, 0.01, 0x845632);
  }

  // Sticky notes on left exterior of bookcase
  kit.addBox(group, 0.01, 0.16, 0.12, -0.765, 1.84, 0.06, 0xece0c2);
  kit.addBox(group, 0.01, 0.12, 0.10, -0.765, 1.54, 0.02, 0xe2ce98);

  // Cardboard archive boxes on top crown
  kit.addBox(group, 0.34, 0.18, 0.28, -0.44, 2.34, -0.02, 0xb89c74);
  kit.addBox(group, 0.36, 0.04, 0.30, -0.44, 2.43, -0.02, 0xccb288);
  kit.addBox(group, 0.36, 0.18, 0.28, 0.34, 2.34, -0.02, 0xc2b6a4);
  kit.addBox(group, 0.26, 0.05, 0.22, 0.34, 2.45, -0.02, 0x484a52);

  // Tier 1 Right Specimen Props: Glass Herbarium Jar & Mini Test-Tube Rack!
  kit.addBox(group, 0.16, 0.24, 0.16, 0.22, 1.82, 0.02, 0x98a8a2, { shininess: 120, opacity: 0.78 });
  kit.addBox(group, 0.12, 0.05, 0.12, 0.22, 1.95, 0.02, 0x94663e);
  kit.addBox(group, 0.05, 0.14, 0.05, 0.22, 1.80, 0.02, 0x5c6c3e);

  kit.addBox(group, 0.28, 0.05, 0.10, 0.48, 1.72, 0.03, 0x8e623e);
  [0, 1, 2, 3].forEach((ti) => {
    const tx = 0.38 + ti * 0.065;
    kit.addBox(group, 0.032, 0.20, 0.032, tx, 1.82, 0.03, 0xc0d4d6, { shininess: 140, opacity: 0.8 });
    kit.addBox(group, 0.026, 0.09, 0.026, tx, 1.77, 0.03, ti === 2 ? 0xb2564e : 0x84a8a2);
  });

  // Tier 2 & Tier 3 Right Cardboard Archive Boxes
  kit.addBox(group, 0.34, 0.24, 0.28, 0.44, 1.31, 0, 0xbca684);
  kit.addBox(group, 0.36, 0.04, 0.30, 0.44, 1.44, 0, 0xccb694);
  kit.addBox(group, 0.10, 0.035, 0.012, 0.44, 1.32, 0.145, 0x5c4832);
  kit.addBox(group, 0.34, 0.26, 0.28, 0.44, 0.82, 0, 0x9e886c);

  // 2. Procedurally populate ALL 4 tiers with real articulated hinged 3D books!
  //    Left-aligned cleanly so right-side specimen props on Tiers 1-3 never collide!
  manifest.tiers.forEach((tier, tierIdx) => {
    const plankY = shelf.tierYs[tierIdx] ?? 0.19;
    let cursorX = -0.64;

    tier.books.forEach((record) => {
      const bookX = cursorX + record.width / 2;
      cursorX += record.width + shelf.bookGap;

      const bookPivot = new THREE.Group();
      bookPivot.name = `Book_${record.id}`;
      const homePos = new THREE.Vector3(bookX, plankY + record.height / 2, 0.04);
      bookPivot.position.copy(homePos);

      // Spine bar at local Z = +depth/2 (facing viewer when shelved)
      const spineMesh = kit.addBox(
        bookPivot,
        record.width,
        record.height,
        0.026,
        0,
        0,
        record.depth / 2 - 0.013,
        record.colorHex
      );
      // Spine gold/parchment band accents
      kit.addBox(bookPivot, record.width + 0.004, 0.022, 0.030, 0, record.height * 0.32, record.depth / 2 - 0.012, record.accentHex);
      kit.addBox(bookPivot, record.width + 0.004, 0.016, 0.030, 0, -record.height * 0.32, record.depth / 2 - 0.012, record.accentHex);

      // Left / Front hinged cover + left parchment page block (hinges around spine left edge)
      const frontCover = new THREE.Group();
      frontCover.position.set(-record.width / 2 + 0.008, 0, record.depth / 2 - 0.014);
      kit.addBox(frontCover, 0.018, record.height, record.depth, 0, 0, -record.depth / 2, record.colorHex);
      // Inner page block attached to front cover
      kit.addBox(
        frontCover,
        Math.max(0.012, record.width * 0.42),
        record.height - 0.024,
        record.depth - 0.026,
        record.width * 0.22,
        0,
        -record.depth / 2 + 0.004,
        palette.parchment
      );
      bookPivot.add(frontCover);

      // Right / Back hinged cover + right parchment page block (hinges around spine right edge)
      const backCover = new THREE.Group();
      backCover.position.set(record.width / 2 - 0.008, 0, record.depth / 2 - 0.014);
      kit.addBox(backCover, 0.018, record.height, record.depth, 0, 0, -record.depth / 2, record.colorHex);
      kit.addBox(
        backCover,
        Math.max(0.012, record.width * 0.42),
        record.height - 0.024,
        record.depth - 0.026,
        -record.width * 0.22,
        0,
        -record.depth / 2 + 0.004,
        palette.parchmentLight
      );
      bookPivot.add(backCover);

      // Articulated middle flipping page (visible when book spreads open)
      const midPage = new THREE.Group();
      midPage.position.set(0, 0, record.depth / 2 - 0.02);
      kit.addBox(midPage, 0.006, record.height - 0.03, record.depth - 0.035, 0, 0, -(record.depth - 0.035) / 2, 0xfbf7ec, {
        castShadow: false,
      });
      midPage.visible = false;
      bookPivot.add(midPage);

      // Invisible per-book raycast collider attached directly to bookPivot
      const bookHitMat = kit.trackMaterial(new THREE.MeshBasicMaterial({ visible: false }));
      const bookHitMesh = new THREE.Mesh(kit.unitBox, bookHitMat);
      bookHitMesh.scale.set(record.width + 0.016, record.height + 0.016, record.depth + 0.04);
      bookHitMesh.position.set(0, 0, 0);
      bookHitMesh.userData = {
        hitType: 'book',
        zoneId: 'archive',
        bookId: record.id,
        code: record.code,
      };
      bookPivot.add(bookHitMesh);
      hitMeshes.push(bookHitMesh);

      // Keep spine mesh also tagged for quick hover highlight
      spineMesh.userData = bookHitMesh.userData;

      group.add(bookPivot);

      const entry: ArticulatedBook = {
        record,
        pivot: bookPivot,
        frontCover,
        backCover,
        midPage,
        spineHitMesh: bookHitMesh,
        homePos,
        pullProgress: 0,
        flipProgress: 0,
        flipDir: 0,
        pageSide: 0,
      };
      articulatedBooks.push(entry);
      bookMap.set(record.id, entry);
    });
  });

  // Lazily create crisp inner page CanvasTextures only when a book is first opened
  // (keeps GPU texture memory super lean on ThinkPad E430 Intel HD 3000!)
  const ensureBookPageTextures = (entry: ArticulatedBook, lang: Lang) => {
    if (!entry.leftTex) {
      entry.leftTex = kit.createCanvasTexture(256, 320);
      entry.rightTex = kit.createCanvasTexture(256, 320);

      const pageGeo = kit.trackGeometry(
        new THREE.PlaneGeometry(entry.record.depth - 0.032, entry.record.height - 0.032)
      );
      const leftMat = kit.trackMaterial(
        new THREE.MeshBasicMaterial({ map: entry.leftTex.texture, side: THREE.DoubleSide })
      );
      const rightMat = kit.trackMaterial(
        new THREE.MeshBasicMaterial({ map: entry.rightTex.texture, side: THREE.DoubleSide })
      );

      // When book rotates 180 deg toward camera:
      // backCover (local +X) swings to Viewer's LEFT side -> displays Left Page (title & summary)
      // frontCover (local -X) swings to Viewer's RIGHT side -> displays Right Page (diagram & metrics)
      const innerOffset = Math.max(0.012, entry.record.width * 0.42) * 0.5 + entry.record.width * 0.22 + 0.004;

      const leftPageMesh = new THREE.Mesh(pageGeo, leftMat);
      leftPageMesh.position.set(-innerOffset, 0, -entry.record.depth / 2 + 0.004);
      leftPageMesh.rotation.y = -Math.PI / 2;
      entry.backCover.add(leftPageMesh);

      const rightPageMesh = new THREE.Mesh(pageGeo, rightMat);
      rightPageMesh.position.set(innerOffset, 0, -entry.record.depth / 2 + 0.004);
      rightPageMesh.rotation.y = Math.PI / 2;
      entry.frontCover.add(rightPageMesh);
    }

    if (entry.leftTex && entry.rightTex) {
      drawBookInnerCanvas(entry.leftTex.ctx, 256, 320, entry.record, 'left', lang, entry.pageSide);
      drawBookInnerCanvas(entry.rightTex.ctx, 256, 320, entry.record, 'right', lang, entry.pageSide);
      entry.leftTex.texture.needsUpdate = true;
      entry.rightTex.texture.needsUpdate = true;
    }
  };

  // Auto-derived zone collider for the entire bookcase when clicked from overview
  const shelfZoneHit = kit.createAutoHitbox(group, 'archive', [0.06, 0.06, 0.08]);
  hitMeshes.push(shelfZoneHit);

  let lastOpenedId: string | null = null;
  let lastLang: Lang = 'en';

  return {
    id: 'archive-shelf',
    zoneId: 'archive',
    group,
    hitMeshes,
    lights: [],
    getWorldBounds() {
      group.updateMatrixWorld(true);
      return new THREE.Box3().setFromObject(group);
    },
    getCameraAnchor(): CameraAnchor {
      // Derived mathematically from shelf position & rotation so moving shelf updates camera!
      group.updateMatrixWorld(true);
      const center = new THREE.Vector3(0, shelf.height * 0.50, 0).applyMatrix4(group.matrixWorld);
      const forward = new THREE.Vector3(0, 0, 1)
        .applyQuaternion(group.quaternion)
        .normalize();
      const pos = center.clone().addScaledVector(forward, 2.08).add(new THREE.Vector3(0, 0.06, 0));
      const look = center.clone().add(new THREE.Vector3(0, -0.02, 0));
      return { pos, look, fov: 44 };
    },
    getBookById(id: string) {
      return bookMap.get(id)?.record;
    },
    flipActiveBookPage() {
      if (!lastOpenedId) return;
      const entry = bookMap.get(lastOpenedId);
      if (!entry) return;
      entry.flipDir = 1;
      entry.flipProgress = 0.01;
      entry.pageSide = (entry.pageSide + 1) % 3;
      ensureBookPageTextures(entry, lastLang);
    },
    update(dt: number, elapsed: number, ctx: EntityUpdateContext) {
      lastLang = ctx.lang;
      if (ctx.activeBookId && ctx.activeBookId !== lastOpenedId) {
        const opened = bookMap.get(ctx.activeBookId);
        if (opened) ensureBookPageTextures(opened, ctx.lang);
      }
      lastOpenedId = ctx.activeBookId;

      for (const b of articulatedBooks) {
        const isTarget = ctx.activeBookId === b.record.id;
        const targetPull = isTarget ? 1 : 0;
        const speed = ctx.motionEnabled ? 3.4 : 18;
        b.pullProgress = THREE.MathUtils.lerp(b.pullProgress, targetPull, Math.min(1, dt * speed));
        if (Math.abs(b.pullProgress - targetPull) < 0.002) b.pullProgress = targetPull;

        const p = b.pullProgress;
        if (p <= 0.001) {
          b.pivot.position.copy(b.homePos);
          b.pivot.rotation.set(0, 0, 0);
          b.frontCover.rotation.y = 0;
          b.backCover.rotation.y = 0;
          b.midPage.visible = false;
          continue;
        }

        // 3-phase smooth choreography:
        // Phase 1 (0..0.38): slide smoothly out of shelf
        const pSlide = THREE.MathUtils.clamp(p / 0.38, 0, 1);
        const eSlide = pSlide * pSlide * (3 - 2 * pSlide);
        // Phase 2 (0.28..0.72): glide to center inspection pose & rotate 180 deg toward camera
        const pTurn = THREE.MathUtils.clamp((p - 0.28) / 0.44, 0, 1);
        const eTurn = pTurn * pTurn * (3 - 2 * pTurn);
        // Phase 3 (0.62..1.0): spread front & back covers ±70 deg revealing inner CanvasTexture pages
        const pOpen = THREE.MathUtils.clamp((p - 0.62) / 0.38, 0, 1);
        const eOpen = pOpen * pOpen * (3 - 2 * pOpen);

        const inspectX = -0.14; // offset slightly left so right-side Book Reader Drawer never blocks the 3D book!
        const inspectY = shelf.height * 0.54 + (ctx.motionEnabled ? Math.sin(elapsed * 2.1) * 0.012 : 0);
        const inspectZ = 0.86;

        const x = THREE.MathUtils.lerp(b.homePos.x, inspectX, eTurn);
        const y = THREE.MathUtils.lerp(b.homePos.y, inspectY, eTurn);
        const z = THREE.MathUtils.lerp(b.homePos.z, b.homePos.z + 0.32, eSlide) * (1 - eTurn) + inspectZ * eTurn;

        b.pivot.position.set(x, y, z);
        b.pivot.rotation.set(0.14 * eOpen, Math.PI * eTurn, 0);

        // Spread both covers outward so inner parchment pages & diagrams open directly toward viewer!
        const spreadAngle = 1.24 * eOpen; // ~71 deg per cover
        b.frontCover.rotation.y = spreadAngle;
        b.backCover.rotation.y = -spreadAngle;

        // Animated middle page flip
        if (b.flipDir !== 0 && pOpen > 0.7) {
          b.midPage.visible = true;
          b.flipProgress += dt * 2.6;
          if (b.flipProgress >= 1) {
            b.flipProgress = 0;
            b.flipDir = 0;
            b.midPage.visible = false;
          } else {
            const ease = b.flipProgress * b.flipProgress * (3 - 2 * b.flipProgress);
            b.midPage.rotation.y = THREE.MathUtils.lerp(spreadAngle * 0.85, -spreadAngle * 0.85, ease);
          }
        } else {
          b.midPage.visible = false;
        }
      }
    },
    dispose() {},
  };
}

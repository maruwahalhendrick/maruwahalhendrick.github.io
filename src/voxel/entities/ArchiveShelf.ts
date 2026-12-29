import * as THREE from 'three';
import { ATELIER_PARAMS } from '../params';
import type { BoxSpec, VoxelKit } from '../primitives';
import type { AtelierManifest, BookRecord, CameraAnchor, EntityUpdateContext, VoxelEntity } from '../types';
import type { Lang } from '../../types/content';

interface ArticulatedBook {
  record: BookRecord;
  pivot: THREE.Group;
  frontCover: THREE.Group;
  backCover: THREE.Group;
  midPage: THREE.Group;
  homePos: THREE.Vector3;
  instStart: number;
  instMats: THREE.Matrix4[];
  isPulled: boolean;
  pull: number;
  flip: number;
  flipping: boolean;
  spread: number;
  leftTex?: { ctx: CanvasRenderingContext2D; texture: THREE.CanvasTexture };
  rightTex?: { ctx: CanvasRenderingContext2D; texture: THREE.CanvasTexture };
}

export interface ArchiveShelfEntity extends VoxelEntity {
  flipActiveBookPage(): void;
  getBookById(id: string): BookRecord | undefined;
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number, maxY: number): number {
  let line = '';
  for (const w of text.split(' ')) {
    if (y > maxY) break;
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) { ctx.fillText(line, x, y); line = w; y += lh; }
    else line = test;
  }
  if (line && y <= maxY) { ctx.fillText(line, x, y); y += lh; }
  return y;
}

function drawBookPage(ctx: CanvasRenderingContext2D, w: number, h: number, book: BookRecord, side: 'left' | 'right', lang: Lang, spread: number): void {
  ctx.fillStyle = '#F4EFE3';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(14,43,26,0.16)';
  ctx.lineWidth = 2;
  ctx.strokeRect(12, 12, w - 24, h - 24);
  ctx.fillStyle = '#0E2B1A';
  ctx.font = 'bold 13px monospace';
  ctx.fillText(`${book.code} // ${book.date}`, 20, 32);
  ctx.fillStyle = '#086B3E';
  ctx.fillRect(20, 40, w - 40, 3);

  if (side === 'left') {
    ctx.fillStyle = '#0A180F';
    ctx.font = 'bold 17px Georgia, serif';
    let y = wrapText(ctx, book.title[lang], 20, 66, w - 42, 22, 140) + 6;
    ctx.fillStyle = '#0E2B1A';
    ctx.fillRect(20, y, w - 40, 26);
    ctx.fillStyle = '#DFBA78';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(book.headlineStat.slice(0, 28), 28, y + 17);
    ctx.fillStyle = '#29382E';
    ctx.font = '12px monospace';
    wrapText(ctx, book.summary[lang], 20, y + 42, w - 42, 17, h - 34);
    ctx.fillStyle = '#6B4815';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(`PAGE ${spread * 2 + 1}`, 20, h - 18);
  } else {
    ctx.fillStyle = '#6B4815';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(`FIG ${book.code} · ${book.diagramKind.toUpperCase()}`, 20, 60);
    const dx = 20, dy = 70, dw = w - 40, dh = 112;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(dx, dy, dw, dh);
    ctx.strokeStyle = '#0E2B1A';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(dx, dy, dw, dh);

    if (book.diagramKind === 'ram' || book.diagramKind === 'compare') {
      const vals = book.diagramKind === 'compare' ? [0.95, 0.78, 0.42, 0.88] : [0.82, 0.56, 0.48, 0.41];
      ['#086B3E', '#0E2B1A', '#B78946', '#158B55'].forEach((col, i) => {
        const bh = Math.round(vals[i] * (dh - 28));
        ctx.fillStyle = col;
        ctx.fillRect(dx + 18 + i * 44, dy + dh - 14 - bh, 28, bh);
      });
    } else if (book.diagramKind === 'three-layer') {
      ['L1 GUARD', 'L2 ZERO-RAM', 'L3 PROXY'].forEach((lbl, i) => {
        ctx.fillStyle = i === 1 ? '#B78946' : '#086B3E';
        ctx.fillRect(dx + 14, dy + 12 + i * 30, dw - 28, 22);
        ctx.fillStyle = '#F4EFE3';
        ctx.font = 'bold 11px monospace';
        ctx.fillText(lbl, dx + 22, dy + 27 + i * 30);
      });
    } else {
      ctx.strokeStyle = '#086B3E';
      ctx.strokeRect(dx + 14, dy + 14, dw - 28, 22);
      ctx.strokeRect(dx + 14, dy + 44, (dw - 36) / 2, 54);
      ctx.strokeRect(dx + 22 + (dw - 36) / 2, dy + 44, (dw - 36) / 2, 54);
      ctx.fillStyle = '#B78946';
      ctx.fillRect(dx + 20, dy + 20, 48, 10);
    }

    book.metrics.slice(0, 3).forEach((m, i) => {
      const my = dy + dh + 22 + i * 30;
      ctx.fillStyle = '#6B4815';
      ctx.font = '10px monospace';
      ctx.fillText(m.label[lang].toUpperCase().slice(0, 24), 20, my);
      ctx.fillStyle = '#0A180F';
      ctx.font = 'bold 13px monospace';
      ctx.fillText(m.value.slice(0, 24), 20, my + 14);
    });
    ctx.fillStyle = '#6B4815';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(`PAGE ${spread * 2 + 2}`, w - 74, h - 18);
  }
}

export function createArchiveShelf(kit: VoxelKit, manifest: AtelierManifest): ArchiveShelfEntity {
  const { shelf, palette } = ATELIER_PARAMS;
  const group = new THREE.Group();
  group.name = 'ArchiveBookshelf';
  group.position.set(...shelf.pos);
  group.rotation.y = shelf.rotY;

  const hitMeshes: THREE.Object3D[] = [];
  const books: ArticulatedBook[] = [];
  const bookMap = new Map<string, ArticulatedBook>();

  // 1. Static Oak Frame, Sticky Notes, Archive Boxes, Glass Herbarium & 4-Tube Rack
  const frame: BoxSpec[] = [
    [shelf.width, shelf.height, 0.05, 0, shelf.height / 2, -0.17, 0x4a301c],
    [0.08, shelf.height, shelf.depth, -0.72, shelf.height / 2, 0, 0x684226],
    [0.08, shelf.height, shelf.depth, 0.72, shelf.height / 2, 0, 0x7a4e2c],
    [shelf.width + 0.06, 0.07, shelf.depth + 0.04, 0, shelf.height - 0.03, 0.01, 0x845632],
    [shelf.width, 0.16, shelf.depth, 0, 0.08, 0, 0x603c22],
    [0.01, 0.16, 0.12, -0.765, 1.84, 0.06, 0xece0c2],
    [0.01, 0.12, 0.1, -0.765, 1.54, 0.02, 0xe2ce98],
    [0.34, 0.18, 0.28, -0.44, 2.34, -0.02, 0xb89c74],
    [0.36, 0.04, 0.3, -0.44, 2.43, -0.02, 0xccb288],
    [0.36, 0.18, 0.28, 0.34, 2.34, -0.02, 0xc2b6a4],
    [0.26, 0.05, 0.22, 0.34, 2.45, -0.02, 0x484a52],
    [0.16, 0.24, 0.16, 0.22, 1.82, 0.02, 0x98a8a2, { shininess: 120, opacity: 0.78 }],
    [0.12, 0.05, 0.12, 0.22, 1.95, 0.02, 0x94663e],
    [0.05, 0.14, 0.05, 0.22, 1.8, 0.02, 0x5c6c3e],
    [0.28, 0.05, 0.1, 0.48, 1.72, 0.03, 0x8e623e],
    [0.34, 0.24, 0.28, 0.44, 1.31, 0, 0xbca684],
    [0.36, 0.04, 0.3, 0.44, 1.44, 0, 0xccb694],
    [0.1, 0.035, 0.012, 0.44, 1.32, 0.145, 0x5c4832],
    // Lower shelves (non-interactive archival specimen & blueprint storage boxes — Tiers 3 & 4 retired!)
    [0.36, 0.26, 0.28, 0.42, 0.82, 0, 0x9e886c],
    [0.38, 0.24, 0.28, -0.34, 0.81, 0, 0xb29a78],
    [0.40, 0.04, 0.30, -0.34, 0.94, 0, 0xc4ae8a],
    [0.24, 0.18, 0.24, 0.04, 0.78, 0.02, 0x7c5838],
    [0.44, 0.22, 0.30, -0.36, 0.30, 0, 0x968064],
    [0.46, 0.04, 0.32, -0.36, 0.42, 0, 0xaa9476],
    [0.42, 0.22, 0.30, 0.34, 0.30, 0, 0x867258],
    [0.44, 0.04, 0.32, 0.34, 0.42, 0, 0x9a8468],
  ];
  for (const ty of shelf.tierYs) frame.push([1.38, 0.05, 0.38, 0, ty - 0.03, 0.01, 0x845632]);
  for (let i = 0; i < 4; i++) {
    const tx = 0.38 + i * 0.065;
    frame.push([0.032, 0.2, 0.032, tx, 1.82, 0.03, 0xc0d4d6, { shininess: 140, opacity: 0.8 }]);
    frame.push([0.026, 0.09, 0.026, tx, 1.77, 0.03, i === 2 ? 0xb2564e : 0x84a8a2]);
  }
  kit.addBoxes(group, frame);
  // Baked floor contact shadow under Archive Bookshelf
  kit.addBakedShadow(group, shelf.width + 0.26, shelf.depth + 0.34, 0.02, 0.012, 0.12, 'contact');

  // 2. Procedurally populate ALL 4 tiers: 1 single InstancedMesh for ALL 23 closed books (92 boxes -> 1 draw call!)
  //    plus lazy-shown articulated pivots ONLY when a book is actively pulled out!
  const closedMats: THREE.Matrix4[] = [];
  const closedCols: THREE.Color[] = [];
  const zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
  const tmpQ = new THREE.Quaternion();
  const tmpP = new THREE.Vector3();
  const tmpS = new THREE.Vector3();

  manifest.tiers.forEach((tier, tIdx) => {
    const py = shelf.tierYs[tIdx] ?? 0.19;
    let cx = -0.64;
    for (const rec of tier.books) {
      const bx = cx + rec.width / 2;
      cx += rec.width + shelf.bookGap;
      const homePos = new THREE.Vector3(bx, py + rec.height / 2, 0.04);

      const instStart = closedMats.length;
      const instSpecs: [number, number, number, number, number, number, number][] = [
        [rec.width, rec.height, 0.026, 0, 0, rec.depth / 2 - 0.013, rec.colorHex],
        [rec.width + 0.004, 0.022, 0.03, 0, rec.height * 0.32, rec.depth / 2 - 0.012, rec.accentHex],
        [rec.width + 0.004, 0.016, 0.03, 0, -rec.height * 0.32, rec.depth / 2 - 0.012, rec.accentHex],
        [rec.width * 0.96, rec.height * 0.98, rec.depth - 0.028, 0, 0, -0.014, rec.colorHex],
      ];
      const bookInstMats: THREE.Matrix4[] = [];
      for (const [w, h, d, ox, oy, oz, col] of instSpecs) {
        const m = new THREE.Matrix4().compose(tmpP.set(homePos.x + ox, homePos.y + oy, homePos.z + oz), tmpQ, tmpS.set(w, h, d));
        closedMats.push(m);
        closedCols.push(new THREE.Color(col));
        bookInstMats.push(m);
      }

      const pivot = new THREE.Group();
      pivot.userData.dynamic = true;
      pivot.position.copy(homePos);
      pivot.visible = false;
      kit.addBoxes(pivot, [
        [rec.width, rec.height, 0.026, 0, 0, rec.depth / 2 - 0.013, rec.colorHex],
        [rec.width + 0.004, 0.022, 0.03, 0, rec.height * 0.32, rec.depth / 2 - 0.012, rec.accentHex],
        [rec.width + 0.004, 0.016, 0.03, 0, -rec.height * 0.32, rec.depth / 2 - 0.012, rec.accentHex],
      ]);

      const frontCover = new THREE.Group();
      frontCover.position.set(-rec.width / 2 + 0.008, 0, rec.depth / 2 - 0.014);
      kit.addBoxes(frontCover, [
        [0.018, rec.height, rec.depth, 0, 0, -rec.depth / 2, rec.colorHex],
        [Math.max(0.012, rec.width * 0.42), rec.height - 0.024, rec.depth - 0.026, rec.width * 0.22, 0, -rec.depth / 2 + 0.004, palette.parchment],
      ]);
      pivot.add(frontCover);

      const backCover = new THREE.Group();
      backCover.position.set(rec.width / 2 - 0.008, 0, rec.depth / 2 - 0.014);
      kit.addBoxes(backCover, [
        [0.018, rec.height, rec.depth, 0, 0, -rec.depth / 2, rec.colorHex],
        [Math.max(0.012, rec.width * 0.42), rec.height - 0.024, rec.depth - 0.026, -rec.width * 0.22, 0, -rec.depth / 2 + 0.004, palette.parchmentLight],
      ]);
      pivot.add(backCover);

      const midPage = new THREE.Group();
      midPage.position.set(0, 0, rec.depth / 2 - 0.02);
      kit.addBox(midPage, 0.006, rec.height - 0.03, rec.depth - 0.035, 0, 0, -(rec.depth - 0.035) / 2, 0xfbf7ec, { castShadow: false });
      midPage.visible = false;
      pivot.add(midPage);
      group.add(pivot);

      const hit = new THREE.Mesh(kit.unitBox, kit.trackMaterial(new THREE.MeshBasicMaterial({ visible: false })));
      hit.position.copy(homePos);
      hit.scale.set(rec.width + 0.016, rec.height + 0.016, rec.depth + 0.04);
      hit.userData = { hitType: 'book', zoneId: 'archive', bookId: rec.id, code: rec.code };
      group.add(hit);
      hitMeshes.push(hit);

      const entry: ArticulatedBook = {
        record: rec, pivot, frontCover, backCover, midPage, homePos,
        instStart, instMats: bookInstMats, isPulled: false, pull: 0, flip: 0, flipping: false, spread: 0,
      };
      books.push(entry);
      bookMap.set(rec.id, entry);
    }
  });

  const closedBooksInst = kit.trackInstanced(
    new THREE.InstancedMesh(
      kit.unitBox,
      kit.trackMaterial(new THREE.MeshLambertMaterial({ color: 0xffffff })),
      Math.max(1, closedMats.length)
    )
  );
  closedBooksInst.userData.dynamic = true;
  closedBooksInst.castShadow = true;
  closedBooksInst.receiveShadow = true;
  for (let i = 0; i < closedMats.length; i++) {
    closedBooksInst.setMatrixAt(i, closedMats[i]);
    closedBooksInst.setColorAt(i, closedCols[i]);
  }
  closedBooksInst.instanceMatrix.needsUpdate = true;
  if (closedBooksInst.instanceColor) closedBooksInst.instanceColor.needsUpdate = true;
  closedBooksInst.computeBoundingSphere();
  group.add(closedBooksInst);

  const ensurePages = (e: ArticulatedBook, lang: Lang) => {
    if (!e.leftTex) {
      e.leftTex = kit.createCanvasTexture(256, 320);
      e.rightTex = kit.createCanvasTexture(256, 320);
      const geo = kit.trackGeometry(new THREE.PlaneGeometry(e.record.depth - 0.032, e.record.height - 0.032));
      const off = Math.max(0.012, e.record.width * 0.42) * 0.5 + e.record.width * 0.22 + 0.004;
      const lp = new THREE.Mesh(geo, kit.trackMaterial(new THREE.MeshBasicMaterial({ map: e.leftTex.texture, side: THREE.DoubleSide })));
      lp.position.set(-off, 0, -e.record.depth / 2 + 0.004);
      lp.rotation.y = -Math.PI / 2;
      e.backCover.add(lp);
      const rp = new THREE.Mesh(geo, kit.trackMaterial(new THREE.MeshBasicMaterial({ map: e.rightTex.texture, side: THREE.DoubleSide })));
      rp.position.set(off, 0, -e.record.depth / 2 + 0.004);
      rp.rotation.y = Math.PI / 2;
      e.frontCover.add(rp);
    }
    if (e.leftTex && e.rightTex) {
      drawBookPage(e.leftTex.ctx, 256, 320, e.record, 'left', lang, e.spread);
      drawBookPage(e.rightTex.ctx, 256, 320, e.record, 'right', lang, e.spread);
      e.leftTex.texture.needsUpdate = true;
      e.rightTex.texture.needsUpdate = true;
    }
  };

  hitMeshes.push(kit.createAutoHitbox(group, 'archive', [0.06, 0.06, 0.08]));

  let lastOpened: string | null = null;
  let lastLang: Lang = 'en';

  return {
    id: 'archive-shelf',
    zoneId: 'archive',
    group,
    hitMeshes,
    lights: [],
    getWorldBounds() { group.updateMatrixWorld(true); return new THREE.Box3().setFromObject(group); },
    getCameraAnchor(): CameraAnchor {
      group.updateMatrixWorld(true);
      const center = new THREE.Vector3(0, shelf.height * 0.5, 0).applyMatrix4(group.matrixWorld);
      const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(group.quaternion).normalize();
      return { pos: center.clone().addScaledVector(fwd, 2.08).add(new THREE.Vector3(0, 0.06, 0)), look: center.clone().add(new THREE.Vector3(0, -0.02, 0)), fov: 44 };
    },
    getBookById: (id) => bookMap.get(id)?.record,
    flipActiveBookPage() {
      const e = lastOpened ? bookMap.get(lastOpened) : undefined;
      if (!e) return;
      e.flipping = true;
      e.flip = 0.01;
      e.spread = (e.spread + 1) % 3;
      ensurePages(e, lastLang);
    },
    update(dt: number, elapsed: number, ctx: EntityUpdateContext) {
      lastLang = ctx.lang;
      if (ctx.activeBookId && ctx.activeBookId !== lastOpened) {
        const opened = bookMap.get(ctx.activeBookId);
        if (opened) ensurePages(opened, ctx.lang);
      }
      lastOpened = ctx.activeBookId;

      let instDirty = false;
      for (const b of books) {
        const tgt = ctx.activeBookId === b.record.id ? 1 : 0;
        b.pull = THREE.MathUtils.lerp(b.pull, tgt, Math.min(1, dt * (ctx.motionEnabled ? 3.4 : 18)));
        if (Math.abs(b.pull - tgt) < 0.002) b.pull = tgt;
        const p = b.pull;
        if (p <= 0.001) {
          if (b.isPulled) {
            b.isPulled = false;
            b.pivot.visible = false;
            b.pivot.position.copy(b.homePos);
            b.pivot.rotation.set(0, 0, 0);
            for (let k = 0; k < b.instMats.length; k++) closedBooksInst.setMatrixAt(b.instStart + k, b.instMats[k]);
            instDirty = true;
          }
          continue;
        }
        if (!b.isPulled) {
          b.isPulled = true;
          b.pivot.visible = true;
          for (let k = 0; k < b.instMats.length; k++) closedBooksInst.setMatrixAt(b.instStart + k, zeroMat);
          instDirty = true;
        }

        const smooth = (x: number) => x * x * (3 - 2 * x);
        const eSlide = smooth(THREE.MathUtils.clamp(p / 0.38, 0, 1));
        const eTurn = smooth(THREE.MathUtils.clamp((p - 0.28) / 0.44, 0, 1));
        const eOpen = smooth(THREE.MathUtils.clamp((p - 0.62) / 0.38, 0, 1));

        b.pivot.position.set(
          THREE.MathUtils.lerp(b.homePos.x, -0.14, eTurn),
          THREE.MathUtils.lerp(b.homePos.y, shelf.height * 0.54 + (ctx.motionEnabled ? Math.sin(elapsed * 2.1) * 0.012 : 0), eTurn),
          THREE.MathUtils.lerp(b.homePos.z, b.homePos.z + 0.32, eSlide) * (1 - eTurn) + 0.86 * eTurn
        );
        b.pivot.rotation.set(0.14 * eOpen, Math.PI * eTurn, 0);
        const ang = 1.24 * eOpen;
        b.frontCover.rotation.y = ang;
        b.backCover.rotation.y = -ang;

        if (b.flipping && eOpen > 0.7) {
          b.midPage.visible = true;
          b.flip += dt * 2.6;
          if (b.flip >= 1) { b.flip = 0; b.flipping = false; b.midPage.visible = false; }
          else b.midPage.rotation.y = THREE.MathUtils.lerp(ang * 0.85, -ang * 0.85, smooth(b.flip));
        } else b.midPage.visible = false;
      }
      if (instDirty) closedBooksInst.instanceMatrix.needsUpdate = true;
    },
    dispose() {},
  };
}

import { useEffect, useRef } from 'react';

interface MonolithCanvasProps {
  cameraProgressRef: React.MutableRefObject<number>;
  mouseRef: React.MutableRefObject<{ x: number; y: number }>;
  reducedMotion: boolean;
}

function mulberry32(seed: number) {
  let a = seed;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function MonolithCanvas({
  cameraProgressRef,
  mouseRef,
  reducedMotion,
}: MonolithCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rng = mulberry32(77123);
    const stipples = Array.from({ length: 1300 }, () => ({
      u: rng(),
      v: rng(),
      r: 0.6 + rng() * 1.1,
      a: 0.14 + rng() * 0.42,
    }));
    const mistPuffs = Array.from({ length: 16 }, () => ({
      x: rng(),
      y: 0.48 + rng() * 0.22,
      rx: 220 + rng() * 300,
      ry: 40 + rng() * 56,
      speed: 0.003 + rng() * 0.0055,
      alpha: 0.12 + rng() * 0.14,
    }));

    let W = 0;
    let H = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let visible = true;
    let rafId = 0;
    let smoothMx = 0;
    let smoothMy = 0;

    const resize = () => {
      W = canvas.clientWidth || window.innerWidth;
      H = canvas.clientHeight || window.innerHeight;
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
      },
      { threshold: 0.01 }
    );
    io.observe(canvas);

    function drawSovereignMonolith(
      cx: number,
      horizonY: number,
      s: number,
      isRefl: boolean,
      t: number
    ) {
      if (!ctx) return;
      ctx.save();
      ctx.translate(cx, horizonY);
      if (isRefl) {
        ctx.scale(1, -0.52);
        ctx.globalAlpha = 0.34;
      }

      // Sweeping dark forest-obsidian monolithic silhouette
      const cloak = ctx.createLinearGradient(0, -345 * s, 0, 0);
      cloak.addColorStop(0, '#184028');
      cloak.addColorStop(0.42, '#0D2617');
      cloak.addColorStop(1, '#05130A');
      ctx.fillStyle = cloak;
      ctx.beginPath();
      ctx.moveTo(-215 * s, 0);
      ctx.quadraticCurveTo(-152 * s, -124 * s, -112 * s, -156 * s);
      ctx.lineTo(-42 * s, -342 * s);
      ctx.lineTo(42 * s, -342 * s);
      ctx.lineTo(112 * s, -156 * s);
      ctx.quadraticCurveTo(152 * s, -124 * s, 215 * s, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(235, 228, 210, 0.24)';
      ctx.lineWidth = 1.25;
      ctx.stroke();

      // Inner faceted architectural spire
      const inner = ctx.createLinearGradient(-42 * s, -326 * s, 52 * s, -24 * s);
      inner.addColorStop(0, '#1F5234');
      inner.addColorStop(0.5, '#0C2315');
      inner.addColorStop(1, '#05120A');
      ctx.fillStyle = inner;
      ctx.beginPath();
      ctx.moveTo(-29 * s, -326 * s);
      ctx.lineTo(29 * s, -326 * s);
      ctx.lineTo(94 * s, -36 * s);
      ctx.lineTo(-94 * s, -36 * s);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(183, 137, 70, 0.44)';
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // Halftone stipple shading across spire
      if (!isRefl) {
        ctx.save();
        ctx.clip();
        for (let i = 0; i < 820; i++) {
          const p = stipples[i];
          const px = (p.u - 0.5) * 190 * s;
          const py = -326 * s + p.v * 294 * s;
          ctx.fillStyle =
            p.u > 0.52
              ? `rgba(235, 228, 210, ${p.a * 0.14})`
              : `rgba(4, 14, 8, ${p.a * 0.48})`;
          ctx.fillRect(px, py, p.r * 1.4, p.r * 1.4);
        }
        ctx.restore();
      }

      // Refined low stepped plinth at waterline
      [
        { w: 196 * s, h: 13 * s, y: -35 * s, c: '#112E1C' },
        { w: 238 * s, h: 12 * s, y: -22 * s, c: '#0B2013' },
        { w: 286 * s, h: 10 * s, y: -10 * s, c: '#07160C' },
      ].forEach((st) => {
        ctx.fillStyle = st.c;
        ctx.fillRect(-st.w / 2, st.y, st.w, st.h);
        ctx.strokeStyle = 'rgba(235, 228, 210, 0.16)';
        ctx.lineWidth = 0.8;
        ctx.strokeRect(-st.w / 2, st.y, st.w, st.h);
      });

      // Precision Brass Astrolabe Core
      ctx.save();
      ctx.translate(0, -184 * s);
      const brass = ctx.createLinearGradient(-60 * s, -60 * s, 60 * s, 60 * s);
      brass.addColorStop(0, '#F0CF8E');
      brass.addColorStop(0.5, '#B78946');
      brass.addColorStop(1, '#634218');

      const glow = ctx.createRadialGradient(0, 0, 8, 0, 0, 84 * s);
      glow.addColorStop(0, 'rgba(8, 107, 62, 0.58)');
      glow.addColorStop(1, 'rgba(8, 107, 62, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 84 * s, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = brass;
      ctx.lineWidth = 2.6 * s;
      ctx.beginPath();
      ctx.arc(0, 0, 58 * s, 0, Math.PI * 2);
      ctx.stroke();

      for (let k = 0; k < 36; k++) {
        const ang = (k / 36) * Math.PI * 2;
        const r1 = k % 3 === 0 ? 49 * s : 53 * s;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
        ctx.lineTo(Math.cos(ang) * 58 * s, Math.sin(ang) * 58 * s);
        ctx.strokeStyle = 'rgba(235, 228, 210, 0.36)';
        ctx.lineWidth = 0.9;
        ctx.stroke();
      }

      ctx.save();
      ctx.rotate(reducedMotion ? 0.3 : t * 0.16);
      ctx.strokeStyle = brass;
      ctx.lineWidth = 1.6 * s;
      ctx.beginPath();
      ctx.ellipse(0, 0, 54 * s, 21 * s, 0.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.rotate(reducedMotion ? -0.5 : -t * 0.28);
      ctx.beginPath();
      ctx.ellipse(0, 0, 54 * s, 21 * s, -0.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      const core = ctx.createRadialGradient(-4 * s, -4 * s, 1, 0, 0, 15 * s);
      core.addColorStop(0, '#9AF2C4');
      core.addColorStop(0.45, '#086B3E');
      core.addColorStop(1, '#04170D');
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(0, 0, 15 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = brass;
      ctx.lineWidth = 1.8 * s;
      ctx.stroke();

      ctx.fillStyle = brass;
      ctx.beginPath();
      ctx.arc(-62 * s, 82 * s, 4.5 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(62 * s, 82 * s, 4.5 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.restore();
    }

    const render = (now: number) => {
      if (visible) {
        const t = now * 0.001;
        const cam = reducedMotion ? 0 : cameraProgressRef.current;
        smoothMx += (mouseRef.current.x - smoothMx) * 0.06;
        smoothMy += (mouseRef.current.y - smoothMy) * 0.06;

        ctx.clearRect(0, 0, W, H);
        const horizonY = Math.round(H * (0.685 - cam * 0.04));
        const cx = W * 0.5 + smoothMx * 14;
        const baseScale = Math.min(W / 1280, H / 780) * 1.04;
        const s = baseScale * (1 + cam * 0.16);

        // 1. Soft diffused warm archival mist band (zero hard circles!)
        const mistFade = Math.max(0.2, 1 - cam * 0.65);
        const mistBand = ctx.createLinearGradient(0, horizonY - 140, 0, horizonY);
        mistBand.addColorStop(0, 'rgba(235, 228, 210, 0)');
        mistBand.addColorStop(0.65, `rgba(235, 228, 210, ${0.42 * mistFade})`);
        mistBand.addColorStop(1, `rgba(223, 215, 195, ${0.72 * mistFade})`);
        ctx.fillStyle = mistBand;
        ctx.fillRect(0, horizonY - 140, W, 140);

        mistPuffs.forEach((m) => {
          const px = ((m.x + (reducedMotion ? 0 : t * m.speed)) % 1.35 - 0.17) * W;
          const py = horizonY - (0.7 - m.y) * H * 0.42;
          ctx.save();
          ctx.translate(px, py);
          ctx.scale(1, m.ry / m.rx);
          const g = ctx.createRadialGradient(0, 0, 1, 0, 0, m.rx);
          g.addColorStop(0, `rgba(244, 239, 227, ${m.alpha * mistFade})`);
          g.addColorStop(0.55, `rgba(235, 228, 210, ${m.alpha * 0.45 * mistFade})`);
          g.addColorStop(1, 'rgba(235, 228, 210, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(0, 0, m.rx, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });

        // 2. Deep Forest-Emerald Reflective Water Floor
        const water = ctx.createLinearGradient(0, horizonY, 0, H);
        water.addColorStop(0, '#0E2D1B');
        water.addColorStop(0.45, '#092013');
        water.addColorStop(1, '#05120A');
        ctx.fillStyle = water;
        ctx.fillRect(0, horizonY, W, H - horizonY);

        // 3. Clipped Water Reflection + Ripples + Copper Glints + Halftone Dots
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, horizonY, W, H - horizonY);
        ctx.clip();
        drawSovereignMonolith(cx, horizonY + 4, s, true, t);

        for (let y = horizonY + 3; y < H; y += 4) {
          const d = (y - horizonY) / Math.max(1, H - horizonY);
          const wave = reducedMotion ? 0 : Math.sin(y * 0.14 - t * 1.6) * (4 + d * 15);
          ctx.fillStyle = `rgba(235, 228, 210, ${(1 - d) * 0.085})`;
          ctx.fillRect(cx - 220 * s + wave, y, 440 * s * (1 - d * 0.25), 1.2);
          if (y % 28 === 3 && d < 0.72) {
            const gx = cx + Math.sin(y * 1.6 + (reducedMotion ? 0 : t * 0.5)) * 250 * s;
            ctx.fillStyle = `rgba(183, 137, 70, ${(1 - d) * 0.28})`;
            ctx.fillRect(gx, y, 22 + Math.sin(t + y) * 8, 1.5);
          }
        }
        ctx.fillStyle = 'rgba(235, 228, 210, 0.055)';
        for (let i = 0; i < 400; i++) {
          const p = stipples[i];
          ctx.fillRect(p.u * W, horizonY + p.v * (H - horizonY), 1.5, 1.5);
        }
        ctx.restore();

        // 4. Illuminated Waterline Seam
        const seam = ctx.createLinearGradient(0, 0, W, 0);
        seam.addColorStop(0, 'rgba(235,228,210,0.04)');
        seam.addColorStop(0.5, 'rgba(235,228,210,0.48)');
        seam.addColorStop(1, 'rgba(235,228,210,0.04)');
        ctx.fillStyle = seam;
        ctx.fillRect(0, horizonY, W, 1.2);

        // 5. Foreground Sovereign Monolith (physically occluding backdrop typography!)
        drawSovereignMonolith(cx, horizonY + 2 - cam * 18, s, false, t);
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(render);
      }
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      io.disconnect();
    };
  }, [cameraProgressRef, mouseRef, reducedMotion]);

  return <canvas ref={canvasRef} className="mh-monolith-canvas" aria-hidden="true" />;
}

import { useEffect, useRef } from 'react';
import { seeded } from '../art/pixel';

interface Star {
  x: number;
  y: number;
  sp: number;
  ph: number;
  big: boolean;
}
interface Tree {
  x: number;
  h: number;
  w: number;
}
interface Spark {
  x: number;
  vy: number;
  ph: number;
  life: number;
}

const W = 192;
const H = 108;

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
function mix(c1: [number, number, number], c2: [number, number, number], t: number): string {
  return `rgb(${Math.round(lerp(c1[0], c2[0], t))},${Math.round(lerp(c1[1], c2[1], t))},${Math.round(lerp(c1[2], c2[2], t))})`;
}

function drawTriangle(ctx: CanvasRenderingContext2D, cx: number, baseY: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  for (let i = 0; i < h; i++) {
    const half = Math.round((i / h) * (w / 2));
    ctx.fillRect(Math.round(cx - half), Math.round(baseY - h + i), half * 2 + 1, 1);
  }
}

/** Low-res animated pixel night scene behind the title screen. */
export function MenuBackdrop() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d')!;
    canvas.width = W;
    canvas.height = H;
    ctx.imageSmoothingEnabled = false;

    const stars: Star[] = Array.from({ length: 58 }, (_, i) => {
      const r = seeded(i * 13 + 7);
      return {
        x: Math.floor(r() * W),
        y: Math.floor(r() * 64),
        sp: 0.6 + r() * 2.4,
        ph: r() * 6.28,
        big: r() > 0.88,
      };
    });
    const farTrees: Tree[] = Array.from({ length: 27 }, (_, i) => {
      const r = seeded(i * 31 + 3);
      return { x: i * 8 + Math.floor(r() * 6) - 2, h: 9 + Math.floor(r() * 10), w: 6 };
    });
    const nearTrees: Tree[] = Array.from({ length: 17 }, (_, i) => {
      const r = seeded(i * 53 + 11);
      return { x: i * 13 + Math.floor(r() * 8) - 4, h: 16 + Math.floor(r() * 16), w: 10 };
    });
    const grass: [number, number][] = Array.from({ length: 46 }, (_, i) => {
      const r = seeded(i * 71 + 5);
      return [Math.floor(r() * W), 99 + Math.floor(r() * 8)];
    });
    const sparks: Spark[] = Array.from({ length: 9 }, (_, i) => {
      const r = seeded(i * 97 + 1);
      return { x: (r() * 2 - 1) * 4, vy: 5 + r() * 7, ph: r() * 6.28, life: r() * 2.4 };
    });

    const skyTop: [number, number, number] = [5, 9, 13];
    const skyMid: [number, number, number] = [11, 20, 24];
    const skyHorizon: [number, number, number] = [22, 38, 32];

    let raf = 0;
    const start = performance.now();

    const draw = (now: number) => {
      const t = (now - start) / 1000;

      // sky bands (chunky pixel bands)
      for (let y = 0; y < 84; y += 4) {
        const k = y / 84;
        let col: string;
        if (k < 0.55) col = mix(skyTop, skyMid, k / 0.55);
        else col = mix(skyMid, skyHorizon, (k - 0.55) / 0.45);
        ctx.fillStyle = col;
        ctx.fillRect(0, y, W, 4);
      }

      // stars
      for (const s of stars) {
        const a = 0.3 + 0.7 * Math.abs(Math.sin(t * s.sp + s.ph));
        ctx.fillStyle = `rgba(205,220,200,${a.toFixed(3)})`;
        ctx.fillRect(s.x, s.y, s.big && a > 0.6 ? 2 : 1, s.big && a > 0.6 ? 2 : 1);
      }

      // moon with a soft halo and a bite taken out of it
      const moonX = 150;
      const moonY = 23;
      const halo = ctx.createRadialGradient(moonX, moonY, 4, moonX, moonY, 30);
      halo.addColorStop(0, 'rgba(210,225,200,0.20)');
      halo.addColorStop(1, 'rgba(210,225,200,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(moonX - 32, moonY - 32, 64, 64);
      ctx.fillStyle = '#d8dcc2';
      ctx.beginPath();
      ctx.arc(moonX, moonY, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#121d19';
      ctx.beginPath();
      ctx.arc(moonX + 4, moonY - 2, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#bfc6a6';
      ctx.fillRect(moonX - 6, moonY + 2, 2, 2);
      ctx.fillRect(moonX - 3, moonY - 4, 1, 1);

      // far treeline
      for (const tr of farTrees) {
        drawTriangle(ctx, tr.x, 86, tr.w, tr.h, '#0d1914');
      }
      // mist band at the horizon
      ctx.fillStyle = 'rgba(140,175,155,0.06)';
      ctx.fillRect(0, 80, W, 4);
      ctx.fillRect(0, 84, W, 4);

      // near trees
      for (const tr of nearTrees) {
        ctx.fillStyle = '#060d0a';
        ctx.fillRect(tr.x - 1, 96 - 5, 3, 5);
        drawTriangle(ctx, tr.x, 98, tr.w, tr.h, '#07100c');
      }

      // ground
      ctx.fillStyle = '#060b08';
      ctx.fillRect(0, 96, W, H - 96);
      for (const [gx, gy] of grass) {
        const flick = 0.35 + 0.25 * Math.sin(t * 1.3 + gx * 0.7);
        ctx.fillStyle = `rgba(60,95,70,${flick.toFixed(3)})`;
        ctx.fillRect(gx, gy, 1, 1);
      }

      // fog bands drifting across
      for (let k = 0; k < 3; k++) {
        const y = 76 + k * 7;
        const span = W + 80;
        const off = ((t * (5 + k * 3) + k * 47) % span) - 40;
        ctx.fillStyle = `rgba(150,182,165,${(0.075 - k * 0.016).toFixed(3)})`;
        ctx.fillRect(off, y, 64 + k * 16, 3);
        ctx.fillRect(off - span, y, 64 + k * 16, 3);
      }

      // campfire glow
      const fx = 96;
      const fy = 100;
      const flick = 1 + Math.sin(t * 7.1) * 0.05 + Math.sin(t * 13.7) * 0.035;
      const glow = ctx.createRadialGradient(fx, fy - 2, 1, fx, fy - 2, 34 * flick);
      glow.addColorStop(0, 'rgba(255,160,70,0.42)');
      glow.addColorStop(0.5, 'rgba(255,140,55,0.14)');
      glow.addColorStop(1, 'rgba(255,140,55,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(fx - 40, fy - 44, 80, 58);

      // logs
      ctx.fillStyle = '#2a1d14';
      ctx.fillRect(fx - 7, fy - 1, 14, 2);
      ctx.fillRect(fx - 4, fy - 3, 8, 2);
      ctx.fillStyle = '#4a3626';
      ctx.fillRect(fx - 6, fy - 2, 4, 1);
      ctx.fillRect(fx + 2, fy - 2, 4, 1);

      // flame (3-frame pixel flicker)
      const frame = Math.floor(t * 7) % 3;
      const sway = [0, 1, -1][frame];
      ctx.fillStyle = '#ff9a4a';
      ctx.fillRect(fx - 4, fy - 6, 8, 4);
      ctx.fillRect(fx - 3 + sway, fy - 9, 6, 4);
      ctx.fillRect(fx - 2 + sway, fy - 12, 4, 4);
      ctx.fillStyle = '#ffd27a';
      ctx.fillRect(fx - 2, fy - 5, 4, 3);
      ctx.fillRect(fx - 1 + sway, fy - 8, 3, 4);
      ctx.fillStyle = '#fff3c4';
      ctx.fillRect(fx - 1, fy - 4, 2, 2);
      ctx.fillRect(fx + sway, fy - 7, 1, 2);
      if (frame === 1) {
        ctx.fillStyle = '#ff9a4a';
        ctx.fillRect(fx + sway * 2, fy - 15, 1, 2);
      }

      // sparks
      ctx.fillStyle = '#ffb454';
      for (const s of sparks) {
        s.life += 0.016;
        if (s.life > 2.4) s.life = 0;
        const p = s.life / 2.4;
        const px = fx + s.x + Math.sin(t * 2 + s.ph) * 3;
        const py = fy - 8 - p * (16 + s.vy);
        ctx.globalAlpha = Math.max(0, 1 - p);
        ctx.fillRect(Math.round(px), Math.round(py), 1, 1);
        ctx.globalAlpha = 1;
      }

      // vignette
      const vig = ctx.createRadialGradient(W / 2, H * 0.52, 30, W / 2, H * 0.52, 118);
      vig.addColorStop(0, 'rgba(2,5,3,0)');
      vig.addColorStop(0.7, 'rgba(2,5,3,0.22)');
      vig.addColorStop(1, 'rgba(2,5,3,0.72)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  return <canvas ref={ref} className="menu-backdrop" aria-hidden="true" />;
}

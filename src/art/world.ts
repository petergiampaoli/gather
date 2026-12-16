import type { CharacterPalette } from '../game/types';
import { MASTER_PALETTE, Px, seeded, shiftRows, type Grid, type Palette } from './pixel';

export interface WorldSpriteDef {
  frames: string[][];
  palette: Palette;
  /** milliseconds per frame for animation (undefined = static) */
  frameMs?: number;
}

/* ------------------------------------------------------------------ */
/*  Procedural world sprites                                           */
/* ------------------------------------------------------------------ */

function buildPine(seed: number, tall: boolean): string[] {
  const W = 24;
  const H = tall ? 38 : 34;
  const p = new Px(W, H);
  const rand = seeded(seed);
  // trunk
  for (let y = H - 8; y < H; y++) {
    p.set(11, y, '7');
    p.set(12, y, '7');
    p.set(13, y, '6');
    if (y >= H - 2) {
      p.set(10, y, '6');
      p.set(14, y, '6');
    }
  }
  const tiers = tall
    ? [
        { top: 0, bottom: 12, half: 5 },
        { top: 7, bottom: 22, half: 8 },
        { top: 15, bottom: H - 6, half: 11 },
      ]
    : [
        { top: 2, bottom: 13, half: 5 },
        { top: 8, bottom: 22, half: 8 },
        { top: 15, bottom: H - 6, half: 10 },
      ];
  for (const t of tiers) {
    for (let y = t.top; y <= t.bottom; y++) {
      const f = (y - t.top) / (t.bottom - t.top);
      const half = Math.max(0, Math.round(f * t.half));
      const x0 = Math.round(11.5 - half);
      const x1 = Math.round(11.5 + half);
      for (let x = x0; x <= x1; x++) {
        const rel = half === 0 ? 0 : (x - 11.5) / half;
        let ch: string;
        if (rel < -0.2) ch = '4';
        else if (rel < 0.42) ch = '3';
        else ch = '2';
        // dappled highlights on the lit side
        if (rel < -0.45 && rand() < 0.28) ch = '5';
        // dark underside at tier bottom
        if (y === t.bottom) ch = rel < 0.1 ? '3' : '2';
        if (x === x1) ch = '1';
        p.set(x, y, ch);
      }
    }
  }
  return p.toGrid();
}

function buildBush(withBerries: boolean): string[] {
  const p = new Px(16, 11);
  p.ellipse(7.5, 6, 6.6, 4.2, '3');
  p.ellipse(11.8, 7, 3.4, 2.4, '2');
  p.ellipse(5.8, 4.8, 4.3, 2.8, '4');
  p.ellipse(4.3, 3.7, 2, 1.3, '5');
  p.hline(4, 12, 10, '2');
  p.set(9, 5, '4');
  p.set(12, 5, '3');
  if (withBerries) {
    for (const [x, y] of [
      [5, 5],
      [8, 4],
      [10, 7],
      [6, 8],
      [12, 6],
    ] as const) {
      p.set(x, y, 'f');
      p.set(x, y + 1, 'e');
    }
  }
  return p.toGrid();
}

function buildRock(): string[] {
  const p = new Px(14, 10);
  p.ellipse(7, 6.4, 6.3, 3.4, 'm');
  p.ellipse(6.6, 5.4, 5.2, 3.1, 'k');
  p.ellipse(5, 4.1, 2.6, 1.6, 'l');
  p.ellipse(10, 6.6, 2.7, 1.6, 'm');
  p.set(3, 5, 'l');
  return p.toGrid();
}

function buildStump(): string[] {
  const p = new Px(12, 9);
  p.rect(3, 3, 6, 5, '7');
  p.rect(3, 7, 1, 2, '6');
  p.rect(8, 7, 1, 2, '6');
  p.hline(2, 9, 8, '6');
  p.ellipse(5.5, 3.4, 3.4, 1.8, '9');
  p.ellipse(5.5, 3.2, 2, 1, '8');
  p.set(5, 3, '9');
  p.set(8, 4, '6');
  return p.toGrid();
}

function buildGarden(): string[] {
  const p = new Px(30, 16);
  const cx = 14.5;
  const cy = 7.5;
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 30; x++) {
      const d = Math.abs(x - cx) / 14 + Math.abs(y - cy) / 7;
      if (d <= 1) {
        let ch = '6';
        if ((y + 1) % 3 === 0) ch = '7';
        if (d > 0.86) ch = '7';
        p.set(x, y, ch);
      }
    }
  }
  const sprouts: [number, number][] = [
    [6, 7],
    [10, 6],
    [14, 5],
    [18, 6],
    [22, 7],
    [8, 9],
    [12, 9],
    [16, 9],
    [20, 8],
    [10, 11],
    [14, 11],
    [18, 11],
  ];
  for (const [x, y] of sprouts) {
    p.set(x, y, '4');
    p.set(x, y - 1, '5');
    if ((x + y) % 2 === 0) p.set(x + 1, y - 1, '4');
  }
  return p.toGrid();
}

function buildTent(): string[] {
  const W = 46;
  const H = 34;
  const p = new Px(W, H);
  const apexX = 22;
  const apexY = 3;
  const baseY = 30;
  // ground shadow
  p.ellipse(23, 31, 20, 2.3, '0');
  // canvas body
  for (let y = apexY; y <= baseY; y++) {
    const f = (y - apexY) / (baseY - apexY);
    const half = f * 21;
    const x0 = Math.round(apexX - half);
    const x1 = Math.round(apexX + half);
    for (let x = x0; x <= x1; x++) {
      const dx = x - apexX;
      let ch: string;
      if (dx <= 0) ch = dx > -half * 0.3 ? 'q' : 'p';
      else ch = dx < half * 0.25 ? 'p' : 'o';
      // canvas seams — a few diagonal stitches
      if (dx < 0 && Math.abs(dx) > 2 && (y + Math.abs(dx)) % 7 === 0) ch = 'o';
      if (dx > 0 && dx > 2 && (y + dx) % 8 === 0) ch = 'r';
      if (y === baseY) ch = 'r';
      p.set(x, y, ch);
    }
    p.set(x0, y, 'r');
    p.set(x1, y, 'r');
  }
  // bright ridge line
  for (let y = apexY; y <= baseY - 1; y++) p.set(apexX - 1, y, 'd');
  // dark entrance opening
  for (let y = 15; y <= baseY; y++) {
    const f = (y - 15) / (baseY - 15);
    const half = Math.round(f * 5.6);
    for (let x = apexX - half; x <= apexX + half; x++) p.set(x, y, '0');
    p.set(apexX - half, y, 'r');
    p.set(apexX + half, y, 'r');
    if (y >= baseY - 2) p.set(apexX, y, '1');
  }
  for (let y = 17; y <= baseY; y++) {
    p.set(apexX - 1, y, p.get(apexX - 1, y) === '0' ? '1' : p.get(apexX - 1, y));
    p.set(apexX + 1, y, p.get(apexX + 1, y) === '0' ? '1' : p.get(apexX + 1, y));
  }
  // pole + pennant
  p.set(apexX, 0, '8');
  p.set(apexX, 1, '7');
  p.set(apexX, 2, '7');
  for (let x = 23; x <= 26; x++) p.set(x, 0, x === 26 ? 'e' : 'f');
  p.set(23, 1, 'f');
  p.set(24, 1, 'e');
  p.set(25, 1, 'e');
  // pegs and guy ropes
  p.set(2, 30, '7');
  p.set(3, 31, '7');
  p.set(42, 30, '7');
  p.set(41, 31, '7');
  return p.toGrid();
}

function buildCabin(): string[] {
  const W = 60;
  const H = 52;
  const p = new Px(W, H);
  // ground shadow
  p.ellipse(30, 48, 27, 3.2, '0');

  // --- walls ---
  for (let y = 27; y <= 45; y++) {
    for (let x = 9; x <= 50; x++) {
      const rowInLog = (y - 27) % 5;
      let ch: string;
      if (rowInLog === 4) ch = '0';
      else if (x < 34) ch = rowInLog === 0 ? '8' : '7';
      else ch = rowInLog === 0 ? '7' : '6';
      p.set(x, y, ch);
    }
  }
  // corner posts
  for (let y = 26; y <= 46; y++) {
    p.set(8, y, '0');
    p.set(9, y, '8');
    p.set(10, y, '7');
    p.set(49, y, '6');
    p.set(50, y, '6');
    p.set(51, y, '0');
  }
  // eave shadow on top of wall
  for (let x = 8; x <= 51; x++) p.set(x, 27, '0');

  // --- door ---
  for (let y = 32; y <= 46; y++) {
    for (let x = 25; x <= 34; x++) {
      const edge = y === 32 || x === 25 || x === 34;
      let ch: string;
      if (edge) ch = '0';
      else if (x === 28 || x === 31) ch = '6';
      else ch = y === 33 ? '9' : '8';
      p.set(x, y, ch);
    }
  }
  p.set(32, 39, 'h');
  p.set(32, 40, 'x');
  // door step
  for (let x = 24; x <= 35; x++) {
    p.set(x, 47, 'k');
    p.set(x, 48, 'm');
  }

  // --- window ---
  for (let y = 33; y <= 39; y++) {
    for (let x = 14; x <= 20; x++) {
      const edge = y === 33 || y === 39 || x === 14 || x === 20;
      let ch: string;
      if (edge) ch = '0';
      else if (x === 17 || y === 36) ch = '6';
      else if ((x + y) % 3 === 0) ch = 'i';
      else ch = 'h';
      p.set(x, y, ch);
    }
  }
  // window glow bleed on wall
  p.set(13, 36, '9');
  p.set(21, 36, '8');

  // --- roof ---
  const roofTop = 4;
  const eaveY = 26;
  for (let y = roofTop; y <= eaveY; y++) {
    const f = (y - roofTop) / (eaveY - roofTop);
    const xl = Math.round(13 - 9 * f);
    const xr = Math.round(46 + 10 * f);
    for (let x = xl; x <= xr; x++) {
      const lit = x < 30;
      let ch: string;
      if ((y - roofTop) % 4 === 3) ch = lit ? '2' : '1';
      else ch = lit ? '3' : '2';
      if (lit && (x * 3 + y * 5) % 11 === 0) ch = '4';
      if (!lit && (x * 3 + y * 5) % 13 === 0) ch = '3';
      // shingle notches
      if ((y - roofTop) % 4 !== 3 && (x + Math.floor((y - roofTop) / 4) * 2) % 6 === 0) {
        ch = lit ? '2' : '1';
      }
      p.set(x, y, ch);
    }
    p.set(xl, y, '0');
    p.set(xr, y, '0');
  }
  // ridge cap
  for (let x = 12; x <= 47; x++) {
    p.set(x, roofTop - 1, '0');
    p.set(x, roofTop, x < 30 ? '4' : '3');
  }

  // --- chimney (overlaps roof) ---
  for (let y = 1; y <= 15; y++) {
    for (let x = 41; x <= 48; x++) {
      const edge = x === 41 || x === 48;
      let ch: string;
      if (edge) ch = '0';
      else if (y % 3 === 0) ch = 'm';
      else ch = (x + y) % 2 === 0 ? 'k' : 'j';
      if (x === 42 && ch === 'k') ch = 'l';
      p.set(x, y, ch);
    }
  }
  for (let x = 40; x <= 49; x++) {
    p.set(x, 0, '0');
    p.set(x, 1, x === 40 || x === 49 ? '0' : 'l');
  }
  // chimney opening
  p.set(43, 1, '0');
  p.set(44, 1, '0');
  p.set(45, 1, '0');
  p.set(46, 1, '0');

  // --- foundation stones ---
  for (let x = 9; x <= 50; x++) {
    const ch = x % 3 === 0 ? 'm' : x % 3 === 1 ? 'k' : 'j';
    p.set(x, 46, ch);
  }
  return p.toGrid();
}

function buildCampfireBase(): { p: Px } {
  const p = new Px(20, 22);
  // ring of stones
  p.ellipse(10, 17.2, 8.4, 3.3, 'm');
  p.ellipse(10, 16.8, 6.6, 2.4, 'k');
  p.ellipse(10, 16.6, 4.6, 1.6, '0');
  // a few lighter stones
  for (const [x, y] of [
    [3, 17],
    [7, 19],
    [13, 19],
    [17, 17],
    [5, 15],
  ] as const) {
    p.set(x, y, 'l');
  }
  // crossed logs
  for (let i = 0; i < 12; i++) {
    p.set(4 + i, 16 - Math.round(i * 0.38), i % 4 === 0 ? '8' : '7');
    p.set(15 - i, 16 - Math.round(i * 0.38), i % 4 === 0 ? '8' : '7');
  }
  return { p };
}

function buildCampfireUnlit(): string[] {
  const { p } = buildCampfireBase();
  p.set(9, 14, '6');
  p.set(10, 14, '6');
  p.set(11, 15, '1');
  return p.toGrid();
}

function campfireLitFrame(frame: number): string[] {
  const { p } = buildCampfireBase();
  // glowing embers in the pit
  p.set(9, 15, 'g');
  p.set(11, 15, 'f');
  p.set(10, 16, 'g');
  const sway = [0, 1, -1][frame % 3];
  const flick = [0, 0.6, -0.4][frame % 3];
  for (let y = 3; y <= 14; y++) {
    const f = (14 - y) / 11; // 0 base → 1 tip
    const half = Math.max(0, Math.round(4.2 * (1 - f * 0.86) + (y > 11 ? 0.5 : 0)));
    const cx = 10 + Math.round(sway * f * 1.6 + (y < 8 ? flick * f : 0));
    for (let x = cx - half; x <= cx + half; x++) p.set(x, y, 'g');
  }
  for (let y = 7; y <= 14; y++) {
    const f = (14 - y) / 7;
    const half = Math.max(0, Math.round(2.7 * (1 - f * 0.85)));
    const cx = 10 + Math.round(sway * f * 1.1);
    for (let x = cx - half; x <= cx + half; x++) p.set(x, y, 'h');
  }
  for (let y = 10; y <= 14; y++) {
    const f = (14 - y) / 4;
    const half = Math.max(0, Math.round(1.3 * (1 - f * 0.7)));
    for (let x = 10 - half; x <= 10 + half; x++) p.set(x, y, 'i');
  }
  // drifting sparks
  if (frame === 1) {
    p.set(10 + sway * 2, 1, 'g');
    p.set(7, 4, 'g');
  } else if (frame === 2) {
    p.set(9, 2, 'h');
    p.set(13, 5, 'g');
  } else {
    p.set(11, 2, 'g');
  }
  return p.toGrid();
}

export const WORLD: Record<string, WorldSpriteDef> = {
  tent: { frames: [buildTent()], palette: MASTER_PALETTE },
  cabin: { frames: [buildCabin()], palette: MASTER_PALETTE },
  campfireUnlit: { frames: [buildCampfireUnlit()], palette: MASTER_PALETTE },
  campfireLit: {
    frames: [0, 1, 2].map(campfireLitFrame),
    palette: MASTER_PALETTE,
    frameMs: 150,
  },
  pine: { frames: [buildPine(7, false), buildPine(19, false)], palette: MASTER_PALETTE },
  pineTall: { frames: [buildPine(31, true), buildPine(53, true)], palette: MASTER_PALETTE },
  bush: { frames: [buildBush(false), buildBush(true)], palette: MASTER_PALETTE },
  rock: { frames: [buildRock()], palette: MASTER_PALETTE },
  stump: { frames: [buildStump()], palette: MASTER_PALETTE },
  garden: { frames: [buildGarden()], palette: MASTER_PALETTE },
};

/** FX anchor points, in sprite-local pixels relative to the bottom-center anchor. */
export const FX = {
  chimneyTop: { dx: 15, dy: -51 },
  campfireGlow: { dx: 0, dy: -9 },
  campfireSparks: { dx: 0, dy: -12 },
  cabinWindow: { dx: -12, dy: -16 },
};

/* ------------------------------------------------------------------ */
/*  Characters                                                         */
/* ------------------------------------------------------------------ */

export const CHAR_TEMPLATE: Grid = [
  '....HHHHHH....',
  '...HHHHHHHH...',
  '..HHHHHHHHHH..',
  '..HHSSSSSSHH..',
  '..HSSESSESSH..',
  '..HSSSSSSSSH..',
  '...SSSSSSSS...',
  '....TTTTTT....',
  '...TTTTTTTT...',
  '..TTTTTTTTTT..',
  '..TtTTTTTTtT..',
  '..TTTTTTTTTT..',
  '...tttttttt...',
  '...PPPPPPPP...',
  '...PPP..PPP...',
  '...PPP..PPP...',
  '...BBB..BBB...',
  '...BBB..BBB...',
];

const CHAR_WALK_LEGS: Grid = [
  '..PPP....PPP..',
  '..PPP....PPP..',
  '..BBB....BBB..',
  '..BBB....BBB..',
];

export function charPalette(p: CharacterPalette): Palette {
  return {
    H: p.hair,
    h: p.hairShade,
    S: p.skin,
    s: p.skinShade,
    E: '#17130f',
    T: p.tunic,
    t: p.tunicShade,
    P: p.pants,
    p: p.pantsShade,
    B: '#1c1713',
  };
}

function withLegs(base: Grid, legs: Grid): string[] {
  const rows = [...base];
  for (let i = 0; i < 4; i++) rows[14 + i] = legs[i];
  return rows;
}

export interface CharFrames {
  idle: string[][];
  walk: string[][];
  task: string[][];
}

export function charFrames(p: CharacterPalette): CharFrames {
  const base = [...CHAR_TEMPLATE];
  const bob = shiftRows(base, 0, 12, 0, 1);
  const walkWide = withLegs(base, CHAR_WALK_LEGS);
  return {
    idle: [base, bob],
    walk: [walkWide, bob],
    task: [shiftRows(base, 0, 12, 0, 1), shiftRows(base, 0, 12, 0, 2)],
  };
}

export const CHAR_PALETTE_TEST = charPalette({
  hair: '#7a5236',
  hairShade: '#4e3420',
  skin: '#d8a26e',
  skinShade: '#b37b4f',
  tunic: '#6d8a5b',
  tunicShade: '#48603c',
  pants: '#4a3a2c',
  pantsShade: '#33281e',
});

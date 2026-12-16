import type { CharacterPalette } from '../game/types';
import { MASTER_PALETTE, Px, seeded, shiftRows, type Grid, type Palette } from './pixel';

export interface WorldSpriteDef {
  frames: string[][];
  palette: Palette;
  /** milliseconds per frame for animation (undefined = static) */
  frameMs?: number;
}

/* ------------------------------------------------------------------ */
/*  Procedural world sprites (pixel art for the base scene only)       */
/* ------------------------------------------------------------------ */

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

function buildCookingStation(): string[] {
  const W = 26;
  const H = 23;
  const p = new Px(W, H);
  // ground shadow
  p.ellipse(13, 21, 11, 2.2, '0');
  // stone hearth ring
  p.ellipse(13, 19.6, 8.6, 3.1, 'm');
  p.ellipse(13, 19.2, 6.8, 2.3, 'k');
  p.ellipse(13, 19.0, 4.6, 1.5, '0');
  for (const [x, y] of [
    [5, 19],
    [9, 21],
    [15, 21],
    [20, 19],
    [7, 17],
  ] as const) {
    p.set(x, y, 'l');
  }
  // logs and embers in the pit
  for (let i = 0; i < 9; i++) p.set(8 + i, 18 - Math.round(i * 0.3), i % 3 === 0 ? '8' : '7');
  p.set(11, 18, 'g');
  p.set(13, 19, 'g');
  p.set(14, 18, 'f');
  // tripod legs
  for (let y = 4; y <= 18; y++) {
    const f = (y - 4) / 14;
    const ch = y % 2 ? '7' : '8';
    p.set(Math.round(13 - 10 * f), y, ch);
    p.set(Math.round(13 + 10 * f), y, ch);
  }
  // top knot + chain
  p.set(12, 3, '8');
  p.set(13, 3, '8');
  p.set(14, 3, '8');
  p.set(13, 2, '9');
  p.set(13, 4, 'j');
  p.set(13, 5, 'j');
  // hanging iron pot
  for (let y = 6; y <= 13; y++) {
    const f = (y - 6) / 7;
    const hw = Math.round(2 + 3.4 * Math.sin(Math.min(1, f * 1.25 + 0.12) * Math.PI * 0.62));
    for (let x = 13 - hw; x <= 13 + hw; x++) {
      let ch = 'j';
      if (y === 7) ch = 'l';
      else if (y === 8) ch = 'j';
      else if (x === 13 - hw || x === 13 + hw) ch = '0';
      else if (y >= 11) ch = 'm';
      else if (x === 12 && y === 9) ch = 'k';
      p.set(x, y, ch);
    }
  }
  // pot rim + handles
  p.hline(9, 17, 7, 'k');
  p.set(7, 9, 'k');
  p.set(7, 10, 'j');
  p.set(19, 9, 'k');
  p.set(19, 10, 'j');
  // steam wisps
  p.set(9, 5, 'p');
  p.set(8, 3, 'o');
  p.set(17, 4, 'p');
  p.set(18, 2, 'o');
  return p.toGrid();
}

function buildBookshelf(): string[] {
  const W = 18;
  const H = 24;
  const p = new Px(W, H);
  const rand = seeded(41);
  // ground shadow
  p.ellipse(9, 22.6, 8, 1.6, '0');
  // dark back panel
  for (let y = 4; y <= 21; y++) for (let x = 4; x <= 13; x++) p.set(x, y, '1');
  // side posts
  for (let y = 2; y <= 22; y++) {
    p.set(2, y, '6');
    p.set(3, y, '7');
    p.set(14, y, '8');
    p.set(15, y, '6');
  }
  // top and bottom boards
  for (let x = 1; x <= 16; x++) {
    p.set(x, 1, '0');
    p.set(x, 2, '8');
    p.set(x, 3, '7');
    p.set(x, 21, '7');
    p.set(x, 22, '6');
  }
  // shelves
  for (const sy of [9, 15, 20]) {
    p.hline(4, 13, sy, '9');
    p.hline(4, 13, sy + 1, '6');
  }
  // book spines
  const cols = ['f', 'e', 'x', '4', '5', 'u', 'w', '9', 'p', 'g', 'c', 'h'];
  for (const [y0, y1] of [
    [4, 8],
    [10, 14],
    [16, 19],
  ] as const) {
    let x = 4;
    while (x <= 13) {
      const wB = 1 + Math.floor(rand() * 2);
      const top = y0 + (rand() < 0.35 ? 1 : 0);
      const ch = cols[Math.floor(rand() * cols.length)];
      for (let xx = x; xx < x + wB && xx <= 13; xx++) {
        for (let yy = top; yy <= y1; yy++) p.set(xx, yy, ch);
      }
      x += wB + (rand() < 0.22 ? 1 : 0);
    }
  }
  return p.toGrid();
}

export const WORLD: Record<string, WorldSpriteDef> = {
  tent: { frames: [buildTent()], palette: MASTER_PALETTE },
  cabin: { frames: [buildCabin()], palette: MASTER_PALETTE },
  cookingStation: { frames: [buildCookingStation()], palette: MASTER_PALETTE },
  bookshelf: { frames: [buildBookshelf()], palette: MASTER_PALETTE },
};

/** FX anchor points, in sprite-local pixels relative to the bottom-center anchor of the tent/cabin. */
export const FX = {
  /** chimney smoke origin on the cabin sprite */
  chimneyTop: { dx: 15, dy: -51 },
  /** warm firelight pooling at the tent/cabin entrance */
  fireGlow: { dx: 0, dy: -10 },
  /** embers drifting up from the tent entrance */
  fireEmbers: { dx: 0, dy: -9 },
};

/* ------------------------------------------------------------------ */
/*  Characters (pixel sprites — rendered only in the base scene)        */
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

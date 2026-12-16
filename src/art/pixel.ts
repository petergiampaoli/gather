/** A pixel-art frame: each string is a row, each char a palette key ('.' = transparent). */
export type Grid = readonly string[];
export type Palette = Record<string, string>;

/** Shared palette for all world sprites and UI icons. */
export const MASTER_PALETTE: Palette = {
  '0': '#0c100e',
  '1': '#1b241f',
  E: '#17130f',
  '2': '#2c3a31',
  '3': '#40584a',
  '4': '#5a7d63',
  '5': '#86a882',
  '6': '#2e231b',
  '7': '#4a3626',
  '8': '#6b4e33',
  '9': '#8f6b45',
  b: '#d8a26e',
  c: '#b37b4f',
  d: '#f0d6ae',
  e: '#a33f2f',
  f: '#d4573f',
  g: '#ff9a4a',
  h: '#ffd27a',
  i: '#fff3c4',
  j: '#5d6f76',
  k: '#8b9c9b',
  l: '#b9c4bb',
  m: '#3d4744',
  o: '#8d9b73',
  p: '#c5c29a',
  q: '#e6dfb8',
  r: '#59452f',
  s: '#2a3550',
  t: '#3f5470',
  u: '#6e8fa8',
  v: '#6b4a7a',
  w: '#b98fc9',
  x: '#c9b458',
  y: '#8a6f2f',
  z: '#e8e4d4',
};

export function gridWidth(grid: Grid): number {
  return grid.reduce((m, r) => Math.max(m, r.length), 0);
}

export function normalizeGrid(grid: Grid): string[] {
  const w = gridWidth(grid);
  return grid.map((r) => r.padEnd(w, '.'));
}

/** Returns a list of human-readable problems (row length mismatches, unknown palette chars). */
export function validateGrid(name: string, grid: Grid, palette: Palette): string[] {
  const issues: string[] = [];
  const w = gridWidth(grid);
  grid.forEach((row, i) => {
    if (row.length !== w) issues.push(`${name} row ${i}: len ${row.length} (max ${w})`);
    for (const ch of row) {
      if (ch !== '.' && palette[ch] === undefined) issues.push(`${name} row ${i}: unknown char '${ch}'`);
    }
  });
  return issues;
}

/** Rasterize a grid at its native pixel size (1 char = 1 px). Scale in the renderer. */
export function gridToCanvas(grid: Grid, palette: Palette): HTMLCanvasElement {
  const rows = normalizeGrid(grid);
  const w = gridWidth(grid);
  const h = rows.length;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, w);
  canvas.height = Math.max(1, h);
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.') continue;
      const col = palette[ch];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(x, y, 1, 1);
    }
  });
  return canvas;
}

/**
 * Move every pixel inside rows [fromY..toY] by (dx, dy), keeping everything else in place.
 * Used to derive idle/task animation frames from one base sprite.
 */
export function shiftRows(grid: Grid, fromY: number, toY: number, dx: number, dy: number): string[] {
  const rows = normalizeGrid(grid);
  const w = rows[0]?.length ?? 0;
  const h = rows.length;
  const out: string[][] = rows.map((r) => r.split(''));
  const next: string[][] = rows.map((r) => r.split(''));
  for (let y = fromY; y <= toY && y < h; y++) {
    for (let x = 0; x < w; x++) {
      next[y][x] = '.';
    }
  }
  for (let y = fromY; y <= toY && y < h; y++) {
    for (let x = 0; x < w; x++) {
      const ch = out[y][x];
      if (ch === '.') continue;
      const nx = x + dx;
      const ny = y + dy;
      if (ny >= 0 && ny < h && nx >= 0 && nx < w) next[ny][nx] = ch;
    }
  }
  return next.map((r) => r.join(''));
}

/** Tiny mutable pixel buffer for procedural sprites. */
export class Px {
  rows: string[][];
  constructor(
    public w: number,
    public h: number,
    fill = '.',
  ) {
    this.rows = Array.from({ length: h }, () => Array<string>(w).fill(fill));
  }
  set(x: number, y: number, ch: string): this {
    const xi = Math.round(x);
    const yi = Math.round(y);
    if (xi >= 0 && xi < this.w && yi >= 0 && yi < this.h) this.rows[yi][xi] = ch;
    return this;
  }
  get(x: number, y: number): string {
    if (x < 0 || x >= this.w || y < 0 || y >= this.h) return '.';
    return this.rows[y][x];
  }
  rect(x: number, y: number, w: number, h: number, ch: string): this {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) this.set(xx, yy, ch);
    return this;
  }
  hline(x0: number, x1: number, y: number, ch: string): this {
    for (let x = x0; x <= x1; x++) this.set(x, y, ch);
    return this;
  }
  ellipse(cx: number, cy: number, rx: number, ry: number, ch: string): this {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x - cx) / rx;
        const dy = (y - cy) / ry;
        if (dx * dx + dy * dy <= 1) this.set(x, y, ch);
      }
    }
    return this;
  }
  toGrid(): string[] {
    return this.rows.map((r) => r.join(''));
  }
}

/** Deterministic PRNG (mulberry32). */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

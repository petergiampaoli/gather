import { Application, CanvasSource, Container, Graphics, Sprite, Texture } from 'pixi.js';
import { gridToCanvas, seeded, type Grid, type Palette } from '../../art/pixel';
import { FX, WORLD, charFrames, charPalette } from '../../art/world';
import type { BuildingKind, Character, GameData, TaskType } from '../../game/types';

export type SceneState = Pick<GameData, 'base' | 'roster' | 'settings'> & {
  selectedBuilding: BuildingKind | null;
};

export interface SceneCallbacks {
  onSelectBuilding(kind: BuildingKind | null): void;
  onSelectCharacter(id: string): void;
}

const COLS = 6;
const ROWS = 5;
const TW = 32;
const TH = 16;

const iso = (c: number, r: number) => ({ x: (c - r) * (TW / 2), y: (c + r) * (TH / 2) });

const POS = {
  tent: { c: 2.35, r: 1.85 },
  campfire: { c: 3.75, r: 2.35 },
  garden: { c: 1.35, r: 3.25 },
  entry: { c: 4.85, r: 1.35 },
};

const SPOTS: Record<Exclude<TaskType, 'guard'>, { c: number; r: number }> = {
  farm: { c: 1.35, r: 2.95 },
  cook: { c: 3.55, r: 2.7 },
  build: { c: 3.0, r: 2.45 },
  learn: { c: 1.45, r: 2.6 },
  rest: { c: 2.15, r: 2.85 },
};

const PATROL = [
  { c: 1.2, r: 2.3 },
  { c: 2.2, r: 1.2 },
  { c: 4.5, r: 1.35 },
  { c: 4.7, r: 2.75 },
  { c: 3.6, r: 3.65 },
  { c: 1.7, r: 3.55 },
];

const WANDER = [
  { c: 1.3, r: 2.9 },
  { c: 2.3, r: 3.3 },
  { c: 3.45, r: 3.25 },
  { c: 4.45, r: 2.9 },
  { c: 4.3, r: 1.65 },
  { c: 3.5, r: 1.5 },
  { c: 1.3, r: 3.8 },
];

const BOUNDS = { w: 184, h: 126, cx: 8, cy: 21 };
const DIRT_TILES = new Set(['2,1', '3,1', '2,2', '3,2', '4,2', '3,3']);

interface Actor {
  id: string;
  c: number;
  r: number;
  tc: number;
  tr: number;
  moving: boolean;
  mode: 'idle' | 'task' | 'guard' | 'hidden';
  stateKey: string;
  facing: 1 | -1;
  waitUntil: number;
  patrolIdx: number;
  phase: number;
  container: Container;
  sprite: Sprite;
  frames: { idle: Texture[]; walk: Texture[]; task: Texture[] };
}

interface Particle {
  sprite: Sprite;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  kind: 'ember' | 'smoke';
  phase: number;
  grow: number;
}

interface FogBlob {
  s: Sprite;
  speed: number;
}

export class BaseScene {
  private app = new Application();
  private host: HTMLElement;
  private cbs: SceneCallbacks;

  private world = new Container();
  private groundLayer = new Graphics();
  private entityLayer = new Container();
  private fxLayer = new Container();
  private topFogLayer = new Container();

  private textures: Record<string, Texture[]> = {};
  private softTex!: Texture;
  private inited = false;
  private destroyed = false;

  private homeNode: Container | null = null;
  private campfireNode!: Container;
  private campfireSprite!: Sprite;
  private glow!: Sprite;
  private glowBase = { x: 1, y: 1 };
  private glowT = 0;
  private marker!: Graphics;
  private markerBaseY = 0;

  private actors = new Map<string, Actor>();
  private particles: Particle[] = [];
  private fogBlobs: FogBlob[] = [];
  private emberAcc = 0;
  private smokeAcc = 0;

  private hasCabin = false;
  private fireLit = false;
  private reduceMotion = false;
  private selected: BuildingKind | null = null;
  private state: SceneState | null = null;
  private pendingSync = false;
  private ro?: ResizeObserver;

  constructor(host: HTMLElement, cbs: SceneCallbacks) {
    this.host = host;
    this.cbs = cbs;
  }

  /* ------------------------------------------------------------------ */

  async init(): Promise<void> {
    await this.app.init({
      background: 0x0a0f0c,
      antialias: false,
      resizeTo: this.host,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      autoDensity: true,
      roundPixels: true,
    });
    if (this.destroyed) {
      this.app.destroy(true);
      return;
    }
    this.host.appendChild(this.app.canvas);
    this.app.canvas.style.display = 'block';
    this.app.canvas.style.width = '100%';
    this.app.canvas.style.height = '100%';

    this.softTex = this.makeSoftTexture();
    const dropIn = await this.loadDropIn();
    if (this.destroyed) return;
    for (const name of Object.keys(WORLD)) {
      if (dropIn[name]) {
        this.textures[name] = dropIn[name];
        continue;
      }
      const def = WORLD[name];
      this.textures[name] = def.frames.map((f) => this.gridTex(f, def.palette));
    }

    this.buildScene();

    this.app.ticker.add(this.onTick);
    this.app.stage.eventMode = 'static';
    this.app.stage.on('pointerdown', this.onPointerDown);

    this.ro = new ResizeObserver(() => this.layout());
    this.ro.observe(this.host);
    this.layout();

    this.inited = true;
    if (this.pendingSync && this.state) this.sync(this.state);
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.ro?.disconnect();
    try {
      this.app.destroy(true, { children: true });
    } catch {
      /* ignore teardown races */
    }
    if (this.app.canvas?.parentElement === this.host) {
      this.host.removeChild(this.app.canvas);
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Textures                                                           */
  /* ------------------------------------------------------------------ */

  private texFromCanvas(canvas: HTMLCanvasElement): Texture {
    const source = new CanvasSource({ resource: canvas });
    source.scaleMode = 'nearest';
    return new Texture({ source });
  }

  private gridTex(grid: Grid, palette: Palette): Texture {
    return this.texFromCanvas(gridToCanvas(grid, palette));
  }

  private makeSoftTexture(): Texture {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const g = c.getContext('2d')!;
    const grad = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.45, 'rgba(255,255,255,0.55)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    return this.texFromCanvas(c);
  }

  /** Optional drop-in sprite override: /sprites/manifest.json + horizontal strip PNGs. */
  private async loadDropIn(): Promise<Record<string, Texture[]>> {
    try {
      const res = await fetch('/sprites/manifest.json', { cache: 'no-cache' });
      if (!res.ok) return {};
      const json = (await res.json()) as {
        sprites?: Record<string, { src: string; frameWidth: number; frameHeight: number }>;
      };
      const out: Record<string, Texture[]> = {};
      if (!json.sprites) return out;
      for (const [name, e] of Object.entries(json.sprites)) {
        const img = await new Promise<HTMLImageElement | null>((resolve) => {
          const im = new Image();
          im.onload = () => resolve(im);
          im.onerror = () => resolve(null);
          im.src = e.src;
        });
        if (!img || !e.frameWidth || !e.frameHeight) continue;
        const count = Math.max(1, Math.floor(img.width / e.frameWidth));
        const frames: Texture[] = [];
        for (let i = 0; i < count; i++) {
          const c = document.createElement('canvas');
          c.width = e.frameWidth;
          c.height = e.frameHeight;
          const g = c.getContext('2d')!;
          g.imageSmoothingEnabled = false;
          g.drawImage(img, i * e.frameWidth, 0, e.frameWidth, e.frameHeight, 0, 0, e.frameWidth, e.frameHeight);
          frames.push(this.texFromCanvas(c));
        }
        out[name] = frames;
      }
      return out;
    } catch {
      return {};
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Scene construction                                                 */
  /* ------------------------------------------------------------------ */

  private buildScene(): void {
    const app = this.app;
    this.entityLayer.sortableChildren = true;
    this.world.addChild(this.groundLayer);
    this.world.addChild(this.entityLayer);
    this.world.addChild(this.fxLayer);
    this.world.addChild(this.topFogLayer);
    app.stage.addChild(this.world);

    this.drawGround();
    this.buildGarden();
    this.buildFire();
    this.buildProps();
    this.buildTrees();
    this.buildFog();

    this.rebuildHome(true);

    this.marker = new Graphics();
    this.marker.poly([0, -6, 5, 0, 0, 6, -5, 0]).fill({ color: 0xffd27a });
    this.marker.alpha = 0.95;
    this.marker.visible = false;
    this.fxLayer.addChild(this.marker);
  }

  private drawGround(): void {
    const g = this.groundLayer;
    const rand = seeded(1234);
    for (let sum = 0; sum <= COLS - 1 + ROWS - 1; sum++) {
      for (let c = 0; c < COLS; c++) {
        const r = sum - c;
        if (r < 0 || r >= ROWS) continue;
        const { x, y } = iso(c, r);
        const border = c === 0 || c === COLS - 1 || r === 0 || r === ROWS - 1;
        const dirt = DIRT_TILES.has(`${c},${r}`);
        const colors = border
          ? [0x101a14, 0x13201a]
          : dirt
            ? [0x352c21, 0x3b3225]
            : [0x1d3226, 0x21382a];
        const base = colors[(c + r) % 2];
        g.poly([x, y - 8, x + 16, y, x, y + 8, x - 16, y]).fill({ color: base });

        const speck = border ? 0x17251d : dirt ? 0x463b2c : 0x2a4534;
        for (let k = 0; k < 3; k++) {
          const sx = Math.round((rand() * 2 - 1) * 10);
          const sy = Math.round((rand() * 2 - 1) * 4.4);
          if (Math.abs(sx) / 16 + Math.abs(sy) / 8 < 0.72) {
            g.rect(Math.round(x + sx), Math.round(y + sy), 2, 1).fill({ color: speck });
          }
        }
        // grass tufts
        if (!border && !dirt && rand() < 0.42) {
          const gx = Math.round(x + (rand() * 2 - 1) * 8);
          const gy = Math.round(y + (rand() * 2 - 1) * 3);
          g.rect(gx, gy, 1, 2).fill({ color: 0x30503b });
          g.rect(gx + 1, gy + 1, 1, 1).fill({ color: 0x3a5c44 });
        }

        const litEdge = border ? 0x1a2a20 : dirt ? 0x4a3f2e : 0x34553f;
        g.moveTo(x, y - 8)
          .lineTo(x - 16, y)
          .stroke({ width: 1, color: litEdge, alpha: 0.5 });
        g.moveTo(x + 16, y)
          .lineTo(x, y + 8)
          .stroke({ width: 1, color: 0x0a120d, alpha: 0.4 });
      }
    }
  }

  private addEntity(sprite: Sprite, x: number, y: number, z?: number): Sprite {
    sprite.anchor.set(0.5, 1);
    sprite.x = x;
    sprite.y = y;
    sprite.zIndex = z ?? y;
    this.entityLayer.addChild(sprite);
    return sprite;
  }

  private buildTrees(): void {
    const trees: [number, number, string, number, number, number][] = [
      [0, 0, 'pineTall', -3, -4, 0],
      [1, 0, 'pine', 1, -1, 1],
      [2, 0, 'pine', -1, 0, 0],
      [3, 0, 'pine', 2, -2, 1],
      [4, 0, 'pine', -1, 0, 0],
      [5, 0, 'pineTall', 4, -3, 1],
      [0, 1, 'pine', -3, 1, 0],
      [0, 2, 'pine', 2, 0, 1],
      [0, 3, 'pine', -2, -1, 0],
      [0, 4, 'pineTall', -5, -2, 1],
      [5, 1, 'pine', 4, 1, 0],
    ];
    for (const [c, r, name, jx, jy, variant] of trees) {
      const p = iso(c, r);
      const frames = this.textures[name];
      const spr = new Sprite(frames[variant % frames.length]);
      spr.alpha = 0.97;
      this.addEntity(spr, p.x + jx, p.y + jy + 8);
    }
  }

  private buildProps(): void {
    const props: [number, number, string, number, number, number][] = [
      [5, 2, 'rock', 0, 4, 0],
      [5, 3, 'bush', 1, 5, 0],
      [5, 4, 'bush', 0, 4, 1],
      [3, 4, 'bush', 2, 4, 0],
      [2, 4, 'stump', 0, 4, 0],
      [1, 4, 'rock', -2, 4, 0],
    ];
    for (const [c, r, name, jx, jy, variant] of props) {
      const p = iso(c, r);
      const frames = this.textures[name];
      this.addEntity(new Sprite(frames[variant % frames.length]), p.x + jx, p.y + jy + 4);
    }
  }

  private buildGarden(): void {
    const p = iso(POS.garden.c, POS.garden.r);
    const spr = new Sprite(this.textures.garden[0]);
    spr.anchor.set(0.5, 0.5);
    spr.x = p.x;
    spr.y = p.y + 2;
    spr.zIndex = p.y - 4;
    this.entityLayer.addChild(spr);
  }

  private buildFire(): void {
    const p = iso(POS.campfire.c, POS.campfire.r);
    const node = new Container();
    node.x = p.x;
    node.y = p.y;
    node.zIndex = p.y;
    const shadow = new Graphics();
    shadow.ellipse(0, -2, 11, 4).fill({ color: 0x060a07, alpha: 0.4 });
    node.addChild(shadow);
    this.campfireSprite = new Sprite(this.textures.campfireUnlit[0]);
    this.campfireSprite.anchor.set(0.5, 1);
    node.addChild(this.campfireSprite);
    this.entityLayer.addChild(node);
    this.campfireNode = node;

    this.glow = new Sprite(this.softTex);
    this.glow.anchor.set(0.5);
    this.glow.blendMode = 'add';
    this.glow.tint = 0xff9a4a;
    this.glow.x = p.x + FX.campfireGlow.dx;
    this.glow.y = p.y + FX.campfireGlow.dy;
    this.glow.width = 78;
    this.glow.height = 46;
    this.glow.alpha = 0;
    this.glowBase = { x: this.glow.scale.x, y: this.glow.scale.y };
    this.fxLayer.addChild(this.glow);
  }

  private rebuildHome(silent = false): void {
    if (this.homeNode) {
      this.homeNode.destroy({ children: true });
      this.homeNode = null;
    }
    const p = iso(POS.tent.c, POS.tent.r);
    const node = new Container();
    node.x = p.x;
    node.y = p.y;
    node.zIndex = p.y;
    const shadow = new Graphics();
    shadow
      .ellipse(0, -2, this.hasCabin ? 29 : 21, this.hasCabin ? 7 : 5)
      .fill({ color: 0x060a07, alpha: 0.42 });
    node.addChild(shadow);
    const tex = this.hasCabin ? this.textures.cabin[0] : this.textures.tent[0];
    const spr = new Sprite(tex);
    spr.anchor.set(0.5, 1);
    node.addChild(spr);
    this.entityLayer.addChild(node);
    this.homeNode = node;
    if (!silent) this.updateMarker();
  }

  private buildFog(): void {
    const rand = seeded(77);
    for (let i = 0; i < 6; i++) {
      const s = new Sprite(this.softTex);
      s.anchor.set(0.5);
      s.tint = 0x9fb9a8;
      s.alpha = 0.055 + rand() * 0.05;
      s.width = 70 + rand() * 60;
      s.height = 24 + rand() * 18;
      s.x = (rand() * 2 - 1) * 95;
      s.y = (rand() * 2 - 1) * 38 + 10;
      this.fogBlobs.push({ s, speed: (2 + rand() * 3.2) * (rand() > 0.5 ? 1 : -1) });
      this.topFogLayer.addChild(s);
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Sync with game state                                               */
  /* ------------------------------------------------------------------ */

  sync(state: SceneState): void {
    this.state = state;
    if (!this.inited) {
      this.pendingSync = true;
      return;
    }
    const { base, roster } = state;
    this.reduceMotion = state.settings.reduceMotion;

    if (base.hasCabin !== this.hasCabin) {
      this.hasCabin = base.hasCabin;
      this.rebuildHome();
    }
    if (base.fireLit !== this.fireLit) {
      this.fireLit = base.fireLit;
      const frames = this.fireLit ? this.textures.campfireLit : this.textures.campfireUnlit;
      this.campfireSprite.texture = frames[0];
      if (!this.fireLit) {
        this.glow.alpha = 0;
        // clear sparks quickly when the fire goes out
        for (const p of this.particles) {
          if (p.kind === 'ember') p.life = Math.min(p.life, 0.25);
        }
      }
    }

    for (const c of roster) {
      let a = this.actors.get(c.id);
      if (!a) {
        a = this.createActor(c);
        this.actors.set(c.id, a);
      }
      this.syncActor(a, c);
    }
    for (const [id, a] of Array.from(this.actors.entries())) {
      if (!roster.some((c) => c.id === id)) {
        a.container.destroy({ children: true });
        this.actors.delete(id);
      }
    }

    if (state.selectedBuilding !== this.selected) {
      this.selected = state.selectedBuilding;
      this.updateMarker();
    }
  }

  private updateMarker(): void {
    if (!this.marker) return;
    const sel = this.selected;
    if (!sel) {
      this.marker.visible = false;
      return;
    }
    let p: { x: number; y: number };
    if (sel === 'campfire') {
      const f = iso(POS.campfire.c, POS.campfire.r);
      p = { x: f.x, y: f.y - 27 };
    } else {
      const h = iso(POS.tent.c, POS.tent.r);
      p = { x: h.x, y: h.y - (this.hasCabin ? 62 : 44) };
    }
    this.markerBaseY = p.y;
    this.marker.x = p.x;
    this.marker.y = p.y;
    this.marker.visible = true;
  }

  /* ------------------------------------------------------------------ */
  /*  Actors                                                             */
  /* ------------------------------------------------------------------ */

  private createActor(c: Character): Actor {
    const cp = charPalette(c.palette);
    const cf = charFrames(c.palette);
    const frames = {
      idle: cf.idle.map((g) => this.gridTex(g, cp)),
      walk: cf.walk.map((g) => this.gridTex(g, cp)),
      task: cf.task.map((g) => this.gridTex(g, cp)),
    };
    const container = new Container();
    const shadow = new Graphics();
    shadow.ellipse(0, -1, 6, 2.2).fill({ color: 0x050806, alpha: 0.42 });
    container.addChild(shadow);
    const sprite = new Sprite(frames.idle[0]);
    sprite.anchor.set(0.5, 1);
    container.addChild(sprite);

    const c0 = POS.entry.c + (Math.random() - 0.5) * 0.22;
    const r0 = POS.entry.r + (Math.random() - 0.5) * 0.22;
    container.x = (c0 - r0) * (TW / 2);
    container.y = (c0 + r0) * (TH / 2);
    container.zIndex = container.y;
    this.entityLayer.addChild(container);

    return {
      id: c.id,
      c: c0,
      r: r0,
      tc: c0,
      tr: r0,
      moving: false,
      mode: 'idle',
      stateKey: '',
      facing: -1,
      waitUntil: 0,
      patrolIdx: Math.floor(Math.random() * PATROL.length),
      phase: Math.random() * 1000,
      container,
      sprite,
      frames,
    };
  }

  private syncActor(a: Actor, c: Character): void {
    const questing = c.status === 'questing';
    const taskType = questing ? null : (c.task?.type ?? null);
    const key = questing ? 'questing' : taskType ? `task:${taskType}` : 'idle';
    if (key === a.stateKey) return;
    const wasHidden = a.stateKey === 'questing';
    a.stateKey = key;

    if (questing) {
      a.mode = 'hidden';
      a.moving = false;
      a.container.visible = false;
      return;
    }

    a.container.visible = true;
    if (wasHidden) {
      a.c = POS.entry.c + (Math.random() - 0.5) * 0.22;
      a.r = POS.entry.r + (Math.random() - 0.5) * 0.22;
      a.facing = -1;
      a.container.x = (a.c - a.r) * (TW / 2);
      a.container.y = (a.c + a.r) * (TH / 2);
      a.container.zIndex = a.container.y;
    }

    if (taskType === 'guard') {
      a.mode = 'guard';
      a.moving = false;
      a.waitUntil = performance.now() + 300 + Math.random() * 500;
    } else if (taskType) {
      a.mode = 'task';
      const spot = SPOTS[taskType as Exclude<TaskType, 'guard'>];
      // slight per-character offset so two hands on the same duty don't stack on one pixel
      let h = 0;
      for (let i = 0; i < a.id.length; i++) h = (h * 31 + a.id.charCodeAt(i)) | 0;
      const jc = (((h & 7) - 3.5) / 7) * 0.4;
      const jr = ((((h >> 3) & 7) - 3.5) / 7) * 0.4;
      this.moveActorTo(a, spot.c + jc, spot.r + jr);
    } else {
      a.mode = 'idle';
      a.moving = false;
      a.waitUntil = performance.now() + 500 + Math.random() * 1600;
    }
  }

  private moveActorTo(a: Actor, tc: number, tr: number): void {
    a.tc = tc;
    a.tr = tr;
    a.moving = true;
    a.waitUntil = 0;
  }

  private updateActor(a: Actor, dt: number, now: number): void {
    if (a.mode === 'hidden' || !a.container.visible) return;

    if (a.moving) {
      const step = (0.5 * dt) / 1000;
      const dc = a.tc - a.c;
      const dr = a.tr - a.r;
      const dist = Math.hypot(dc, dr);
      if (dist <= step) {
        a.c = a.tc;
        a.r = a.tr;
        a.moving = false;
        if (a.mode === 'idle') a.waitUntil = now + 2400 + Math.random() * 3600;
        else if (a.mode === 'guard') a.waitUntil = now + 900 + Math.random() * 800;
      } else {
        a.c += (dc / dist) * step;
        a.r += (dr / dist) * step;
        const screenDx = dc - dr;
        if (Math.abs(screenDx) > 0.001) a.facing = screenDx > 0 ? 1 : -1;
      }
    } else if (now >= a.waitUntil) {
      if (a.mode === 'idle') {
        const p = WANDER[Math.floor(Math.random() * WANDER.length)];
        if (Math.hypot(p.c - a.c, p.r - a.r) > 0.3) this.moveActorTo(a, p.c, p.r);
        else a.waitUntil = now + 900;
      } else if (a.mode === 'guard') {
        a.patrolIdx = (a.patrolIdx + 1) % PATROL.length;
        const p = PATROL[a.patrolIdx];
        this.moveActorTo(a, p.c, p.r);
      }
    }

    const x = (a.c - a.r) * (TW / 2);
    const y = (a.c + a.r) * (TH / 2);
    a.container.x = x;
    a.container.y = y;
    a.container.zIndex = y;

    const anim: 'walk' | 'idle' | 'task' = a.moving ? 'walk' : a.mode === 'task' ? 'task' : 'idle';
    const interval = anim === 'walk' ? 150 : anim === 'task' ? 300 : 760;
    const list = a.frames[anim];
    const idx = Math.floor((now + a.phase) / interval) % list.length;
    if (a.sprite.texture !== list[idx]) a.sprite.texture = list[idx];
    if (a.sprite.scale.x !== a.facing) a.sprite.scale.x = a.facing;
  }

  /* ------------------------------------------------------------------ */
  /*  Particles                                                          */
  /* ------------------------------------------------------------------ */

  private spawnEmber(): void {
    if (this.particles.length > 70) return;
    const fire = iso(POS.campfire.c, POS.campfire.r);
    const spr = new Sprite(Texture.WHITE);
    spr.anchor.set(0.5);
    spr.width = 2;
    spr.height = 2;
    spr.tint = [0xffb454, 0xff8a3c, 0xffd27a][Math.floor(Math.random() * 3)];
    spr.x = fire.x + FX.campfireSparks.dx + (Math.random() * 2 - 1) * 3;
    spr.y = fire.y + FX.campfireSparks.dy + (Math.random() * 2 - 1) * 1.5;
    spr.blendMode = 'add';
    this.fxLayer.addChild(spr);
    const maxLife = 0.9 + Math.random() * 1.1;
    this.particles.push({
      sprite: spr,
      vx: (Math.random() * 2 - 1) * 5,
      vy: -(9 + Math.random() * 9),
      life: maxLife,
      maxLife,
      kind: 'ember',
      phase: Math.random() * 6.28,
      grow: 0,
    });
  }

  private spawnSmoke(): void {
    if (this.particles.length > 90) return;
    const home = iso(POS.tent.c, POS.tent.r);
    const spr = new Sprite(this.softTex);
    spr.anchor.set(0.5);
    spr.tint = 0x9aa59d;
    spr.width = 7;
    spr.height = 7;
    spr.x = home.x + FX.chimneyTop.dx + (Math.random() * 2 - 1) * 1.5;
    spr.y = home.y + FX.chimneyTop.dy;
    spr.alpha = 0.24;
    this.fxLayer.addChild(spr);
    const maxLife = 3.2 + Math.random() * 1.2;
    this.particles.push({
      sprite: spr,
      vx: 1.5 + (Math.random() * 2 - 1) * 1.5,
      vy: -(5.5 + Math.random() * 3),
      life: maxLife,
      maxLife,
      kind: 'smoke',
      phase: Math.random() * 6.28,
      grow: 5.5,
    });
  }

  private updateParticles(dt: number, now: number): void {
    const sec = dt / 1000;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= sec;
      if (p.life <= 0) {
        p.sprite.destroy();
        this.particles.splice(i, 1);
        continue;
      }
      const k = p.life / p.maxLife;
      if (p.kind === 'ember') {
        p.sprite.x += (p.vx + Math.sin(now / 420 + p.phase) * 4) * sec;
        p.sprite.y += p.vy * sec;
        p.sprite.alpha = Math.min(1, k * 1.6);
      } else {
        p.sprite.x += p.vx * sec + Math.sin(now / 900 + p.phase) * 0.6 * sec;
        p.sprite.y += p.vy * sec;
        const w = 7 + (1 - k) * p.grow * 4;
        p.sprite.width = w;
        p.sprite.height = w;
        p.sprite.alpha = 0.24 * Math.min(1, k * 2.2);
      }
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Tick, layout, input                                                */
  /* ------------------------------------------------------------------ */

  private onTick = (ticker: { deltaMS: number }): void => {
    const dt = Math.min(ticker.deltaMS, 100);
    const now = performance.now();

    if (this.fireLit) {
      const frames = this.textures.campfireLit;
      const fms = WORLD.campfireLit.frameMs ?? 150;
      const idx = Math.floor(now / fms) % frames.length;
      if (this.campfireSprite.texture !== frames[idx]) this.campfireSprite.texture = frames[idx];

      this.glowT += dt / 1000;
      const pulse = 1 + Math.sin(this.glowT * 7.3) * 0.06 + Math.sin(this.glowT * 13.1) * 0.03;
      this.glow.alpha = 0.34 * pulse;
      this.glow.scale.set(this.glowBase.x * pulse, this.glowBase.y * pulse);

      this.emberAcc += dt;
      while (this.emberAcc > 170) {
        this.emberAcc -= 170;
        if (!this.reduceMotion) this.spawnEmber();
      }
    }
    if (this.hasCabin) {
      this.smokeAcc += dt;
      while (this.smokeAcc > 430) {
        this.smokeAcc -= 430;
        if (!this.reduceMotion) this.spawnSmoke();
      }
    }

    this.updateParticles(dt, now);

    if (!this.reduceMotion) {
      for (const f of this.fogBlobs) {
        f.s.x += (f.speed * dt) / 1000;
        if (f.s.x > 132) f.s.x = -132;
        if (f.s.x < -132) f.s.x = 132;
      }
    }

    for (const a of this.actors.values()) this.updateActor(a, dt, now);

    if (this.marker.visible) {
      this.marker.y = this.markerBaseY + Math.sin(now / 260) * 2;
    }
  };

  private layout(): void {
    if (!this.inited) return;
    const w = this.app.screen.width;
    const h = this.app.screen.height;
    const portrait = h >= w;
    // Portrait: let the island use the full width and tuck its outer trees behind the side rails.
    const availW = Math.max(120, (portrait ? w - 6 : w - 10));
    const top = portrait ? 10 : 54;
    const bottom = portrait ? 10 : 88;
    const availH = Math.max(120, h - top - bottom - 10);
    const scale = Math.min(availW / BOUNDS.w, availH / BOUNDS.h, 5.4);
    this.world.scale.set(scale);
    const cx = w / 2;
    const cy = portrait ? h * 0.44 : top + availH / 2;
    this.world.position.set(cx - BOUNDS.cx * scale, cy - BOUNDS.cy * scale);
    this.app.stage.hitArea = this.app.screen;
  }

  private onPointerDown = (e: { global: { x: number; y: number } }): void => {
    if (!this.inited) return;
    const p = this.world.toLocal(e.global as never);
    // characters first
    let best: Actor | null = null;
    let bestY = -Infinity;
    for (const a of this.actors.values()) {
      if (!a.container.visible) continue;
      const ax = a.container.x;
      const ay = a.container.y;
      if (Math.abs(p.x - ax) <= 9 && p.y >= ay - 21 && p.y <= ay + 2) {
        if (ay > bestY) {
          bestY = ay;
          best = a;
        }
      }
    }
    if (best) {
      this.cbs.onSelectCharacter(best.id);
      return;
    }
    const fire = iso(POS.campfire.c, POS.campfire.r);
    if (Math.abs(p.x - fire.x) <= 12 && p.y >= fire.y - 21 && p.y <= fire.y + 4) {
      this.cbs.onSelectBuilding('campfire');
      return;
    }
    const home = iso(POS.tent.c, POS.tent.r);
    if (this.hasCabin) {
      if (Math.abs(p.x - home.x) <= 31 && p.y >= home.y - 52 && p.y <= home.y + 3) {
        this.cbs.onSelectBuilding('cabin');
        return;
      }
    } else if (Math.abs(p.x - home.x) <= 24 && p.y >= home.y - 35 && p.y <= home.y + 3) {
      this.cbs.onSelectBuilding('tent');
      return;
    }
    this.cbs.onSelectBuilding(null);
  };
}

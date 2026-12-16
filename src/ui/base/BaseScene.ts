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
  entry: { c: 4.65, r: 1.5 },
  station: { c: 3.55, r: 2.35 },
  bookshelf: { c: 0.72, r: 2.75 },
};

const SPOTS: Record<Exclude<TaskType, 'guard'>, { c: number; r: number }> = {
  cook: { c: 3.95, r: 2.62 },
  learn: { c: 1.12, r: 2.98 },
};

const PATROL = [
  { c: 1.15, r: 2.5 },
  { c: 2.3, r: 1.1 },
  { c: 4.4, r: 1.5 },
  { c: 4.55, r: 2.85 },
  { c: 3.4, r: 3.55 },
  { c: 1.7, r: 3.45 },
];

const WANDER = [
  { c: 1.1, r: 2.9 },
  { c: 2.2, r: 3.35 },
  { c: 3.3, r: 3.3 },
  { c: 4.4, r: 2.85 },
  { c: 4.5, r: 1.7 },
  { c: 3.7, r: 1.5 },
  { c: 2.95, r: 3.75 },
  { c: 1.2, r: 3.7 },
];

const BOUNDS = { w: 184, h: 126, cx: 8, cy: 21 };
const DIRT_TILES = new Set(['2,1', '3,1', '2,2', '3,2']);
const MIN_ZOOM = 0.7;
const MAX_ZOOM = 2.8;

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
  private backLayer = new Container();
  private entityLayer = new Container();
  private fxLayer = new Container();
  private fogLayer = new Container();

  private textures: Record<string, Texture[]> = {};
  private softTex!: Texture;
  private inited = false;
  private destroyed = false;

  private homeNode: Container | null = null;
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
  private hasStation = false;
  private hasShelf = false;
  private stationNode: Container | null = null;
  private shelfNode: Container | null = null;
  private fireLit = false;
  private reduceMotion = false;
  private selected: BuildingKind | null = null;
  private state: SceneState | null = null;
  private pendingSync = false;
  private ro?: ResizeObserver;

  /* zoom + pointer gesture state */
  private baseScale = 1;
  private zoom = 1;
  private homeScreen = { x: 0, y: 0 };
  private pointers = new Map<number, { x: number; y: number }>();
  private prevPinchDist = 0;
  private tapCandidate: { id: number; x: number; y: number } | null = null;

  constructor(host: HTMLElement, cbs: SceneCallbacks) {
    this.host = host;
    this.cbs = cbs;
  }

  /* ------------------------------------------------------------------ */

  async init(): Promise<void> {
    await this.app.init({
      background: 0x060a09,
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
    this.app.stage.on('pointermove', this.onPointerMove);
    this.app.stage.on('pointerup', this.onPointerUp);
    this.app.stage.on('pointerupoutside', this.onPointerUp);
    this.app.stage.on('pointercancel', this.onPointerCancel);
    this.app.canvas.addEventListener('wheel', this.onWheel, { passive: false });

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
    this.app.canvas?.removeEventListener('wheel', this.onWheel);
    try {
      this.app.destroy(true, { children: true });
    } catch {
      /* ignore teardown races */
    }
    if (this.app.canvas?.parentElement === this.host) {
      this.host.removeChild(this.app.canvas);
    }
  }

  /** Zoom relative to the current view (used by the + / − HUD buttons). */
  zoomBy(factor: number): void {
    if (!this.inited) return;
    const w = this.app.screen.width;
    const h = this.app.screen.height;
    this.zoomAt(w / 2, h * 0.44, factor);
  }

  getZoom(): number {
    return this.zoom;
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
  /*  Scene construction — a lone tent in the dark, wrapped in fog       */
  /* ------------------------------------------------------------------ */

  private buildScene(): void {
    const app = this.app;
    this.entityLayer.sortableChildren = true;
    this.world.addChild(this.groundLayer);
    this.world.addChild(this.backLayer);
    this.world.addChild(this.entityLayer);
    this.world.addChild(this.fxLayer);
    this.world.addChild(this.fogLayer);
    app.stage.addChild(this.world);

    this.drawGround();
    this.buildAtmosphere();
    this.rebuildHome(true);
    this.buildProps();
    this.buildGlow();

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
        const far = c === 0 || c === COLS - 1 || r === 0 || r === ROWS - 1;
        const dirt = DIRT_TILES.has(`${c},${r}`);
        const colors = dirt
          ? [0x15130f, 0x181510]
          : far
            ? [0x070d0b, 0x08100d]
            : [0x0b1310, 0x0d1613];
        const base = colors[(c + r) % 2];
        g.poly([x, y - 8, x + 16, y, x, y + 8, x - 16, y]).fill({ color: base });

        const speck = dirt ? 0x1f1b13 : 0x111c17;
        for (let k = 0; k < 2; k++) {
          const sx = Math.round((rand() * 2 - 1) * 10);
          const sy = Math.round((rand() * 2 - 1) * 4.2);
          if (Math.abs(sx) / 16 + Math.abs(sy) / 8 < 0.7) {
            g.rect(Math.round(x + sx), Math.round(y + sy), 2, 1).fill({ color: speck, alpha: 0.8 });
          }
        }

        const litEdge = dirt ? 0x2a2418 : far ? 0x101b16 : 0x16231c;
        g.moveTo(x, y - 8)
          .lineTo(x - 16, y)
          .stroke({ width: 1, color: litEdge, alpha: 0.35 });
        g.moveTo(x + 16, y)
          .lineTo(x, y + 8)
          .stroke({ width: 1, color: 0x030605, alpha: 0.5 });
      }
    }
  }

  private buildAtmosphere(): void {
    // cold ambient glow behind the tent so its silhouette reads in the dark
    const home = iso(POS.tent.c, POS.tent.r);
    const moon = new Sprite(this.softTex);
    moon.anchor.set(0.5);
    moon.tint = 0x5f8794;
    moon.alpha = 0.14;
    moon.width = 170;
    moon.height = 96;
    moon.x = home.x - 4;
    moon.y = home.y - 16;
    this.backLayer.addChild(moon);

    // dark rolling fog — thicker toward the edges, thinner near the tent
    const rand = seeded(77);
    const count = 11;
    for (let i = 0; i < count; i++) {
      const s = new Sprite(this.softTex);
      s.anchor.set(0.5);
      s.tint = 0x84a598;
      const edge = i < 7;
      s.alpha = edge ? 0.09 + rand() * 0.06 : 0.045 + rand() * 0.03;
      s.width = edge ? 95 + rand() * 70 : 70 + rand() * 40;
      s.height = edge ? 36 + rand() * 24 : 26 + rand() * 16;
      if (edge) {
        const side = i % 2 === 0 ? -1 : 1;
        s.x = side * (38 + rand() * 62);
        s.y = -14 + rand() * 62;
      } else {
        s.x = (rand() * 2 - 1) * 55;
        s.y = (rand() * 2 - 1) * 26 + 14;
      }
      this.fogBlobs.push({ s, speed: (1.6 + rand() * 2.8) * (rand() > 0.5 ? 1 : -1) });
      this.fogLayer.addChild(s);
    }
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
      .fill({ color: 0x020403, alpha: 0.55 });
    node.addChild(shadow);
    const tex = this.hasCabin ? this.textures.cabin[0] : this.textures.tent[0];
    const spr = new Sprite(tex);
    spr.anchor.set(0.5, 1);
    node.addChild(spr);
    this.entityLayer.addChild(node);
    this.homeNode = node;
    if (this.glow) this.positionGlow();
    if (!silent) this.updateMarker();
  }

  /** Constructible props: cooking station and bookshelf (hidden until built). */
  private buildProps(): void {
    const stationPos = iso(POS.station.c, POS.station.r);
    const station = new Container();
    station.x = stationPos.x;
    station.y = stationPos.y;
    station.zIndex = stationPos.y;
    const sShadow = new Graphics();
    sShadow.ellipse(0, -2, 11, 3.6).fill({ color: 0x020403, alpha: 0.5 });
    station.addChild(sShadow);
    const sSpr = new Sprite(this.textures.cookingStation[0]);
    sSpr.anchor.set(0.5, 1);
    station.addChild(sSpr);
    station.visible = false;
    this.entityLayer.addChild(station);
    this.stationNode = station;

    const shelfPos = iso(POS.bookshelf.c, POS.bookshelf.r);
    const shelf = new Container();
    shelf.x = shelfPos.x;
    shelf.y = shelfPos.y;
    shelf.zIndex = shelfPos.y;
    const bShadow = new Graphics();
    bShadow.ellipse(0, -1, 8, 2.2).fill({ color: 0x020403, alpha: 0.5 });
    shelf.addChild(bShadow);
    const bSpr = new Sprite(this.textures.bookshelf[0]);
    bSpr.anchor.set(0.5, 1);
    shelf.addChild(bSpr);
    shelf.visible = false;
    this.entityLayer.addChild(shelf);
    this.shelfNode = shelf;
  }

  private positionGlow(): void {
    const home = iso(POS.tent.c, POS.tent.r);
    this.glow.x = home.x + FX.fireGlow.dx;
    this.glow.y = home.y + FX.fireGlow.dy;
  }

  private buildGlow(): void {
    this.glow = new Sprite(this.softTex);
    this.glow.anchor.set(0.5);
    this.glow.blendMode = 'add';
    this.glow.tint = 0xff9a4a;
    this.glow.width = 96;
    this.glow.height = 56;
    this.glow.alpha = 0;
    this.glowBase = { x: this.glow.scale.x, y: this.glow.scale.y };
    this.fxLayer.addChild(this.glow);
    this.positionGlow();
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
    if (base.cookingStation !== this.hasStation) {
      this.hasStation = base.cookingStation;
      if (this.stationNode) this.stationNode.visible = this.hasStation;
      this.updateMarker();
    }
    if (base.bookshelf !== this.hasShelf) {
      this.hasShelf = base.bookshelf;
      if (this.shelfNode) this.shelfNode.visible = this.hasShelf;
      this.updateMarker();
    }
    if (base.fireLit !== this.fireLit) {
      this.fireLit = base.fireLit;
      if (!this.fireLit) {
        this.glow.alpha = 0;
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
    const h = iso(POS.tent.c, POS.tent.r);
    const st = iso(POS.station.c, POS.station.r);
    const sh = iso(POS.bookshelf.c, POS.bookshelf.r);
    let p = { x: h.x, y: h.y - (this.hasCabin ? 62 : 44) };
    if (sel === 'cookingStation') p = { x: st.x, y: st.y - 28 };
    else if (sel === 'bookshelf') p = { x: sh.x, y: sh.y - 28 };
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
    shadow.ellipse(0, -1, 6, 2.2).fill({ color: 0x020403, alpha: 0.5 });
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
  /*  Particles — embers from the tent mouth, smoke from the cabin       */
  /* ------------------------------------------------------------------ */

  private spawnEmber(): void {
    if (this.particles.length > 60) return;
    const home = iso(POS.tent.c, POS.tent.r);
    const spr = new Sprite(Texture.WHITE);
    spr.anchor.set(0.5);
    spr.width = 2;
    spr.height = 2;
    spr.tint = [0xffb454, 0xff8a3c, 0xffd27a][Math.floor(Math.random() * 3)];
    spr.x = home.x + FX.fireEmbers.dx + (Math.random() * 2 - 1) * 5;
    spr.y = home.y + FX.fireEmbers.dy + (Math.random() * 2 - 1) * 1.5;
    spr.blendMode = 'add';
    this.fxLayer.addChild(spr);
    const maxLife = 1.1 + Math.random() * 1.3;
    this.particles.push({
      sprite: spr,
      vx: (Math.random() * 2 - 1) * 5,
      vy: -(8 + Math.random() * 9),
      life: maxLife,
      maxLife,
      kind: 'ember',
      phase: Math.random() * 6.28,
      grow: 0,
    });
  }

  private spawnSmoke(): void {
    if (this.particles.length > 80) return;
    const home = iso(POS.tent.c, POS.tent.r);
    const spr = new Sprite(this.softTex);
    spr.anchor.set(0.5);
    spr.tint = 0x77827b;
    spr.width = 7;
    spr.height = 7;
    spr.x = home.x + FX.chimneyTop.dx + (Math.random() * 2 - 1) * 1.5;
    spr.y = home.y + FX.chimneyTop.dy;
    spr.alpha = 0.22;
    this.fxLayer.addChild(spr);
    const maxLife = 3.2 + Math.random() * 1.2;
    this.particles.push({
      sprite: spr,
      vx: 1.4 + (Math.random() * 2 - 1) * 1.5,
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
        p.sprite.alpha = 0.22 * Math.min(1, k * 2.2);
      }
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Tick                                                               */
  /* ------------------------------------------------------------------ */

  private onTick = (ticker: { deltaMS: number }): void => {
    const dt = Math.min(ticker.deltaMS, 100);
    const now = performance.now();

    if (this.fireLit) {
      this.glowT += dt / 1000;
      const pulse = 1 + Math.sin(this.glowT * 7.3) * 0.07 + Math.sin(this.glowT * 13.1) * 0.035;
      this.glow.alpha = 0.38 * pulse;
      this.glow.scale.set(this.glowBase.x * pulse, this.glowBase.y * pulse);

      this.emberAcc += dt;
      while (this.emberAcc > 190) {
        this.emberAcc -= 190;
        if (!this.reduceMotion) this.spawnEmber();
      }
    }
    if (this.hasCabin && this.fireLit) {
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

  /* ------------------------------------------------------------------ */
  /*  Layout + zoom                                                      */
  /* ------------------------------------------------------------------ */

  private layout(): void {
    if (!this.inited) return;
    const w = this.app.screen.width;
    const h = this.app.screen.height;
    const portrait = h >= w;
    const availW = Math.max(120, portrait ? w - 6 : w - 10);
    const top = portrait ? 10 : 54;
    const bottom = portrait ? 10 : 88;
    const availH = Math.max(120, h - top - bottom - 10);
    this.baseScale = Math.min(availW / BOUNDS.w, availH / BOUNDS.h, 5.4);
    this.zoom = 1;
    this.homeScreen = { x: w / 2, y: portrait ? h * 0.44 : top + availH / 2 };
    const scale = this.baseScale * this.zoom;
    this.world.scale.set(scale);
    this.world.position.set(this.homeScreen.x - BOUNDS.cx * scale, this.homeScreen.y - BOUNDS.cy * scale);
    this.app.stage.hitArea = this.app.screen;
  }

  /** Zoom by `factor`, keeping the world point under (sx, sy) fixed on screen. */
  private zoomAt(sx: number, sy: number, factor: number): void {
    const oldScale = this.baseScale * this.zoom;
    const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, this.zoom * factor));
    if (Math.abs(nextZoom - this.zoom) < 0.0001) return;
    const wx = (sx - this.world.position.x) / oldScale;
    const wy = (sy - this.world.position.y) / oldScale;
    this.zoom = nextZoom;
    const newScale = this.baseScale * this.zoom;
    this.world.scale.set(newScale);
    this.world.position.set(sx - wx * newScale, sy - wy * newScale);
  }

  /* ------------------------------------------------------------------ */
  /*  Input: tap to select, pinch / wheel to zoom                        */
  /* ------------------------------------------------------------------ */

  private onPointerDown = (e: { pointerId: number; global: { x: number; y: number } }): void => {
    if (!this.inited) return;
    this.pointers.set(e.pointerId, { x: e.global.x, y: e.global.y });
    if (this.pointers.size === 1) {
      this.tapCandidate = { id: e.pointerId, x: e.global.x, y: e.global.y };
      this.prevPinchDist = 0;
    } else if (this.pointers.size === 2) {
      this.tapCandidate = null;
      this.prevPinchDist = this.pinchDistance();
    }
  };

  private pinchDistance(): number {
    const pts = Array.from(this.pointers.values());
    if (pts.length < 2) return 0;
    return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  }

  private onPointerMove = (e: { pointerId: number; global: { x: number; y: number } }): void => {
    if (!this.inited) return;
    const cur = this.pointers.get(e.pointerId);
    if (!cur) return;
    cur.x = e.global.x;
    cur.y = e.global.y;
    if (this.pointers.size === 2) {
      const dist = this.pinchDistance();
      if (this.prevPinchDist > 0 && dist > 0) {
        const pts = Array.from(this.pointers.values());
        const midX = (pts[0].x + pts[1].x) / 2;
        const midY = (pts[0].y + pts[1].y) / 2;
        this.zoomAt(midX, midY, dist / this.prevPinchDist);
      }
      this.prevPinchDist = dist;
    }
  };

  private onPointerUp = (e: { pointerId: number; global: { x: number; y: number } }): void => {
    if (!this.inited) return;
    const cur = this.pointers.get(e.pointerId);
    const tap = this.tapCandidate;
    if (cur) {
      cur.x = e.global.x;
      cur.y = e.global.y;
    }
    this.pointers.delete(e.pointerId);
    if (this.pointers.size < 2) this.prevPinchDist = 0;
    if (
      tap &&
      tap.id === e.pointerId &&
      this.pointers.size === 0 &&
      Math.hypot(e.global.x - tap.x, e.global.y - tap.y) < 10
    ) {
      this.handleTap(e.global.x, e.global.y);
    }
    if (this.pointers.size === 0) this.tapCandidate = null;
  };

  private onPointerCancel = (e: { pointerId: number }): void => {
    this.pointers.delete(e.pointerId);
    this.prevPinchDist = 0;
    if (this.pointers.size === 0) this.tapCandidate = null;
  };

  private onWheel = (ev: WheelEvent): void => {
    if (!this.inited) return;
    ev.preventDefault();
    const rect = this.app.canvas.getBoundingClientRect();
    const sx = ev.clientX - rect.left;
    const sy = ev.clientY - rect.top;
    const factor = ev.deltaY < 0 ? 1.12 : 1 / 1.12;
    this.zoomAt(sx, sy, factor);
  };

  private handleTap(sx: number, sy: number): void {
    const p = this.world.toLocal({ x: sx, y: sy } as never) as { x: number; y: number };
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
    if (this.hasStation) {
      const st = iso(POS.station.c, POS.station.r);
      if (Math.abs(p.x - st.x) <= 13 && p.y >= st.y - 23 && p.y <= st.y + 3) {
        this.cbs.onSelectBuilding('cookingStation');
        return;
      }
    }
    if (this.hasShelf) {
      const sh = iso(POS.bookshelf.c, POS.bookshelf.r);
      if (Math.abs(p.x - sh.x) <= 10 && p.y >= sh.y - 24 && p.y <= sh.y + 3) {
        this.cbs.onSelectBuilding('bookshelf');
        return;
      }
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
  }
}

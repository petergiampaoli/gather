# gather

**a dungeon quest base builder** — a mobile-first POC built as a locally hosted PWA.

You wake in cold earth beside a tent with no memory of how you got here. Keep a fire, cook what the woods give you, send hands on timed quests, raise a cabin, welcome strangers to the firelight, and chart the land around you.

Built to nail the **feel** first: pixel-art isometric camp, animated hands doing their assigned work, mood-reactive atmosphere — then the full survival loop underneath.

---

## Run it

```bash
npm install
npm run dev
```

Then open the printed URL (default `http://localhost:5173`) on your computer, or on your phone on the same Wi-Fi (Vite prints the Network URL — e.g. `http://192.168.x.x:5173`).

Portrait or landscape both work. In portrait the top bar becomes the left rail and the bottom dock becomes the right rail; the layout re-flows automatically when you rotate.

### Production / installable PWA

```bash
npm run build
npm run preview   # http://localhost:4173, also exposed on your LAN
```

On your phone, open the preview URL and "Add to Home Screen" — it launches fullscreen with the campfire icon and caches the shell for offline replay (served over LAN HTTP, so installability depends on the browser).

### Scripts

| script | what it does |
| --- | --- |
| `npm run dev` | Vite dev server on the LAN |
| `npm run build` | typecheck + production build |
| `npm run preview` | serve the production build on the LAN |
| `npm run validate:art` | validate every pixel-art grid (row lengths, palette keys) |
| `npm run icons` | regenerate PWA icons from the pixel campfire |
| `npm run e2e` | headless Chrome smoke test + screenshot tour (`shots/`) using `playwright-core` and your installed Chrome |

---

## What is in this POC

### Character creation
- Amnesia intro sequence, then "Who are you, before?"
- Name (with reroll), 6 points to allocate across **STR / AGI / END / INT / WIL**, live derived HP / stamina / combat preview, animated pixel portrait that follows your name.
- Starting **clothing** (Tattered Tunic · Wool Cloak · Hide Vest) and **tool / weapon** (Hatchet · Hunting Knife · Wooden Staff).

### The camp (base view)
- PixiJS isometric clearing on a 6×5 diamond grid: tent, campfire, garden patch, forest ring, drifting fog, firelight glow, floating embers, chimney smoke.
- Tap the tent / campfire / cabin to open its panel; tap a hand to open their sheet.
- Hands are visible in the clearing doing their assigned work: wandering, patrolling (guard), tending the garden, cooking at the fire, hammering by the tent/cabin, sitting to rest/learn. Hands on quests disappear into the woods and walk back in from the treeline when they return.
- **Camp mood** (shown as a chip and a canvas tint): *Comfortable*, *Uneasy*, *Unattended*, *Under Siege*.
- **Tutorial** ("the first night") walks you through: send a quest → wait / hasten time → light the fire → cook the squirrel → raise the cabin → welcome the stranger.

### Quests & tasks
- **Quest timer** from **1 minute to 6 hours in 1-minute steps** (nonlinear slider + `−`/`+` 1-min buttons + presets). Longer trips haul more; **food only comes back from trips longer than 5 minutes**.
- Party of up to 3 hands: +60% haul per extra hand, everyone earns full XP.
- Live yield preview and XP/skill preview before you send.
- **Camp tasks** per hand: **Guard, Farm, Cook, Build, Learn, Rest** (or Idle). Each accrues XP for its skill and has a concrete effect.
- **Raids**: without anyone on **Guard**, raids can strike after 45 minutes (then every 60–90 min). Defense = shelter + 100% of guards + 40% of other hands at camp. A raid can be repelled or steal ~25% of stores and dent mood. Guarding deters raids entirely.

### The team (fantasy-football style)
- Roster sorted by level: level badge, animated portrait, name, **BUSY / AVAILABLE** chip, current task, **mood** and **stamina** bars all visible in the list.
- Detail sheet: level & XP, condition (HP, stamina, hunger, mood), core stat block, **five skill bars** (Cooking, Gathering, Hunting, Building, Combat) with live effect text, equipment slots with swapping among owned gear, work assignment, and **past work** with XP, skill XP and haul per task — plus **Popularity**, **Base impact** and Combat power.
- **Arrivals** wait at the bottom ("At the edge of the firelight") with bio, stats and gear — welcome them or turn them away. **Cast out** hands you no longer want.

### The world
- **Map** of five areas: Surrounding Woods (known), Old Orchard, Hunter's Ridge, Rocky Outcrop, Sunken Hollow.
- Unknown nodes are scouted with a **15-minute scout quest**; each new area has its own yield table. Hunter's Ridge hides the **Worn Pickaxe**, which gates **stone** (Rocky Outcrop / Sunken Hollow) until someone in the party carries it.
- **News feed** ("Camp Chronicle") logs quests, discoveries, arrivals, level-ups, raids, fires, meals and gossip.
- **Stores** view with resources, camp facts, quick fire/cook actions and owned equipment.
- **Profile** (day, base level, counters) and **Preferences** (time speed ×1/×10/×60, reduced motion, reset).

### Progression
- **Character level** from quests, scouting and the Learn task. Each level grants **two random stat points** (+1 each, maybe the same stat twice) and updates HP / stamina / combat.
- **Skills** level from doing the work. Effects: gathering/hunting +10% relevant yield per level; cooking up to 12% faster per level; building −5% cabin wood cost per level (max −40%); combat +3 power per level.
- **Base** starts at level 1 (tent); the one-room cabin raises it to level 2 and unlocks the **cabin rest** perk — one idle hand recovers stamina much faster.
- **Build task** shaves 1 wood off the cabin cost every 2 game-minutes (max 5).
- **Habits**: hunger drains slowly, hands auto-eat cooked squirrel → berries → mushrooms when hungry, mood drifts toward a target based on fire, shelter, hunger, gear, rest, guard duty and recent raids.

---

## How "time" works

The camp runs on an in-game clock (`gameTime`) that advances by `realDelta × speed` (×1, ×10, ×60). Every timer — quests, arrival countdowns, task ticks, raid checks — is stored in game-time timestamps, so changing speed or reloading never breaks a timer. Each character ticks every 30 game-seconds; quest completion and the store are persisted to `localStorage` (`gather-save-v1`).

The hourglass button in the top bar (or left rail in portrait) cycles ×1 → ×10 → ×60. At ×60 a 6-minute quest takes 6 real seconds and a 6-hour quest takes 6 real minutes — handy for testing.

---

## Stack

- **Vite + React 18 + TypeScript**, state with **Zustand** (persisted).
- **PixiJS v8** for the isometric base scene — canvas-generated pixel textures with nearest-neighbour scaling, depth-sorted entities, additive fire glow, particle embers & smoke, drifting fog.
- **Pixel art is code**: UI icons are 14×14 string grids rendered as crisp inline SVG; world sprites (tent, cabin, campfire frames, pines, rocks, garden) and character frames are generated procedurally at boot onto offscreen canvases. No bitmap assets required.
- Fonts bundled locally via `@fontsource` (Pixelify Sans + VT323), so it works offline.
- Hand-written PWA manifest + service worker, icons generated by `scripts/make-icons.mjs` (zero-dependency PNG encoder).

```
src/
  art/        pixel.ts (palette, grid → canvas, Px builder), icons.ts, world.ts (sprites + char frames)
  game/       types.ts, data.ts (tunables, items, areas, tasks), engine.ts (pure sim), store.ts (zustand + actions)
  ui/         screens, views, modals, tutorial, building panel, base/BaseScene.ts (Pixi) + BaseView.tsx
  styles.css  the whole theme, including portrait rail / landscape bar re-flow
public/       manifest, sw.js, icons, sprites/ (optional drop-in overrides)
scripts/      validate-art.ts, make-icons.mjs, e2e.mjs
```

---

## Deferred / not in this POC

- **Audio** — the five soundscapes (menu, comfortable base, uncomfortable base, under siege, abandoned base) are intentionally left out of this build. The camp mood state and UI hooks are in place for a drop-in audio director later.
- Free building placement (Clash-of-Clans style drag/drop) — the grid and buildings are in place, but positions are fixed; more buildings beyond the cabin are future work.
- Full combat encounters, injuries and death; equipment crafting/durability; more areas and resources.
- Syncing between devices (save lives in this browser's `localStorage`).

---

## Credits

Built as a proof of concept. Pixel art, sound-less atmosphere, and all code in this repo are original to the project.

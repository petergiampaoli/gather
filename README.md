# gather

**a dungeon quest base builder** — a mobile-first POC built as a locally hosted PWA.

You wake in cold earth beside a tent with no memory of how you got here. Keep a fire, cook what the woods give you, send hands on timed quests, raise a cabin, welcome strangers to the firelight, and chart the land around you.

**Design split:** the UI is clean and modern (system font, flat line icons, monogram avatars, bottom sheets). The base view is the one place pixel art lives — a lone tent in dark fog, drawn procedurally in PixiJS.

---

## Run it

```bash
npm install
npm run dev
```

Open the printed URL (default `http://localhost:5173`) on your computer, or on your phone on the same Wi-Fi (Vite prints the Network URL — e.g. `http://192.168.x.x:5173`).

Portrait or landscape both work: in portrait the top bar becomes the left rail and the dock becomes the right rail; everything re-flows when you rotate.

### Production / installable PWA

```bash
npm run build
npm run preview   # http://localhost:4173, also exposed on your LAN
```

"Add to Home Screen" on your phone for fullscreen launch + offline shell caching.

### Scripts

| script | what it does |
| --- | --- |
| `npm run dev` | Vite dev server on the LAN |
| `npm run build` | typecheck + production build |
| `npm run preview` | serve the production build on the LAN |
| `npm run validate:art` | validate pixel-art grids (tent, cabin, character frames) |
| `npm run icons` | regenerate PWA icons |
| `npm run e2e` | headless Chrome smoke test + screenshot tour (`shots/`); needs `npm run build` first |

---

## What is in this POC

### Boot
- **First-time players:** clean title screen → amnesia intro → character creation → base.
- **Returning players:** a quick loading splash and **straight into the base** — no menu. Time passed while the app was closed is caught up on the way in.

### Character creation
- Name (with reroll), 6 points across **STR / AGI / END / INT / WIL**, live derived HP / stamina / combat preview, a monogram avatar in the character's palette colours.
- Starting **clothing** (Tattered Tunic · Wool Cloak · Hide Vest) and **tool / weapon** (Hatchet · Hunting Knife · Wooden Staff).

### The base (pixel view)
- **A lone tent in the dark, wrapped in heavy fog** — no trees, no campfire, no clutter. The camp mood chip + tint (Comfortable / Uneasy / Unattended / Under Siege) colour the night.
- **Zoom**: pinch with two fingers (anchored to your fingers), mouse wheel, or the − / + buttons in the HUD. Resets to fit on rotate.
- Hands are visible in the clearing doing their assigned work — wandering, patrolling, gardening, cooking, hammering, resting; hands on quests vanish into the fog and walk back in when they return.
- Tap the **tent** (or cabin) to open its panel: **light the fire**, **cook squirrel**, and — while it is still a tent — **raise the one-room cabin**. When the fire is lit, warm light spills from the tent mouth with drifting embers (the cabin adds chimney smoke); no extra props needed.

### Navigation: everything is a bottom sheet
- The base view is always underneath. **Characters, Tasks, Stores, Map, News** slide up as bottom sheets over it (dimmed scrim, ✕ or tap outside to close; the dock stays on top). Works on every screen size.

### Tasks sheet — Quest · Base · Explore
- **Quest**: a **location field** — tap it to open the **map picker**, choose a known area, confirm "Quest here". Then set the **timer (1 min – 6 h in 1-minute steps)**, pick up to 3 hands, read the live yield + XP preview, and send. Food only comes back from trips longer than 5 minutes.
- **Base**: guard banner and one row per hand at camp — assign **Guard, Farm, Cook, Build, Learn, Rest** (or Idle) and watch their effects.
- **Explore**: uncharted ground cards (with compass hints). Send a scout for 15 minutes; discoveries can turn up new places, new resources, and the **Worn Pickaxe** (which gates stone).
- **Instant actions (free for now):** every active quest/scout has **"Finish now — free"**; every working hand has **"Hurry — free"**, instantly finishing one batch of their camp task (berries, a cooked squirrel, build progress, XP…). Costs live in `RUSH_QUEST_COST` / `RUSH_TASK_COST` in `src/game/data.ts` — zeroed for now.

### Time runs on the world clock
- No time skip. One real minute is one game minute, and the **camp keeps running while the app is closed** — quests return, arrivals show up, and a "while you were away" note lands in the news. Character needs catch up only a bounded amount so a long absence doesn't starve anyone.
- The clock in the top bar (Day N · HH:MM) advances 1:1.

### News → articles
- **Every entry is clickable.** Quest returns open an article with **the full haul** (every resource with icon + count, plus the hands who carried it back, tappable to their sheet). Scout reports show the area and anything found. **Strangers, level-ups, skill-ups and meals open that character's sheet directly.**
- Unread count sits on the News dock icon.

### The team
- Roster sorted by level: level badge, monogram avatar, name, **BUSY / AVAILABLE**, current task, mood and stamina bars.
- Character sheet: level & XP, condition (health, stamina, hunger, mood), core stats, five skill bars (Cooking, Gathering, Hunting, Building, Combat), equipment swapping, work assignment, past-work history with XP + haul, **Popularity**, **Base impact**, Combat power, cast out.
- **Arrivals** wait at the bottom of the roster with bio and gear only — **stats stay hidden until they choose to stay**. Open a stranger from the news feed and you get the same locked sheet with Welcome / Turn away. After they stay, everything is visible.

### Map, Stores, Profile, Preferences
- **Map**: shared board with the location picker; known areas show yields and "Plan a quest here" (→ Tasks → Quest), uncharted nodes link to **Tasks → Explore**.
- **Stores**: all resources with descriptions, camp facts (base level, shelter, fire, defense, cabin rest), quick fire/cook buttons, owned equipment.
- **Profile**: day, base level, counters. **Preferences**: reduced motion, reset, notes on time & deferred sound.

### Progression & systems
- **Character levels** from quests, scouting and the Learn task — each level gives **two random stat points** (+1 each).
- **Skills** level by doing: gathering/hunting +10% relevant yield per level, cooking up to 12% faster per level, building −5% cabin cost per level, combat +3 power per level.
- **Base** level 1 (tent) → 2 (one-room cabin) with the **cabin rest** perk (one idle hand recovers stamina much faster). **Build** duty shaves 1 wood off the cabin cost every 2 min (max 5).
- **Raids** strike after 45 min without a guard; defense = shelter + guards + 40% of other hands at home. Guarding deters raids entirely.
- **Habits**: hunger drains, hands auto-eat cooked squirrel → berries → mushrooms, mood drifts with fire, shelter, food, work, gear and recent raids.
- **Saving**: `localStorage` (`gather-save-v1`), migrating older saves automatically.

---

## Stack

- **Vite + React 18 + TypeScript**, state via **Zustand** (persisted).
- **PixiJS v8** for the pixel base scene: canvas-generated pixel textures (nearest-neighbour), depth-sorted actors, additive fire light, ember/smoke particles, drifting fog, pinch/wheel/button zoom.
- **Clean UI**: system font stack, hand-drawn SVG line icons (`src/ui/UiIcon.tsx`), monogram avatars, CSS bottom sheets. No UI font downloads.
- **Pixel art is code**: tent + cabin sprites and 14×18 character frames are generated at boot (`src/art/world.ts`); optional drop-in overrides documented in `SPRITES.md`.
- Hand-written PWA manifest + network-first service worker; icons generated by `scripts/make-icons.mjs` (zero-dependency PNG encoder).

```
src/
  art/        pixel.ts (palette, grid → canvas, Px builder), world.ts (tent, cabin, character frames)
  game/       types.ts, data.ts (tunables, items, areas, tasks, rush costs), engine.ts (pure sim), store.ts
  ui/         UiIcon.tsx, Avatar.tsx, App screens, sheets/views, modals, TutorialCard, BuildingPanel,
              base/BaseScene.ts (Pixi) + BaseView.tsx, MapBoard/MapPickerModal
  styles.css  clean UI theme + portrait rail / landscape bar re-flow + bottom sheets
public/       manifest, sw.js, icons, sprites/ (optional drop-in overrides)
scripts/      validate-art.ts, make-icons.mjs, e2e.mjs
```

---

## Deferred / not in this POC

- **Audio** — the five soundscapes (menu, comfortable, uncomfortable, siege, abandoned) are intentionally left out; mood states are in place for an audio director later.
- Free building placement (grid dragging) and buildings beyond the cabin.
- Full combat encounters, injuries, crafting, durability.
- Cloud sync (the save lives in this browser's `localStorage`).

---

## Credits

Built as a proof of concept. Pixel base art, UI, and all code in this repo are original to the project.

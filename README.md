# gather

**a dungeon quest base builder** — a mobile-first POC built as a locally hosted PWA.

You wake in cold earth beside a tent with no memory of how you got here. Keep a fire, cook what the woods give you, send hands on timed quests, raise a cabin, welcome strangers to the firelight, and chart the land around you.

**Design split:** the UI is clean and modern (system font, flat line icons, monogram avatars, bottom sheets). The base view is the one place pixel art lives — a pixel camp in dark fog (tent → cabin, cooking station, bookshelf, and the hands themselves), drawn procedurally in PixiJS.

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
| `npm run validate:art` | validate pixel-art grids (tent, cabin, station, bookshelf, character frames) |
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
- **A camp in the dark, wrapped in heavy fog.** It starts with a lone tent; what you construct appears beside it — the **Cooking Station** (tripod and hanging pot) and the **Bookshelf** (against the cabin wall). The camp mood chip + tint (Comfortable / Uneasy / Unattended / Under Siege) colour the night.
- **Zoom**: pinch with two fingers (anchored to your fingers), mouse wheel, or the − / + buttons in the HUD. Resets to fit on rotate.
- Hands walk, patrol, cook at the station, study at the bookshelf and rest by the tent; hands on quests vanish into the fog and walk back in when they return.
- Tap the **tent / cabin**, **cooking station**, or **bookshelf** to open its panel. The tent panel lights the fire and links to Construct; the station panel lights the tent fire or cooks raw squirrel; the bookshelf panel shows its Learn slots.

### Navigation: everything is a bottom sheet
- The base view is always underneath. **Characters, Tasks, Construct, Stores, Map, News** slide up as bottom sheets over it (dimmed scrim, ✕ or tap outside to close; the dock stays on top).

### Tasks sheet — Quest · Base · Explore
- **Quest**: a **location field** — tap it to open the **map picker**, choose a known area, confirm "Quest here". Then set the **timer (1 min – 6 h in 1-minute steps)**, pick up to 3 hands, read the live yield + XP preview, and send. Food only comes back from trips longer than 5 minutes.
- **Base — the duty board**: drag hands from the roster into duty slots (pointer drag-and-drop with auto-scroll near the sheet edges, plus tap-a-hand-then-tap-a-slot fallback). Occupied slots have **Hurry — free** and ✕ (back to resting). Dropping a hand outside any slot lets them rest; dropping onto an occupied slot swaps.
  - **Duties & unlocks**: `Guard` is always available. `Cook` unlocks when the **Cooking Station** is built. `Learn` unlocks when the **Bookshelf** is built. `Farm` is locked ("no plots yet") and `Build` does not exist — **unassigned hands simply rest** (the default state).
  - **Slots by base level**: Base Lv 1 (tent) gives **1 slot** per unlocked duty; Base Lv 2 (cabin) doubles every unlocked duty to **2 slots**.
- **Explore**: uncharted ground cards (with compass hints). Send a scout for 15 minutes; discoveries can turn up new places, new resources, and the **Worn Pickaxe** (which gates stone).
- **Instant actions (free for now):** every active quest/scout has **"Finish now — free"**; occupied duty slots have **"Hurry — free"**, instantly finishing one batch of that work (a cooked squirrel, combat XP, XP batch…). Costs live in `RUSH_QUEST_COST` / `RUSH_TASK_COST` in `src/game/data.ts` — zeroed for now.

### Construct tab — the build tree
- **Tent** (built, Base Lv 1) → upgrade to **One-Room Cabin** for 10 wood (building-skill discounted). The cabin makes Base Lv 2, raises defense to 12, unlocks the Bookshelf, and doubles duty slots.
- **Cooking Station** — 5 wood. Unlocks the Cook duty and enables cooking (raw squirrel cooks at the station while the tent fire is lit).
- **Bookshelf** — requires the One-Room Cabin, 4 wood. Unlocks the Learn duty.
- **Garden Plot** — shown as not available yet (would unlock Farm).
- Constructions are **instant**: wood in, built. Every resting hand at camp gains **Building XP (+6)** when something goes up. The Building skill discounts all construction costs (−5%/level, max −40%).

### Housing — the shelter caps your team
- **Tent sleeps 3 hands. One-Room Cabin sleeps 6.** That is the maximum roster size; strangers cannot be welcomed while the camp is full ("The tent is full — 3 hands is the limit"), and they keep waiting at the firelight.

### Time runs on the world clock
- No time skip. One real minute is one game minute, and the **camp keeps running while the app is closed** — quests return, arrivals show up, and a "while you were away" note lands in the news. Character needs catch up only a bounded amount so a long absence doesn't starve anyone.

### News → articles
- **Every entry is clickable.** Quest returns open an article with **the full haul** (every resource with icon + count, plus the hands who carried it back, tappable to their sheet). Scout reports show the area and anything found. **Strangers, level-ups, skill-ups and meals open that character's sheet directly.**
- Unread count sits on the News dock icon.

### The team
- Roster sorted by level: level badge, monogram avatar, name, **BUSY / AVAILABLE**, current duty or *Resting*, mood and stamina bars.
- Character sheet: level & XP, condition (health, stamina, hunger, mood), core stats, five skill bars (Cooking, Gathering, Hunting, Building, Combat), equipment swapping, a **Duty** row with an **"Assign work →"** link to the duty board, past-work history with XP + haul, **Popularity**, **Base impact**, Combat power, cast out.
- **Arrivals** wait at the bottom of the roster with bio and gear only — **stats stay hidden until they choose to stay**. Open a stranger from the news feed and you get the same locked sheet with Welcome / Turn away (disabled when the camp is full).

### Map, Stores, Profile, Preferences
- **Map**: shared board with the location picker; known areas show yields and "Plan a quest here" (→ Tasks → Quest), uncharted nodes link to **Tasks → Explore**.
- **Stores**: all resources with descriptions, camp facts (base level, shelter, fire, defense, room), quick fire/cook buttons, owned equipment.
- **Profile**: day, base level, counters. **Preferences**: reduced motion, reset, notes on time & deferred sound.

### Progression & systems
- **Character levels** from quests, scouting and the Learn duty — each level gives **two random stat points** (+1 each).
- **Skills** level by doing: gathering/hunting +10% relevant yield per level, cooking up to 12% faster per level, building −5% construction cost per level, combat +3 power per level.
- **Cabin rest**: one resting hand recovers stamina much faster.
- **Raids** strike after 45 min without a guard; defense = shelter + guards + 40% of other hands at home. Guarding deters raids entirely.
- **Habits**: hunger drains; hands auto-eat cooked squirrel → berries → mushrooms; mood drifts with fire, shelter, food, gear, duty and recent raids.
- **Saving**: `localStorage` (`gather-save-v1`), migrating older saves automatically (dead duties cleared, new buildings defaulted, legacy tutorial steps repaired).

---

## Stack

- **Vite + React 18 + TypeScript**, state via **Zustand** (persisted).
- **PixiJS v8** for the pixel base scene: canvas-generated pixel textures (nearest-neighbour), depth-sorted actors, additive fire light, ember/smoke particles, drifting fog, pinch/wheel/button zoom.
- **Clean UI**: system font stack, hand-drawn SVG line icons (`src/ui/UiIcon.tsx`), monogram avatars, CSS bottom sheets, pointer-event drag & drop with auto-scroll.
- **Pixel art is code**: tent, cabin, cooking station, bookshelf sprites and 14×18 character frames are generated at boot (`src/art/world.ts`); optional drop-in overrides documented in `SPRITES.md`.
- Hand-written PWA manifest + network-first service worker; icons generated by `scripts/make-icons.mjs` (zero-dependency PNG encoder).

```
src/
  art/        pixel.ts (palette, grid → canvas, Px builder), world.ts (tent, cabin, station, bookshelf, char frames)
  game/       types.ts, data.ts (tunables, items, areas, duties, costs), engine.ts (pure sim), store.ts
  ui/         UiIcon.tsx, Avatar.tsx, screens/sheets/views, DutyBoard.tsx, ConstructView.tsx, modals,
              TutorialCard.tsx, BuildingPanel.tsx, MapBoard/MapPickerModal, base/BaseScene.ts (Pixi) + BaseView.tsx
  styles.css  clean UI theme + portrait rail / landscape bar re-flow + bottom sheets
public/       manifest, sw.js, icons, sprites/ (optional drop-in overrides)
scripts/      validate-art.ts, make-icons.mjs, e2e.mjs
```

---

## Deferred / not in this POC

- **Audio** — the five soundscapes (menu, comfortable, uncomfortable, siege, abandoned) are intentionally left out; mood states are in place for an audio director later.
- **Garden plots / Farm duty**, free building placement, buildings beyond the four above.
- Full combat encounters, injuries, crafting, durability.
- Cloud sync (the save lives in this browser's `localStorage`).

---

## Credits

Built as a proof of concept. Pixel base art, UI, and all code in this repo are original to the project.

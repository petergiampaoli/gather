# Replacing the pixel art (drop-in sprite sheets)

Pixel art lives **only in the base scene**: the tent/cabin, the cooking station, the bookshelf, and the characters. Everything else (UI icons, avatars, sheets, modals) is clean, non-pixel UI.

The four buildings ship as **code-generated pixel art** (see `src/art/world.ts`) and can be overridden with hand-drawn sheets without touching code.

## How it works

At boot the base scene tries to fetch:

```
/sprites/manifest.json        ← put this in public/sprites/manifest.json
```

If the file is missing (404) or a sprite fails to load, the built-in generated sprite is used for that name. You can override one sprite or all of them.

## Manifest format

```json
{
  "sprites": {
    "tent":           { "src": "/sprites/tent.png",           "frameWidth": 46, "frameHeight": 34 },
    "cabin":          { "src": "/sprites/cabin.png",          "frameWidth": 60, "frameHeight": 52 },
    "cookingStation": { "src": "/sprites/cookingStation.png", "frameWidth": 26, "frameHeight": 23 },
    "bookshelf":      { "src": "/sprites/bookshelf.png",      "frameWidth": 18, "frameHeight": 24 }
  }
}
```

A ready-to-copy example lives at `public/sprites/manifest.example.json`.

### Sheet rules

- **Horizontal strip**: frames sit in a single row, left to right. `frameWidth`/`frameHeight` are in source pixels. Frame count is `floor(imageWidth / frameWidth)` (currently only frame 0 is used for every sprite).
- **Anchor is bottom-centre** (`0.5, 1`) and rendering is nearest-neighbour. Keep the default dimensions (tent 46×34, cabin 60×52, cooking station 26×23, bookshelf 18×24) for a 1:1 swap.
- **Transparency**: use a real alpha channel.
- Keep the style: 1 source pixel = 1 art pixel, limited palette, dark outlines, warm ember accents. The default palette is `MASTER_PALETTE` in `src/art/pixel.ts`.

### FX anchor offsets

Lighting and smoke effects are pinned to points on the default sprites (`FX` in `src/art/world.ts`), relative to the bottom-centre anchor of the tent/cabin:

| effect | sprite | offset |
| --- | --- | --- |
| warm fire glow at the entrance | `tent` / `cabin` | `dx: 0, dy: -10` |
| embers rising from the tent mouth | `tent` / `cabin` | `dx: 0, dy: -9` |
| chimney smoke (needs cabin + lit fire) | `cabin` | `dx: +15, dy: -51` |

If your replacement art puts the door or chimney somewhere else, update `FX` to match.

### What is *not* overridable yet

- **Characters** — generated from a 14×18 template with per-character palettes and idle/walk/task frames (`CHAR_TEMPLATE` / `charFrames` in `src/art/world.ts`). Only the base scene renders pixel characters; the UI uses monogram avatars.
- **Ground** — near-black isometric earth tiles drawn procedurally in `BaseScene.drawGround()`.
- **UI icons** — clean SVG glyphs in `src/ui/UiIcon.tsx`.

## Validating built-in art

```bash
npm run validate:art
```

Checks the tent, cabin, cooking station, bookshelf and character frames for ragged row lengths and unknown palette keys.

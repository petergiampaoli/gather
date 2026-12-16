# Replacing the pixel art (drop-in sprite sheets)

All world sprites ship as **code-generated pixel art** (see `src/art/world.ts`). They can be overridden file-by-file with hand-drawn (or AI-drawn) sprite sheets without touching code.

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
    "tent":          { "src": "/sprites/tent.png",          "frameWidth": 46, "frameHeight": 34 },
    "cabin":         { "src": "/sprites/cabin.png",         "frameWidth": 60, "frameHeight": 52 },
    "campfireUnlit": { "src": "/sprites/campfireUnlit.png", "frameWidth": 20, "frameHeight": 22 },
    "campfireLit":   { "src": "/sprites/campfireLit.png",   "frameWidth": 20, "frameHeight": 22 },
    "pine":          { "src": "/sprites/pine.png",          "frameWidth": 24, "frameHeight": 34 },
    "pineTall":      { "src": "/sprites/pineTall.png",      "frameWidth": 24, "frameHeight": 38 },
    "bush":          { "src": "/sprites/bush.png",          "frameWidth": 16, "frameHeight": 11 },
    "rock":          { "src": "/sprites/rock.png",          "frameWidth": 14, "frameHeight": 10 },
    "stump":         { "src": "/sprites/stump.png",         "frameWidth": 12, "frameHeight": 9 },
    "garden":        { "src": "/sprites/garden.png",        "frameWidth": 30, "frameHeight": 16 }
  }
}
```

A ready-to-copy example lives at `public/sprites/manifest.example.json`.

### Sheet rules

- **Horizontal strip**: all frames of a sprite sit in a single row, left to right. `frameWidth`/`frameHeight` are in source pixels.
- **Frame count** is derived automatically: `floor(imageWidth / frameWidth)`.
- **Multiple frames**:
  - `campfireLit` cycles through all frames at 150 ms per frame (3 frames by default: 20×22 each → 60×22 PNG).
  - `pine`, `pineTall`, `bush` use frames as **variants** (the scene picks one per placement by index).
  - Everything else uses frame 0.
- **Anchor is bottom-centre** (`0.5, 1`) for every sprite, and rendering is nearest-neighbour. Keep the same dimensions as the defaults (listed above) and drawing is a 1:1 swap.
- **Transparency**: use a real alpha channel (transparent background, `'.'` cells in the generated art).
- Keep the style: 1 source pixel = 1 art pixel, limited palette, dark outlines, warm ember accents. The default palette lives in `src/art/pixel.ts` (`MASTER_PALETTE`) if you want matching colours.

### FX anchor offsets

Two lighting/smoke effects are pinched to fixed points on the default sprites (in `FX` inside `src/art/world.ts`):

| effect | sprite | offset from bottom-centre |
| --- | --- | --- |
| chimney smoke | `cabin` | `dx: +15, dy: -51` |
| campfire glow | `campfire*` | `dx: 0, dy: -9` |
| campfire sparks | `campfire*` | `dx: 0, dy: -12` |

If your replacement cabin has the chimney somewhere else, update `FX.chimneyTop` in `src/art/world.ts` to match.

### What is *not* overridable yet

- **Characters** (drawn from a 14×18 template with per-character palettes and idle/walk/task frames — see `CHAR_TEMPLATE` / `charFrames` in `src/art/world.ts`).
- **Ground tiles** (drawn procedurally in `BaseScene.drawGround()`).
- **UI icons** (14×14 grids in `src/art/icons.ts`, rendered as inline SVG).

## Validating built-in art

```bash
npm run validate:art
```

Checks every icon, world frame and character frame for ragged row lengths and unknown palette keys.

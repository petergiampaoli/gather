import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { ICONS } from '../art/icons';
import { MASTER_PALETTE, gridWidth, type Grid, type Palette } from '../art/pixel';
import { charFrames, charPalette } from '../art/world';
import type { CharacterPalette } from '../game/types';

function gridRects(grid: Grid, palette: Palette) {
  const rects: React.ReactNode[] = [];
  grid.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      const col = ch === '.' ? undefined : palette[ch];
      if (!col) {
        x++;
        continue;
      }
      let run = 1;
      while (x + run < row.length && row[x + run] === ch) run++;
      rects.push(<rect key={`${x}-${y}`} x={x} y={y} width={run} height={1} fill={col} />);
      x += run;
    }
  });
  return rects;
}

export function PixelIcon({
  name,
  size = 28,
  className,
  style,
}: {
  name: string;
  size?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const grid = ICONS[name];
  if (!grid) {
    return <span className={className} style={{ width: size, height: size, display: 'inline-block', ...style }} />;
  }
  const w = gridWidth(grid);
  const h = grid.length;
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox={`0 0 ${w} ${h}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
      style={{ display: 'block', flex: 'none', ...style }}
    >
      {gridRects(grid, MASTER_PALETTE)}
    </svg>
  );
}

export function GridSprite({
  grid,
  palette,
  scale = 2,
  className,
  style,
}: {
  grid: Grid;
  palette: Palette;
  scale?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const w = gridWidth(grid);
  const h = grid.length;
  return (
    <svg
      className={className}
      width={w * scale}
      height={h * scale}
      viewBox={`0 0 ${w} ${h}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
      style={{ display: 'block', flex: 'none', ...style }}
    >
      {gridRects(grid, palette)}
    </svg>
  );
}

export type CharAnim = 'idle' | 'walk' | 'task';

export function CharPortrait({
  palette,
  anim = 'idle',
  scale = 2,
  className,
  style,
}: {
  palette: CharacterPalette;
  anim?: CharAnim;
  scale?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const frames = useMemo(() => charFrames(palette), [palette]);
  const pal = useMemo(() => charPalette(palette), [palette]);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const ms = anim === 'walk' ? 170 : anim === 'task' ? 300 : 760;
    const id = window.setInterval(() => setTick((t) => (t + 1) % 1000), ms);
    return () => window.clearInterval(id);
  }, [anim]);
  const list = frames[anim];
  return <GridSprite grid={list[tick % list.length]} palette={pal} scale={scale} className={className} style={style} />;
}

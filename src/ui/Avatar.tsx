import type { CSSProperties } from 'react';
import type { CharacterPalette } from '../game/types';

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/**
 * Clean monogram avatar for the UI — initials over the character's palette colour.
 * (Pixel character sprites appear only inside the base scene.)
 */
export function Avatar({
  name,
  palette,
  size = 40,
  className,
  style,
}: {
  name: string;
  palette: CharacterPalette;
  size?: number;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <span
      className={`avatar ${className ?? ''}`}
      style={{
        width: size,
        height: size,
        fontSize: Math.max(10, Math.round(size * 0.38)),
        background: `linear-gradient(150deg, ${palette.tunic} 0%, ${palette.tunicShade} 100%)`,
        boxShadow: `inset 0 0 0 2px ${palette.hair}66, inset 0 -8px 12px rgba(0, 0, 0, 0.28)`,
        ...style,
      }}
      aria-hidden="true"
    >
      {initialsOf(name)}
    </span>
  );
}

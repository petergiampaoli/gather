import type { CSSProperties, ReactNode } from 'react';

/**
 * Clean line-icon set (24×24, stroke = currentColor). UI only — the pixel art lives in the base scene.
 */
const ICONS: Record<string, ReactNode> = {
  /* ---- resources ---- */
  wood: (
    <>
      <rect x="3.2" y="8" width="17.6" height="8.4" rx="4.2" />
      <ellipse cx="7.2" cy="12.2" rx="3.1" ry="3.9" />
      <ellipse cx="7.2" cy="12.2" rx="1.1" ry="1.5" />
      <path d="M13.2 8.2v8M16.6 9.6v5.2" />
    </>
  ),
  berry: (
    <>
      <circle cx="8.2" cy="15.6" r="3.6" />
      <circle cx="15.8" cy="15.6" r="3.6" />
      <circle cx="12" cy="10.6" r="3.6" />
      <path d="M12 6.8c.2-2 1.4-3.3 3.4-3.8M12.4 6.6c1.6-.6 3-.4 4.2.5" />
    </>
  ),
  mushroom: (
    <>
      <path d="M4.2 12.2a7.8 7.8 0 0 1 15.6 0c0 .9-.7 1.6-1.6 1.6H5.8c-.9 0-1.6-.7-1.6-1.6z" />
      <path d="M9.4 13.8v3.4a2.6 2.6 0 0 0 5.2 0v-3.4" />
      <circle cx="9.4" cy="9" r=".9" fill="currentColor" stroke="none" />
      <circle cx="14.2" cy="8.4" r=".9" fill="currentColor" stroke="none" />
    </>
  ),
  meat: (
    <path d="M19.4 6.3a5 5 0 0 0-8.4 3.9c.2 1.3-.2 2.6-1.2 3.6l-3.3 3.3a1.9 1.9 0 1 0 2.7 2.7l3.3-3.3c1-1 2.3-1.4 3.6-1.2a5 5 0 0 0 3.3-9z" />
  ),
  cooked: (
    <>
      <path d="M19.4 6.3a5 5 0 0 0-8.4 3.9c.2 1.3-.2 2.6-1.2 3.6l-3.3 3.3a1.9 1.9 0 1 0 2.7 2.7l3.3-3.3c1-1 2.3-1.4 3.6-1.2a5 5 0 0 0 3.3-9z" />
      <path d="M8.8 2.8c0 1.2 1 1.5 1 2.6M12.6 2.2c0 1.2 1 1.5 1 2.6" />
    </>
  ),
  stone: (
    <>
      <path d="M4.8 16.6 7.3 9.4 12 5.2l5 3.2 2.2 7.2-3.2 3.6H8.2z" />
      <path d="M8.8 11.2 12 13l3.2-2" />
    </>
  ),
  fire: (
    <path d="M12 3.2c.7 2.9 4.4 4.8 4.4 9.1a4.4 4.4 0 1 1-8.8 0c0-1.7.7-3 1.5-4 .2 1.1.9 1.8 1.7 2 .1-2.9.6-4.9 1.2-7.1z" />
  ),

  /* ---- equipment ---- */
  tunic: (
    <path d="M8.8 4 4 6.8l1.8 3.2 2-1.1V20h8.4V8.9l2 1.1L20 6.8 15.2 4a3.2 3.2 0 0 1-6.4 0z" />
  ),
  cloak: (
    <>
      <path d="M12 3.2c-2.8 0-4.8 2-4.8 4.7 0 .9.2 1.7.7 2.4-1.6 1.7-2.9 4-2.9 7 0 2 1.5 3.4 3.4 3.4h7.2c1.9 0 3.4-1.4 3.4-3.4 0-3-1.3-5.3-2.9-7 .5-.7.7-1.5.7-2.4 0-2.7-2-4.7-4.8-4.7z" />
      <path d="M9.6 11.6c.8 1.4 1.6 2 2.4 2s1.6-.6 2.4-2" />
    </>
  ),
  vest: (
    <path d="M8.5 4 12 6.2 15.5 4 19 6.5v12.8h-3.3V11l-2-2.2h-3.4L10.3 11v8.3H5V6.5z" />
  ),
  hatchet: (
    <>
      <path d="M4 20 13.6 10.4" />
      <path d="M12.6 5.4c2.6-.8 5.4.2 7.2 2.6.4.6.2 1.4-.4 1.8l-3.2 1.9c-.5.3-1.1.3-1.6.1l-3-1.6c-.5-.3-.8-.8-.7-1.4.3-2 1-3.4 1.7-3.4z" />
    </>
  ),
  knife: (
    <>
      <path d="M20 4c-6.2 1.1-11 5-14 10.8L4 20l5.2-2c5.8-3 9.7-7.8 10.8-14z" />
      <path d="M4 20l4.2-4.2" />
    </>
  ),
  staff: (
    <>
      <path d="M6 21 16.8 7.4" />
      <circle cx="17.6" cy="5.8" r="2.6" />
    </>
  ),
  pickaxe: (
    <>
      <path d="M3.2 9.4c5-3.6 12.6-3.6 17.6 0-.4.3-.8.7-1.1 1.1-4.6-2.8-10.8-2.8-15.4 0-.3-.4-.7-.8-1.1-1.1z" />
      <path d="M12 10.6V21" />
    </>
  ),

  /* ---- navigation ---- */
  tent: (
    <>
      <path d="M12 4 21 19.5H3z" />
      <path d="M12 10.8 15.7 19.5H8.3z" />
    </>
  ),
  people: (
    <>
      <circle cx="9" cy="8.2" r="3.2" />
      <path d="M3.2 19.4c0-3.3 2.6-5.3 5.8-5.3s5.8 2 5.8 5.3" />
      <circle cx="17.2" cy="9.2" r="2.4" />
      <path d="M16.6 14c2.6.2 4.4 1.9 4.4 4.6" />
    </>
  ),
  scroll: (
    <>
      <rect x="5" y="3.5" width="14" height="17" rx="2.5" />
      <path d="M8.4 9.2l1.4 1.4 2.6-3.1M8.4 14.8l1.4 1.4 2.6-3.1M14.2 9.6h2.4M14.2 15.2h2.4" />
    </>
  ),
  crate: (
    <>
      <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z" />
      <path d="M4 7.5l8 4.5 8-4.5M12 12v9" />
    </>
  ),
  map: (
    <>
      <path d="M9 4 3 6.5v13L9 17l6 2.5 6-2.5v-13L15 6.5 9 4z" />
      <path d="M9 4v13M15 6.5v13" />
    </>
  ),
  news: (
    <>
      <path d="M4 5h12v14H5a1 1 0 0 1-1-1z" />
      <path d="M16 8h3a1 1 0 0 1 1 1v8a2 2 0 0 1-2 2H5" />
      <path d="M7 9h6M7 12.5h6M7 16h4" />
    </>
  ),
  profile: (
    <>
      <circle cx="12" cy="8" r="3.6" />
      <path d="M4.5 20c.8-4 3.8-6 7.5-6s6.7 2 7.5 6" />
    </>
  ),
  gear: (
    <>
      <path d="M4 7h9M18 7h2M4 12h3M12 12h8M4 17h11M20 17h0" />
      <circle cx="15.5" cy="7" r="2.2" />
      <circle cx="9.5" cy="12" r="2.2" />
      <circle cx="17.5" cy="17" r="2.2" />
    </>
  ),

  /* ---- vitals & metrics ---- */
  heart: (
    <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
  ),
  bolt: <path d="M13 2 5 13.5h5.5L10 22l9-12.5h-5.8z" />,
  mood: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M8.5 14c.9 1.4 2 2 3.5 2s2.6-.6 3.5-2" />
      <circle cx="9" cy="10" r=".7" fill="currentColor" stroke="none" />
      <circle cx="15" cy="10" r=".7" fill="currentColor" stroke="none" />
    </>
  ),
  star: (
    <path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z" />
  ),
  sparkle: (
    <>
      <path d="M11 3l1.8 4.7L17.5 9.5l-4.7 1.8L11 16l-1.8-4.7L4.5 9.5l4.7-1.8z" />
      <path d="M18.5 14.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" />
    </>
  ),
  sword: (
    <>
      <path d="M20 4l-9 9M20 4l-4.5.5M20 4l-.5 4.5" />
      <path d="M4 20l3.5-3.5M5.2 14.8l4 4" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11z" />
      <circle cx="12" cy="10" r="2.5" />
    </>
  ),
  compass: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M15.5 8.5l-2 5-5 2 2-5z" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </>
  ),

  /* ---- map areas ---- */
  areaTrees: (
    <>
      <path d="M12 3 17 10.5h-3L18.5 17H5.5L10 10.5H7z" />
      <path d="M12 17v4" />
    </>
  ),
  areaOrchard: (
    <>
      <circle cx="12" cy="12.5" r="5.5" />
      <path d="M12 7c0-2 1.2-3.4 3.4-4M12 18v3" />
    </>
  ),
  areaRidge: (
    <>
      <path d="M2.5 19 9 8l3.5 5.5L15.5 9l6 10z" />
      <path d="M7.6 10.4 9 12.2l1.5-2" />
    </>
  ),
  areaOutcrop: (
    <>
      <path d="M4 18.5 7 10l5-4 4 3 4 9.5z" />
      <path d="M9.4 13.2 12 15l4-2.2" />
    </>
  ),
  areaHollow: (
    <path d="M4 20v-8.5a8 8 0 0 1 16 0V20h-4.2v-6a3.8 3.8 0 0 0-7.6 0v6z" />
  ),

  /* ---- camp tasks ---- */
  guard: (
    <>
      <path d="M12 3l7 2.5v5.5c0 4.5-3 7.8-7 10-4-2.2-7-5.5-7-10V5.5z" />
      <path d="M9 11.5l2.2 2.2 4-4.2" />
    </>
  ),
  farm: (
    <>
      <path d="M12 21v-8" />
      <path d="M12 13c0-3.3-2.2-5.5-6-5.5 0 3.5 2.4 5.5 6 5.5z" />
      <path d="M12 11c0-2.6 1.8-4.5 5-4.5 0 2.8-2 4.5-5 4.5z" />
    </>
  ),
  cook: (
    <>
      <path d="M4.2 10.5h15.6V14a5 5 0 0 1-5 5H9.2a5 5 0 0 1-5-5z" />
      <path d="M2.5 10.5h19" />
      <path d="M9.2 7.4c0-1.4 1.2-1.9 1.2-3.2M13.8 7.4c0-1.4 1.2-1.9 1.2-3.2" />
    </>
  ),
  build: (
    <>
      <path d="M4.5 19.5 12.8 11.2" />
      <path d="M11 6.4 13.4 4l3 3-1.6 1.6 2.8 2.8-3.7 3.7-2.8-2.8L9.5 13z" />
    </>
  ),
  learn: (
    <>
      <path d="M4 5.5C6 4.5 9 4.5 12 6c3-1.5 6-1.5 8-.5V19c-2-1-5-1-8 .5-3-1.5-6-1.5-8-.5z" />
      <path d="M12 6v13.5" />
    </>
  ),
  rest: <path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z" />,
  idle: (
    <>
      <rect x="8" y="6" width="3" height="12" rx="1.2" />
      <rect x="13" y="6" width="3" height="12" rx="1.2" />
    </>
  ),

  /* ---- misc controls ---- */
  x: <path d="M6 6l12 12M18 6 6 18" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  chevronRight: <path d="M9 5l7 7-7 7" />,
  arrowLeft: <path d="M19 12H5M11 6l-6 6 6 6" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
};

export function UiIcon({
  name,
  size = 22,
  className,
  style,
  strokeWidth = 1.8,
}: {
  name: string;
  size?: number;
  className?: string;
  style?: CSSProperties;
  strokeWidth?: number;
}) {
  const content = ICONS[name];
  return (
    <svg
      className={`ui-icon ${className ?? ''}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ display: 'block', flex: 'none', ...style }}
    >
      {content ?? <circle cx="12" cy="12" r="8" />}
    </svg>
  );
}

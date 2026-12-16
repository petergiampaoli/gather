import { useState } from 'react';
import { useGame } from '../game/store';

const LINES = [
  'Cold earth. Pine resin. Ash on your tongue.',
  'You open your eyes to a sky you do not know.',
  'Your name surfaces. Nothing else does.',
  'A tent stands nearby. It feels like yours.',
  'The trees lean close. Something out there is awake.',
];

export function IntroScreen() {
  const [count, setCount] = useState(1);
  const setPhase = useGame((s) => s.setPhase);

  return (
    <div
      className="intro-screen"
      onClick={() => setCount((c) => Math.min(LINES.length, c + 1))}
    >
      <div className="intro-glow" aria-hidden="true" />
      <div className="intro-lines">
        {LINES.slice(0, count).map((line, i) => (
          <p key={i} className={`intro-line ${i === count - 1 ? 'current' : 'past'}`}>
            {line}
          </p>
        ))}
      </div>
      <div className="intro-foot">
        {count < LINES.length ? (
          <span className="intro-hint blink">tap to continue</span>
        ) : (
          <button
            className="btn primary big"
            onClick={(e) => {
              e.stopPropagation();
              setPhase('creation');
            }}
          >
            Open your eyes
          </button>
        )}
      </div>
    </div>
  );
}

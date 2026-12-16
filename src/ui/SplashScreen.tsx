import { useEffect } from 'react';
import { useGame } from '../game/store';
import { UiIcon } from './UiIcon';

/** Quick loading graphic for returning players — catches up on time passed and drops straight into the base. */
export function SplashScreen() {
  useEffect(() => {
    const t = window.setTimeout(() => {
      useGame.getState().enterCamp();
    }, 1100);
    return () => window.clearTimeout(t);
  }, []);

  return (
    <div className="splash-screen">
      <div className="splash-glow" aria-hidden="true" />
      <div className="splash-mark">
        <span className="splash-emblem">
          <UiIcon name="fire" size={26} />
        </span>
        <span className="splash-logo">gather</span>
      </div>
      <div className="splash-bar" aria-hidden="true">
        <span />
      </div>
      <span className="splash-note">returning to camp</span>
    </div>
  );
}

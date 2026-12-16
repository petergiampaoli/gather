import { useGame } from '../game/store';
import { UiIcon } from './UiIcon';

/** Shown once, to first-time players only. Returning players go splash → base. */
export function TitleScreen() {
  const newGame = useGame((s) => s.newGame);

  return (
    <div className="title-screen">
      <div className="title-glow" aria-hidden="true" />
      <div className="title-fog" aria-hidden="true" />
      <div className="title-content">
        <div className="title-emblem">
          <UiIcon name="fire" size={38} />
        </div>
        <h1 className="title-logo">gather</h1>
        <p className="title-sub">a dungeon quest base builder</p>

        <div className="title-actions">
          <button className="btn primary big title-begin" onClick={() => newGame()}>
            Begin
          </button>
        </div>

        <div className="title-foot">
          <span>wake with nothing · keep a fire · gather a camp</span>
        </div>
      </div>
    </div>
  );
}

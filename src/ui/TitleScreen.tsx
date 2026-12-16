import { useState } from 'react';
import { useGame } from '../game/store';
import { MenuBackdrop } from './MenuBackdrop';
import { PixelIcon } from './PixelIcon';

export function TitleScreen() {
  const hasSave = useGame((s) => s.roster.length > 0);
  const newGame = useGame((s) => s.newGame);
  const continueGame = useGame((s) => s.continueGame);
  const [confirmNew, setConfirmNew] = useState(false);

  return (
    <div className="title-screen">
      <MenuBackdrop />
      <div className="title-content">
        <div className="title-emblem">
          <PixelIcon name="fire" size={46} />
        </div>
        <h1 className="title-logo">gather</h1>
        <p className="title-sub">a dungeon quest base builder</p>

        <div className="title-actions">
          {hasSave ? (
            <>
              <button className="btn primary big" onClick={() => continueGame()}>
                Continue
              </button>
              {confirmNew ? (
                <div className="confirm-box">
                  <span className="muted">Abandon this camp and wake again?</span>
                  <div className="confirm-row">
                    <button
                      className="btn danger"
                      onClick={() => {
                        setConfirmNew(false);
                        newGame();
                      }}
                    >
                      Start over
                    </button>
                    <button className="btn ghost" onClick={() => setConfirmNew(false)}>
                      Keep it
                    </button>
                  </div>
                </div>
              ) : (
                <button className="btn ghost big" onClick={() => setConfirmNew(true)}>
                  New Game
                </button>
              )}
            </>
          ) : (
            <button className="btn primary big" onClick={() => newGame()}>
              Begin
            </button>
          )}
        </div>

        <div className="title-foot">
          <span>wake with nothing · keep a fire · gather a camp</span>
        </div>
      </div>
    </div>
  );
}

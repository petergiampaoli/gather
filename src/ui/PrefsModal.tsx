import { useState } from 'react';
import { useGame } from '../game/store';
import { Modal } from './common';

export function PrefsModal() {
  const close = useGame((s) => s.closeModal);
  const speed = useGame((s) => s.settings.speed);
  const reduceMotion = useGame((s) => s.settings.reduceMotion);
  const setSpeed = useGame((s) => s.setSpeed);
  const toggleReduceMotion = useGame((s) => s.toggleReduceMotion);
  const resetGame = useGame((s) => s.resetGame);
  const [confirm, setConfirm] = useState(false);

  return (
    <Modal title="Preferences" icon="gear" onClose={close}>
      <section className="pref-section">
        <h3 className="pref-h3">Time</h3>
        <p className="muted">How fast the camp's clock runs. Quest timers follow it.</p>
        <div className="seg-row">
          {([1, 10, 60] as const).map((v) => (
            <button
              key={v}
              className={`seg ${speed === v ? 'active' : ''}`}
              onClick={() => setSpeed(v)}
            >
              ×{v}
            </button>
          ))}
        </div>
      </section>

      <section className="pref-section">
        <h3 className="pref-h3">Motion</h3>
        <label className="toggle-row">
          <input type="checkbox" checked={reduceMotion} onChange={toggleReduceMotion} />
          <span>Reduce drifting fog and ambient particles</span>
        </label>
      </section>

      <section className="pref-section">
        <h3 className="pref-h3">Sound</h3>
        <p className="muted">
          The five soundscapes — menu, comfort, unease, siege, abandoned — are deferred for this
          proof of concept. The camp is silent for now, on purpose.
        </p>
      </section>

      <section className="pref-section pref-danger">
        <h3 className="pref-h3">Reset</h3>
        {confirm ? (
          <div className="confirm-box">
            <span>Erase this camp and everything in it?</span>
            <div className="confirm-row">
              <button className="btn danger" onClick={() => resetGame()}>
                Erase everything
              </button>
              <button className="btn ghost" onClick={() => setConfirm(false)}>
                Keep my camp
              </button>
            </div>
          </div>
        ) : (
          <button className="btn ghost danger-text" onClick={() => setConfirm(true)}>
            Reset progress…
          </button>
        )}
      </section>

      <p className="pref-foot">gather v0.1 · a dungeon quest base builder</p>
    </Modal>
  );
}

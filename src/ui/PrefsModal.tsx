import { useState } from 'react';
import { useGame } from '../game/store';
import { Modal } from './common';

export function PrefsModal() {
  const close = useGame((s) => s.closeModal);
  const reduceMotion = useGame((s) => s.settings.reduceMotion);
  const toggleReduceMotion = useGame((s) => s.toggleReduceMotion);
  const resetGame = useGame((s) => s.resetGame);
  const [confirm, setConfirm] = useState(false);

  return (
    <Modal title="Preferences" icon="gear" onClose={close}>
      <section className="pref-section">
        <h3 className="pref-h3">Motion</h3>
        <label className="toggle-row">
          <input type="checkbox" checked={reduceMotion} onChange={toggleReduceMotion} />
          <span>Reduce drifting fog and ambient particles</span>
        </label>
      </section>

      <section className="pref-section">
        <h3 className="pref-h3">Time</h3>
        <p className="muted">
          The camp runs on the real world clock — one minute is one minute. Quests keep counting
          while you are away, and the fire keeps burning.
        </p>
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

      <p className="pref-foot">gather v0.2 · a dungeon quest base builder</p>
    </Modal>
  );
}

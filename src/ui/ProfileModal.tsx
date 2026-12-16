import { AREA_LIST } from '../game/data';
import { clockParts } from '../game/engine';
import { useGame } from '../game/store';
import { Modal } from './common';
import { CharPortrait } from './PixelIcon';

export function ProfileModal() {
  const close = useGame((s) => s.closeModal);
  const playerName = useGame((s) => s.playerName);
  const gameTime = useGame((s) => s.gameTime);
  const base = useGame((s) => s.base);
  const roster = useGame((s) => s.roster);
  const counters = useGame((s) => s.counters);
  const quests = useGame((s) => s.quests);
  const areas = useGame((s) => s.areas);

  const day = clockParts(gameTime).day;
  const first = roster[0];
  const known = AREA_LIST.filter((a) => areas[a.id].discovered).length;

  const rows: [string, string | number][] = [
    ['Day', day],
    ['Base level', base.level],
    ['Hands in camp', roster.length],
    ['Quests returned', counters.questsCompleted],
    ['Out right now', quests.length],
    ['Wood gathered', counters.woodGathered],
    ['Food gathered', counters.foodGathered],
    ['Strangers welcomed', counters.arrivalsAccepted],
    ['Raids faced', counters.raidsFaced],
    ['Places known', `${known} / ${AREA_LIST.length}`],
  ];

  return (
    <Modal title="Profile" icon="profile" onClose={close}>
      <div className="profile-hero">
        {first && (
          <div className="profile-portrait">
            <CharPortrait palette={first.palette} scale={4} anim="idle" />
          </div>
        )}
        <div>
          <h2 className="profile-name">{playerName || 'The Nameless'}</h2>
          <p className="muted">woke beside a tent · day {day}</p>
        </div>
      </div>
      <div className="profile-grid">
        {rows.map(([label, value]) => (
          <div className="profile-stat" key={label}>
            <span className="ps-val">{value}</span>
            <span className="ps-lbl">{label}</span>
          </div>
        ))}
      </div>
      <p className="field-note">
        Nothing before the tent is remembered. The camp is what you make of it.
      </p>
    </Modal>
  );
}

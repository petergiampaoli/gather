import { useMemo } from 'react';
import { ITEMS, STAT_LIST } from '../game/data';
import * as E from '../game/engine';
import { useGame } from '../game/store';
import type { Character } from '../game/types';
import { Bar } from './common';
import { CharPortrait, PixelIcon } from './PixelIcon';

function RosterRow({ c, onOpen }: { c: Character; onOpen: () => void }) {
  const busy = E.isBusy(c);
  const moodColor = c.mood >= 55 ? 'var(--mood)' : c.mood >= 30 ? 'var(--warn)' : 'var(--danger)';
  return (
    <button className={`roster-row ${busy ? 'busy' : ''}`} onClick={onOpen}>
      <div className="rr-level">
        <span className="lv-num">{c.level}</span>
        <span className="lv-lbl">LV</span>
      </div>
      <div className="rr-portrait">
        <CharPortrait palette={c.palette} scale={2} anim={c.status === 'questing' ? 'walk' : c.task ? 'task' : 'idle'} />
      </div>
      <div className="rr-main">
        <div className="rr-name-row">
          <span className="rr-name">{c.name}</span>
          <span className={`chip ${busy ? 'chip-busy' : 'chip-avail'}`}>{busy ? 'BUSY' : 'AVAILABLE'}</span>
        </div>
        <div className="rr-task">{E.taskLabel(c)}</div>
        <div className="rr-meters">
          <div className="rr-meter">
            <PixelIcon name="mood" size={14} />
            <Bar value={c.mood} max={100} color={moodColor} />
            <span>{Math.round(c.mood)}</span>
          </div>
          <div className="rr-meter">
            <PixelIcon name="bolt" size={14} />
            <Bar value={c.stamina} max={E.maxStamina(c)} color="var(--stamina)" />
            <span>{Math.round(c.stamina)}</span>
          </div>
        </div>
      </div>
      <div className="rr-arrow">›</div>
    </button>
  );
}

function ArrivalCard({
  c,
  onAccept,
  onDecline,
}: {
  c: Character;
  onAccept: () => void;
  onDecline: () => void;
}) {
  return (
    <div className="arrival-card">
      <div className="arrival-top">
        <div className="arrival-portrait">
          <CharPortrait palette={c.palette} scale={3} anim="idle" />
        </div>
        <div className="arrival-info">
          <div className="arrival-name-row">
            <span className="arrival-name">{c.name}</span>
            <span className="chip chip-avail">LV 1</span>
          </div>
          <p className="arrival-bio">{c.bio}</p>
          <div className="arrival-gear">
            <PixelIcon name={ITEMS[c.clothing].icon} size={14} />
            <span>{ITEMS[c.clothing].name}</span>
            {c.tool && (
              <>
                <span className="dot">·</span>
                <PixelIcon name={ITEMS[c.tool].icon} size={14} />
                <span>{ITEMS[c.tool].name}</span>
              </>
            )}
          </div>
        </div>
      </div>
      <div className="arrival-stats">
        {STAT_LIST.map((s) => (
          <div className="arrival-stat" key={s.id}>
            <span className="as-short">{s.short}</span>
            <span className="as-val">{c.stats[s.id]}</span>
          </div>
        ))}
      </div>
      <div className="arrival-actions">
        <button className="btn primary" onClick={onAccept}>
          Welcome to the fire
        </button>
        <button className="btn ghost danger-text" onClick={onDecline}>
          Turn away
        </button>
      </div>
    </div>
  );
}

export function CharactersView() {
  const roster = useGame((s) => s.roster);
  const arrivals = useGame((s) => s.arrivals);
  const openModal = useGame((s) => s.openModal);
  const accept = useGame((s) => s.acceptArrival);
  const decline = useGame((s) => s.declineArrival);
  const sorted = useMemo(
    () =>
      [...roster].sort(
        (a, b) => b.level - a.level || b.xp - a.xp || a.name.localeCompare(b.name),
      ),
    [roster],
  );
  const inCamp = roster.filter((c) => c.status === 'available').length;

  return (
    <div className="view characters-view">
      <header className="view-head">
        <h1>The Hands</h1>
        <p className="muted">
          {roster.length} in camp · {inCamp} around the fire · {roster.length - inCamp} away · sorted by
          level
        </p>
      </header>

      <div className="roster-list">
        {sorted.map((c) => (
          <RosterRow key={c.id} c={c} onOpen={() => openModal({ type: 'character', id: c.id })} />
        ))}
      </div>

      <section className="arrivals">
        <h2 className="section-title">
          At the edge of the firelight
          {arrivals.length > 0 && <span className="badge">{arrivals.length}</span>}
        </h2>
        {arrivals.length === 0 && (
          <p className="empty-note">
            No one new. Smoke carries far — someone will find the fire eventually.
          </p>
        )}
        {arrivals.map((c) => (
          <ArrivalCard
            key={c.id}
            c={c}
            onAccept={() => accept(c.id)}
            onDecline={() => decline(c.id)}
          />
        ))}
      </section>
    </div>
  );
}

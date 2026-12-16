import { useMemo } from 'react';
import { ITEMS } from '../game/data';
import * as E from '../game/engine';
import { useGame } from '../game/store';
import type { Character } from '../game/types';
import { Avatar } from './Avatar';
import { Bar } from './common';
import { UiIcon } from './UiIcon';

function RosterRow({ c, onOpen }: { c: Character; onOpen: () => void }) {
  const busy = E.isBusy(c);
  const moodColor = c.mood >= 55 ? 'var(--mood)' : c.mood >= 30 ? 'var(--warn)' : 'var(--danger)';
  return (
    <button className={`roster-row ${busy ? 'busy' : ''}`} onClick={onOpen}>
      <div className="rr-level">
        <span className="lv-num">{c.level}</span>
        <span className="lv-lbl">LV</span>
      </div>
      <Avatar name={c.name} palette={c.palette} size={42} />
      <div className="rr-main">
        <div className="rr-name-row">
          <span className="rr-name">{c.name}</span>
          <span className={`chip ${busy ? 'chip-busy' : 'chip-avail'}`}>{busy ? 'BUSY' : 'AVAILABLE'}</span>
        </div>
        <div className="rr-task">{E.taskLabel(c)}</div>
        <div className="rr-meters">
          <div className="rr-meter">
            <UiIcon name="mood" size={14} />
            <Bar value={c.mood} max={100} color={moodColor} />
            <span>{Math.round(c.mood)}</span>
          </div>
          <div className="rr-meter">
            <UiIcon name="bolt" size={14} />
            <Bar value={c.stamina} max={E.maxStamina(c)} color="var(--stamina)" />
            <span>{Math.round(c.stamina)}</span>
          </div>
        </div>
      </div>
    </button>
  );
}

function ArrivalCard({
  c,
  onAccept,
  onDecline,
  full,
  capacity,
  shelter,
}: {
  c: Character;
  onAccept: () => void;
  onDecline: () => void;
  full: boolean;
  capacity: number;
  shelter: string;
}) {
  return (
    <div className="arrival-card">
      <div className="arrival-top">
        <Avatar name={c.name} palette={c.palette} size={54} />
        <div className="arrival-info">
          <div className="arrival-name-row">
            <span className="arrival-name">{c.name}</span>
            <span className="chip chip-avail">LV 1</span>
          </div>
          <p className="arrival-bio">{c.bio}</p>
          <div className="arrival-gear">
            <UiIcon name={ITEMS[c.clothing].icon} size={14} />
            <span>{ITEMS[c.clothing].name}</span>
            {c.tool && (
              <>
                <span className="dot">·</span>
                <UiIcon name={ITEMS[c.tool].icon} size={14} />
                <span>{ITEMS[c.tool].name}</span>
              </>
            )}
          </div>
        </div>
      </div>
      <p className="stat-lock">
        <UiIcon name="lock" size={14} />
        Stats reveal themselves once they choose to stay.
      </p>
      <div className="arrival-actions">
        <button className="btn primary" disabled={full} onClick={onAccept}>
          Welcome to the fire
        </button>
        <button className="btn ghost danger-text" onClick={onDecline}>
          Turn away
        </button>
      </div>
      {full && (
        <p className="field-note">
          The {shelter} is full ({capacity} hands). Raise a cabin to make room.
        </p>
      )}
    </div>
  );
}

export function CharactersView() {
  const roster = useGame((s) => s.roster);
  const arrivals = useGame((s) => s.arrivals);
  const hasCabin = useGame((s) => s.base.hasCabin);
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
  const capacity = E.housingCapacity(hasCabin);
  const full = roster.length >= capacity;
  const resting = roster.filter((c) => c.status === 'available' && !c.task).length;
  const onDuty = roster.filter((c) => c.status === 'available' && !!c.task).length;
  const away = roster.filter((c) => c.status === 'questing').length;

  return (
    <div className="view characters-view">
      <p className="sheet-sub">
        {roster.length} / {capacity} hands ({E.shelterName(hasCabin)}) · {resting} resting ·{' '}
        {onDuty} on duty · {away} away · sorted by level
      </p>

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
            full={full}
            capacity={capacity}
            shelter={E.shelterName(hasCabin)}
          />
        ))}
      </section>
    </div>
  );
}

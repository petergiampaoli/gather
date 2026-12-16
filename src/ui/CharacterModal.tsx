import { useState } from 'react';
import { ITEMS, SKILL_IDS, SKILL_META, STAT_LIST, TASK_META } from '../game/data';
import * as E from '../game/engine';
import { useGame } from '../game/store';
import type { Character, ItemId, SkillId } from '../game/types';
import { Avatar } from './Avatar';
import { Bar, Modal } from './common';
import { UiIcon } from './UiIcon';

function Vital({
  icon,
  label,
  value,
  max,
  color,
}: {
  icon: string;
  label: string;
  value: number;
  max: number;
  color: string;
}) {
  return (
    <div className="vital">
      <UiIcon name={icon} size={17} />
      <div className="vital-main">
        <div className="vital-row">
          <span className="vital-label">{label}</span>
          <span className="vital-val">
            {Math.round(value)}
            <span className="vital-max">
              /{Math.round(max)}
            </span>
          </span>
        </div>
        <Bar value={value} max={max} color={color} />
      </div>
    </div>
  );
}

function EquipSlot({
  slot,
  c,
  owned,
  onEquip,
}: {
  slot: 'clothing' | 'tool';
  c: Character;
  owned: ItemId[];
  onEquip: (id: ItemId) => void;
}) {
  const currentId = slot === 'clothing' ? c.clothing : c.tool;
  const options = owned.filter((id) => ITEMS[id].slot === slot && id !== currentId);
  const current = currentId ? ITEMS[currentId] : null;
  return (
    <div className="equip-slot">
      <div className="equip-current">
        {current ? <UiIcon name={current.icon} size={22} /> : <span className="equip-empty">—</span>}
        <div className="equip-text">
          <span className="equip-slot-lbl">{slot === 'clothing' ? 'Clothing' : 'Tool / weapon'}</span>
          <span className="equip-name">{current ? current.name : 'Nothing'}</span>
          <span className="equip-effect">{current ? current.effectText : 'No tool equipped.'}</span>
        </div>
      </div>
      {options.length > 0 && (
        <div className="equip-options">
          <span className="equip-swap-lbl">Swap:</span>
          {options.map((id) => (
            <button key={id} className="equip-opt" onClick={() => onEquip(id)} title={ITEMS[id].effectText}>
              <UiIcon name={ITEMS[id].icon} size={15} />
              <span>{ITEMS[id].name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function CharacterModal({ id }: { id: string }) {
  const rosterChar = useGame((s) => s.roster.find((x) => x.id === id));
  const arrivalChar = useGame((s) => s.arrivals.find((x) => x.id === id));
  const owned = useGame((s) => s.ownedItems);
  const rosterLen = useGame((s) => s.roster.length);
  const hasCabin = useGame((s) => s.base.hasCabin);
  const closeModal = useGame((s) => s.closeModal);
  const equipItem = useGame((s) => s.equipItem);
  const castOut = useGame((s) => s.castOut);
  const acceptArrival = useGame((s) => s.acceptArrival);
  const declineArrival = useGame((s) => s.declineArrival);
  const [confirmOut, setConfirmOut] = useState(false);

  const c = rosterChar ?? arrivalChar;
  if (!c) return null;
  const isArrival = !rosterChar;
  const capacity = E.housingCapacity(hasCabin);
  const full = rosterLen >= capacity;

  // Stranger sheet: full stats stay hidden until they choose to stay in camp.
  if (isArrival) {
    return (
      <Modal title={c.name} icon="people" onClose={closeModal} className="character-modal">
        <section className="char-hero">
          <div className="char-hero-avatar">
            <Avatar name={c.name} palette={c.palette} size={80} />
          </div>
          <div className="char-hero-info">
            <div className="char-hero-top">
              <span className="char-level-badge">LV 1</span>
              <span className="chip chip-task">STRANGER</span>
            </div>
            {c.bio && <p className="char-bio">{c.bio}</p>}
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
        </section>
        <div className="stat-lock-box">
          <UiIcon name="lock" size={18} />
          <div>
            <b>Stats are hidden</b>
            <span>
              You will only see what they are made of after you choose to let them stay in camp.
            </span>
          </div>
        </div>
        <div className="arrival-actions modal-arrival-actions">
          <button
            className="btn primary"
            disabled={full}
            onClick={() => {
              acceptArrival(c.id);
              closeModal();
            }}
          >
            Welcome to the fire
          </button>
          <button
            className="btn ghost danger-text"
            onClick={() => {
              declineArrival(c.id);
              closeModal();
            }}
          >
            Turn away
          </button>
        </div>
        {full && (
          <p className="field-note">
            The {E.shelterName(hasCabin)} is full — {rosterLen}/{capacity} hands. Raise a cabin (or
            cast someone out) to make room.
          </p>
        )}
      </Modal>
    );
  }

  const hpMax = E.maxHp(c);
  const stMax = E.maxStamina(c);
  const xpNeed = E.xpToNextChar(c.level);
  const questing = c.status === 'questing';
  const busy = E.isBusy(c);
  const task = c.task?.type ?? null;
  const lastHistory = c.history.slice(0, 10);

  return (
    <Modal title={c.name} icon="people" onClose={closeModal} className="character-modal">
      <section className="char-hero">
        <div className="char-hero-avatar">
          <Avatar name={c.name} palette={c.palette} size={80} />
        </div>
        <div className="char-hero-info">
          <div className="char-hero-top">
            <span className="char-level-badge">LV {c.level}</span>
            <span className={`chip ${busy ? 'chip-busy' : 'chip-avail'}`}>
              {busy ? 'BUSY' : 'AVAILABLE'}
            </span>
            <span className="chip chip-task">{E.taskLabel(c)}</span>
          </div>
          <div className="xp-row">
            <span className="xp-lbl">XP</span>
            <Bar value={c.xp} max={xpNeed} color="var(--xp)" />
            <span className="xp-val">
              {Math.floor(c.xp)}/{xpNeed}
            </span>
          </div>
          {c.bio && <p className="char-bio">{c.bio}</p>}
          <div className="char-metrics">
            <div className="metric">
              <span className="metric-val">{c.popularity}</span>
              <span className="metric-lbl">Popularity</span>
            </div>
            <div className="metric">
              <span className="metric-val">{c.baseImpact}</span>
              <span className="metric-lbl">Base impact</span>
            </div>
            <div className="metric">
              <span className="metric-val">{E.combatPower(c).toFixed(1)}</span>
              <span className="metric-lbl">Combat</span>
            </div>
          </div>
        </div>
      </section>

      <section className="char-section">
        <h3 className="char-h3">Condition</h3>
        <div className="vitals-grid">
          <Vital icon="heart" label="Health" value={c.hp} max={hpMax} color="var(--hp)" />
          <Vital icon="bolt" label="Stamina" value={c.stamina} max={stMax} color="var(--stamina)" />
          <Vital icon="meat" label="Hunger" value={c.hunger} max={100} color="var(--hunger)" />
          <Vital icon="mood" label="Mood" value={c.mood} max={100} color="var(--mood)" />
        </div>
      </section>

      <section className="char-section">
        <h3 className="char-h3">Core stats</h3>
        <div className="core-stats">
          {STAT_LIST.map((s) => (
            <div className="core-stat" key={s.id} title={s.desc}>
              <span className="cs-short">{s.short}</span>
              <span className="cs-val">{c.stats[s.id]}</span>
              <span className="cs-desc">{s.desc}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="char-section">
        <h3 className="char-h3">Skills</h3>
        <div className="skills-list">
          {SKILL_IDS.map((sid: SkillId) => {
            const sk = c.skills[sid];
            const meta = SKILL_META[sid];
            return (
              <div className="skill-row" key={sid}>
                <div className="skill-head">
                  <span className="skill-name">{meta.name}</span>
                  <span className="skill-lv">Lv {sk.level}</span>
                  <span className="skill-effect">{meta.effect(sk.level)}</span>
                </div>
                <div className="skill-bar-row">
                  <Bar value={sk.xp} max={E.xpToNextSkill(sk.level)} color="var(--skill)" />
                  <span className="skill-xp">
                    {Math.floor(sk.xp)}/{E.xpToNextSkill(sk.level)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="char-section">
        <h3 className="char-h3">Equipment</h3>
        <div className="equip-grid">
          <EquipSlot slot="clothing" c={c} owned={owned} onEquip={(itemId) => equipItem(c.id, itemId)} />
          <EquipSlot slot="tool" c={c} owned={owned} onEquip={(itemId) => equipItem(c.id, itemId)} />
        </div>
      </section>

      <section className="char-section">
        <h3 className="char-h3">Duty</h3>
        <div className="duty-sheet-row">
          <div className="duty-sheet-text">
            <span className="duty-sheet-val">
              {questing ? 'Away on a quest' : task ? TASK_META[task].name : 'Resting by the fire'}
            </span>
            <span className="duty-sheet-sub">
              {questing
                ? 'Assign camp work when they return.'
                : task
                  ? TASK_META[task].effect
                  : 'Unassigned hands rest and slowly recover stamina.'}
            </span>
          </div>
          {!questing && (
            <button
              className="btn small"
              onClick={() => {
                closeModal();
                const st = useGame.getState();
                st.setView('tasks');
                st.setTasksTab('base');
              }}
            >
              Assign work →
            </button>
          )}
        </div>
      </section>

      <section className="char-section">
        <h3 className="char-h3">Past work</h3>
        {lastHistory.length === 0 ? (
          <p className="empty-note">Nothing yet. Send them on a quest from the Tasks board.</p>
        ) : (
          <div className="history-list">
            {lastHistory.map((h) => (
              <div className="hist-row" key={h.id}>
                <div className="hist-main">
                  <span className="hist-label">{h.label}</span>
                  <span className="hist-time">{E.fmtDateTime(h.at)}</span>
                </div>
                <div className="hist-gains">
                  <span className="gain-xp">+{h.xp} XP</span>
                  {(Object.entries(h.skillXp) as [SkillId, number][])
                    .filter(([, v]) => v > 0)
                    .map(([k, v]) => (
                      <span className="gain-skill" key={k}>
                        +{v} {SKILL_META[k].name.toLowerCase()}
                      </span>
                    ))}
                  {h.yields && <span className="gain-yield">{E.summaryLine(h.yields)}</span>}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="char-section char-danger">
        {confirmOut ? (
          <div className="cast-confirm">
            <span>Cast {c.name} out into the trees?</span>
            <div className="confirm-row">
              <button
                className="btn danger"
                onClick={() => {
                  castOut(c.id);
                  closeModal();
                }}
              >
                Cast out
              </button>
              <button className="btn ghost" onClick={() => setConfirmOut(false)}>
                Keep them
              </button>
            </div>
          </div>
        ) : (
          <>
            <button
              className="btn ghost danger-text"
              disabled={rosterLen <= 1 || questing}
              onClick={() => setConfirmOut(true)}
            >
              Cast out
            </button>
            {(rosterLen <= 1 || questing) && (
              <span className="cast-note">
                {rosterLen <= 1
                  ? 'You cannot cast out your last hand.'
                  : 'They are still out on a quest.'}
              </span>
            )}
          </>
        )}
      </section>
    </Modal>
  );
}

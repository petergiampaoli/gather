import { useMemo, useState } from 'react';
import {
  CLOTHING_BLURB,
  CLOTHING_CHOICES,
  CREATION_POINTS,
  CREATION_STAT_BASE,
  CREATION_STAT_MAX,
  ITEMS,
  NAME_POOL,
  STAT_LIST,
  TOOL_BLURB,
  TOOL_CHOICES,
  hashString,
  pickCharacterPalette,
} from '../game/data';
import { useGame } from '../game/store';
import type { CharacterStats, ClothingId, StatId, ToolId } from '../game/types';
import { Avatar } from './Avatar';
import { UiIcon } from './UiIcon';

function randomName(): string {
  return NAME_POOL[Math.floor(Math.random() * NAME_POOL.length)];
}

const ZERO_BONUS: Record<StatId, number> = { str: 0, agi: 0, end: 0, int: 0, wil: 0 };

export function CharacterCreation() {
  const setPhase = useGame((s) => s.setPhase);
  const createCharacter = useGame((s) => s.createCharacter);

  const [name, setName] = useState(() => randomName());
  const [bonus, setBonus] = useState<Record<StatId, number>>(ZERO_BONUS);
  const [clothing, setClothing] = useState<ClothingId>('tunic');
  const [tool, setTool] = useState<ToolId>('hatchet');

  const spent = (Object.values(bonus) as number[]).reduce((a, b) => a + b, 0);
  const left = CREATION_POINTS - spent;

  const stats: CharacterStats = useMemo(
    () => ({
      str: CREATION_STAT_BASE + bonus.str,
      agi: CREATION_STAT_BASE + bonus.agi,
      end: CREATION_STAT_BASE + bonus.end,
      int: CREATION_STAT_BASE + bonus.int,
      wil: CREATION_STAT_BASE + bonus.wil,
    }),
    [bonus],
  );

  const palette = useMemo(() => pickCharacterPalette(hashString(name.trim() || 'Wanderer') & 0xffff), [name]);

  const derived = useMemo(() => {
    const a = ITEMS[clothing].effects;
    const b = tool ? ITEMS[tool].effects : {};
    const maxHpAdd = (a.maxHpAdd ?? 0) + (b.maxHpAdd ?? 0);
    const combatAdd = (a.combatAdd ?? 0) + (b.combatAdd ?? 0);
    return {
      hp: 30 + stats.end * 4 + stats.str * 2 + maxHpAdd,
      stamina: 30 + stats.end * 2 + stats.agi * 3,
      combat: Math.round((5 + stats.str * 1.5 + stats.wil * 0.5 + combatAdd) * 10) / 10,
    };
  }, [stats, clothing, tool]);

  const adjust = (s: StatId, delta: number) => {
    setBonus((prev) => {
      const cur = prev[s];
      if (delta > 0 && (left <= 0 || cur >= CREATION_STAT_MAX - CREATION_STAT_BASE)) return prev;
      if (delta < 0 && cur <= 0) return prev;
      return { ...prev, [s]: cur + delta };
    });
  };

  const submit = () => {
    if (left !== 0) return;
    createCharacter({ name: name.trim() || 'Wanderer', stats, clothing, tool });
  };

  return (
    <div className="creation-screen">
      <header className="creation-head">
        <button className="btn ghost small creation-back" onClick={() => setPhase('title')}>
          ← Back
        </button>
        <h1>Who are you, before?</h1>
        <p className="muted">Your name came back with you. The rest, you choose.</p>
      </header>

      <div className="creation-grid">
        <section className="panel creation-preview">
          <div className="preview-stage">
            <Avatar name={name.trim() || 'Wanderer'} palette={palette} size={104} />
          </div>
          <div className="name-row">
            <input
              className="name-input"
              value={name}
              maxLength={16}
              onChange={(e) => setName(e.target.value)}
              aria-label="Name"
              placeholder="Name"
            />
            <button className="btn ghost small" onClick={() => setName(randomName())}>
              reroll
            </button>
          </div>
          <div className="derived-row">
            <div className="derived-chip">
              <UiIcon name="heart" size={16} />
              <div>
                <b>{derived.hp}</b>
                <span>HP</span>
              </div>
            </div>
            <div className="derived-chip">
              <UiIcon name="bolt" size={16} />
              <div>
                <b>{derived.stamina}</b>
                <span>stamina</span>
              </div>
            </div>
            <div className="derived-chip">
              <UiIcon name="guard" size={16} />
              <div>
                <b>{derived.combat}</b>
                <span>combat</span>
              </div>
            </div>
          </div>
        </section>

        <section className="panel creation-stats">
          <h2 className="panel-title">
            Core stats
            <span className={`points-left ${left === 0 ? 'done' : ''}`}>
              {left === 0 ? 'all spent' : `${left} point${left > 1 ? 's' : ''} left`}
            </span>
          </h2>
          <div className="stat-alloc">
            {STAT_LIST.map((s) => (
              <div className="stat-row" key={s.id}>
                <div className="stat-info">
                  <span className="stat-name">{s.name}</span>
                  <span className="stat-desc">{s.desc}</span>
                </div>
                <div className="stat-controls">
                  <button
                    className="step-btn"
                    onClick={() => adjust(s.id, -1)}
                    disabled={bonus[s.id] <= 0}
                    aria-label={`Lower ${s.name}`}
                  >
                    −
                  </button>
                  <span className="stat-val">{stats[s.id]}</span>
                  <button
                    className="step-btn"
                    onClick={() => adjust(s.id, 1)}
                    disabled={left <= 0 || stats[s.id] >= CREATION_STAT_MAX}
                    aria-label={`Raise ${s.name}`}
                  >
                    +
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="panel creation-gear">
          <h2 className="panel-title">Clothing</h2>
          <div className="gear-options">
            {CLOTHING_CHOICES.map((id) => (
              <button
                key={id}
                className={`gear-option ${clothing === id ? 'selected' : ''}`}
                onClick={() => setClothing(id)}
              >
                <UiIcon name={ITEMS[id].icon} size={22} />
                <div className="gear-text">
                  <span className="gear-name">{ITEMS[id].name}</span>
                  <span className="gear-blurb">{CLOTHING_BLURB[id]}</span>
                </div>
              </button>
            ))}
          </div>

          <h2 className="panel-title gear-second">Tool / weapon</h2>
          <div className="gear-options">
            {TOOL_CHOICES.map((id) => (
              <button
                key={id}
                className={`gear-option ${tool === id ? 'selected' : ''}`}
                onClick={() => setTool(id)}
              >
                <UiIcon name={ITEMS[id].icon} size={22} />
                <div className="gear-text">
                  <span className="gear-name">{ITEMS[id].name}</span>
                  <span className="gear-blurb">{TOOL_BLURB[id]}</span>
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>

      <footer className="creation-foot">
        <button className="btn primary big" disabled={left !== 0} onClick={submit}>
          {left > 0 ? `Spend ${left} more point${left > 1 ? 's' : ''}` : 'Step into the clearing →'}
        </button>
      </footer>
    </div>
  );
}

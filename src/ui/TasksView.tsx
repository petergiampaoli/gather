import { useEffect, useMemo, useState } from 'react';
import {
  AREAS,
  AREA_LIST,
  FOOD_MIN_MINUTES,
  MAX_PARTY,
  QUEST_MAX_MINUTES,
  QUEST_MIN_MINUTES,
  RESOURCES,
  SKILL_META,
  TASK_IDS,
  TASK_META,
} from '../game/data';
import * as E from '../game/engine';
import { useGame } from '../game/store';
import type { AreaId, Character, Quest, ResourceId, SkillId, TaskType } from '../game/types';
import { Bar } from './common';
import { CharPortrait, PixelIcon } from './PixelIcon';
import { TutorialCard } from './TutorialCard';

function ActiveQuestRow({
  q,
  gameTime,
  roster,
}: {
  q: Quest;
  gameTime: number;
  roster: Character[];
}) {
  const area = AREAS[q.areaId];
  const members = q.memberIds
    .map((id) => roster.find((c) => c.id === id))
    .filter((c): c is Character => !!c);
  const total = Math.max(1, q.completesAt - q.startedAt);
  const done = Math.min(total, Math.max(0, gameTime - q.startedAt));
  const label = q.kind === 'scout' ? 'Scouting unknown ground' : area.name;
  return (
    <div className="quest-card">
      <div className="quest-icon">
        <PixelIcon name={q.kind === 'scout' ? 'map' : area.icon} size={26} />
      </div>
      <div className="quest-main">
        <div className="quest-top">
          <span className="quest-name">{label}</span>
          <span className="quest-eta">{E.fmtRemaining(q.completesAt - gameTime)}</span>
        </div>
        <div className="quest-members">
          {members.map((m) => m.name).join(' & ') || '—'} · {E.fmtDuration(q.durationMin)}
        </div>
        <Bar value={done} max={total} color="var(--ember)" />
      </div>
    </div>
  );
}

function CampTaskRow({ c }: { c: Character }) {
  const setCampTask = useGame((s) => s.setCampTask);
  return (
    <div className="camp-task-row">
      <div className="ctr-portrait">
        <CharPortrait palette={c.palette} scale={2} anim={c.task ? 'task' : 'idle'} />
      </div>
      <div className="ctr-main">
        <div className="ctr-top">
          <span className="ctr-name">{c.name}</span>
          <span className="ctr-lvl">Lv {c.level}</span>
        </div>
        <select
          className="task-select"
          value={c.task?.type ?? ''}
          onChange={(e) => setCampTask(c.id, (e.target.value || null) as TaskType | null)}
          aria-label={`Task for ${c.name}`}
        >
          <option value="">Idle — wander &amp; recover</option>
          {TASK_IDS.map((t) => (
            <option key={t} value={t}>
              {TASK_META[t].name}
            </option>
          ))}
        </select>
        <p className="ctr-effect">
          {c.task
            ? TASK_META[c.task.type].effect
            : 'Idle hands wander the clearing and slowly recover stamina.'}
        </p>
      </div>
    </div>
  );
}

export function TasksView() {
  const roster = useGame((s) => s.roster);
  const areas = useGame((s) => s.areas);
  const quests = useGame((s) => s.quests);
  const base = useGame((s) => s.base);
  const gameTime = useGame((s) => s.gameTime);
  const sendQuest = useGame((s) => s.sendQuest);
  const draft = useGame((s) => s.ui.tasksAreaDraft);
  const clearDraft = useGame((s) => s.clearTasksDraft);

  const discovered = useMemo(() => AREA_LIST.filter((a) => areas[a.id].discovered), [areas]);
  const [areaId, setAreaId] = useState<AreaId>('woods');
  const [duration, setDuration] = useState(15);
  const [party, setParty] = useState<string[]>([]);

  useEffect(() => {
    if (draft && areas[draft]?.discovered) {
      setAreaId(draft);
      clearDraft();
    }
  }, [draft, areas, clearDraft]);

  // drop party members who are no longer free
  useEffect(() => {
    setParty((prev) => {
      const next = prev.filter((id) => roster.some((c) => c.id === id && c.status === 'available'));
      return next.length === prev.length ? prev : next;
    });
  }, [roster]);

  const available = useMemo(() => roster.filter((c) => c.status === 'available'), [roster]);
  const inCamp = available;
  const members = E.partyPreview(roster, party);

  const preview = useMemo(
    () => E.computeQuestResult(areaId, duration, members),
    [areaId, duration, roster, party], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const area = AREAS[areaId];
  const foodNote = E.foodGuidance(duration);
  const sliderVal = E.minutesToSlider(duration);

  const setDur = (m: number) => setDuration(E.clamp(Math.round(m), QUEST_MIN_MINUTES, QUEST_MAX_MINUTES));
  const toggle = (id: string) =>
    setParty((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length >= MAX_PARTY ? prev : [...prev, id],
    );
  const send = () => {
    if (party.length === 0) return;
    sendQuest(areaId, party, duration);
  };

  // camp defense summary
  const guards = inCamp.filter((c) => c.task?.type === 'guard');
  let defense = base.hasCabin ? 12 : 4;
  for (const c of inCamp) defense += c.task?.type === 'guard' ? E.combatPower(c) : E.combatPower(c) * 0.4;

  const yieldEntries = Object.entries(preview.yields) as [ResourceId, number][];
  const skillEntries = (Object.entries(preview.skillXp) as [SkillId, number][]).filter(([, v]) => v > 0);

  return (
    <div className="view tasks-view">
      <header className="view-head">
        <h1>Tasks</h1>
        <p className="muted">Send hands into the wild, or put them to work around the fire.</p>
      </header>

      <TutorialCard inline />

      <section className="tasks-section panel">
        <h2 className="section-title">Send a quest</h2>

        <div className="field-lbl">Where</div>
        <div className="area-picker">
          {discovered.map((a) => (
            <button
              key={a.id}
              className={`area-chip ${areaId === a.id ? 'selected' : ''}`}
              onClick={() => setAreaId(a.id)}
            >
              <PixelIcon name={a.icon} size={18} />
              <span>{a.name}</span>
            </button>
          ))}
        </div>
        <p className="area-desc">{area.desc}</p>

        <div className="field-lbl">How long</div>
        <div className="duration-box">
          <div className="duration-readout">
            <span className="dur-big">{E.fmtDuration(duration)}</span>
            <span className="dur-sub">
              {duration} minute{duration === 1 ? '' : 's'}
            </span>
          </div>
          <div className="dur-controls">
            <button className="step-btn" onClick={() => setDur(duration - 1)} aria-label="One minute less">
              −
            </button>
            <input
              type="range"
              min={0}
              max={QUEST_MAX_MINUTES - QUEST_MIN_MINUTES}
              step={1}
              value={sliderVal}
              onChange={(e) => setDuration(E.sliderToMinutes(Number(e.target.value)))}
              className="dur-slider"
              aria-label="Quest duration in minutes"
            />
            <button className="step-btn" onClick={() => setDur(duration + 1)} aria-label="One minute more">
              +
            </button>
          </div>
          <div className="dur-presets">
            {[1, 6, 15, 30, 60, 180, 360].map((m) => (
              <button
                key={m}
                className={`preset ${duration === m ? 'active' : ''}`}
                onClick={() => setDuration(m)}
              >
                {E.fmtDuration(m)}
              </button>
            ))}
          </div>
          <p className="dur-hint">
            Longer trips haul more. Anything under 6 min brings wood only — food needs more than 5
            minutes.
          </p>
        </div>

        <div className="field-lbl">
          Who goes? <span className="field-sub">{party.length}/{MAX_PARTY}</span>
        </div>
        {available.length === 0 ? (
          <p className="empty-note">No one is free — everyone is away or busy around camp.</p>
        ) : (
          <div className="party-picker">
            {available.map((c) => {
              const on = party.includes(c.id);
              return (
                <button
                  key={c.id}
                  className={`party-chip ${on ? 'selected' : ''}`}
                  onClick={() => toggle(c.id)}
                >
                  <CharPortrait palette={c.palette} scale={2} anim="idle" />
                  <span className="pc-name">{c.name}</span>
                  <span className="pc-lvl">Lv {c.level}</span>
                </button>
              );
            })}
          </div>
        )}
        {party.length > 1 && (
          <p className="note-line">A bigger party hauls more (+60% per extra hand) and everyone earns full XP.</p>
        )}

        <div className="quest-preview">
          <div className="preview-yields">
            {yieldEntries.length === 0 ? (
              <span className="muted">Nothing yet</span>
            ) : (
              yieldEntries.map(([k, v]) => (
                <span className="yield-pill" key={k}>
                  <PixelIcon name={RESOURCES[k].icon} size={16} />
                  <b>{v}</b> {RESOURCES[k].short.toLowerCase()}
                </span>
              ))
            )}
          </div>
          <div className="preview-xp">
            <span className="xp-pill">+{preview.charXp} XP each</span>
            {skillEntries.map(([k, v]) => (
              <span className="xp-pill skill" key={k}>
                +{v} {SKILL_META[k].name.toLowerCase()}
              </span>
            ))}
          </div>
          {preview.notes.map((n, i) => (
            <p className="note-line warn" key={i}>
              {n}
            </p>
          ))}
          {foodNote && <p className="note-line warn">{foodNote}</p>}
        </div>

        <button className="btn primary big send-btn" disabled={party.length === 0} onClick={send}>
          {party.length === 0 ? 'Pick who goes' : `Send Quest — ${E.fmtDuration(duration)}`}
        </button>
      </section>

      <section className="tasks-section">
        <h2 className="section-title">Out in the wild</h2>
        {quests.length === 0 ? (
          <p className="empty-note">No one is out. The fire eats the quiet.</p>
        ) : (
          <div className="quest-list">
            {quests.map((q) => (
              <ActiveQuestRow key={q.id} q={q} gameTime={gameTime} roster={roster} />
            ))}
          </div>
        )}
      </section>

      <section className="tasks-section">
        <h2 className="section-title">Around camp</h2>
        <div className={`guard-banner ${guards.length ? 'ok' : 'warn'}`}>
          <PixelIcon name="guard" size={18} />
          {guards.length ? (
            <span>
              <b>Guarded</b> — wild things keep their distance. Camp defense{' '}
              {Math.round(defense)}.
            </span>
          ) : (
            <span>
              <b>No guard on watch.</b> Raids can strike after 45 min without one. Camp defense{' '}
              {Math.round(defense)}.
            </span>
          )}
        </div>
        {inCamp.length === 0 ? (
          <p className="empty-note">Everyone is away on a quest — the camp stands empty.</p>
        ) : (
          <div className="camp-task-list">
            {inCamp.map((c) => (
              <CampTaskRow key={c.id} c={c} />
            ))}
          </div>
        )}
        {foodNote && (
          <p className="field-note">
            A quest must run longer than {FOOD_MIN_MINUTES - 1} minutes before anyone thinks to look
            for food.
          </p>
        )}
      </section>
    </div>
  );
}

import { useEffect, useMemo, useState } from 'react';
import {
  AREAS,
  AREA_LIST,
  FOOD_MIN_MINUTES,
  MAX_PARTY,
  QUEST_MAX_MINUTES,
  QUEST_MIN_MINUTES,
  RESOURCES,
  RUSH_QUEST_COST,
  RUSH_TASK_COST,
  SKILL_META,
  TASK_IDS,
  TASK_META,
  rushCostLabel,
} from '../game/data';
import * as E from '../game/engine';
import { useGame } from '../game/store';
import type { AreaId, Character, Quest, ResourceId, SkillId, TaskType, TasksTab } from '../game/types';
import { Avatar } from './Avatar';
import { Bar } from './common';
import { TutorialCard } from './TutorialCard';
import { UiIcon } from './UiIcon';

const SUB_TABS: { id: TasksTab; label: string; icon: string }[] = [
  { id: 'quest', label: 'Quest', icon: 'pin' },
  { id: 'base', label: 'Base', icon: 'tent' },
  { id: 'explore', label: 'Explore', icon: 'compass' },
];

function QuestCard({ q, onRush }: { q: Quest; onRush: () => void }) {
  const roster = useGame((s) => s.roster);
  const gameTime = useGame((s) => s.gameTime);
  const area = AREAS[q.areaId];
  const members = q.memberIds
    .map((id) => roster.find((c) => c.id === id))
    .filter((c): c is Character => !!c);
  const total = Math.max(1, q.completesAt - q.startedAt);
  const done = Math.min(total, Math.max(0, gameTime - q.startedAt));
  const scout = q.kind === 'scout';
  return (
    <div className="quest-card">
      <div className="quest-icon">
        <UiIcon name={scout ? 'compass' : area.icon} size={22} />
      </div>
      <div className="quest-main">
        <div className="quest-top">
          <span className="quest-name">{scout ? 'Scouting unknown ground' : area.name}</span>
          <span className="quest-eta">{E.fmtRemaining(q.completesAt - gameTime)}</span>
        </div>
        <div className="quest-members">
          {members.map((m) => m.name).join(' & ') || '—'} · {E.fmtDuration(q.durationMin)}
        </div>
        <Bar value={done} max={total} color="var(--ember)" />
        <div className="quest-actions">
          <button className="btn small rush-btn" onClick={onRush}>
            <UiIcon name="bolt" size={13} />
            Finish now — {rushCostLabel(RUSH_QUEST_COST)}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Quest tab — pick a location on the map, set the timer, send        */
/* ------------------------------------------------------------------ */

function QuestTab() {
  const roster = useGame((s) => s.roster);
  const areas = useGame((s) => s.areas);
  const quests = useGame((s) => s.quests);
  const sendQuest = useGame((s) => s.sendQuest);
  const rushQuest = useGame((s) => s.rushQuest);
  const openModal = useGame((s) => s.openModal);
  const questArea = useGame((s) => s.ui.questArea);

  const [duration, setDuration] = useState(15);
  const [party, setParty] = useState<string[]>([]);

  // drop party members who are no longer free
  useEffect(() => {
    setParty((prev) => {
      const next = prev.filter((id) => roster.some((c) => c.id === id && c.status === 'available'));
      return next.length === prev.length ? prev : next;
    });
  }, [roster]);

  const areaId: AreaId = areas[questArea]?.discovered ? questArea : 'woods';
  const area = AREAS[areaId];
  const available = useMemo(() => roster.filter((c) => c.status === 'available'), [roster]);
  const members = E.partyPreview(roster, party);

  const preview = useMemo(
    () => E.computeQuestResult(areaId, duration, members),
    [areaId, duration, roster, party], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const foodNote = E.foodGuidance(duration);
  const sliderVal = E.minutesToSlider(duration);
  const activeQuests = quests.filter((q) => q.kind === 'gather');
  const resourceHint = (Object.keys(area.yields(60)) as ResourceId[])
    .map((r) => RESOURCES[r].short.toLowerCase())
    .join(' · ');

  const setDur = (m: number) => setDuration(E.clamp(Math.round(m), QUEST_MIN_MINUTES, QUEST_MAX_MINUTES));
  const toggle = (id: string) =>
    setParty((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length >= MAX_PARTY ? prev : [...prev, id],
    );
  const send = () => {
    if (party.length === 0) return;
    sendQuest(areaId, party, duration);
  };

  const yieldEntries = Object.entries(preview.yields) as [ResourceId, number][];
  const skillEntries = (Object.entries(preview.skillXp) as [SkillId, number][]).filter(([, v]) => v > 0);

  return (
    <>
      <section className="panel">
        <h2 className="section-title">Send a quest</h2>

        <div className="field-lbl">Where</div>
        <button
          className="loc-field"
          onClick={() => openModal({ type: 'mapPicker' })}
          title="Open the map to choose a location"
        >
          <span className="loc-icon">
            <UiIcon name={area.icon} size={20} />
          </span>
          <span className="loc-text">
            <b>{area.name}</b>
            <small>{resourceHint}</small>
          </span>
          <UiIcon name="chevronRight" size={18} className="loc-chev" />
        </button>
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
              <UiIcon name="minus" size={16} />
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
              <UiIcon name="plus" size={16} />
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
                  <Avatar name={c.name} palette={c.palette} size={28} />
                  <span className="pc-name">{c.name}</span>
                  <span className="pc-lvl">Lv {c.level}</span>
                </button>
              );
            })}
          </div>
        )}
        {party.length > 1 && (
          <p className="note-line">
            A bigger party hauls more (+60% per extra hand) and everyone earns full XP.
          </p>
        )}

        <div className="quest-preview">
          <div className="preview-yields">
            {yieldEntries.length === 0 ? (
              <span className="muted">Nothing yet</span>
            ) : (
              yieldEntries.map(([k, v]) => (
                <span className="yield-pill" key={k}>
                  <UiIcon name={RESOURCES[k].icon} size={15} />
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
        {activeQuests.length === 0 ? (
          <p className="empty-note">No one is out. The fire eats the quiet.</p>
        ) : (
          <div className="quest-list">
            {activeQuests.map((q) => (
              <QuestCard key={q.id} q={q} onRush={() => rushQuest(q.id)} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  Base tab — assign camp work to everyone at home                    */
/* ------------------------------------------------------------------ */

function CampTaskRow({ c }: { c: Character }) {
  const setCampTask = useGame((s) => s.setCampTask);
  const hurryTask = useGame((s) => s.hurryTask);
  const cost = c.task ? RUSH_TASK_COST[c.task.type] : null;
  return (
    <div className="camp-task-row">
      <Avatar name={c.name} palette={c.palette} size={40} />
      <div className="ctr-main">
        <div className="ctr-top">
          <span className="ctr-name">{c.name}</span>
          <span className="ctr-lvl">Lv {c.level}</span>
        </div>
        <div className="ctr-controls">
          <select
            className="task-select"
            value={c.task?.type ?? ''}
            onChange={(e) => setCampTask(c.id, (e.target.value || null) as TaskType | null)}
            aria-label={`Task for ${c.name}`}
          >
            <option value="">Idle</option>
            {TASK_IDS.map((t) => (
              <option key={t} value={t}>
                {TASK_META[t].name}
              </option>
            ))}
          </select>
          <button
            className="btn ghost small hurry-btn"
            disabled={!c.task}
            onClick={() => hurryTask(c.id)}
            title="Instantly finish one batch of this work"
          >
            <UiIcon name="bolt" size={13} />
            Hurry{cost ? ` — ${rushCostLabel(cost)}` : ''}
          </button>
        </div>
        <p className="ctr-effect">
          {c.task
            ? TASK_META[c.task.type].effect
            : 'Idle hands wander the clearing and slowly recover stamina.'}
        </p>
      </div>
    </div>
  );
}

function BaseTab() {
  const roster = useGame((s) => s.roster);
  const base = useGame((s) => s.base);
  const inCamp = useMemo(() => roster.filter((c) => c.status === 'available'), [roster]);
  const guards = inCamp.filter((c) => c.task?.type === 'guard');
  let defense = base.hasCabin ? 12 : 4;
  for (const c of inCamp) defense += c.task?.type === 'guard' ? E.combatPower(c) : E.combatPower(c) * 0.4;

  return (
    <>
      <div className={`guard-banner ${guards.length ? 'ok' : 'warn'}`}>
        <UiIcon name="guard" size={18} />
        {guards.length ? (
          <span>
            <b>Guarded</b> — wild things keep their distance. Camp defense {Math.round(defense)}.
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
      <p className="field-note">
        Pick work for each hand. “Hurry” instantly finishes one batch of their current task — free
        for now. A quest must run longer than {FOOD_MIN_MINUTES - 1} minutes before anyone thinks to
        look for food.
      </p>
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  Explore tab — scouting uncharted ground                            */
/* ------------------------------------------------------------------ */

function compassHint(area: (typeof AREA_LIST)[number]): string {
  const dx = area.mapPos.x - 50;
  const dy = area.mapPos.y - 50;
  const ns = dy < -12 ? 'north' : dy > 12 ? 'south' : '';
  const ew = dx < -12 ? 'west' : dx > 12 ? 'east' : '';
  const dir = [ns, ew].filter(Boolean).join('-');
  return dir ? `${dir} of the woods` : 'somewhere in the woods';
}

function ExploreTab() {
  const roster = useGame((s) => s.roster);
  const areas = useGame((s) => s.areas);
  const quests = useGame((s) => s.quests);
  const gameTime = useGame((s) => s.gameTime);
  const sendScout = useGame((s) => s.sendScout);
  const rushQuest = useGame((s) => s.rushQuest);
  const draft = useGame((s) => s.ui.tasksExploreDraft);
  const clearDraft = useGame((s) => s.clearExploreDraft);
  const [scoutId, setScoutId] = useState('');

  useEffect(() => {
    if (!draft) return;
    const t = window.setTimeout(() => clearDraft(), 5000);
    return () => window.clearTimeout(t);
  }, [draft, clearDraft]);

  const available = useMemo(() => roster.filter((c) => c.status === 'available'), [roster]);
  const chosenScout = available.find((c) => c.id === scoutId)?.id ?? available[0]?.id ?? '';
  const unknown = AREA_LIST.filter((a) => !areas[a.id].discovered);
  const knownCount = AREA_LIST.length - unknown.length;

  return (
    <>
      <p className="sheet-sub">
        Chart the land around you. Scouts take 15 minutes and always come back with a name for the
        place — sometimes with something more.
      </p>
      {unknown.length === 0 && (
        <p className="empty-note">Every place is known. The woods hold no more secrets for now.</p>
      )}
      <div className="explore-list">
        {unknown.map((a) => {
          const scouting = quests.find((q) => q.kind === 'scout' && q.areaId === a.id);
          return (
            <div className={`explore-card ${draft === a.id ? 'highlight' : ''}`} key={a.id}>
              <div className="explore-head">
                <span className="explore-icon">
                  <UiIcon name="compass" size={18} />
                </span>
                <div className="explore-title-wrap">
                  <span className="explore-title">Uncharted ground</span>
                  <span className="explore-hint">{compassHint(a)}</span>
                </div>
              </div>
              {scouting ? (
                <>
                  <p className="explore-desc">
                    A scout is out there now — back in {E.fmtRemaining(scouting.completesAt - gameTime)}.
                  </p>
                  <div className="explore-form">
                    <button className="btn primary small" onClick={() => rushQuest(scouting.id)}>
                      <UiIcon name="bolt" size={13} />
                      Finish now — {rushCostLabel(RUSH_QUEST_COST)}
                    </button>
                  </div>
                </>
              ) : available.length === 0 ? (
                <p className="explore-desc">No one is free to scout right now.</p>
              ) : (
                <>
                  <p className="explore-desc">
                    The trees hide whatever is there. Whoever goes will come back with a name for the
                    place.
                  </p>
                  <div className="explore-form">
                    <select
                      className="task-select scout-select"
                      value={chosenScout}
                      onChange={(e) => setScoutId(e.target.value)}
                      aria-label={`Who scouts the ground ${compassHint(a)}`}
                    >
                      {available.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} — Lv {c.level}
                        </option>
                      ))}
                    </select>
                    <button className="btn primary small" onClick={() => sendScout(a.id, chosenScout)}>
                      Send Scout — 15m
                    </button>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
      <p className="field-note">
        Known places: {knownCount} of {AREA_LIST.length}. Send gathering quests to known places from
        the Quest tab.
      </p>
    </>
  );
}

/* ------------------------------------------------------------------ */

export function TasksView() {
  const tasksTab = useGame((s) => s.ui.tasksTab);
  const setTasksTab = useGame((s) => s.setTasksTab);

  return (
    <div className="view tasks-view">
      <div className="subnav" role="tablist" aria-label="Tasks sections">
        {SUB_TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tasksTab === t.id}
            className={`subnav-tab ${tasksTab === t.id ? 'active' : ''}`}
            onClick={() => setTasksTab(t.id)}
          >
            <UiIcon name={t.icon} size={16} />
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      <TutorialCard inline />

      {tasksTab === 'quest' && <QuestTab />}
      {tasksTab === 'base' && <BaseTab />}
      {tasksTab === 'explore' && <ExploreTab />}
    </div>
  );
}

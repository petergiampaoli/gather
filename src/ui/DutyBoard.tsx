import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LOCKED_DUTY_ROWS, RUSH_TASK_COST, TASK_IDS, TASK_META, rushCostLabel } from '../game/data';
import * as E from '../game/engine';
import { useGame } from '../game/store';
import type { Character, TaskType } from '../game/types';
import { Avatar } from './Avatar';
import { UiIcon } from './UiIcon';

interface DragInfo {
  charId: string;
  name: string;
  palette: Character['palette'];
  pointerId: number;
  startX: number;
  startY: number;
  x: number;
  y: number;
  active: boolean;
  overKey: string | null;
}

interface DropTarget {
  task: TaskType;
  index: number;
}

function parseDrop(key: string | null | undefined): DropTarget | null {
  if (!key || !key.startsWith('task:')) return null;
  const [, task, idx] = key.split(':');
  if (!task || !(TASK_IDS as string[]).includes(task)) return null;
  return { task: task as TaskType, index: Number(idx) || 0 };
}

function dropKeyAt(x: number, y: number): string | null {
  const el = document.elementFromPoint(x, y);
  const zone = el?.closest?.('[data-drop]') as HTMLElement | null;
  return zone?.dataset.drop ?? null;
}

const DRAG_THRESHOLD = 7;

export function DutyBoard() {
  const roster = useGame((s) => s.roster);
  const base = useGame((s) => s.base);
  const setView = useGame((s) => s.setView);
  const setCampTask = useGame((s) => s.setCampTask);
  const hurryTask = useGame((s) => s.hurryTask);

  const slots = E.slotCounts(base);
  const capacity = E.housingCapacity(base.hasCabin);
  const atCamp = useMemo(() => roster.filter((c) => c.status === 'available'), [roster]);

  const dragRef = useRef<DragInfo | null>(null);
  const lastDragEndRef = useRef(0);
  const scrollRafRef = useRef<number | null>(null);
  const autoDirRef = useRef(0);
  const [drag, setDrag] = useState<DragInfo | null>(null);
  const [picked, setPicked] = useState<string | null>(null);

  const stopAutoScroll = useCallback(() => {
    autoDirRef.current = 0;
    if (scrollRafRef.current != null) {
      cancelAnimationFrame(scrollRafRef.current);
      scrollRafRef.current = null;
    }
  }, []);

  // keep scrolling the sheet while the finger hovers near its top/bottom edge during a drag
  const ensureAutoScroll = useCallback(() => {
    if (scrollRafRef.current != null || autoDirRef.current === 0) return;
    const step = () => {
      const info = dragRef.current;
      const dir = autoDirRef.current;
      if (!info || !info.active || dir === 0) {
        scrollRafRef.current = null;
        return;
      }
      const scroller = document.querySelector('.sheet-body') as HTMLElement | null;
      if (scroller) {
        const before = scroller.scrollTop;
        scroller.scrollTop = before + dir * 10;
        if (scroller.scrollTop !== before) {
          info.overKey = dropKeyAt(info.x, info.y);
          setDrag({ ...info });
        }
      }
      scrollRafRef.current = requestAnimationFrame(step);
    };
    scrollRafRef.current = requestAnimationFrame(step);
  }, []);

  useEffect(() => stopAutoScroll, [stopAutoScroll]);

  // clear selection if that hand leaves camp or gets a duty
  useEffect(() => {
    if (!picked) return;
    const c = roster.find((x) => x.id === picked);
    if (!c || c.status !== 'available') setPicked(null);
  }, [roster, picked]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPicked(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const assignToSlot = useCallback((charId: string, task: TaskType, index: number) => {
    const st = useGame.getState();
    const assignees = E.dutyAssignees(st.roster, task);
    const occupant = assignees[index];
    if (occupant && occupant.id !== charId) {
      // swap: the displaced hand goes back to resting
      st.setCampTask(occupant.id, null);
    }
    useGame.getState().setCampTask(charId, task);
  }, []);

  const rest = useCallback((charId: string) => {
    useGame.getState().setCampTask(charId, null);
  }, []);

  const isRecentDrag = () => Date.now() - lastDragEndRef.current < 280;

  /* ---------------- pointer drag ---------------- */

  const onCardPointerDown = (e: React.PointerEvent, c: Character) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    dragRef.current = {
      charId: c.id,
      name: c.name,
      palette: c.palette,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      x: e.clientX,
      y: e.clientY,
      active: false,
      overKey: null,
    };
  };

  const onCardPointerMove = (e: React.PointerEvent) => {
    const info = dragRef.current;
    if (!info || info.pointerId !== e.pointerId) return;
    info.x = e.clientX;
    info.y = e.clientY;
    if (!info.active && Math.hypot(e.clientX - info.startX, e.clientY - info.startY) > DRAG_THRESHOLD) {
      info.active = true;
      setPicked(null);
    }
    if (info.active) {
      const scroller = (e.currentTarget as HTMLElement).closest('.sheet-body') as HTMLElement | null;
      if (scroller) {
        const r = scroller.getBoundingClientRect();
        if (e.clientY > r.bottom - 84) autoDirRef.current = 1;
        else if (e.clientY < r.top + 84) autoDirRef.current = -1;
        else autoDirRef.current = 0;
        ensureAutoScroll();
      }
      info.overKey = dropKeyAt(e.clientX, e.clientY);
      setDrag({ ...info });
    }
  };

  const finishDrag = (e: React.PointerEvent, commit: boolean) => {
    const info = dragRef.current;
    if (!info || info.pointerId !== e.pointerId) return;
    dragRef.current = null;
    stopAutoScroll();
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    const wasActive = info.active;
    if (wasActive) {
      lastDragEndRef.current = Date.now();
      if (commit) {
        const key = info.overKey ?? dropKeyAt(e.clientX, e.clientY);
        const target = parseDrop(key);
        if (target) assignToSlot(info.charId, target.task, target.index);
        else rest(info.charId); // dropped outside any slot → rest
      }
      setDrag(null);
      setPicked(null);
    }
    return { wasActive, charId: info.charId };
  };

  const onCardPointerUp = (e: React.PointerEvent) => {
    const info = dragRef.current;
    if (!info || info.pointerId !== e.pointerId) return;
    const wasActive = info.active;
    const charId = info.charId;
    finishDrag(e, true);
    if (!wasActive) {
      // tap → select for tap-to-assign
      setPicked((p) => (p === charId ? null : charId));
    }
  };

  const onCardPointerCancel = (e: React.PointerEvent) => {
    finishDrag(e, false);
  };

  const onSlotClick = (task: TaskType, index: number) => {
    if (isRecentDrag()) return;
    if (!picked) return;
    assignToSlot(picked, task, index);
    setPicked(null);
  };

  const pickedChar = picked ? atCamp.find((c) => c.id === picked) : null;

  return (
    <div className="duty-board">
      <div className="duty-section-head">
        <h2 className="section-title">Hands at camp</h2>
        <span className="duty-cap">
          {atCamp.length} at camp · room for {capacity}
        </span>
      </div>

      {atCamp.length === 0 ? (
        <p className="empty-note">Everyone is away on a quest — the camp stands empty.</p>
      ) : (
        <div className="roster-rail" data-drop="roster">
          {atCamp.map((c) => {
            const duty = c.task?.type ?? null;
            const dragging = !!drag?.active && drag.charId === c.id;
            return (
              <button
                key={c.id}
                type="button"
                className={`hand-card ${picked === c.id ? 'picked' : ''} ${dragging ? 'dragging' : ''} ${
                  duty ? 'on-duty' : ''
                }`}
                onPointerDown={(e) => onCardPointerDown(e, c)}
                onPointerMove={onCardPointerMove}
                onPointerUp={onCardPointerUp}
                onPointerCancel={onCardPointerCancel}
              >
                <Avatar name={c.name} palette={c.palette} size={38} />
                <span className="hand-name">{c.name}</span>
                <span className={`hand-duty ${duty ? `duty-${duty}` : ''}`}>
                  {duty ? TASK_META[duty].name : 'Resting'}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <p className="duty-tip">
        {pickedChar
          ? `${pickedChar.name} selected — tap a slot to assign them, or tap them again to cancel.`
          : 'Drag a hand into a duty slot — or tap a hand, then tap a slot. Drop anywhere else and they rest by the fire.'}
      </p>

      <div className="duty-list">
        {TASK_IDS.map((task) => {
          const meta = TASK_META[task];
          const count = slots[task];
          const assignees = E.dutyAssignees(roster, task);

          if (count <= 0) {
            const unlock =
              task === 'cook'
                ? 'Build the Cooking Station from Construct to unlock this duty.'
                : 'Build the Bookshelf from Construct (needs a One-Room Cabin) to unlock this duty.';
            return (
              <div key={task} className="duty-row locked">
                <div className="duty-row-head">
                  <span className="duty-name">
                    <UiIcon name={meta.icon} size={17} /> {meta.name}
                  </span>
                  <span className="duty-lock">
                    <UiIcon name="lock" size={12} /> Locked
                  </span>
                </div>
                <p className="duty-effect">{meta.effect}</p>
                <div className="duty-locked-row">
                  <span>{unlock}</span>
                  <button className="btn small ghost" onClick={() => setView('construct')}>
                    Open Construct
                  </button>
                </div>
              </div>
            );
          }

          return (
            <div key={task} className="duty-row">
              <div className="duty-row-head">
                <span className="duty-name">
                  <UiIcon name={meta.icon} size={17} /> {meta.name}
                </span>
                <span className="duty-count">
                  {assignees.length}/{count} slot{count > 1 ? 's' : ''}
                </span>
              </div>
              <p className="duty-effect">{meta.effect}</p>
              <div className="duty-slots">
                {Array.from({ length: count }).map((_, i) => {
                  const occupant = assignees[i] ?? null;
                  const key = `task:${task}:${i}`;
                  const isOver = !!drag?.active && drag.overKey === key;

                  if (occupant) {
                    return (
                      <div
                        key={key}
                        className={`duty-slot filled ${isOver ? 'drop-over' : ''} ${
                          drag?.active && drag.charId === occupant.id ? 'drag-source' : ''
                        } ${picked ? 'pickable' : ''}`}
                        data-drop={key}
                        onClick={() => onSlotClick(task, i)}
                      >
                        <Avatar name={occupant.name} palette={occupant.palette} size={30} />
                        <div className="slot-main">
                          <span className="slot-name">{occupant.name}</span>
                          <button
                            className="hurry-inline"
                            title="Instantly finish one batch of this work"
                            onClick={(e) => {
                              e.stopPropagation();
                              hurryTask(occupant.id);
                            }}
                          >
                            <UiIcon name="bolt" size={12} />
                            Hurry — {rushCostLabel(RUSH_TASK_COST[task])}
                          </button>
                        </div>
                        <button
                          className="slot-x"
                          aria-label={`Unassign ${occupant.name}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setCampTask(occupant.id, null);
                          }}
                        >
                          <UiIcon name="x" size={14} />
                        </button>
                      </div>
                    );
                  }

                  return (
                    <button
                      key={key}
                      type="button"
                      className={`duty-slot empty ${isOver ? 'drop-over' : ''} ${picked ? 'pickable' : ''}`}
                      data-drop={key}
                      onClick={() => onSlotClick(task, i)}
                    >
                      <UiIcon name="plus" size={16} />
                      <span>{picked ? `Assign ${pickedChar?.name ?? 'hand'} here` : 'Drop a hand'}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}

        {LOCKED_DUTY_ROWS.map((row) => (
          <div key={row.key} className="duty-row locked">
            <div className="duty-row-head">
              <span className="duty-name">
                <UiIcon name={row.icon} size={17} /> {row.name}
              </span>
              <span className="duty-lock">
                <UiIcon name="lock" size={12} /> Locked
              </span>
            </div>
            <p className="duty-effect">{row.effect}</p>
            <p className="duty-unlock">{row.unlock}</p>
          </div>
        ))}
      </div>

      {drag?.active && (
        <div className="drag-ghost" style={{ left: drag.x, top: drag.y }} aria-hidden="true">
          <Avatar name={drag.name} palette={drag.palette} size={30} />
          <span>{drag.name}</span>
        </div>
      )}
    </div>
  );
}

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  AREAS,
  AREA_LIST,
  CABIN_MAX_PROGRESS,
  FIRE_WOOD_COST,
  ITEMS,
  MAX_PARTY,
  QUEST_MAX_MINUTES,
  QUEST_MIN_MINUTES,
  SCOUT_MINUTES,
  TASK_META,
  TICK_MS,
  hashString,
  pickCharacterPalette,
} from './data';
import * as E from './engine';
import type {
  AreaId,
  BuildingKind,
  Character,
  CharacterStats,
  ClothingId,
  GameData,
  ModalState,
  NewsItem,
  Quest,
  TaskType,
  ToolId,
  UIState,
  ViewId,
} from './types';

export interface CreateCharacterInput {
  name: string;
  stats: CharacterStats;
  clothing: ClothingId;
  tool: ToolId | null;
}

export interface Toast {
  id: number;
  text: string;
}

export interface Store extends GameData {
  phase: 'title' | 'intro' | 'creation' | 'playing';
  ui: UIState;

  setPhase(phase: Store['phase']): void;
  newGame(): void;
  continueGame(): void;
  resetGame(): void;
  createCharacter(input: CreateCharacterInput): void;
  tick(realMs: number): void;

  setSpeed(speed: 1 | 10 | 60): void;
  toggleReduceMotion(): void;
  setView(view: ViewId): void;
  planQuest(areaId: AreaId): void;
  clearTasksDraft(): void;
  openModal(modal: ModalState): void;
  closeModal(): void;
  selectBuilding(kind: BuildingKind | null): void;
  toast(text: string): void;
  clearToast(): void;

  sendQuest(areaId: AreaId, memberIds: string[], durationMin: number): void;
  sendScout(areaId: AreaId, memberId: string): void;
  setCampTask(charId: string, task: TaskType | null): void;
  lightFire(): void;
  cookOne(): void;
  upgradeTent(): void;
  equipItem(charId: string, itemId: string): void;
  acceptArrival(id: string): void;
  declineArrival(id: string): void;
  castOut(id: string): void;
  skipTutorial(): void;
}

function defaultUI(): UIState {
  return { view: 'base', modal: null, selectedBuilding: null, toast: null, tasksAreaDraft: null };
}

export function initialData(): GameData {
  const areas = {} as GameData['areas'];
  for (const a of AREA_LIST) areas[a.id] = { discovered: a.known };
  return {
    playerName: '',
    settings: { speed: 1, reduceMotion: false },
    gameTime: 0,
    base: {
      level: 1,
      hasCabin: false,
      fireLit: false,
      buildProgress: 0,
      alarmUntil: 0,
      cabinBuiltAt: null,
    },
    resources: { wood: 0, berries: 0, mushrooms: 0, squirrelMeat: 0, cookedSquirrel: 0, stone: 0 },
    ownedItems: [],
    roster: [],
    arrivals: [],
    areas,
    quests: [],
    news: [],
    tutorial: { step: 'wake', done: false },
    arrivalTimer: { nextAt: null, spawned: 0 },
    raid: { nextCheckAt: null, count: 0 },
    counters: {
      questsCompleted: 0,
      woodGathered: 0,
      foodGathered: 0,
      raidsFaced: 0,
      arrivalsAccepted: 0,
    },
    newsSeenAt: 0,
  };
}

function dataSlice(s: Store): GameData {
  return {
    playerName: s.playerName,
    settings: s.settings,
    gameTime: s.gameTime,
    base: s.base,
    resources: s.resources,
    ownedItems: s.ownedItems,
    roster: s.roster,
    arrivals: s.arrivals,
    areas: s.areas,
    quests: s.quests,
    news: s.news,
    tutorial: s.tutorial,
    arrivalTimer: s.arrivalTimer,
    raid: s.raid,
    counters: s.counters,
    newsSeenAt: s.newsSeenAt,
  };
}

export const areaName = (d: Pick<GameData, 'areas'>, areaId: AreaId): string =>
  d.areas[areaId]?.discovered ? AREAS[areaId].name : 'Unknown ground';

export const useGame = create<Store>()(
  persist(
    (set, get) => ({
      ...initialData(),
      phase: 'title',
      ui: defaultUI(),

      setPhase: (phase) => set({ phase }),

      newGame: () => {
        const settings = get().settings;
        set({ ...initialData(), settings, phase: 'intro', ui: defaultUI() });
      },

      continueGame: () => {
        if (get().roster.length === 0) return;
        set({ phase: 'playing', ui: defaultUI() });
      },

      resetGame: () => {
        const settings = get().settings;
        set({ ...initialData(), settings, phase: 'title', ui: defaultUI() });
      },

      createCharacter: (input) => {
        const st = get();
        const name = input.name.trim() || 'Wanderer';
        const c = E.newCharacter({
          name,
          stats: input.stats,
          clothing: input.clothing,
          tool: input.tool,
          palette: pickCharacterPalette(hashString(name) & 0xffff),
        });
        c.nextTickAt = TICK_MS;
        const d = initialData();
        d.settings = { ...st.settings };
        d.playerName = name;
        d.roster = [c];
        d.ownedItems = [input.clothing, ...(input.tool ? [input.tool] : [])] as GameData['ownedItems'];
        const events: NewsItem[] = [];
        E.pushNews(d, events, 'info', 'You wake in cold earth beside a tent. You do not know this place.');
        E.pushNews(d, events, 'info', 'Your name comes back to you. Nothing else does.');
        d.news = E.mergeNews(events, []);
        set({ ...d, phase: 'playing', ui: defaultUI() });
      },

      tick: (realMs) => {
        const st = get();
        if (st.phase !== 'playing') return;
        if (st.ui.modal) {
          // The world still turns while a sheet is open — but don't burn CPU on tiny deltas.
        }
        const dt = Math.min(realMs, 1500) * st.settings.speed;
        if (dt <= 0) return;
        const d = E.cloneData(st);
        d.gameTime += dt;
        const events: NewsItem[] = [];
        E.runSimulation(d, events);
        set({ ...d, news: E.mergeNews(events, d.news) });
      },

      setSpeed: (speed) => {
        set({ settings: { ...get().settings, speed } });
      },

      toggleReduceMotion: () => {
        const s = get().settings;
        set({ settings: { ...s, reduceMotion: !s.reduceMotion } });
      },

      setView: (view) => {
        const st = get();
        const patch: Partial<Store> = {
          ui: { ...st.ui, view, selectedBuilding: null },
        };
        if (view === 'news') patch.newsSeenAt = st.gameTime;
        if (view === 'tasks' && !st.tutorial.done && st.tutorial.step === 'wake') {
          patch.tutorial = { ...st.tutorial, step: 'send' };
        }
        set(patch);
      },

      planQuest: (areaId) => {
        const st = get();
        if (st.phase !== 'playing') return;
        const patch: Partial<Store> = {
          ui: { ...st.ui, view: 'tasks', selectedBuilding: null, tasksAreaDraft: areaId },
        };
        if (!st.tutorial.done && st.tutorial.step === 'wake') {
          patch.tutorial = { ...st.tutorial, step: 'send' };
        }
        set(patch);
      },

      clearTasksDraft: () => set({ ui: { ...get().ui, tasksAreaDraft: null } }),

      openModal: (modal) => set({ ui: { ...get().ui, modal } }),
      closeModal: () => set({ ui: { ...get().ui, modal: null } }),
      selectBuilding: (kind) =>
        set({ ui: { ...get().ui, selectedBuilding: kind } }),
      toast: (text) => set({ ui: { ...get().ui, toast: { id: Date.now(), text } } }),
      clearToast: () => {
        const t = get().ui.toast;
        if (t) set({ ui: { ...get().ui, toast: null } });
      },

      sendQuest: (areaId, memberIds, durationMin) => {
        const st = get();
        if (st.phase !== 'playing') return;
        if (!st.areas[areaId]?.discovered) return;
        const d = E.cloneData(st);
        const events: NewsItem[] = [];
        const members = d.roster
          .filter((c) => c.status === 'available' && memberIds.includes(c.id))
          .slice(0, MAX_PARTY);
        if (members.length === 0) {
          get().toast('No one is free to go.');
          return;
        }
        const dur = E.clamp(Math.round(durationMin), QUEST_MIN_MINUTES, QUEST_MAX_MINUTES);
        const q: Quest = {
          id: E.uid('q'),
          kind: 'gather',
          areaId,
          memberIds: members.map((m) => m.id),
          durationMin: dur,
          startedAt: d.gameTime,
          completesAt: d.gameTime + dur * 60_000,
        };
        for (const m of members) {
          m.status = 'questing';
          m.task = null;
        }
        d.quests.push(q);
        E.pushNews(
          d,
          events,
          'quest',
          `${members.map((m) => m.name).join(' & ')} ${members.length > 1 ? 'set off' : 'sets off'} for ${AREAS[areaId].name} — ${E.fmtDuration(dur)}.`,
        );
        E.tOnQuestSent(d, 'gather');
        set({ ...d, news: E.mergeNews(events, d.news) });
      },

      sendScout: (areaId, memberId) => {
        const st = get();
        if (st.phase !== 'playing') return;
        if (!st.areas[areaId] || st.areas[areaId].discovered) return;
        const d = E.cloneData(st);
        const events: NewsItem[] = [];
        const m = d.roster.find((c) => c.id === memberId && c.status === 'available');
        if (!m) {
          get().toast('No one is free to scout.');
          return;
        }
        const q: Quest = {
          id: E.uid('q'),
          kind: 'scout',
          areaId,
          memberIds: [m.id],
          durationMin: SCOUT_MINUTES,
          startedAt: d.gameTime,
          completesAt: d.gameTime + SCOUT_MINUTES * 60_000,
        };
        m.status = 'questing';
        m.task = null;
        d.quests.push(q);
        E.pushNews(
          d,
          events,
          'scout',
          `${m.name} went to scout unknown ground — ${E.fmtDuration(SCOUT_MINUTES)}.`,
        );
        set({ ...d, news: E.mergeNews(events, d.news) });
      },

      setCampTask: (charId, task) => {
        const st = get();
        if (st.phase !== 'playing') return;
        const d = E.cloneData(st);
        const events: NewsItem[] = [];
        const c = d.roster.find((x) => x.id === charId);
        if (!c || c.status !== 'available') return;
        if ((c.task?.type ?? null) === task) return;
        c.task = task ? { type: task, startedAt: d.gameTime, ticks: 0 } : null;
        E.pushNews(
          d,
          events,
          'task',
          task ? `${c.name} is now on ${TASK_META[task].name.toLowerCase()} duty.` : `${c.name} is idle.`,
        );
        set({ ...d, news: E.mergeNews(events, d.news) });
      },

      lightFire: () => {
        const st = get();
        if (st.phase !== 'playing') return;
        const d = E.cloneData(st);
        if (d.base.fireLit) return;
        if (d.resources.wood < FIRE_WOOD_COST) {
          get().toast(`The fire needs ${FIRE_WOOD_COST} wood.`);
          return;
        }
        const events: NewsItem[] = [];
        d.resources.wood -= FIRE_WOOD_COST;
        d.base.fireLit = true;
        E.pushNews(d, events, 'fire', 'The campfire catches. Warm light pushes back the dark.');
        E.tOnFireLit(d);
        for (const c of d.roster) c.mood = E.clamp(c.mood + 4, 0, 100);
        set({ ...d, news: E.mergeNews(events, d.news) });
      },

      cookOne: () => {
        const st = get();
        if (st.phase !== 'playing') return;
        const d = E.cloneData(st);
        if (!d.base.fireLit) {
          get().toast('Light the campfire first.');
          return;
        }
        if (d.resources.squirrelMeat < 1) {
          get().toast('No raw squirrel to cook.');
          return;
        }
        const events: NewsItem[] = [];
        d.resources.squirrelMeat -= 1;
        d.resources.cookedSquirrel += 1;
        E.pushNews(d, events, 'cook', 'You cooked a squirrel over the fire.');
        E.tOnCooked(d);
        set({ ...d, news: E.mergeNews(events, d.news) });
      },

      upgradeTent: () => {
        const st = get();
        if (st.phase !== 'playing') return;
        const d = E.cloneData(st);
        if (d.base.hasCabin) return;
        const { cost } = E.cabinCost(d);
        if (d.resources.wood < cost) {
          get().toast(`The cabin needs ${cost} wood.`);
          return;
        }
        const events: NewsItem[] = [];
        d.resources.wood -= cost;
        d.base.hasCabin = true;
        d.base.buildProgress = 0;
        d.base.level = 2;
        d.base.cabinBuiltAt = d.gameTime;
        E.pushNews(
          d,
          events,
          'build',
          'The tent is gone; a one-room cabin stands in its place. Base level 2 — one idle hand now rests deeply by the fire.',
        );
        for (const c of d.roster) c.mood = E.clamp(c.mood + 8, 0, 100);
        E.tOnCabinBuilt(d);
        if (d.arrivalTimer.nextAt == null && d.arrivalTimer.spawned === 0) {
          d.arrivalTimer.nextAt = d.gameTime + 60_000;
        }
        const ui = get().ui;
        set({
          ...d,
          news: E.mergeNews(events, d.news),
          ui: { ...ui, selectedBuilding: ui.selectedBuilding === 'tent' ? 'cabin' : ui.selectedBuilding },
        });
      },

      equipItem: (charId, itemId) => {
        const st = get();
        const d = E.cloneData(st);
        const c = d.roster.find((x) => x.id === charId);
        const item = ITEMS[itemId as keyof typeof ITEMS];
        if (!c || !item || !d.ownedItems.includes(item.id)) return;
        if (item.slot === 'clothing') {
          if (c.clothing === item.id) return;
          c.clothing = item.id as ClothingId;
        } else {
          if (c.tool === item.id) return;
          c.tool = item.id as ToolId;
        }
        c.hp = Math.min(c.hp, E.maxHp(c));
        c.stamina = Math.min(c.stamina, E.maxStamina(c));
        set({ ...d });
      },

      acceptArrival: (id) => {
        const st = get();
        if (st.phase !== 'playing') return;
        const d = E.cloneData(st);
        const i = d.arrivals.findIndex((c) => c.id === id);
        if (i < 0) return;
        const events: NewsItem[] = [];
        const [c] = d.arrivals.splice(i, 1);
        c.task = null;
        c.status = 'available';
        c.nextTickAt = d.gameTime + TICK_MS;
        d.roster.push(c);
        if (!d.ownedItems.includes(c.clothing)) d.ownedItems.push(c.clothing);
        if (c.tool && !d.ownedItems.includes(c.tool)) d.ownedItems.push(c.tool);
        d.counters.arrivalsAccepted++;
        E.pushNews(d, events, 'arrival', `${c.name} joined the camp.`);
        for (const o of d.roster) o.mood = E.clamp(o.mood + 4, 0, 100);
        E.tOnArrivalResolved(d, events);
        set({ ...d, news: E.mergeNews(events, d.news) });
      },

      declineArrival: (id) => {
        const st = get();
        if (st.phase !== 'playing') return;
        const d = E.cloneData(st);
        const i = d.arrivals.findIndex((c) => c.id === id);
        if (i < 0) return;
        const events: NewsItem[] = [];
        const [c] = d.arrivals.splice(i, 1);
        E.pushNews(d, events, 'arrival', `${c.name} was turned away and walked back into the trees.`);
        E.tOnArrivalResolved(d, events);
        set({ ...d, news: E.mergeNews(events, d.news) });
      },

      castOut: (id) => {
        const st = get();
        if (st.phase !== 'playing') return;
        const d = E.cloneData(st);
        const c = d.roster.find((x) => x.id === id);
        if (!c) return;
        if (d.roster.length <= 1) {
          get().toast('You cannot cast out your last hand.');
          return;
        }
        if (c.status === 'questing') {
          get().toast('They are still out on a quest.');
          return;
        }
        const events: NewsItem[] = [];
        d.roster = d.roster.filter((x) => x.id !== id);
        E.pushNews(d, events, 'arrival', `${c.name} was cast out into the trees.`);
        for (const o of d.roster) o.mood = E.clamp(o.mood - 3, 0, 100);
        set({ ...d, news: E.mergeNews(events, d.news) });
      },

      skipTutorial: () => {
        const st = get();
        if (st.tutorial.done) return;
        const d = E.cloneData(st);
        const events: NewsItem[] = [];
        d.tutorial = { step: 'done', done: true };
        E.pushNews(d, events, 'info', 'You wave away the guiding voice and make your own way.');
        set({ ...d, news: E.mergeNews(events, d.news) });
      },
    }),
    {
      name: 'gather-save-v1',
      version: 1,
      partialize: (s) => dataSlice(s),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<GameData>;
        return {
          ...current,
          ...p,
          settings: { ...current.settings, ...(p.settings ?? {}) },
          base: { ...current.base, ...(p.base ?? {}) },
          resources: { ...current.resources, ...(p.resources ?? {}) },
          areas: { ...current.areas, ...(p.areas ?? {}) },
          tutorial: { ...current.tutorial, ...(p.tutorial ?? {}) },
          arrivalTimer: { ...current.arrivalTimer, ...(p.arrivalTimer ?? {}) },
          raid: { ...current.raid, ...(p.raid ?? {}) },
          counters: { ...current.counters, ...(p.counters ?? {}) },
        };
      },
    },
  ),
);

/** Convenience selectors */
export const selectHasSave = (s: Store): boolean => s.roster.length > 0;
export const selectAvailable = (s: Store): Character[] =>
  s.roster.filter((c) => c.status === 'available');
export const selectSortedRoster = (s: Store): Character[] =>
  [...s.roster].sort((a, b) => b.level - a.level || b.xp - a.xp || a.name.localeCompare(b.name));

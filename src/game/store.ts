import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  AREAS,
  AREA_LIST,
  BOOKSHELF_COST,
  CONSTRUCT_BUILDING_XP,
  COOKING_STATION_COST,
  FIRE_WOOD_COST,
  ITEMS,
  MAX_PARTY,
  QUEST_MAX_MINUTES,
  QUEST_MIN_MINUTES,
  RUSH_QUEST_COST,
  RUSH_TASK_COST,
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
  Phase,
  Quest,
  TasksTab,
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

export interface Store extends GameData {
  phase: Phase;
  ui: UIState;

  setPhase(phase: Phase): void;
  newGame(): void;
  /** Boot the camp for a returning player: catches up on time passed while away. */
  enterCamp(): void;
  /** Catch up on wall-clock time after the app was hidden in the background. */
  syncWallClock(): void;
  resetGame(): void;
  createCharacter(input: CreateCharacterInput): void;
  tick(realMs: number): void;

  toggleReduceMotion(): void;
  setView(view: ViewId): void;
  setTasksTab(tab: TasksTab): void;
  setQuestArea(areaId: AreaId): void;
  planQuest(areaId: AreaId): void;
  planScout(areaId: AreaId): void;
  pickQuestArea(areaId: AreaId): void;
  clearExploreDraft(): void;
  openModal(modal: ModalState): void;
  closeModal(): void;
  selectBuilding(kind: BuildingKind | null): void;
  toast(text: string): void;
  clearToast(): void;

  sendQuest(areaId: AreaId, memberIds: string[], durationMin: number): void;
  sendScout(areaId: AreaId, memberId: string): void;
  rushQuest(questId: string): void;
  setCampTask(charId: string, task: TaskType | null): void;
  hurryTask(charId: string): void;
  lightFire(): void;
  cookOne(): void;
  upgradeTent(): void;
  buildCookingStation(): void;
  buildBookshelf(): void;
  equipItem(charId: string, itemId: string): void;
  acceptArrival(id: string): void;
  declineArrival(id: string): void;
  castOut(id: string): void;
  skipTutorial(): void;
}

function defaultUI(): UIState {
  return {
    view: 'base',
    tasksTab: 'quest',
    modal: null,
    selectedBuilding: null,
    toast: null,
    questArea: 'woods',
    tasksExploreDraft: null,
  };
}

export function initialData(): GameData {
  const areas = {} as GameData['areas'];
  for (const a of AREA_LIST) areas[a.id] = { discovered: a.known };
  return {
    playerName: '',
    settings: { reduceMotion: false },
    gameTime: 0,
    wallTime: Date.now(),
    base: {
      level: 1,
      hasCabin: false,
      fireLit: false,
      alarmUntil: 0,
      cabinBuiltAt: null,
      cookingStation: false,
      bookshelf: false,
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
    wallTime: s.wallTime,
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

/** Building XP for every hand resting at camp when a construction completes. */
function grantConstructionXp(d: GameData, events: NewsItem[]): void {
  for (const c of d.roster) {
    if (c.status === 'available' && !c.task) {
      E.gainSkill(d, c, 'building', CONSTRUCT_BUILDING_XP, events);
    }
  }
}

export const useGame = create<Store>()(
  persist(
    (set, get) => ({
      ...initialData(),
      phase: 'title',
      ui: defaultUI(),

      setPhase: (phase) => set({ phase }),

      newGame: () => {
        const settings = { ...get().settings };
        set({ ...initialData(), settings, phase: 'intro', ui: defaultUI() });
      },

      enterCamp: () => {
        const st = get();
        if (st.roster.length === 0) {
          set({ phase: 'title' });
          return;
        }
        const d = E.cloneData(st);
        const events: NewsItem[] = [];
        const now = Date.now();
        const away = Math.max(0, now - (d.wallTime || now));
        if (away > 3000) {
          d.gameTime += away;
          if (away >= 60_000) {
            E.pushNews(
              d,
              events,
              'info',
              `The fire burned while you were away — ${E.fmtDuration(Math.max(1, Math.round(away / 60_000)))} passed.`,
            );
          }
          E.runSimulation(d, events);
        }
        d.wallTime = now;
        set({ ...d, news: E.mergeNews(events, d.news), phase: 'playing', ui: defaultUI() });
      },

      syncWallClock: () => {
        const st = get();
        if (st.phase !== 'playing') return;
        const d = E.cloneData(st);
        const events: NewsItem[] = [];
        const now = Date.now();
        const away = Math.max(0, now - (d.wallTime || now));
        if (away <= 3000) return;
        d.gameTime += away;
        if (away >= 60_000) {
          E.pushNews(
            d,
            events,
            'info',
            `The fire burned while you were away — ${E.fmtDuration(Math.max(1, Math.round(away / 60_000)))} passed.`,
          );
        }
        E.runSimulation(d, events);
        d.wallTime = now;
        set({ ...d, news: E.mergeNews(events, d.news) });
      },

      resetGame: () => {
        const reduceMotion = get().settings.reduceMotion;
        set({
          ...initialData(),
          settings: { reduceMotion },
          phase: 'title',
          ui: defaultUI(),
        });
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
        d.wallTime = Date.now();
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
        const dt = Math.min(realMs, 1500);
        if (dt <= 0) return;
        const d = E.cloneData(st);
        d.gameTime += dt;
        d.wallTime = Date.now();
        const events: NewsItem[] = [];
        E.runSimulation(d, events);
        set({ ...d, news: E.mergeNews(events, d.news) });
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
          patch.ui = { ...patch.ui!, tasksTab: 'quest' };
        }
        set(patch);
      },

      setTasksTab: (tab) => set({ ui: { ...get().ui, tasksTab: tab } }),
      setQuestArea: (areaId) => set({ ui: { ...get().ui, questArea: areaId } }),

      planQuest: (areaId) => {
        const st = get();
        if (st.phase !== 'playing') return;
        const patch: Partial<Store> = {
          ui: {
            ...st.ui,
            view: 'tasks',
            tasksTab: 'quest',
            selectedBuilding: null,
            modal: null,
            questArea: areaId,
          },
        };
        if (!st.tutorial.done && st.tutorial.step === 'wake') {
          patch.tutorial = { ...st.tutorial, step: 'send' };
        }
        set(patch);
      },

      planScout: (areaId) => {
        const st = get();
        if (st.phase !== 'playing') return;
        set({
          ui: {
            ...st.ui,
            view: 'tasks',
            tasksTab: 'explore',
            selectedBuilding: null,
            modal: null,
            tasksExploreDraft: areaId,
          },
        });
      },

      pickQuestArea: (areaId) => {
        const st = get();
        if (st.phase !== 'playing') return;
        set({
          ui: {
            ...st.ui,
            view: 'tasks',
            tasksTab: 'quest',
            selectedBuilding: null,
            modal: null,
            questArea: areaId,
          },
        });
      },

      clearExploreDraft: () => set({ ui: { ...get().ui, tasksExploreDraft: null } }),

      openModal: (modal) => set({ ui: { ...get().ui, modal } }),
      closeModal: () => set({ ui: { ...get().ui, modal: null } }),
      selectBuilding: (kind) => set({ ui: { ...get().ui, selectedBuilding: kind } }),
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
        d.wallTime = Date.now();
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
        d.wallTime = Date.now();
        set({ ...d, news: E.mergeNews(events, d.news) });
      },

      rushQuest: (questId) => {
        const st = get();
        if (st.phase !== 'playing') return;
        const d = E.cloneData(st);
        const events: NewsItem[] = [];
        if (RUSH_QUEST_COST.wood > 0) {
          if (d.resources.wood < RUSH_QUEST_COST.wood) {
            get().toast(`Finishing early needs ${RUSH_QUEST_COST.wood} wood.`);
            return;
          }
          d.resources.wood -= RUSH_QUEST_COST.wood;
        }
        if (!E.rushQuest(d, questId, events)) return;
        d.wallTime = Date.now();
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
        if (task) {
          const slots = E.slotCounts(d.base);
          const limit = slots[task] ?? 0;
          const taken = E.dutyAssignees(d.roster, task).filter((x) => x.id !== c.id).length;
          if (limit <= 0) {
            get().toast(`${TASK_META[task].name} duty is locked.`);
            return;
          }
          if (taken >= limit) {
            get().toast(`All ${TASK_META[task].name} slots are taken.`);
            return;
          }
        }
        c.task = task ? { type: task, startedAt: d.gameTime, ticks: 0 } : null;
        E.pushNews(
          d,
          events,
          'task',
          task
            ? `${c.name} takes up ${TASK_META[task].name.toLowerCase()} duty.`
            : `${c.name} rests by the fire.`,
          { characterId: c.id },
        );
        d.wallTime = Date.now();
        set({ ...d, news: E.mergeNews(events, d.news) });
      },

      hurryTask: (charId) => {
        const st = get();
        if (st.phase !== 'playing') return;
        const d = E.cloneData(st);
        const events: NewsItem[] = [];
        const c = d.roster.find((x) => x.id === charId);
        if (!c || !c.task || c.status !== 'available') return;
        const cost = RUSH_TASK_COST[c.task.type];
        if (cost.wood > 0) {
          if (d.resources.wood < cost.wood) {
            get().toast(`Hurrying needs ${cost.wood} wood.`);
            return;
          }
          d.resources.wood -= cost.wood;
        }
        if (!E.hurryTaskBatch(d, c, events)) return;
        d.wallTime = Date.now();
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
        E.pushNews(d, events, 'fire', 'You light a small fire inside the tent. Warm light pushes back the dark.');
        E.tOnFireLit(d);
        for (const c of d.roster) c.mood = E.clamp(c.mood + 4, 0, 100);
        d.wallTime = Date.now();
        set({ ...d, news: E.mergeNews(events, d.news) });
      },

      cookOne: () => {
        const st = get();
        if (st.phase !== 'playing') return;
        const d = E.cloneData(st);
        if (!d.base.cookingStation) {
          get().toast('Build a Cooking Station first.');
          return;
        }
        if (!d.base.fireLit) {
          get().toast('Light the tent fire first.');
          return;
        }
        if (d.resources.squirrelMeat < 1) {
          get().toast('No raw squirrel to cook.');
          return;
        }
        const events: NewsItem[] = [];
        d.resources.squirrelMeat -= 1;
        d.resources.cookedSquirrel += 1;
        E.pushNews(d, events, 'cook', 'You cooked a squirrel at the Cooking Station.');
        E.tOnCooked(d);
        d.wallTime = Date.now();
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
        d.base.level = 2;
        d.base.cabinBuiltAt = d.gameTime;
        E.pushNews(
          d,
          events,
          'build',
          'The tent is gone; a one-room cabin stands in its place. Base level 2 — room for 6 hands, deeper rest by the fire for one resting hand, and a Bookshelf can now be built from Construct.',
        );
        for (const c of d.roster) c.mood = E.clamp(c.mood + 8, 0, 100);
        grantConstructionXp(d, events);
        E.tOnCabinBuilt(d);
        if (d.arrivalTimer.nextAt == null && d.arrivalTimer.spawned === 0) {
          d.arrivalTimer.nextAt = d.gameTime + 60_000;
        }
        const ui = get().ui;
        d.wallTime = Date.now();
        set({
          ...d,
          news: E.mergeNews(events, d.news),
          ui: { ...ui, selectedBuilding: ui.selectedBuilding === 'tent' ? 'cabin' : ui.selectedBuilding },
        });
      },

      buildCookingStation: () => {
        const st = get();
        if (st.phase !== 'playing') return;
        const d = E.cloneData(st);
        if (d.base.cookingStation) return;
        const { cost } = E.cookingStationCost(d);
        if (d.resources.wood < cost) {
          get().toast(`The Cooking Station needs ${cost} wood.`);
          return;
        }
        const events: NewsItem[] = [];
        d.resources.wood -= cost;
        d.base.cookingStation = true;
        E.pushNews(
          d,
          events,
          'build',
          'A Cooking Station now stands beside the tent. Cooking is unlocked — the Cook duty has a slot, and raw squirrel can be cooked over the fire.',
        );
        for (const c of d.roster) c.mood = E.clamp(c.mood + 3, 0, 100);
        grantConstructionXp(d, events);
        E.tOnStationBuilt(d);
        d.wallTime = Date.now();
        set({ ...d, news: E.mergeNews(events, d.news) });
      },

      buildBookshelf: () => {
        const st = get();
        if (st.phase !== 'playing') return;
        const d = E.cloneData(st);
        if (d.base.bookshelf) return;
        if (!d.base.hasCabin) {
          get().toast('A Bookshelf needs a cabin wall first.');
          return;
        }
        const { cost } = E.bookshelfCost(d);
        if (d.resources.wood < cost) {
          get().toast(`The Bookshelf needs ${cost} wood.`);
          return;
        }
        const events: NewsItem[] = [];
        d.resources.wood -= cost;
        d.base.bookshelf = true;
        E.pushNews(
          d,
          events,
          'build',
          'A plank Bookshelf now leans against the cabin. Learning is unlocked — the Learn duty has a slot.',
        );
        grantConstructionXp(d, events);
        d.wallTime = Date.now();
        set({ ...d, news: E.mergeNews(events, d.news) });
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
        d.wallTime = Date.now();
        set({ ...d });
      },

      acceptArrival: (id) => {
        const st = get();
        if (st.phase !== 'playing') return;
        const d = E.cloneData(st);
        const capacity = E.housingCapacity(d.base.hasCabin);
        if (d.roster.length >= capacity) {
          get().toast(
            `The ${E.shelterName(d.base.hasCabin)} is full — ${capacity} hands is the limit.`,
          );
          return;
        }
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
        E.pushNews(d, events, 'arrival', `${c.name} chose to stay at the camp.`, {
          characterId: c.id,
        });
        for (const o of d.roster) o.mood = E.clamp(o.mood + 4, 0, 100);
        E.tOnArrivalResolved(d, events);
        d.wallTime = Date.now();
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
        E.pushNews(d, events, 'arrival', `${c.name} was turned away and walked back into the trees.`, {
          characterId: c.id,
        });
        E.tOnArrivalResolved(d, events);
        d.wallTime = Date.now();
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
        E.pushNews(d, events, 'arrival', `${c.name} was cast out into the trees.`, {
          characterId: c.id,
        });
        for (const o of d.roster) o.mood = E.clamp(o.mood - 3, 0, 100);
        d.wallTime = Date.now();
        set({ ...d, news: E.mergeNews(events, d.news) });
      },

      skipTutorial: () => {
        const st = get();
        if (st.tutorial.done) return;
        const d = E.cloneData(st);
        const events: NewsItem[] = [];
        d.tutorial = { step: 'done', done: true };
        E.pushNews(d, events, 'info', 'You wave away the guiding voice and make your own way.');
        d.wallTime = Date.now();
        set({ ...d, news: E.mergeNews(events, d.news) });
      },
    }),
    {
      name: 'gather-save-v1',
      version: 3,
      migrate: (persisted) => persisted as Store,
      partialize: (s) => dataSlice(s),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<GameData> & {
          settings?: { reduceMotion?: boolean };
          base?: Partial<GameData['base']> & { buildProgress?: number };
        };
        const pb = (p.base ?? {}) as Partial<GameData['base']> & { buildProgress?: number };
        const base: GameData['base'] = {
          level: typeof pb.level === 'number' ? pb.level : current.base.level,
          hasCabin: !!pb.hasCabin,
          fireLit: !!pb.fireLit,
          alarmUntil: typeof pb.alarmUntil === 'number' ? pb.alarmUntil : 0,
          cabinBuiltAt: typeof pb.cabinBuiltAt === 'number' ? pb.cabinBuiltAt : null,
          cookingStation: !!pb.cookingStation,
          bookshelf: !!pb.bookshelf,
        };
        // Older saves may have hands on duties that no longer exist (build/farm/rest) → resting.
        const validTasks = new Set<string>(['guard', 'cook', 'learn']);
        const sanitize = <T extends { task: GameData['roster'][number]['task'] }>(c: T): T =>
          c.task && !validTasks.has(c.task.type) ? { ...c, task: null } : c;
        const tutorial = { ...current.tutorial, ...(p.tutorial ?? {}) } as GameData['tutorial'];
        if (tutorial.step === 'cook' && !base.cookingStation) tutorial.step = 'construct';
        return {
          ...current,
          ...p,
          settings: { reduceMotion: !!(p.settings && p.settings.reduceMotion) },
          base,
          roster: (p.roster ?? current.roster).map(sanitize),
          arrivals: (p.arrivals ?? current.arrivals).map(sanitize),
          resources: { ...current.resources, ...(p.resources ?? {}) },
          areas: { ...current.areas, ...(p.areas ?? {}) },
          tutorial,
          arrivalTimer: { ...current.arrivalTimer, ...(p.arrivalTimer ?? {}) },
          raid: { ...current.raid, ...(p.raid ?? {}) },
          counters: { ...current.counters, ...(p.counters ?? {}) },
          wallTime: typeof p.wallTime === 'number' && p.wallTime > 0 ? p.wallTime : Date.now(),
          gameTime: typeof p.gameTime === 'number' ? p.gameTime : 0,
          phase: current.phase,
          ui: current.ui,
        };
      },
    },
  ),
);

/** Convenience selectors (return primitives / stable references only). */
export const selectHasSave = (s: Store): boolean => s.roster.length > 0;

import type { ItemEffects } from './data';
import {
  ARRIVAL_BIOS,
  AREAS,
  CABIN_BASE_COST,
  COOKING_STATION_COST,
  BOOKSHELF_COST,
  HOUSING_CAPACITY_CABIN,
  HOUSING_CAPACITY_TENT,
  CLOTHING_CHOICES,
  FOOD_MIN_MINUTES,
  ITEMS,
  MAX_QUEUE_NEWS,
  NAME_POOL,
  QUEST_MAX_MINUTES,
  QUEST_MIN_MINUTES,
  RESOURCES,
  SCOUT_MINUTES,
  SKILL_IDS,
  SKILL_META,
  STAT_LIST,
  TASK_META,
  TICK_MS,
  TOOL_CHOICES,
  hashString,
  pickCharacterPalette,
} from './data';
import type {
  AreaId,
  Character,
  CharacterStats,
  ClothingId,
  GameData,
  NewsItem,
  NewsKind,
  NewsPayload,
  Quest,
  ResourceId,
  SkillId,
  SkillState,
  StatId,
  TaskType,
  ToolId,
} from './types';

/* ------------------------------------------------------------------ */
/*  Small utilities                                                    */
/* ------------------------------------------------------------------ */

let idCounter = 0;
export function uid(prefix = 'x'): string {
  idCounter = (idCounter + 1) % 1_000_000;
  return `${prefix}_${Date.now().toString(36)}${idCounter.toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function randRange(min: number, max: number): number {
  return Math.random() * (max - min) + min;
}

/* ------------------------------------------------------------------ */
/*  Formatting                                                         */
/* ------------------------------------------------------------------ */

export function fmtDuration(min: number): string {
  if (min < 60) return `${min}m`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

export function fmtRemaining(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const sec = s % 60;
  if (m < 60) return sec ? `${m}m ${sec}s` : `${m}m`;
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return mm ? `${h}h ${mm}m` : `${h}h`;
}

/** The camp wakes at Day 1, 08:00. */
export function clockParts(gameTime: number): { day: number; hh: string; mm: string } {
  const totalMin = 8 * 60 + Math.floor(gameTime / 60_000);
  const day = Math.floor(totalMin / 1440) + 1;
  const mod = totalMin % 1440;
  return {
    day,
    hh: String(Math.floor(mod / 60)).padStart(2, '0'),
    mm: String(mod % 60).padStart(2, '0'),
  };
}

export function fmtDateTime(gameTime: number): string {
  const p = clockParts(gameTime);
  return `Day ${p.day} · ${p.hh}:${p.mm}`;
}

export function summaryLine(yields: Partial<Record<ResourceId, number>>): string {
  return (Object.entries(yields) as [ResourceId, number][])
    .filter(([, v]) => v > 0)
    .map(([k, v]) => `${v} ${RESOURCES[k].short.toLowerCase()}`)
    .join(' · ');
}

/* ------------------------------------------------------------------ */
/*  Curves                                                             */
/* ------------------------------------------------------------------ */

export function xpToNextChar(level: number): number {
  return 30 + (level - 1) * 20;
}

export function xpToNextSkill(level: number): number {
  return Math.round(30 * Math.pow(level, 1.25));
}

/* ------------------------------------------------------------------ */
/*  Derived character values                                           */
/* ------------------------------------------------------------------ */

export function itemEffects(c: Pick<Character, 'clothing' | 'tool'>): Required<ItemEffects> {
  const a = ITEMS[c.clothing]?.effects ?? {};
  const b = c.tool ? ITEMS[c.tool].effects : {};
  return {
    maxHpAdd: (a.maxHpAdd ?? 0) + (b.maxHpAdd ?? 0),
    combatAdd: (a.combatAdd ?? 0) + (b.combatAdd ?? 0),
    moodTargetAdd: (a.moodTargetAdd ?? 0) + (b.moodTargetAdd ?? 0),
    woodMul: (a.woodMul ?? 0) + (b.woodMul ?? 0),
    meatMul: (a.meatMul ?? 0) + (b.meatMul ?? 0),
    enablesStone: !!(a.enablesStone || b.enablesStone),
  };
}

export function maxHp(c: Character): number {
  return 30 + c.stats.end * 4 + c.stats.str * 2 + itemEffects(c).maxHpAdd;
}

export function maxStamina(c: Character): number {
  return 30 + c.stats.end * 2 + c.stats.agi * 3;
}

export function combatPower(c: Character): number {
  return (
    5 +
    (c.skills.combat.level - 1) * 3 +
    c.stats.str * 1.5 +
    c.stats.wil * 0.5 +
    itemEffects(c).combatAdd
  );
}

/* ------------------------------------------------------------------ */
/*  Camp state                                                         */
/* ------------------------------------------------------------------ */

export type CampMood = 'comfortable' | 'uncomfortable' | 'abandoned' | 'siege';

export const CAMP_MOOD_LABEL: Record<CampMood, string> = {
  comfortable: 'Comfortable',
  uncomfortable: 'Uneasy',
  abandoned: 'Unattended',
  siege: 'Under Siege',
};

export function campMood(d: GameData): CampMood {
  if (d.base.alarmUntil > d.gameTime) return 'siege';
  const inCamp = d.roster.filter((c) => c.status === 'available');
  if (d.roster.length > 0 && inCamp.length === 0) return 'abandoned';
  if (!d.base.fireLit || inCamp.length === 0) return 'uncomfortable';
  const avgMood = inCamp.reduce((s, c) => s + c.mood, 0) / inCamp.length;
  const hungry = inCamp.some((c) => c.hunger < 30);
  if (avgMood >= 50 && !hungry) return 'comfortable';
  return 'uncomfortable';
}

/* ------------------------------------------------------------------ */
/*  Shelter, housing & duty slots                                      */
/* ------------------------------------------------------------------ */

export type AssignableTask = TaskType;

/** How many hands the camp can hold: tent 3, cabin 6. */
export function housingCapacity(hasCabin: boolean): number {
  return hasCabin ? HOUSING_CAPACITY_CABIN : HOUSING_CAPACITY_TENT;
}

/** Which hand can live where — for UI copy. */
export function shelterName(hasCabin: boolean): string {
  return hasCabin ? 'cabin' : 'tent';
}

/** Building skill discount on every construction cost (best builder in camp). */
export function constructionDiscount(d: Pick<GameData, 'roster'>): { pct: number; saved: number; builder: Character | null } {
  const builder =
    [...d.roster].sort((a, b) => b.skills.building.level - a.skills.building.level)[0] ?? null;
  const lvl = builder ? builder.skills.building.level : 1;
  return {
    pct: Math.min(0.4, (lvl - 1) * 0.05),
    saved: Math.max(0, lvl - 1),
    builder,
  };
}

export function constructionCost(
  d: Pick<GameData, 'roster'>,
  baseCost: number,
): { cost: number; base: number; skillSaved: number; builder: Character | null } {
  const { pct, builder } = constructionDiscount(d);
  const cost = Math.max(1, Math.ceil(baseCost * (1 - pct)));
  return { cost, base: baseCost, skillSaved: baseCost - cost, builder };
}

export function cabinCost(d: Pick<GameData, 'roster'>): {
  cost: number;
  base: number;
  skillSaved: number;
  builder: Character | null;
} {
  return constructionCost(d, CABIN_BASE_COST);
}

export function cookingStationCost(d: Pick<GameData, 'roster'>) {
  return constructionCost(d, COOKING_STATION_COST);
}

export function bookshelfCost(d: Pick<GameData, 'roster'>) {
  return constructionCost(d, BOOKSHELF_COST);
}

/**
 * Duty slots per task, driven by the camp's buildings and base level:
 *  - Guard: always unlocked (×1 at base Lv 1, ×2 at Lv 2)
 *  - Cook: unlocked by the Cooking Station
 *  - Learn: unlocked by the Bookshelf
 *  - Farm: no garden plots yet → 0
 */
export function slotCounts(
  base: Pick<GameData['base'], 'hasCabin' | 'level' | 'cookingStation' | 'bookshelf'>,
): Record<AssignableTask, number> {
  const scale = base.hasCabin ? 2 : 1;
  return {
    guard: scale,
    cook: base.cookingStation ? scale : 0,
    learn: base.bookshelf ? scale : 0,
  };
}

/** Hands currently holding a given duty (excluding questers). */
export function dutyAssignees(roster: Character[], task: TaskType): Character[] {
  return roster.filter((c) => c.status === 'available' && c.task?.type === task);
}

export function cabinRestfulCharId(d: GameData): string | null {
  if (!d.base.hasCabin) return null;
  const idle = d.roster.find((c) => c.status === 'available' && !c.task);
  return idle ? idle.id : null;
}

/* ------------------------------------------------------------------ */
/*  Quests                                                             */
/* ------------------------------------------------------------------ */

export interface QuestResult {
  yields: Partial<Record<ResourceId, number>>;
  notes: string[];
  charXp: number;
  skillXp: Record<SkillId, number>;
}

export function computeQuestResult(
  areaId: AreaId,
  minutes: number,
  members: Character[],
): QuestResult {
  const area = AREAS[areaId];
  const base = area.yields(minutes);
  const n = members.length;
  const partyMult = n > 1 ? 1 + 0.6 * (n - 1) : 1;
  const notes: string[] = [];
  const yields: Partial<Record<ResourceId, number>> = {};
  const hasPickaxe = members.some((m) => itemEffects(m).enablesStone);

  for (const key of Object.keys(base) as ResourceId[]) {
    const raw = base[key] ?? 0;
    if (raw <= 0) continue;
    const reqTool = area.requiresTool?.[key];
    if (reqTool === 'pickaxe' && !hasPickaxe) {
      const note = `${RESOURCES[key].name} needs a pickaxe in the party.`;
      if (!notes.includes(note)) notes.push(note);
      continue;
    }
    let sum = 0;
    if (n === 0) {
      sum = 1;
    } else {
      for (const m of members) {
        let mult = 1;
        if (key === 'wood') {
          mult += (m.skills.gathering.level - 1) * 0.1 + m.stats.agi * 0.02 + itemEffects(m).woodMul;
        } else if (key === 'squirrelMeat') {
          mult +=
            (m.skills.hunting.level - 1) * 0.1 +
            m.stats.str * 0.015 +
            m.stats.agi * 0.01 +
            itemEffects(m).meatMul;
        } else {
          mult += (m.skills.gathering.level - 1) * 0.1 + m.stats.agi * 0.02;
        }
        mult *= 0.9 + 0.2 * (m.mood / 100);
        sum += mult;
      }
    }
    const avgMult = sum / Math.max(1, n);
    const value = Math.floor(raw * partyMult * avgMult + 0.0001);
    if (value > 0) yields[key] = value;
    else if (raw > 0.25) yields[key] = 1;
  }

  const charXp = Math.round(10 * Math.pow(minutes / 5, 0.6));
  const skillBase = 6 * Math.pow(minutes / 5, 0.6);
  const skillXp: Record<SkillId, number> = {
    cooking: 0,
    gathering: 0,
    hunting: 0,
    building: 0,
    combat: 0,
  };
  for (const s of SKILL_IDS) {
    const w = area.skills[s] ?? 0;
    if (w > 0) skillXp[s] = Math.round(skillBase * w);
  }
  return { yields, notes, charXp, skillXp };
}

/** Nonlinear slider mapping: fine control at low minutes, huge range up top. Always integer minutes 1..360. */
export function sliderToMinutes(pos: number): number {
  const span = QUEST_MAX_MINUTES - QUEST_MIN_MINUTES;
  const p = clamp(Math.round(pos), 0, span);
  return QUEST_MIN_MINUTES + Math.round(span * Math.pow(p / span, 2));
}

export function minutesToSlider(min: number): number {
  const span = QUEST_MAX_MINUTES - QUEST_MIN_MINUTES;
  const t = (clamp(min, QUEST_MIN_MINUTES, QUEST_MAX_MINUTES) - QUEST_MIN_MINUTES) / span;
  return Math.round(span * Math.sqrt(t));
}

/* ------------------------------------------------------------------ */
/*  News                                                               */
/* ------------------------------------------------------------------ */

export function pushNews(
  d: GameData,
  events: NewsItem[],
  kind: NewsKind,
  text: string,
  payload?: NewsPayload,
): void {
  events.push(payload ? { id: uid('n'), at: d.gameTime, kind, text, payload } : { id: uid('n'), at: d.gameTime, kind, text });
}

export function mergeNews(events: NewsItem[], prev: NewsItem[]): NewsItem[] {
  if (events.length === 0) return prev;
  return [...events.slice().reverse(), ...prev].slice(0, MAX_QUEUE_NEWS);
}

/* ------------------------------------------------------------------ */
/*  Progression                                                        */
/* ------------------------------------------------------------------ */

export function gainSkill(
  d: GameData,
  c: Character,
  skill: SkillId,
  amount: number,
  events: NewsItem[],
): void {
  if (amount <= 0) return;
  const s = c.skills[skill];
  s.xp += amount;
  let ups = 0;
  while (s.xp >= xpToNextSkill(s.level) && ups < 25) {
    s.xp -= xpToNextSkill(s.level);
    s.level++;
    ups++;
  }
  if (ups > 0) {
    pushNews(
      d,
      events,
      'skill',
      `${c.name}'s ${SKILL_META[skill].name} reached Lv ${s.level} — ${SKILL_META[skill].effect(s.level)}.`,
      { characterId: c.id },
    );
  }
}

export function gainCharXp(
  d: GameData,
  c: Character,
  amount: number,
  events: NewsItem[],
): void {
  if (amount <= 0) return;
  c.xp += amount;
  let ups = 0;
  while (c.xp >= xpToNextChar(c.level) && ups < 12) {
    c.xp -= xpToNextChar(c.level);
    c.level++;
    const picks: StatId[] = [
      STAT_LIST[randInt(0, STAT_LIST.length - 1)].id,
      STAT_LIST[randInt(0, STAT_LIST.length - 1)].id,
    ];
    const gains = picks.map((p) => {
      c.stats[p] = Math.min(30, c.stats[p] + 1);
      return `${STAT_LIST.find((s) => s.id === p)!.short} +1`;
    });
    c.hp = Math.min(maxHp(c), c.hp + 10);
    c.stamina = Math.min(maxStamina(c), c.stamina + 5);
    c.popularity += 2;
    c.baseImpact += 4;
    ups++;
    pushNews(d, events, 'level', `${c.name} reached level ${c.level}! ${gains.join(', ')}.`, {
      characterId: c.id,
    });
  }
}

/* ------------------------------------------------------------------ */
/*  Character factory                                                  */
/* ------------------------------------------------------------------ */

export function emptySkills(): Record<SkillId, SkillState> {
  return {
    cooking: { level: 1, xp: 0 },
    gathering: { level: 1, xp: 0 },
    hunting: { level: 1, xp: 0 },
    building: { level: 1, xp: 0 },
    combat: { level: 1, xp: 0 },
  };
}

export function newCharacter(opts: {
  name: string;
  stats: CharacterStats;
  clothing: ClothingId;
  tool: ToolId | null;
  bio?: string;
  palette?: Character['palette'];
}): Character {
  const id = uid('c');
  const c: Character = {
    id,
    name: opts.name,
    level: 1,
    xp: 0,
    stats: { ...opts.stats },
    hp: 0,
    stamina: 0,
    hunger: 55,
    mood: 60,
    clothing: opts.clothing,
    tool: opts.tool,
    skills: emptySkills(),
    status: 'available',
    task: null,
    popularity: 0,
    baseImpact: 0,
    history: [],
    palette: opts.palette ?? pickCharacterPalette(hashString(id + opts.name) & 0xffff),
    nextTickAt: 0,
    bio: opts.bio,
  };
  c.hp = maxHp(c);
  c.stamina = maxStamina(c);
  return c;
}

export function generateArrival(d: GameData): Character {
  const used = new Set([...d.roster, ...d.arrivals].map((c) => c.name));
  const available = NAME_POOL.filter((n) => !used.has(n));
  const name = available.length
    ? available[randInt(0, available.length - 1)]
    : `Wanderer ${d.arrivalTimer.spawned + 1}`;
  const stats: CharacterStats = {
    str: randInt(2, 5),
    agi: randInt(2, 5),
    end: randInt(2, 5),
    int: randInt(2, 5),
    wil: randInt(2, 5),
  };
  const c = newCharacter({
    name,
    stats,
    clothing: CLOTHING_CHOICES[randInt(0, CLOTHING_CHOICES.length - 1)],
    tool: TOOL_CHOICES[randInt(0, TOOL_CHOICES.length - 1)],
    bio: ARRIVAL_BIOS[randInt(0, ARRIVAL_BIOS.length - 1)],
  });
  c.mood = randInt(52, 72);
  c.hunger = randInt(45, 80);
  c.popularity = randInt(6, 22);
  c.nextTickAt = d.gameTime + TICK_MS;
  return c;
}

/* ------------------------------------------------------------------ */
/*  Tutorial state machine                                             */
/* ------------------------------------------------------------------ */

export function tOnQuestSent(d: GameData, kind: Quest['kind']): void {
  if (d.tutorial.done) return;
  if (kind === 'gather' && d.tutorial.step === 'send') d.tutorial.step = 'wait';
}

export function tOnQuestResolved(d: GameData, yields: Partial<Record<ResourceId, number>>): void {
  if (d.tutorial.done) return;
  if (d.tutorial.step === 'wait' || d.tutorial.step === 'need_food') {
    const hasFood = (['berries', 'mushrooms', 'squirrelMeat'] as ResourceId[]).some(
      (k) => (yields[k] ?? 0) > 0,
    );
    d.tutorial.step = hasFood ? 'fire' : 'need_food';
  }
}

export function tOnFireLit(d: GameData): void {
  if (d.tutorial.done) return;
  if (d.tutorial.step === 'fire') d.tutorial.step = 'construct';
}

export function tOnStationBuilt(d: GameData): void {
  if (d.tutorial.done) return;
  if (d.tutorial.step === 'construct') d.tutorial.step = 'cook';
}

export function tOnCooked(d: GameData): void {
  if (d.tutorial.done) return;
  if (d.tutorial.step === 'cook') d.tutorial.step = 'upgrade';
}

export function tOnCabinBuilt(d: GameData): void {
  if (d.tutorial.done) return;
  d.tutorial.step = 'arrival';
}

export function tOnArrivalResolved(d: GameData, events: NewsItem[]): void {
  if (d.tutorial.done) return;
  if (d.tutorial.step === 'arrival') {
    d.tutorial.step = 'done';
    d.tutorial.done = true;
    pushNews(d, events, 'info', 'The camp is yours now. Keep the fire lit.');
  }
}

/* ------------------------------------------------------------------ */
/*  Simulation                                                         */
/* ------------------------------------------------------------------ */

export function moodTarget(d: GameData, c: Character): number {
  let t = 52 + itemEffects(c).moodTargetAdd;
  if (d.base.fireLit) t += 8;
  if (d.base.hasCabin) t += 10;
  if (c.hunger > 60) t += 10;
  else if (c.hunger < 25) t -= 20;
  if (c.task?.type === 'guard') t += 2;
  if (d.gameTime < d.base.alarmUntil) t -= 12;
  return clamp(t, 5, 95);
}

function applyCharTick(d: GameData, c: Character, restfulId: string | null, events: NewsItem[]): void {
  c.hunger = clamp(c.hunger - 0.08, 0, 100);
  const target = moodTarget(d, c);
  c.mood = clamp(c.mood + (target - c.mood) * 0.06, 0, 100);

  if (c.status === 'questing') {
    c.stamina = clamp(c.stamina - 0.12, 0, maxStamina(c));
    return;
  }

  // In camp: eat automatically when hungry.
  if (c.hunger < 30) {
    if (d.resources.cookedSquirrel > 0) {
      d.resources.cookedSquirrel--;
      c.hunger = clamp(c.hunger + 45, 0, 100);
      c.mood = clamp(c.mood + 5, 0, 100);
      pushNews(d, events, 'cook', `${c.name} ate a cooked squirrel.`, { characterId: c.id });
    } else if (d.resources.berries > 0) {
      d.resources.berries--;
      c.hunger = clamp(c.hunger + 20, 0, 100);
      pushNews(d, events, 'cook', `${c.name} ate a handful of berries.`, { characterId: c.id });
    } else if (d.resources.mushrooms > 0) {
      d.resources.mushrooms--;
      c.hunger = clamp(c.hunger + 18, 0, 100);
      pushNews(d, events, 'cook', `${c.name} ate a mushroom.`, { characterId: c.id });
    }
  }

  if (c.hunger <= 0) {
    c.stamina = clamp(c.stamina - 1.0, 0, maxStamina(c));
    c.mood = clamp(c.mood - 1.2, 0, 100);
  }

  const xpMult = 1 + c.stats.int * 0.03 + (c.stamina < 10 ? -0.3 : 0);

  if (c.task) {
    const t = c.task.type;
    c.task.ticks++;
    switch (t) {
      case 'guard':
        c.stamina = clamp(c.stamina - 0.08, 0, maxStamina(c));
        gainSkill(d, c, 'combat', 1.0 * xpMult, events);
        break;
      case 'cook': {
        c.stamina = clamp(c.stamina - 0.06, 0, maxStamina(c));
        gainSkill(d, c, 'cooking', 0.8 * xpMult, events);
        const interval = cookIntervalTicks(c);
        if (
          c.task.ticks % interval === 0 &&
          d.base.fireLit &&
          d.base.cookingStation &&
          d.resources.squirrelMeat > 0
        ) {
          d.resources.squirrelMeat--;
          d.resources.cookedSquirrel++;
          pushNews(d, events, 'cook', `${c.name} cooked a squirrel at the Cooking Station.`, {
            characterId: c.id,
          });
          tOnCooked(d);
        }
        break;
      }
      case 'learn':
        c.stamina = clamp(c.stamina - 0.04, 0, maxStamina(c));
        gainCharXp(d, c, 2.0 * xpMult, events);
        break;
    }
  } else {
    // Unassigned hands rest by the fire (the default state).
    const restful = d.base.hasCabin && restfulId === c.id;
    c.stamina = clamp(c.stamina + (restful ? 2.2 : 0.5), 0, maxStamina(c));
    if (restful) c.mood = clamp(c.mood + 0.3, 0, 100);
  }
}

export function cookIntervalTicks(c: Character): number {
  return Math.max(2, Math.round(6 / (1 + 0.12 * (c.skills.cooking.level - 1) + 0.03 * c.stats.int)));
}

/** How many 30s ticks make up one "batch" of this camp task when hurried. */
export function hurryBatchSize(c: Character): number {
  if (!c.task) return 0;
  const cur = c.task.ticks;
  switch (c.task.type) {
    case 'cook': {
      const iv = cookIntervalTicks(c);
      return iv - (cur % iv);
    }
    case 'learn':
      return 10;
    case 'guard':
      return 10;
  }
}

/** Instantly resolve an active quest (cost handling lives in the store). */
export function rushQuest(d: GameData, questId: string, events: NewsItem[]): boolean {
  const q = d.quests.find((x) => x.id === questId);
  if (!q) return false;
  resolveQuest(d, q, events);
  d.quests = d.quests.filter((x) => x.id !== questId);
  return true;
}

/** Instantly apply one full batch of the character's current camp task. */
export function hurryTaskBatch(d: GameData, c: Character, events: NewsItem[]): boolean {
  if (!c.task || c.status !== 'available') return false;
  const n = hurryBatchSize(c);
  for (let i = 0; i < n; i++) applyCharTick(d, c, null, events);
  return true;
}

function finishQuestForMember(
  d: GameData,
  m: Character,
  charXp: number,
  skillXp: Partial<Record<SkillId, number>>,
  events: NewsItem[],
): void {
  m.status = 'available';
  m.task = null;
  m.nextTickAt = d.gameTime + TICK_MS;
  m.popularity += 1;
  m.baseImpact += 3;
  m.mood = clamp(m.mood + 4, 0, 100);
  gainCharXp(d, m, charXp, events);
  for (const s of SKILL_IDS) {
    const x = skillXp[s] ?? 0;
    if (x > 0) gainSkill(d, m, s, x, events);
  }
}

function resolveQuest(d: GameData, q: Quest, events: NewsItem[]): void {
  const area = AREAS[q.areaId];
  const members = q.memberIds
    .map((id) => d.roster.find((c) => c.id === id))
    .filter((c): c is Character => !!c);

  if (q.kind === 'gather') {
    const res = computeQuestResult(q.areaId, q.durationMin, members);
    for (const [k, v] of Object.entries(res.yields) as [ResourceId, number][]) {
      d.resources[k] += v;
      if (k === 'wood') d.counters.woodGathered += v;
      if (k === 'berries' || k === 'mushrooms' || k === 'squirrelMeat') d.counters.foodGathered += v;
    }
    d.counters.questsCompleted++;
    pushNews(
      d,
      events,
      'quest',
      `Quest returned — ${area.name} (${fmtDuration(q.durationMin)}): ${summaryLine(res.yields) || 'nothing found'}.`,
      {
        yields: { ...res.yields },
        memberIds: [...q.memberIds],
        memberNames: members.map((m) => m.name),
        areaId: q.areaId,
      },
    );
    for (const note of res.notes) pushNews(d, events, 'info', note);
    for (const m of members) {
      m.history.unshift({
        id: uid('h'),
        kind: 'quest',
        label: `${area.name} — ${fmtDuration(q.durationMin)}`,
        minutes: q.durationMin,
        xp: res.charXp,
        skillXp: { ...res.skillXp },
        yields: { ...res.yields },
        at: d.gameTime,
      });
      if (m.history.length > 12) m.history.length = 12;
      finishQuestForMember(d, m, res.charXp, res.skillXp, events);
    }
    tOnQuestResolved(d, res.yields);
    return;
  }

  // Scout
  if (!d.areas[q.areaId]?.discovered) {
    d.areas[q.areaId] = { discovered: true };
    pushNews(d, events, 'scout', `Discovered: ${area.name}! ${area.desc}`, {
      areaId: q.areaId,
      memberIds: [...q.memberIds],
      memberNames: members.map((m) => m.name),
    });
    if (area.discoveryReward && !d.ownedItems.includes(area.discoveryReward)) {
      d.ownedItems.push(area.discoveryReward);
      const item = ITEMS[area.discoveryReward];
      pushNews(
        d,
        events,
        'scout',
        `Found: ${item.name} — ${area.rewardText ?? item.desc} (${item.effectText})`,
        { areaId: q.areaId, itemId: area.discoveryReward },
      );
    }
  }
  const res = computeQuestResult(q.areaId, SCOUT_MINUTES, members);
  for (const m of members) {
    m.history.unshift({
      id: uid('h'),
      kind: 'scout',
      label: `Scouted ${area.name}`,
      minutes: SCOUT_MINUTES,
      xp: res.charXp,
      skillXp: { gathering: res.skillXp.gathering || 4 },
      at: d.gameTime,
    });
    if (m.history.length > 12) m.history.length = 12;
    finishQuestForMember(d, m, res.charXp, { gathering: res.skillXp.gathering || 4 }, events);
  }
}

function scheduleArrivals(d: GameData): void {
  if (d.arrivals.length >= 2 || d.arrivalTimer.nextAt != null) return;
  const unlocked = d.tutorial.done || d.base.hasCabin || d.gameTime > 15 * 60_000;
  if (!unlocked) return;
  const first = d.arrivalTimer.spawned === 0;
  const delay = first ? 60_000 : randRange(15, 30) * 60_000;
  d.arrivalTimer.nextAt = d.gameTime + delay;
}

function resolveRaid(d: GameData, events: NewsItem[]): void {
  d.raid.count++;
  d.counters.raidsFaced++;
  let defense = d.base.hasCabin ? 12 : 4;
  for (const c of d.roster) {
    if (c.status === 'questing') continue;
    const p = combatPower(c);
    defense += c.task?.type === 'guard' ? p : p * 0.4;
  }
  const power = 7 + (d.raid.count - 1) * 3 + randInt(0, 6);
  d.base.alarmUntil = d.gameTime + 5 * 60_000;
  if (defense >= power) {
    pushNews(
      d,
      events,
      'raid',
      `Something large circled the camp in the dark. It tested the camp and found it wanting. (Defense ${Math.round(defense)} vs ${power})`,
    );
    for (const c of d.roster) c.mood = clamp(c.mood - 3, 0, 100);
    for (const c of d.roster) {
      if (c.status === 'available') gainSkill(d, c, 'combat', 6, events);
    }
  } else {
    const lost: string[] = [];
    for (const rid of [
      'wood',
      'berries',
      'mushrooms',
      'squirrelMeat',
      'cookedSquirrel',
    ] as ResourceId[]) {
      const have = d.resources[rid];
      if (have > 0) {
        const take = Math.max(1, Math.ceil(have * 0.25));
        d.resources[rid] = have - take;
        lost.push(`-${take} ${RESOURCES[rid].short.toLowerCase()}`);
      }
    }
    for (const c of d.roster) c.mood = clamp(c.mood - 10, 0, 100);
    pushNews(
      d,
      events,
      'raid',
      `RAID! The camp stood unguarded and wild things tore through it. ${
        lost.length ? `Lost ${lost.join(', ')}.` : 'They found nothing to steal — and wrecked the quiet anyway.'
      }`,
    );
  }
}

function runRaids(d: GameData, events: NewsItem[]): void {
  const anyGuard = d.roster.some((c) => c.status === 'available' && c.task?.type === 'guard');
  if (anyGuard || d.roster.length === 0) {
    d.raid.nextCheckAt = null;
    return;
  }
  if (d.raid.nextCheckAt == null) {
    d.raid.nextCheckAt = d.gameTime + 45 * 60_000;
    return;
  }
  if (d.gameTime < d.raid.nextCheckAt) return;
  resolveRaid(d, events);
  d.raid.nextCheckAt = d.gameTime + randRange(60, 90) * 60_000;
}

/** Mutates d in place; pushes new items (oldest → newest) into events. */
export function runSimulation(d: GameData, events: NewsItem[]): void {
  // 1. Arrivals
  scheduleArrivals(d);
  if (d.arrivalTimer.nextAt != null && d.gameTime >= d.arrivalTimer.nextAt) {
    if (d.arrivals.length < 2) {
      const c = generateArrival(d);
      d.arrivals.push(c);
      d.arrivalTimer.nextAt = null;
      d.arrivalTimer.spawned++;
      pushNews(
        d,
        events,
        'arrival',
        `A stranger steps out of the treeline: ${c.name}. ${c.bio ?? ''}`.trim(),
        { characterId: c.id },
      );
    } else {
      d.arrivalTimer.nextAt = d.gameTime + 5 * 60_000;
    }
  }

  // 2. Quests
  const due = d.quests.filter((q) => q.completesAt <= d.gameTime).sort((a, b) => a.completesAt - b.completesAt);
  if (due.length) {
    for (const q of due) resolveQuest(d, q, events);
    const done = new Set(due.map((q) => q.id));
    d.quests = d.quests.filter((q) => !done.has(q.id));
  }

  // 3. Character ticks
  const restfulId = cabinRestfulCharId(d);
  for (const c of d.roster) {
    if (c.nextTickAt <= 0) c.nextTickAt = d.gameTime + TICK_MS;
    if (d.gameTime - c.nextTickAt > TICK_MS * 120) c.nextTickAt = d.gameTime - TICK_MS;
    let guard = 0;
    while (d.gameTime >= c.nextTickAt && guard < 240) {
      c.nextTickAt += TICK_MS;
      applyCharTick(d, c, restfulId, events);
      guard++;
    }
  }

  // 4. Raids
  runRaids(d, events);
}

/* ------------------------------------------------------------------ */
/*  Cloning (for immutable store updates)                              */
/* ------------------------------------------------------------------ */

export function cloneChar(c: Character): Character {
  return {
    ...c,
    stats: { ...c.stats },
    palette: { ...c.palette },
    skills: {
      cooking: { ...c.skills.cooking },
      gathering: { ...c.skills.gathering },
      hunting: { ...c.skills.hunting },
      building: { ...c.skills.building },
      combat: { ...c.skills.combat },
    },
    task: c.task ? { ...c.task } : null,
    history: c.history.map((h) => ({
      ...h,
      skillXp: { ...h.skillXp },
      yields: h.yields ? { ...h.yields } : undefined,
    })),
  };
}

export function cloneData(d: GameData): GameData {
  const areas = {} as GameData['areas'];
  for (const k of Object.keys(d.areas) as AreaId[]) areas[k] = { ...d.areas[k] };
  return {
    ...d,
    settings: { ...d.settings },
    base: { ...d.base },
    resources: { ...d.resources },
    ownedItems: [...d.ownedItems],
    roster: d.roster.map(cloneChar),
    arrivals: d.arrivals.map(cloneChar),
    areas,
    quests: d.quests.map((q) => ({ ...q, memberIds: [...q.memberIds] })),
    news: [...d.news],
    tutorial: { ...d.tutorial },
    arrivalTimer: { ...d.arrivalTimer },
    raid: { ...d.raid },
    counters: { ...d.counters },
  };
}

/* ------------------------------------------------------------------ */
/*  Misc helpers used by UI                                            */
/* ------------------------------------------------------------------ */

export function partyPreview(
  roster: Character[],
  memberIds: string[],
): Character[] {
  return memberIds
    .map((id) => roster.find((c) => c.id === id))
    .filter((c): c is Character => !!c);
}

export function taskLabel(c: Character): string {
  if (c.status === 'questing') return 'On a quest';
  if (c.task) return TASK_META[c.task.type].name;
  return 'Resting';
}

export function isBusy(c: Character): boolean {
  return c.status === 'questing' || !!c.task;
}

export function foodGuidance(minutes: number): string | null {
  if (minutes < FOOD_MIN_MINUTES) return 'Trips under 6 minutes bring back no food.';
  return null;
}

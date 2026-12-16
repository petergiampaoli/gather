import type {
  AreaId,
  Character,
  ClothingId,
  ItemId,
  ResourceId,
  SkillId,
  StatId,
  TaskType,
  ToolId,
} from './types';

/* ------------------------------------------------------------------ */
/*  Tunables                                                           */
/* ------------------------------------------------------------------ */

export const TICK_MS = 30_000; // game-time between character ticks
export const FIRE_WOOD_COST = 2;
export const CABIN_BASE_COST = 10;
export const COOKING_STATION_COST = 5;
export const BOOKSHELF_COST = 4;
/** Building XP granted to every resting hand whenever a construction completes. */
export const CONSTRUCT_BUILDING_XP = 6;
/** How many hands the camp can hold. */
export const HOUSING_CAPACITY_TENT = 3;
export const HOUSING_CAPACITY_CABIN = 6;
export const SCOUT_MINUTES = 15;
export const QUEST_MIN_MINUTES = 1;
export const QUEST_MAX_MINUTES = 360;
export const FOOD_MIN_MINUTES = 6; // food only comes back from trips longer than 5 minutes
export const MAX_PARTY = 3;
export const CREATION_POINTS = 6;
export const CREATION_STAT_BASE = 3;
export const CREATION_STAT_MAX = 10;
/** Instant-finish costs. Zero means free; set a wood price here when instant actions should cost resources. */
export const RUSH_QUEST_COST = { wood: 0 };
export const RUSH_TASK_COST: Record<TaskType, { wood: number }> = {
  guard: { wood: 0 },
  cook: { wood: 0 },
  learn: { wood: 0 },
};

export function rushCostLabel(cost: { wood: number }): string {
  return cost.wood > 0 ? `${cost.wood} wood` : 'free';
}

export const MAX_QUEUE_NEWS = 80;

/* ------------------------------------------------------------------ */
/*  Stats & skills                                                     */
/* ------------------------------------------------------------------ */

export const STAT_LIST: { id: StatId; name: string; short: string; desc: string }[] = [
  { id: 'str', name: 'Strength', short: 'STR', desc: '+max HP, +combat power' },
  { id: 'agi', name: 'Agility', short: 'AGI', desc: '+stamina, +quest yield' },
  { id: 'end', name: 'Endurance', short: 'END', desc: '+max HP, +max stamina' },
  { id: 'int', name: 'Insight', short: 'INT', desc: '+XP gain from all work' },
  { id: 'wil', name: 'Will', short: 'WIL', desc: '+mood steadiness, +combat power' },
];

export const SKILL_IDS: SkillId[] = ['cooking', 'gathering', 'hunting', 'building', 'combat'];

export const SKILL_META: Record<SkillId, { name: string; desc: string; effect: (lv: number) => string }> = {
  cooking: {
    name: 'Cooking',
    desc: 'Working the fire.',
    effect: (lv) => `Cooks +${Math.round((lv - 1) * 12)}% faster`,
  },
  gathering: {
    name: 'Gathering',
    desc: 'Wood, berries, mushrooms.',
    effect: (lv) => `+${(lv - 1) * 10}% wood, berries & mushrooms`,
  },
  hunting: {
    name: 'Hunting',
    desc: 'Meat from the wild.',
    effect: (lv) => `+${(lv - 1) * 10}% meat from quests`,
  },
  building: {
    name: 'Building',
    desc: 'Raised by constructing.',
    effect: (lv) => `-${Math.min(40, (lv - 1) * 5)}% construction cost`,
  },
  combat: {
    name: 'Combat',
    desc: 'Defending what is yours.',
    effect: (lv) => `+${(lv - 1) * 3} combat power`,
  },
};

/* ------------------------------------------------------------------ */
/*  Resources                                                          */
/* ------------------------------------------------------------------ */

export const RESOURCE_IDS: ResourceId[] = [
  'wood',
  'berries',
  'mushrooms',
  'squirrelMeat',
  'cookedSquirrel',
  'stone',
];

export const RESOURCES: Record<
  ResourceId,
  { name: string; short: string; icon: string; desc: string; food?: boolean }
> = {
  wood: { name: 'Wood', short: 'Wood', icon: 'wood', desc: 'Fuel, walls, and the bones of every upgrade.' },
  berries: {
    name: 'Berries',
    short: 'Berries',
    icon: 'berry',
    desc: 'A handful of something sweet. Eaten when someone is hungry.',
    food: true,
  },
  mushrooms: {
    name: 'Mushrooms',
    short: 'Shrooms',
    icon: 'mushroom',
    desc: 'Earthy and filling. Eaten when someone is hungry.',
    food: true,
  },
  squirrelMeat: {
    name: 'Raw Squirrel',
    short: 'Raw meat',
    icon: 'meat',
    desc: 'Not food yet. Cook it at the Cooking Station over a lit fire.',
  },
  cookedSquirrel: {
    name: 'Cooked Squirrel',
    short: 'Cooked',
    icon: 'cooked',
    desc: 'Hot, greasy, wonderful. Eaten first when someone is hungry.',
    food: true,
  },
  stone: {
    name: 'Stone',
    short: 'Stone',
    icon: 'stone',
    desc: 'Heavy and stubborn. Mining it requires a pickaxe in the party.',
  },
};

/* ------------------------------------------------------------------ */
/*  Equipment                                                          */
/* ------------------------------------------------------------------ */

export interface ItemEffects {
  maxHpAdd?: number;
  combatAdd?: number;
  moodTargetAdd?: number;
  woodMul?: number;
  meatMul?: number;
  enablesStone?: boolean;
}

export interface ItemDef {
  id: ItemId;
  name: string;
  slot: 'clothing' | 'tool';
  icon: string;
  desc: string;
  effectText: string;
  effects: ItemEffects;
}

export const ITEMS: Record<ItemId, ItemDef> = {
  tunic: {
    id: 'tunic',
    name: 'Tattered Tunic',
    slot: 'clothing',
    icon: 'tunic',
    desc: 'Plain cloth, patched twice. It has seen worse mornings.',
    effectText: 'No bonus.',
    effects: {},
  },
  cloak: {
    id: 'cloak',
    name: 'Wool Cloak',
    slot: 'clothing',
    icon: 'cloak',
    desc: 'Warm even when the fire dies.',
    effectText: '+10 mood target while worn.',
    effects: { moodTargetAdd: 10 },
  },
  vest: {
    id: 'vest',
    name: 'Hide Vest',
    slot: 'clothing',
    icon: 'vest',
    desc: 'Stiff, smoky, reassuring.',
    effectText: '+12 max HP · +2 combat power.',
    effects: { maxHpAdd: 12, combatAdd: 2 },
  },
  hatchet: {
    id: 'hatchet',
    name: 'Hatchet',
    slot: 'tool',
    icon: 'hatchet',
    desc: 'Fells saplings and splits kindling.',
    effectText: '+15% wood from quests.',
    effects: { woodMul: 0.15 },
  },
  knife: {
    id: 'knife',
    name: 'Hunting Knife',
    slot: 'tool',
    icon: 'knife',
    desc: 'Skinning, quartering, and other quiet work.',
    effectText: '+15% meat from quests.',
    effects: { meatMul: 0.15 },
  },
  staff: {
    id: 'staff',
    name: 'Wooden Staff',
    slot: 'tool',
    icon: 'staff',
    desc: 'Better than bare hands.',
    effectText: '+3 combat power.',
    effects: { combatAdd: 3 },
  },
  pickaxe: {
    id: 'pickaxe',
    name: 'Worn Pickaxe',
    slot: 'tool',
    icon: 'pickaxe',
    desc: 'Chipped, but it bites stone.',
    effectText: 'Enables mining stone · +1 combat power.',
    effects: { combatAdd: 1, enablesStone: true },
  },
};

export const CLOTHING_CHOICES: ClothingId[] = ['tunic', 'cloak', 'vest'];
export const TOOL_CHOICES: ToolId[] = ['hatchet', 'knife', 'staff'];

export const CLOTHING_BLURB: Record<ClothingId, string> = {
  tunic: 'Plain and patched. No bonus — but it is yours.',
  cloak: 'Wool, heavy and warm. +10 mood target.',
  vest: 'Stiff hide. +12 max HP and +2 combat power.',
};

export const TOOL_BLURB: Record<ToolId, string> = {
  hatchet: '+15% wood from quests.',
  knife: '+15% meat from quests.',
  staff: '+3 combat power.',
  pickaxe: 'Enables mining stone. +1 combat power.',
};

/* ------------------------------------------------------------------ */
/*  Camp tasks                                                         */
/* ------------------------------------------------------------------ */

/** Assignable camp duties. Unassigned hands simply rest (the default state). */
export const TASK_IDS: TaskType[] = ['guard', 'cook', 'learn'];

export const TASK_META: Record<
  TaskType,
  { name: string; icon: string; desc: string; effect: string; skill?: SkillId }
> = {
  guard: {
    name: 'Guard',
    icon: 'guard',
    desc: 'Keeps watch over the camp.',
    effect: 'While anyone guards, raiders stay away. Earns Combat XP.',
    skill: 'combat',
  },
  cook: {
    name: 'Cook',
    icon: 'cook',
    desc: 'Works the Cooking Station.',
    effect: 'Cooks raw squirrel while the tent fire burns. Needs a Cooking Station. Earns Cooking XP.',
    skill: 'cooking',
  },
  learn: {
    name: 'Learn',
    icon: 'learn',
    desc: 'Studies at the bookshelf.',
    effect: 'Earns character XP over time. Needs a Bookshelf.',
  },
};

/** Locked duty rows shown on the board before their building exists. */
export const LOCKED_DUTY_ROWS: { key: string; name: string; icon: string; effect: string; unlock: string }[] = [
  {
    key: 'farm',
    name: 'Farm',
    icon: 'farm',
    effect: 'Grows berries over time. Earns Gathering XP.',
    unlock: 'Unlocks when garden plots can be built.',
  },
];

/* ------------------------------------------------------------------ */
/*  Areas                                                              */
/* ------------------------------------------------------------------ */

export interface AreaDef {
  id: AreaId;
  name: string;
  known: boolean;
  icon: string;
  mapPos: { x: number; y: number };
  desc: string;
  /** Base yields before party skill/stat multipliers. Minutes 1..360. */
  yields: (minutes: number) => Partial<Record<ResourceId, number>>;
  skills: Partial<Record<SkillId, number>>;
  requiresTool?: Partial<Record<ResourceId, ToolId>>;
  discoveryReward?: ItemId;
  rewardText?: string;
}

export const AREA_LIST: AreaDef[] = [
  {
    id: 'woods',
    name: 'Surrounding Woods',
    known: true,
    icon: 'areaTrees',
    mapPos: { x: 36, y: 66 },
    desc: 'Damp pines and squirrel tracks. Close enough to hear the campfire.',
    yields: (m) => ({
      wood: 6 * Math.pow(m / 5, 0.8),
      ...(m > 5
        ? {
            squirrelMeat: 1 + Math.floor(m / 15),
            berries: 2 + Math.floor(m / 12),
            mushrooms: 1 + Math.floor(m / 20),
          }
        : {}),
    }),
    skills: { gathering: 0.9, hunting: 0.7 },
  },
  {
    id: 'orchard',
    name: 'Old Orchard',
    known: false,
    icon: 'areaOrchard',
    mapPos: { x: 53, y: 24 },
    desc: 'Tangled fruit trees gone wild. The ground is sour with fallen fruit.',
    yields: (m) => ({
      wood: 3 * Math.pow(m / 5, 0.8),
      ...(m > 5
        ? { berries: 4 + Math.floor(m / 6), mushrooms: 1 + Math.floor(m / 15) }
        : {}),
    }),
    skills: { gathering: 1.0 },
  },
  {
    id: 'ridge',
    name: "Hunter's Ridge",
    known: false,
    icon: 'areaRidge',
    mapPos: { x: 81, y: 44 },
    desc: 'A wind-scoured spine of rock. Something has been dragging kills up here.',
    yields: (m) => ({
      wood: 3 * Math.pow(m / 5, 0.8),
      ...(m > 5 ? { squirrelMeat: 2 + Math.floor(m / 8) } : {}),
      ...(m > 30 ? { berries: 1 + Math.floor(m / 25) } : {}),
    }),
    skills: { hunting: 1.0, gathering: 0.5 },
    discoveryReward: 'pickaxe',
    rewardText: 'A worn pickaxe, wedged in an old stump.',
  },
  {
    id: 'outcrop',
    name: 'Rocky Outcrop',
    known: false,
    icon: 'areaOutcrop',
    mapPos: { x: 72, y: 80 },
    desc: 'Grey slabs shoulder out of the moss. Stone — if you can pry it loose.',
    yields: (m) => ({
      wood: 2 * Math.pow(m / 5, 0.8),
      stone: 2 + Math.floor(m / 10),
    }),
    skills: { gathering: 1.0 },
    requiresTool: { stone: 'pickaxe' },
  },
  {
    id: 'hollow',
    name: 'Sunken Hollow',
    known: false,
    icon: 'areaHollow',
    mapPos: { x: 18, y: 22 },
    desc: 'The ground dips into cold shadow. Mushrooms crowd the roots like pale ears.',
    yields: (m) => ({
      wood: 2 * Math.pow(m / 5, 0.8),
      ...(m > 5 ? { mushrooms: 3 + Math.floor(m / 8) } : {}),
      ...(m > 5 ? { berries: 1 + Math.floor(m / 20) } : {}),
      ...(m > 15 ? { stone: 1 + Math.floor(m / 20) } : {}),
    }),
    skills: { gathering: 1.0 },
    requiresTool: { stone: 'pickaxe' },
  },
];

export const AREAS: Record<AreaId, AreaDef> = Object.fromEntries(
  AREA_LIST.map((a) => [a.id, a]),
) as Record<AreaId, AreaDef>;

export const AREA_IDS: AreaId[] = AREA_LIST.map((a) => a.id);

/* ------------------------------------------------------------------ */
/*  Characters                                                         */
/* ------------------------------------------------------------------ */

export const NAME_POOL = [
  'Mira', 'Orin', 'Tessa', 'Bram', 'Ysolde', 'Kael', 'Nix', 'Hobb', 'Wren', 'Dax',
  'Sable', 'Fen', 'Lira', 'Odo', 'Pip', 'Rook', 'Maren', 'Sil', 'Tobin', 'Vey',
  'Cora', 'Ede', 'Fenn', 'Gilly', 'Hale', 'Ines', 'Jory', 'Lark', 'Mott', 'Nell',
  'Pell', 'Quin', 'Rue', 'Sorrel', 'Tam', 'Ulric', 'Vane', 'Wick', 'Yara', 'Zeph',
];

export const ARRIVAL_BIOS = [
  'Followed the smoke for two days.',
  'Won’t say where they came from.',
  'Keeps looking at the treeline.',
  'Smells of wet ash and rain.',
  'Carries a quiet, careful sort of calm.',
  'Says the woods “feel older than they look.”',
  'Has not slept properly in a while.',
  'Counts things under their breath.',
  'Lost a camp of their own, maybe.',
  'Hums a tune nobody else seems to know.',
];

export const HAIR_COLORS: [string, string][] = [
  ['#3a2a24', '#241a16'],
  ['#7a5236', '#4e3420'],
  ['#b8b2a6', '#827d72'],
  ['#8a3d2a', '#5c2618'],
  ['#2c2b33', '#18171c'],
  ['#c9a24b', '#8a6c2d'],
  ['#5a4632', '#382a1e'],
];

export const TUNIC_COLORS: [string, string][] = [
  ['#6d8a5b', '#48603c'],
  ['#8a6a4a', '#5e4630'],
  ['#5f7d8c', '#3e5661'],
  ['#8c5a5a', '#5e3a3a'],
  ['#8a845a', '#5e5a3a'],
  ['#7a5f8c', '#523e5f'],
];

export const SKIN_TONES: [string, string][] = [
  ['#d8a26e', '#b37b4f'],
  ['#e8c39a', '#c2986c'],
  ['#b9835a', '#8f5f3c'],
  ['#8a5a3c', '#66402a'],
  ['#f0d0aa', '#c9a57e'],
];

export const PANTS_COLORS: [string, string][] = [
  ['#4a3a2c', '#33281e'],
  ['#3c3f46', '#282b30'],
  ['#4a4436', '#332f25'],
];

/** Tiny deterministic hash → 32-bit int */
export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function pick<T>(arr: T[], seed: number): T {
  return arr[seed % arr.length];
}

export function pickCharacterPalette(seed: number): Character['palette'] {
  const hair = pick(HAIR_COLORS, seed);
  const skin = pick(SKIN_TONES, Math.floor(seed / 7) + 3);
  const tunic = pick(TUNIC_COLORS, Math.floor(seed / 13) + 5);
  const pants = pick(PANTS_COLORS, Math.floor(seed / 29) + 11);
  return {
    hair: hair[0],
    hairShade: hair[1],
    skin: skin[0],
    skinShade: skin[1],
    tunic: tunic[0],
    tunicShade: tunic[1],
    pants: pants[0],
    pantsShade: pants[1],
  };
}

/* ------------------------------------------------------------------ */
/*  Map paths (for the world map view)                                  */
/* ------------------------------------------------------------------ */

export const MAP_PATHS: [AreaId, AreaId][] = [
  ['woods', 'orchard'],
  ['woods', 'outcrop'],
  ['orchard', 'ridge'],
  ['orchard', 'hollow'],
  ['outcrop', 'ridge'],
  ['hollow', 'woods'],
];

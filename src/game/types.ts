export type StatId = 'str' | 'agi' | 'end' | 'int' | 'wil';
export type SkillId = 'cooking' | 'gathering' | 'hunting' | 'building' | 'combat';
export type ResourceId = 'wood' | 'berries' | 'mushrooms' | 'squirrelMeat' | 'cookedSquirrel' | 'stone';
export type ItemId = 'tunic' | 'cloak' | 'vest' | 'hatchet' | 'knife' | 'staff' | 'pickaxe';
export type ClothingId = 'tunic' | 'cloak' | 'vest';
export type ToolId = 'hatchet' | 'knife' | 'staff' | 'pickaxe';
export type TaskType = 'guard' | 'farm' | 'cook' | 'build' | 'learn' | 'rest';
export type AreaId = 'woods' | 'orchard' | 'ridge' | 'outcrop' | 'hollow';
export type TutorialStep =
  | 'wake'
  | 'send'
  | 'wait'
  | 'need_food'
  | 'fire'
  | 'cook'
  | 'upgrade'
  | 'arrival'
  | 'done';
export type ViewId = 'base' | 'characters' | 'tasks' | 'resources' | 'map' | 'news';
export type BuildingKind = 'tent' | 'cabin' | 'campfire';
export type NewsKind =
  | 'quest'
  | 'scout'
  | 'arrival'
  | 'raid'
  | 'build'
  | 'level'
  | 'task'
  | 'cook'
  | 'fire'
  | 'info'
  | 'skill';

export interface CharacterStats {
  str: number;
  agi: number;
  end: number;
  int: number;
  wil: number;
}

export interface SkillState {
  level: number;
  xp: number;
}

export interface CharTask {
  type: TaskType;
  startedAt: number;
  ticks: number;
}

export interface HistoryEntry {
  id: string;
  kind: 'quest' | 'scout' | 'task';
  label: string;
  minutes?: number;
  xp: number;
  skillXp: Partial<Record<SkillId, number>>;
  yields?: Partial<Record<ResourceId, number>>;
  at: number;
  note?: string;
}

export interface CharacterPalette {
  hair: string;
  hairShade: string;
  skin: string;
  skinShade: string;
  tunic: string;
  tunicShade: string;
  pants: string;
  pantsShade: string;
}

export interface Character {
  id: string;
  name: string;
  level: number;
  xp: number;
  stats: CharacterStats;
  hp: number;
  stamina: number;
  hunger: number;
  mood: number;
  clothing: ClothingId;
  tool: ToolId | null;
  skills: Record<SkillId, SkillState>;
  status: 'available' | 'questing';
  task: CharTask | null;
  popularity: number;
  baseImpact: number;
  history: HistoryEntry[];
  palette: CharacterPalette;
  nextTickAt: number;
  bio?: string;
}

export interface Quest {
  id: string;
  kind: 'gather' | 'scout';
  areaId: AreaId;
  memberIds: string[];
  durationMin: number;
  startedAt: number;
  completesAt: number;
}

export interface NewsItem {
  id: string;
  at: number;
  kind: NewsKind;
  text: string;
}

export interface BaseState {
  level: number;
  hasCabin: boolean;
  fireLit: boolean;
  buildProgress: number;
  alarmUntil: number;
  cabinBuiltAt: number | null;
}

export interface TutorialState {
  step: TutorialStep;
  done: boolean;
}

export interface Settings {
  speed: 1 | 10 | 60;
  reduceMotion: boolean;
}

export interface GameData {
  playerName: string;
  settings: Settings;
  gameTime: number;
  base: BaseState;
  resources: Record<ResourceId, number>;
  ownedItems: ItemId[];
  roster: Character[];
  arrivals: Character[];
  areas: Record<AreaId, { discovered: boolean }>;
  quests: Quest[];
  news: NewsItem[];
  tutorial: TutorialState;
  arrivalTimer: { nextAt: number | null; spawned: number };
  raid: { nextCheckAt: number | null; count: number };
  counters: {
    questsCompleted: number;
    woodGathered: number;
    foodGathered: number;
    raidsFaced: number;
    arrivalsAccepted: number;
  };
  newsSeenAt: number;
}

export type ModalState =
  | { type: 'character'; id: string }
  | { type: 'profile' }
  | { type: 'prefs' }
  | null;

export interface UIState {
  view: ViewId;
  modal: ModalState;
  selectedBuilding: BuildingKind | null;
  toast: { id: number; text: string } | null;
  tasksAreaDraft: AreaId | null;
}

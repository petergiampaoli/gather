export type StatId = 'str' | 'agi' | 'end' | 'int' | 'wil';
export type SkillId = 'cooking' | 'gathering' | 'hunting' | 'building' | 'combat';
export type ResourceId = 'wood' | 'berries' | 'mushrooms' | 'squirrelMeat' | 'cookedSquirrel' | 'stone';
export type ItemId = 'tunic' | 'cloak' | 'vest' | 'hatchet' | 'knife' | 'staff' | 'pickaxe';
export type ClothingId = 'tunic' | 'cloak' | 'vest';
export type ToolId = 'hatchet' | 'knife' | 'staff' | 'pickaxe';
export type TaskType = 'guard' | 'cook' | 'learn';
export type AreaId = 'woods' | 'orchard' | 'ridge' | 'outcrop' | 'hollow';
export type TutorialStep =
  | 'wake'
  | 'send'
  | 'wait'
  | 'need_food'
  | 'fire'
  | 'construct'
  | 'cook'
  | 'upgrade'
  | 'arrival'
  | 'done';
export type ViewId = 'base' | 'characters' | 'tasks' | 'construct' | 'resources' | 'map' | 'news';
export type TasksTab = 'quest' | 'base' | 'explore';
export type BuildingKind = 'tent' | 'cabin' | 'cookingStation' | 'bookshelf';
export type Phase = 'title' | 'intro' | 'creation' | 'splash' | 'playing';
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

export interface NewsPayload {
  yields?: Partial<Record<ResourceId, number>>;
  memberIds?: string[];
  memberNames?: string[];
  characterId?: string;
  areaId?: AreaId;
  itemId?: ItemId;
}

export interface NewsItem {
  id: string;
  at: number;
  kind: NewsKind;
  text: string;
  payload?: NewsPayload;
}

export interface BaseState {
  level: number;
  hasCabin: boolean;
  fireLit: boolean;
  alarmUntil: number;
  cabinBuiltAt: number | null;
  cookingStation: boolean;
  bookshelf: boolean;
}

export interface TutorialState {
  step: TutorialStep;
  done: boolean;
}

export interface Settings {
  reduceMotion: boolean;
}

export interface GameData {
  playerName: string;
  settings: Settings;
  /** in-game elapsed time in ms — runs 1:1 with the real clock */
  gameTime: number;
  /** real wall-clock timestamp (Date.now()) of the last sync, used to catch up while the app was closed */
  wallTime: number;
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
  | { type: 'article'; newsId: string }
  | { type: 'mapPicker' }
  | null;

export interface UIState {
  view: ViewId;
  tasksTab: TasksTab;
  modal: ModalState;
  selectedBuilding: BuildingKind | null;
  toast: { id: number; text: string } | null;
  /** currently chosen quest target in Tasks → Quest */
  questArea: AreaId;
  /** highlighted area in Tasks → Explore after jumping from the map */
  tasksExploreDraft: AreaId | null;
}

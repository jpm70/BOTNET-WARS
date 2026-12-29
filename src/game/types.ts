export type RegionId =
  | 'norteamerica'
  | 'latinoamerica'
  | 'atlantico'
  | 'interior'
  | 'africa'
  | 'suez'
  | 'asia'
  | 'pacifico';

export type TerritoryId =
  | 'seattle'
  | 'losangeles'
  | 'dallas'
  | 'ashburn'
  | 'miami'
  | 'mexico'
  | 'panama'
  | 'fortaleza'
  | 'saopaulo'
  | 'valparaiso'
  | 'dublin'
  | 'londres'
  | 'paris'
  | 'bilbao'
  | 'lisboa'
  | 'amsterdam'
  | 'frankfurt'
  | 'marsella'
  | 'estocolmo'
  | 'varsovia'
  | 'dakar'
  | 'luanda'
  | 'ciudaddelcabo'
  | 'mombasa'
  | 'alejandria'
  | 'yibuti'
  | 'fujairah'
  | 'bombay'
  | 'singapur'
  | 'yakarta'
  | 'hongkong'
  | 'busan'
  | 'tokio'
  | 'guam'
  | 'perth'
  | 'sidney';

export type CardSymbol = 'bot' | 'exploit' | 'rootkit' | 'wild';

export interface TerritoryDef {
  id: TerritoryId;
  name: string;
  region: RegionId;
  neighbors: TerritoryId[];
  /** Centro del nodo en el mapa */
  x: number;
  y: number;
  /** Lado en el que va el rótulo: abajo, arriba, izquierda o derecha */
  side: 'b' | 't' | 'l' | 'r';
  role: string;
  fact: string;
  tip: string;
}

export interface RegionDef {
  id: RegionId;
  name: string;
  bonus: number;
  color: string;
  territories: TerritoryId[];
  labelX: number;
  labelY: number;
}

export interface LinkDef {
  id: string;
  from: TerritoryId;
  to: TerritoryId;
  /** Nombre del cable submarino, o null si el enlace va por tierra */
  cable: string | null;
  wraps: boolean;
}

export interface FactionColorOption {
  id: string;
  label: string;
  hex: string;
  darkHex: string;
  lightHex: string;
}

export interface NetworkCard {
  id: string;
  territoryId: TerritoryId | null; // null for Zero-Day wildcards
  symbol: CardSymbol;
}

export type MissionType = 'regions' | 'nodes' | 'fortified' | 'eliminate';

export interface SecretMission {
  id: string;
  type: MissionType;
  title: string;
  description: string;
  targetRegions?: RegionId[];
  targetPlayerId?: string;
  /** Nodos necesarios (también como alternativa si otro elimina a tu objetivo) */
  nodes: number;
}

export type AIDifficulty = 'basic' | 'tactical' | 'apt';
export type GameMode = 'domination' | 'missions';
export type DeployMode = 'auto' | 'manual';
export type GameScreen = 'title' | 'setup' | 'playing' | 'gameover';
export type TurnPhase = 'setup_deploy' | 'reinforce' | 'attack' | 'fortify';

export interface DeployHistoryItem {
  territoryId: TerritoryId;
  amount: number;
}

export interface PlayerConfig {
  id: string;
  name: string;
  colorId: string;
  isAI: boolean;
}

export interface PlayerState {
  id: string;
  name: string;
  colorId: string;
  color: string;
  darkColor: string;
  lightColor: string;
  isAI: boolean;
  eliminated: boolean;
  cards: NetworkCard[];
  mission: SecretMission | null;
  conquestsTotal: number;
  eliminationsCount: number;
}

export interface TerritoryState {
  ownerId: string;
  bots: number;
}

export interface CombatRollResult {
  attackerDice: number[];
  defenderDice: number[];
  attackerLosses: number;
  defenderLosses: number;
  comparisons: { atk: number; def: number; atkWon: boolean }[];
}

export interface ActiveCombat {
  fromId: TerritoryId;
  toId: TerritoryId;
  attackerId: string;
  defenderId: string;
  attackerDiceCount: number;
  defenderDiceCount: number;
  lastRoll: CombatRollResult | null;
  conquered: boolean;
  minMoveBots: number;
  maxMoveBots: number;
  pendingMoveBots: number;
  roundsFought: number;
  totalAtkLost: number;
  totalDefLost: number;
  capturedRegion: RegionId | null;
  eliminatedPlayerId: string | null;
  capturedCardsCount: number;
}

export interface LogEntry {
  id: number;
  turn: number;
  color: string;
  message: string;
  kind: 'info' | 'attack' | 'conquest' | 'card' | 'fortify' | 'region' | 'eliminate' | 'victory';
}

export interface QuizState {
  questionId: string;
  /** Orden en el que se muestran las opciones */
  order: number[];
  selected: number | null;
}

export interface GameState {
  version: number;
  screen: GameScreen;
  gameMode: GameMode;
  deployMode: DeployMode;
  aiDifficulty: AIDifficulty;
  educationalMode: boolean;
  players: PlayerState[];
  territories: Record<TerritoryId, TerritoryState>;
  deck: NetworkCard[];
  discard: NetworkCard[];
  currentPlayerIndex: number;
  turnNumber: number;
  phase: TurnPhase;
  reinforcementsLeft: number;
  deployHistory: DeployHistoryItem[];
  cardSetsTraded: number;
  conqueredThisTurn: boolean;
  fortifyUsed: boolean;
  mustTradeMidTurn: boolean;
  setupPool: Record<string, number>;
  selectedFrom: TerritoryId | null;
  selectedTo: TerritoryId | null;
  combat: ActiveCombat | null;
  activeEventId: string | null;
  /** Enlace averiado hasta que termine la ronda */
  cutLink: string | null;
  quiz: QuizState | null;
  /** Preguntas pendientes, barajadas */
  quizDeck: string[];
  /** Turno en el que se usó el último reto, para no repetir */
  quizUsedKey: string;
  quizCorrect: number;
  quizTotal: number;
  winnerId: string | null;
  winReason: string;
  logs: LogEntry[];
  nextLogId: number;
}

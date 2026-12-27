export type ContinentId =
  | 'north_america'
  | 'south_america'
  | 'europe'
  | 'africa'
  | 'asia'
  | 'oceania';

export type TerritoryId =
  // North America (9)
  | 'alaska'
  | 'northwest_territory'
  | 'greenland'
  | 'alberta'
  | 'ontario'
  | 'quebec'
  | 'western_us'
  | 'eastern_us'
  | 'central_america'
  // South America (4)
  | 'venezuela'
  | 'peru'
  | 'brazil'
  | 'argentina'
  // Europe (7)
  | 'iceland'
  | 'great_britain'
  | 'scandinavia'
  | 'northern_europe'
  | 'western_europe'
  | 'southern_europe'
  | 'ukraine'
  // Africa (6)
  | 'north_africa'
  | 'egypt'
  | 'east_africa'
  | 'congo'
  | 'south_africa'
  | 'madagascar'
  // Asia (12)
  | 'ural'
  | 'siberia'
  | 'yakutsk'
  | 'kamchatka'
  | 'irkutsk'
  | 'mongolia'
  | 'japan'
  | 'afghanistan'
  | 'china'
  | 'middle_east'
  | 'india'
  | 'siam'
  // Oceania (4)
  | 'indonesia'
  | 'new_guinea'
  | 'western_australia'
  | 'eastern_australia';

export type CardSymbol = 'bot' | 'exploit' | 'rootkit' | 'wild';

export interface TerritoryDef {
  id: TerritoryId;
  name: string;
  shortName: string;
  code: string;
  continent: ContinentId;
  neighbors: TerritoryId[];
  /** SVG path `d` attribute in 1200x620 viewBox */
  path: string;
  /** Center coordinates for circular troop badge */
  cx: number;
  cy: number;
  /** Optional label offset if different from badge center */
  lx?: number;
  ly?: number;
}

export interface ContinentDef {
  id: ContinentId;
  name: string;
  bonus: number;
  color: string;
  stroke: string;
  territories: TerritoryId[];
  labelX: number;
  labelY: number;
}

export interface SeaCable {
  id: string;
  from: TerritoryId;
  to: TerritoryId;
  /** Optional custom curved SVG path(s) for sea cables (e.g. wrap-around) */
  paths: string[];
}

export interface FactionColorOption {
  id: string;
  label: string;
  hex: string;
  darkHex: string;
  lightHex: string;
  textHex: string;
}

export interface NetworkCard {
  id: string;
  territoryId: TerritoryId | null; // null for Zero-Day wildcards
  territoryName: string;
  symbol: CardSymbol;
}

export type MissionType =
  | 'continents_2'
  | 'territories_24'
  | 'territories_18_2'
  | 'eliminate_player';

export interface SecretMission {
  id: string;
  type: MissionType;
  title: string;
  description: string;
  targetContinents?: [ContinentId, ContinentId];
  targetPlayerId?: string;
  extraContinent?: boolean; // classic: NA+AF, NA+OC, AS+SA, AS+AF, EU+SA+3rd, EU+OC+3rd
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
  isRolling: boolean;
  conquered: boolean;
  minMoveBots: number;
  maxMoveBots: number;
  pendingMoveBots: number;
  roundsFought: number;
  totalAtkLost: number;
  totalDefLost: number;
  capturedContinent: ContinentId | null;
  eliminatedPlayerId: string | null;
  capturedCardsCount: number;
}

export interface LogEntry {
  id: number;
  turn: number;
  color: string;
  message: string;
  kind: 'info' | 'attack' | 'conquest' | 'card' | 'fortify' | 'continent' | 'eliminate' | 'victory';
}

export interface GameState {
  version: number;
  screen: GameScreen;
  gameMode: GameMode;
  deployMode: DeployMode;
  aiDifficulty?: AIDifficulty;
  educationalMode?: boolean;
  colorblindMode?: boolean;
  players: PlayerState[];
  territories: Record<TerritoryId, TerritoryState>;
  deck: NetworkCard[];
  discard: NetworkCard[];
  currentPlayerIndex: number;
  turnNumber: number;
  phase: TurnPhase;
  reinforcementsLeft: number;
  deployHistory?: DeployHistoryItem[];
  cardSetsTraded: number;
  conqueredThisTurn: boolean;
  fortifyUsed: boolean;
  mustTradeMidTurn: boolean;
  setupRoundIndex: number;
  setupPool: Record<string, number>;
  selectedFrom: TerritoryId | null;
  selectedTo: TerritoryId | null;
  combat: ActiveCombat | null;
  activeEventId?: string | null;
  triviaUsedKeys?: string[];
  triviaCorrectCount?: number;
  triviaAttemptedCount?: number;
  winnerId: string | null;
  winReason: string;
  logs: LogEntry[];
  nextLogId: number;
}

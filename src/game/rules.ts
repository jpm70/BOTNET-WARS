import {
  REGIONS,
  REGION_LIST,
  FACTION_COLORS,
  TERRITORIES,
  TERRITORY_IDS,
  LINKS,
  neighborsOf,
} from './mapData';
import {
  ActiveCombat,
  AIDifficulty,
  CardSymbol,
  CombatRollResult,
  RegionId,
  DeployMode,
  GameMode,
  GameState,
  LogEntry,
  NetworkCard,
  PlayerConfig,
  PlayerState,
  SecretMission,
  TerritoryId,
  TerritoryState,
} from './types';
import { CYBER_EVENTS, CyberEventDef } from './education';
import { QUESTIONS } from './quizData';

export type RngFn = () => number;

const BY_PLAYERS = <T,>(rows: Record<number, T>, n: number): T => rows[Math.max(2, Math.min(6, n))];

/** Bots iniciales de quien empieza. Cada puesto siguiente recibe uno más, para compensar que juega después. */
export function getInitialBots(playerCount: number, seat = 0): number {
  return BY_PLAYERS({ 2: 36, 3: 28, 4: 23, 5: 20, 6: 17 }, playerCount) + seat * SEAT_BONUS(playerCount);
}
const SEAT_BONUS = (n: number) => BY_PLAYERS({ 2: 7, 3: 2, 4: 1, 5: 1, 6: 1 }, n);

/** Nodos que pide la misión de expansión según cuántos juegan */
export function getNodeGoal(playerCount: number): number {
  return BY_PLAYERS({ 2: 26, 3: 21, 4: 18, 5: 16, 6: 15 }, playerCount);
}

export function shuffle<T>(items: T[], rng: RngFn = Math.random): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function createDeck(rng: RngFn = Math.random): NetworkCard[] {
  const symbols: CardSymbol[] = ['bot', 'exploit', 'rootkit'];
  const cards: NetworkCard[] = TERRITORY_IDS.map((tid, idx) => ({
    id: `card_${tid}`,
    territoryId: tid,
    symbol: symbols[idx % 3],
  }));
  // 2 Zero-Day Wildcards
  cards.push(
    { id: 'card_wild_1', territoryId: null, symbol: 'wild' },
    { id: 'card_wild_2', territoryId: null, symbol: 'wild' }
  );
  return shuffle(cards, rng);
}

export function getCardTradeBonus(setsTradedSoFar: number): number {
  // Cada canje de la partida vale más que el anterior, para que nadie se atrinchere
  return Math.min(5 + setsTradedSoFar * 2, 25);
}

export function isValidCardSet(cards: NetworkCard[]): boolean {
  if (cards.length !== 3) return false;
  const wildCount = cards.filter((c) => c.symbol === 'wild').length;
  if (wildCount >= 1) return true; // Any 1 or 2 wildcards + remaining cards forms a valid set
  const [a, b, c] = cards.map((card) => card.symbol);
  const allSame = a === b && b === c;
  const allDifferent = a !== b && b !== c && a !== c;
  return allSame || allDifferent;
}

export function countPlayerTerritories(
  territories: Record<TerritoryId, TerritoryState>,
  playerId: string
): number {
  let count = 0;
  for (const tid of TERRITORY_IDS) {
    if (territories[tid].ownerId === playerId) count++;
  }
  return count;
}

export function countPlayerBots(
  territories: Record<TerritoryId, TerritoryState>,
  playerId: string
): number {
  let count = 0;
  for (const tid of TERRITORY_IDS) {
    if (territories[tid].ownerId === playerId) count += territories[tid].bots;
  }
  return count;
}

export function getPlayerRegions(
  territories: Record<TerritoryId, TerritoryState>,
  playerId: string
): RegionId[] {
  return REGION_LIST.filter((c) =>
    c.territories.every((tid) => territories[tid].ownerId === playerId)
  ).map((c) => c.id);
}

export function calculateReinforcements(
  territories: Record<TerritoryId, TerritoryState>,
  playerId: string
): { base: number; regionBonus: number; total: number; ownedRegions: RegionId[] } {
  const territoryCount = countPlayerTerritories(territories, playerId);
  const base = Math.max(3, Math.floor(territoryCount / 3));
  const ownedRegions = getPlayerRegions(territories, playerId);
  const regionBonus = ownedRegions.reduce((sum, cid) => sum + REGIONS[cid].bonus, 0);
  return {
    base,
    regionBonus,
    total: base + regionBonus,
    ownedRegions,
  };
}

const REGION_MISSIONS: [string, RegionId[]][] = [
  ['Atlántico Sur', ['latinoamerica', 'africa']],
  ['Costa a costa', ['atlantico', 'africa']],
  ['Ruta de la seda digital', ['interior', 'suez']],
  ['Cuenca del Pacífico', ['asia', 'pacifico']],
  ['Travesía larga', ['norteamerica', 'pacifico']],
  ['Océano Índico', ['suez', 'africa']],
];

export function generateSecretMissions(
  players: PlayerState[],
  rng: RngFn = Math.random
): SecretMission[] {
  const goal = getNodeGoal(players.length);
  const strong = goal - 4;
  const withRegions = goal - 2;
  const pool: SecretMission[] = REGION_MISSIONS.map(([title, targetRegions]) => ({
    id: `m_${targetRegions.join('_')}`,
    type: 'regions',
    title,
    description: `Controla ${targetRegions.map((r) => REGIONS[r].name).join(' y ')} al completo y llega a ${withRegions} nodos en total.`,
    targetRegions,
    nodes: withRegions,
  }));
  pool.push(
    { id: 'm_nodes', type: 'nodes', title: 'Expansión masiva', description: `Controla ${goal} nodos en cualquier parte del mapa.`, nodes: goal },
    { id: 'm_fortified', type: 'fortified', title: 'Red blindada', description: `Controla ${strong} nodos con 3 bots o más en cada uno.`, nodes: strong }
  );
  if (players.length >= 3) {
    for (const target of players) {
      pool.push({
        id: `m_elim_${target.id}`,
        type: 'eliminate',
        title: `Desconectar a ${target.name}`,
        description: `Elimina tú a ${target.name}. Si otra facción se adelanta, tu objetivo pasa a ser controlar ${goal} nodos.`,
        targetPlayerId: target.id,
        nodes: goal,
      });
    }
  }

  const left = shuffle(pool, rng);
  return players.map((player) => left.splice(left.findIndex((m) => m.targetPlayerId !== player.id), 1)[0]);
}

const countFortified = (state: GameState, playerId: string) =>
  TERRITORY_IDS.filter((t) => state.territories[t].ownerId === playerId && state.territories[t].bots >= 3).length;

export function checkPlayerVictory(
  state: GameState,
  playerId: string
): { won: boolean; reason: string } {
  const count = countPlayerTerritories(state.territories, playerId);
  if (count === TERRITORY_IDS.length) {
    return { won: true, reason: `Red completa: los ${TERRITORY_IDS.length} nodos bajo control.` };
  }
  const mission = state.players.find((p) => p.id === playerId)?.mission;
  if (state.gameMode === 'domination' || !mission) return { won: false, reason: '' };

  const owned = getPlayerRegions(state.territories, playerId);
  const done =
    mission.type === 'nodes'
      ? count >= mission.nodes
      : mission.type === 'fortified'
        ? countFortified(state, playerId) >= mission.nodes
        : mission.type === 'regions'
          ? count >= mission.nodes && mission.targetRegions!.every((r) => owned.includes(r))
          : // Eliminar al objetivo gana al instante (ver executeCombatRound); esto es la alternativa
            Boolean(state.players.find((p) => p.id === mission.targetPlayerId)?.eliminated) && count >= mission.nodes;
  return { won: done, reason: done ? `Misión cumplida: ${mission.title}. ${mission.description}` : '' };
}

/** Termina la partida si el jugador ya cumple su objetivo */
function settleVictory(state: GameState, playerId: string): GameState {
  if (state.screen !== 'playing') return state;
  const { won, reason } = checkPlayerVictory(state, playerId);
  if (!won) return state;
  const player = state.players.find((p) => p.id === playerId)!;
  return appendLog({ ...state, screen: 'gameover', winnerId: playerId, winReason: reason }, player.color, `¡Gana ${player.name}! ${reason}`, 'victory');
}

export function getMissionProgressText(state: GameState, playerId: string): string {
  const mission = state.players.find((p) => p.id === playerId)?.mission;
  const count = countPlayerTerritories(state.territories, playerId);
  if (!mission) return `${count} de ${TERRITORY_IDS.length} nodos`;
  if (mission.type === 'nodes') return `${count} de ${mission.nodes} nodos`;
  if (mission.type === 'fortified') return `${countFortified(state, playerId)} de ${mission.nodes} nodos con 3 bots o más`;
  if (mission.type === 'regions') {
    return mission
      .targetRegions!.map((r) => {
        const list = REGIONS[r].territories;
        return `${REGIONS[r].name}: ${list.filter((t) => state.territories[t].ownerId === playerId).length} de ${list.length}`;
      })
      .concat(`Total: ${count} de ${mission.nodes}`)
      .join(' · ');
  }
  const target = state.players.find((p) => p.id === mission.targetPlayerId)!;
  return target.eliminated
    ? `${target.name} ya no juega: ${count} de ${mission.nodes} nodos`
    : `A ${target.name} le quedan ${countPlayerTerritories(state.territories, target.id)} nodos`;
}

export function resolveDiceRoll(attackerDice: number[], defenderDice: number[]): CombatRollResult {
  const atkSorted = [...attackerDice].sort((a, b) => b - a);
  const defSorted = [...defenderDice].sort((a, b) => b - a);
  const pairCount = Math.min(atkSorted.length, defSorted.length);

  let attackerLosses = 0;
  let defenderLosses = 0;
  const comparisons: { atk: number; def: number; atkWon: boolean }[] = [];

  for (let i = 0; i < pairCount; i++) {
    // En caso de empate gana la defensa
    const atkWon = atkSorted[i] > defSorted[i];
    if (atkWon) {
      defenderLosses++;
    } else {
      attackerLosses++;
    }
    comparisons.push({ atk: atkSorted[i], def: defSorted[i], atkWon });
  }

  return {
    attackerDice: atkSorted,
    defenderDice: defSorted,
    attackerLosses,
    defenderLosses,
    comparisons,
  };
}

export function rollDie(rng: RngFn = Math.random): number {
  return Math.floor(rng() * 6) + 1;
}

export function canFortifyPath(
  territories: Record<TerritoryId, TerritoryState>,
  playerId: string,
  fromId: TerritoryId,
  toId: TerritoryId,
  cutLink: string | null = null
): boolean {
  if (fromId === toId) return false;
  if (territories[fromId].ownerId !== playerId || territories[toId].ownerId !== playerId) {
    return false;
  }
  return getFortifyReachable(territories, playerId, fromId, cutLink).includes(toId);
}

export function getFortifyReachable(
  territories: Record<TerritoryId, TerritoryState>,
  playerId: string,
  fromId: TerritoryId,
  cutLink: string | null = null
): TerritoryId[] {
  if (territories[fromId].ownerId !== playerId || territories[fromId].bots < 2) return [];
  const visited = new Set<TerritoryId>([fromId]);
  const queue: TerritoryId[] = [fromId];
  const reachable: TerritoryId[] = [];

  while (queue.length > 0) {
    const curr = queue.shift()!;
    for (const neighbor of neighborsOf(curr, cutLink)) {
      if (!visited.has(neighbor) && territories[neighbor].ownerId === playerId) {
        visited.add(neighbor);
        reachable.push(neighbor);
        queue.push(neighbor);
      }
    }
  }
  return reachable;
}

export function getAttackableTargets(
  territories: Record<TerritoryId, TerritoryState>,
  playerId: string,
  fromId: TerritoryId,
  cutLink: string | null = null
): TerritoryId[] {
  if (territories[fromId].ownerId !== playerId || territories[fromId].bots < 2) return [];
  return neighborsOf(fromId, cutLink).filter((n) => territories[n].ownerId !== playerId);
}

export function createLog(
  state: GameState,
  color: string,
  message: string,
  kind: LogEntry['kind'] = 'info'
): LogEntry {
  return {
    id: state.nextLogId,
    turn: state.turnNumber,
    color,
    message,
    kind,
  };
}

export function appendLog(
  state: GameState,
  color: string,
  message: string,
  kind: LogEntry['kind'] = 'info'
): GameState {
  const entry = createLog(state, color, message, kind);
  const logs = [entry, ...state.logs].slice(0, 60);
  return {
    ...state,
    logs,
    nextLogId: state.nextLogId + 1,
  };
}

export function drawCardFromDeck(
  state: GameState,
  playerId: string,
  rng: RngFn = Math.random
): GameState {
  let deck = [...state.deck];
  let discard = [...state.discard];

  if (deck.length === 0) {
    if (discard.length === 0) return state;
    deck = shuffle(discard, rng);
    discard = [];
  }

  const card = deck.pop()!;
  const players = state.players.map((p) =>
    p.id === playerId ? { ...p, cards: [...p.cards, card] } : p
  );

  return {
    ...state,
    deck,
    discard,
    players,
  };
}

export interface GameOptions {
  aiDifficulty?: AIDifficulty;
  educationalMode?: boolean;
}

export function createNewGame(
  configs: PlayerConfig[],
  gameMode: GameMode,
  deployMode: DeployMode,
  rng: RngFn = Math.random,
  options: GameOptions = {}
): GameState {
  const players: PlayerState[] = configs.map((cfg) => {
    const color = FACTION_COLORS.find((c) => c.id === cfg.colorId) ?? FACTION_COLORS[0];
    return {
      id: cfg.id,
      name: cfg.name.trim() || `Facción ${color.label}`,
      colorId: color.id,
      color: color.hex,
      darkColor: color.darkHex,
      lightColor: color.lightHex,
      isAI: cfg.isAI,
      eliminated: false,
      cards: [],
      mission: null,
      conquestsTotal: 0,
      eliminationsCount: 0,
    };
  });

  if (gameMode === 'missions') {
    const missions = generateSecretMissions(players, rng);
    players.forEach((p, idx) => {
      p.mission = missions[idx];
    });
  }

  const shuffledTerritories = shuffle([...TERRITORY_IDS], rng);
  const territories = {} as Record<TerritoryId, TerritoryState>;
  const setupPool: Record<string, number> = {};

  players.forEach((p, seat) => {
    setupPool[p.id] = getInitialBots(players.length, seat);
  });

  shuffledTerritories.forEach((tid, idx) => {
    const owner = players[idx % players.length];
    territories[tid] = {
      ownerId: owner.id,
      bots: 1,
    };
    setupPool[owner.id] = Math.max(0, setupPool[owner.id] - 1);
  });

  if (deployMode === 'auto') {
    // Distribute remaining bots evenly across each player's territories (slightly preferring borders)
    for (const p of players) {
      const owned = TERRITORY_IDS.filter((tid) => territories[tid].ownerId === p.id);
      const borders = owned.filter((tid) =>
        TERRITORIES[tid].neighbors.some((n) => territories[n].ownerId !== p.id)
      );
      let left = setupPool[p.id];
      while (left > 0) {
        const pool = borders.length > 0 && rng() < 0.72 ? borders : owned;
        const pick = pool[Math.floor(rng() * pool.length)];
        territories[pick].bots += 1;
        left--;
      }
      setupPool[p.id] = 0;
    }
  }

  const firstPlayer = players[0];
  const initialReinforce =
    deployMode === 'auto' ? calculateReinforcements(territories, firstPlayer.id).total : 1;

  let state: GameState = {
    version: 2,
    screen: 'playing',
    gameMode,
    deployMode,
    aiDifficulty: options.aiDifficulty ?? 'tactical',
    educationalMode: options.educationalMode ?? true,
    players,
    territories,
    deck: createDeck(rng),
    discard: [],
    currentPlayerIndex: 0,
    turnNumber: 1,
    phase: deployMode === 'manual' ? 'setup_deploy' : 'reinforce',
    reinforcementsLeft: initialReinforce,
    deployHistory: [],
    cardSetsTraded: 0,
    conqueredThisTurn: false,
    fortifyUsed: false,
    mustTradeMidTurn: false,
    setupPool,
    selectedFrom: null,
    selectedTo: null,
    combat: null,
    activeEventId: null,
    cutLink: null,
    quiz: null,
    quizDeck: shuffle(QUESTIONS.map((q) => q.id), rng),
    quizUsedKey: '',
    quizCorrect: 0,
    quizTotal: 0,
    winnerId: null,
    winReason: '',
    logs: [],
    nextLogId: 1,
  };

  state = appendLog(
    state,
    firstPlayer.color,
    deployMode === 'manual'
      ? `Empieza la partida. Colocad los bots iniciales por turnos.`
      : `Empieza la partida. Turno de ${firstPlayer.name}: +${initialReinforce} bots.`,
    'info'
  );

  return state;
}

/** Con 5 cartas o más al desplegar, o tras quedarse las de un rival, hay que canjear antes de seguir */
export function mustTradeCards(state: GameState): boolean {
  const cards = state.players[state.currentPlayerIndex].cards.length;
  return cards >= 5 && (state.phase === 'reinforce' || state.mustTradeMidTurn);
}

export function tradeCardSet(
  state: GameState,
  playerId: string,
  cardIds: string[]
): { state: GameState; ok: boolean; bonus: number; territoryBonusIds: TerritoryId[]; error?: string } {
  const player = state.players.find((p) => p.id === playerId);
  if (!player) return { state, ok: false, bonus: 0, territoryBonusIds: [], error: 'Jugador no válido' };
  if (state.phase !== 'reinforce' && !state.mustTradeMidTurn) {
    return { state, ok: false, bonus: 0, territoryBonusIds: [], error: 'Solo se canjea durante el despliegue.' };
  }

  const selected = cardIds
    .map((id) => player.cards.find((c) => c.id === id))
    .filter((c): c is NetworkCard => Boolean(c));

  if (selected.length !== 3 || !isValidCardSet(selected)) {
    return {
      state,
      ok: false,
      bonus: 0,
      territoryBonusIds: [],
      error: 'Elige tres cartas iguales, tres distintas o un grupo con comodín.',
    };
  }

  const bonus = getCardTradeBonus(state.cardSetsTraded);
  const selectedIds = new Set(cardIds);
  const remainingCards = player.cards.filter((c) => !selectedIds.has(c.id));

  // Cada carta de un nodo propio deja además 2 bots en ese nodo
  const territories = { ...state.territories };
  const territoryBonusIds: TerritoryId[] = [];
  for (const card of selected) {
    if (card.territoryId && territories[card.territoryId].ownerId === playerId) {
      territories[card.territoryId] = {
        ...territories[card.territoryId],
        bots: territories[card.territoryId].bots + 2,
      };
      territoryBonusIds.push(card.territoryId);
    }
  }

  const players = state.players.map((p) =>
    p.id === playerId ? { ...p, cards: remainingCards } : p
  );

  const stillMustTradeMidTurn = state.mustTradeMidTurn && remainingCards.length >= 5;

  let next: GameState = {
    ...state,
    players,
    territories,
    discard: [...state.discard, ...selected],
    cardSetsTraded: state.cardSetsTraded + 1,
    reinforcementsLeft: state.reinforcementsLeft + bonus,
    mustTradeMidTurn: stillMustTradeMidTurn,
  };

  const extraText =
    territoryBonusIds.length > 0
      ? ` (+2 bots en ${territoryBonusIds.map((t) => TERRITORIES[t].name).join(', ')})`
      : '';

  next = appendLog(
    next,
    player.color,
    `${player.name} canjeó tres cartas: +${bonus} bots${extraText}.`,
    'card'
  );

  return { state: settleVictory(next, playerId), ok: true, bonus, territoryBonusIds };
}

export function deployBots(
  state: GameState,
  territoryId: TerritoryId,
  amount = 1
): GameState {
  const player = state.players[state.currentPlayerIndex];
  if (!player) return state;
  const terr = state.territories[territoryId];
  if (!terr || terr.ownerId !== player.id) return state;

  if (state.phase === 'setup_deploy') {
    const available = state.setupPool[player.id] ?? 0;
    if (available <= 0) return state;
    const place = Math.min(amount, available);
    const nextPool = { ...state.setupPool, [player.id]: available - place };
    const nextTerrs = {
      ...state.territories,
      [territoryId]: { ...terr, bots: terr.bots + place },
    };

    // Check if everyone finished manual setup
    const totalRemaining = Object.values(nextPool).reduce((a, b) => a + b, 0);
    if (totalRemaining === 0) {
      const firstPlayer = state.players[0];
      const firstReinf = calculateReinforcements(nextTerrs, firstPlayer.id).total;
      let next: GameState = {
        ...state,
        territories: nextTerrs,
        setupPool: nextPool,
        currentPlayerIndex: 0,
        phase: 'reinforce',
        reinforcementsLeft: firstReinf,
        selectedFrom: null,
        selectedTo: null,
      };
      next = appendLog(
        next,
        firstPlayer.color,
        `Bots iniciales colocados. Turno de ${firstPlayer.name}: +${firstReinf} bots.`,
        'info'
      );
      return next;
    }

    // Move to next player with remaining setup bots
    let nextIdx = (state.currentPlayerIndex + 1) % state.players.length;
    for (let i = 0; i < state.players.length; i++) {
      const cand = state.players[nextIdx];
      if ((nextPool[cand.id] ?? 0) > 0) break;
      nextIdx = (nextIdx + 1) % state.players.length;
    }

    return {
      ...state,
      territories: nextTerrs,
      setupPool: nextPool,
      currentPlayerIndex: nextIdx,
      reinforcementsLeft: nextPool[state.players[nextIdx].id] ?? 0,
    };
  }

  // En ataque solo quedan bots por colocar tras un canje a mitad de turno
  if ((state.phase !== 'reinforce' && state.phase !== 'attack') || state.reinforcementsLeft <= 0) return state;
  if (state.combat || mustTradeCards(state)) return state;
  const place = Math.min(amount, state.reinforcementsLeft);
  const nextTerrs = {
    ...state.territories,
    [territoryId]: { ...terr, bots: terr.bots + place },
  };
  const nextHistory = [...state.deployHistory, { territoryId, amount: place }];
  const next: GameState = {
    ...state,
    territories: nextTerrs,
    reinforcementsLeft: state.reinforcementsLeft - place,
    deployHistory: nextHistory,
  };
  // Con todo colocado ya no se puede deshacer hacia una partida ganada
  return next.reinforcementsLeft === 0 ? settleVictory(next, player.id) : next;
}

export function undoLastDeploy(state: GameState): GameState {
  if (state.phase !== 'reinforce') return state;
  const history = state.deployHistory;
  if (history.length === 0) return state;
  const last = history[history.length - 1];
  const terr = state.territories[last.territoryId];
  if (!terr || terr.bots <= last.amount) return state;
  return {
    ...state,
    territories: {
      ...state.territories,
      [last.territoryId]: { ...terr, bots: terr.bots - last.amount },
    },
    reinforcementsLeft: state.reinforcementsLeft + last.amount,
    deployHistory: history.slice(0, -1),
  };
}

export function undeploySingleBot(state: GameState, territoryId: TerritoryId): GameState {
  if (state.phase !== 'reinforce') return state;
  const history = [...state.deployHistory];
  const idx = [...history].reverse().findIndex((h) => h.territoryId === territoryId);
  if (idx === -1) return state;
  const realIdx = history.length - 1 - idx;
  const item = history[realIdx];
  const terr = state.territories[territoryId];
  if (!terr || terr.bots <= 1) return state;

  if (item.amount > 1) {
    history[realIdx] = { ...item, amount: item.amount - 1 };
  } else {
    history.splice(realIdx, 1);
  }
  return {
    ...state,
    territories: {
      ...state.territories,
      [territoryId]: { ...terr, bots: terr.bots - 1 },
    },
    reinforcementsLeft: state.reinforcementsLeft + 1,
    deployHistory: history,
  };
}

export function applyCyberEvent(
  state: GameState,
  event: CyberEventDef,
  rng: RngFn = Math.random
): GameState {
  const territories = { ...state.territories };
  const activePlayer = state.players[state.currentPlayerIndex];
  let reinforcementsLeft = state.reinforcementsLeft;

  if (event.effectType === 'bonus_current') {
    reinforcementsLeft += event.amount;
  } else if (event.effectType === 'shield_all_min') {
    for (const p of state.players) {
      if (p.eliminated) continue;
      const singletons = TERRITORY_IDS.filter(
        (t) => territories[t].ownerId === p.id && territories[t].bots === 1
      );
      for (const tid of singletons.slice(0, 2)) {
        territories[tid] = { ...territories[tid], bots: territories[tid].bots + event.amount };
      }
    }
  } else if (event.effectType === 'bonus_underdog') {
    const alive = state.players.filter((p) => !p.eliminated);
    if (alive.length > 0) {
      const sorted = [...alive].sort(
        (a, b) => countPlayerTerritories(territories, a.id) - countPlayerTerritories(territories, b.id)
      );
      const underdog = sorted[0];
      const borders = TERRITORY_IDS.filter(
        (t) =>
          territories[t].ownerId === underdog.id &&
          TERRITORIES[t].neighbors.some((n) => territories[n].ownerId !== underdog.id)
      );
      const pool = borders.length > 0 ? borders : TERRITORY_IDS.filter((t) => territories[t].ownerId === underdog.id);
      if (pool.length > 0) {
        const pick = pool[Math.floor(rng() * pool.length)];
        territories[pick] = { ...territories[pick], bots: territories[pick].bots + event.amount };
      }
    }
  } else if (event.effectType === 'bonus_region_holder') {
    for (const p of state.players) {
      if (p.eliminated) continue;
      const conts = getPlayerRegions(territories, p.id);
      if (conts.length > 0) {
        const borders = TERRITORY_IDS.filter(
          (t) =>
            territories[t].ownerId === p.id &&
            TERRITORIES[t].neighbors.some((n) => territories[n].ownerId !== p.id)
        );
        if (borders.length > 0) {
          const pick = borders[Math.floor(rng() * borders.length)];
          territories[pick] = { ...territories[pick], bots: territories[pick].bots + event.amount };
        }
      }
    }
  } else if (event.effectType === 'free_reinforce_all') {
    for (const p of state.players) {
      if (p.eliminated) continue;
      const borders = TERRITORY_IDS.filter(
        (t) =>
          territories[t].ownerId === p.id &&
          TERRITORIES[t].neighbors.some((n) => territories[n].ownerId !== p.id)
      );
      const pool = borders.length > 0 ? borders : TERRITORY_IDS.filter((t) => territories[t].ownerId === p.id);
      if (pool.length > 0) {
        const pick = pool[Math.floor(rng() * pool.length)];
        territories[pick] = { ...territories[pick], bots: territories[pick].bots + event.amount };
      }
    }
  }

  let cutLink = state.cutLink;
  let detail = '';
  if (event.effectType === 'cut_link') {
    const cables = LINKS.filter((l) => l.cable);
    const link = cables[Math.floor(rng() * cables.length)];
    cutLink = link.id;
    detail = ` (${TERRITORIES[link.from].name} – ${TERRITORIES[link.to].name})`;
  } else if (event.effectType === 'lose_biggest') {
    const top = [...TERRITORY_IDS].sort((a, b) => territories[b].bots - territories[a].bots)[0];
    const lost = Math.min(event.amount, territories[top].bots - 1);
    territories[top] = { ...territories[top], bots: territories[top].bots - lost };
    detail = ` (${TERRITORIES[top].name}: -${lost})`;
  }

  let next: GameState = {
    ...state,
    territories,
    reinforcementsLeft,
    cutLink,
    // Si solo juega la CPU no hay nadie que tenga que leer el aviso
    activeEventId: state.players.some((p) => !p.isAI) ? event.id : null,
  };
  next = appendLog(
    next,
    activePlayer?.color ?? '#38bdf8',
    `${event.title}: ${event.effectSummary}${detail}`,
    'info'
  );
  return next;
}

export function startCombat(
  state: GameState,
  fromId: TerritoryId,
  toId: TerritoryId
): GameState {
  const player = state.players[state.currentPlayerIndex];
  const from = state.territories[fromId];
  const to = state.territories[toId];
  if (!player || !from || !to) return state;
  if (from.ownerId !== player.id || to.ownerId === player.id) return state;
  if (from.bots < 2) return state;
  if (state.phase !== 'attack' || state.combat || state.screen !== 'playing') return state;
  if (mustTradeCards(state) || state.reinforcementsLeft > 0) return state;
  if (!neighborsOf(fromId, state.cutLink).includes(toId)) return state;

  const maxAtkDice = Math.min(3, from.bots - 1);
  const maxDefDice = Math.min(2, to.bots);

  const combat: ActiveCombat = {
    fromId,
    toId,
    attackerId: from.ownerId,
    defenderId: to.ownerId,
    attackerDiceCount: maxAtkDice,
    defenderDiceCount: maxDefDice,
    lastRoll: null,
    conquered: false,
    minMoveBots: maxAtkDice,
    maxMoveBots: from.bots - 1,
    pendingMoveBots: from.bots - 1,
    roundsFought: 0,
    totalAtkLost: 0,
    totalDefLost: 0,
    capturedRegion: null,
    eliminatedPlayerId: null,
    capturedCardsCount: 0,
  };

  return {
    ...state,
    selectedFrom: fromId,
    selectedTo: toId,
    combat,
  };
}

export function executeCombatRound(
  state: GameState,
  attackerDiceChoice?: number,
  rng: RngFn = Math.random
): GameState {
  if (!state.combat || state.combat.conquered) return state;
  const combat = state.combat;
  const from = state.territories[combat.fromId];
  const to = state.territories[combat.toId];
  if (from.bots < 2 || to.bots < 1) return state;

  const maxAtkDice = Math.min(3, from.bots - 1);
  const atkCount = Math.max(1, Math.min(maxAtkDice, attackerDiceChoice ?? combat.attackerDiceCount));
  const defCount = Math.min(2, to.bots);

  const atkDice = Array.from({ length: atkCount }, () => rollDie(rng));
  const defDice = Array.from({ length: defCount }, () => rollDie(rng));
  const roll = resolveDiceRoll(atkDice, defDice);

  const nextFromBots = from.bots - roll.attackerLosses;
  const nextToBots = to.bots - roll.defenderLosses;
  const conquered = nextToBots <= 0;

  const territories = {
    ...state.territories,
    [combat.fromId]: { ...from, bots: nextFromBots },
    [combat.toId]: { ...to, bots: Math.max(0, nextToBots) },
  };

  const attacker = state.players.find((p) => p.id === combat.attackerId)!;
  const defender = state.players.find((p) => p.id === combat.defenderId)!;

  let players = state.players;
  let capturedRegion: RegionId | null = null;
  let eliminatedPlayerId: string | null = null;
  let capturedCardsCount = 0;
  let conqueredThisTurn = state.conqueredThisTurn;
  let mustTradeMidTurn = state.mustTradeMidTurn;

  let nextCombat: ActiveCombat = {
    ...combat,
    attackerDiceCount: Math.min(atkCount, Math.max(1, nextFromBots - 1)),
    defenderDiceCount: Math.min(2, Math.max(1, nextToBots)),
    lastRoll: roll,
    conquered,
    minMoveBots: atkCount,
    maxMoveBots: Math.max(atkCount, nextFromBots - 1),
    pendingMoveBots: Math.max(atkCount, nextFromBots - 1),
    roundsFought: combat.roundsFought + 1,
    totalAtkLost: combat.totalAtkLost + roll.attackerLosses,
    totalDefLost: combat.totalDefLost + roll.defenderLosses,
    capturedRegion: null,
    eliminatedPlayerId: null,
    capturedCardsCount: 0,
  };

  let next: GameState = {
    ...state,
    territories,
    combat: nextCombat,
  };

  if (conquered) {
    // ¿Tenía ya la región antes de conquistar?
    const targetRegion = TERRITORIES[combat.toId].region;
    const hadRegionBefore = REGIONS[targetRegion].territories.every(
      (tid) => state.territories[tid].ownerId === attacker.id
    );

    // Temporarily assign territory with minimum bots (finalized when player confirms slider)
    const moveMin = Math.min(atkCount, nextFromBots - 1);
    territories[combat.toId] = { ownerId: attacker.id, bots: moveMin };
    territories[combat.fromId] = { ownerId: attacker.id, bots: nextFromBots - moveMin };
    nextCombat = {
      ...nextCombat,
      minMoveBots: moveMin,
      maxMoveBots: nextFromBots - 1,
      pendingMoveBots: nextFromBots - 1,
    };

    const hasRegionAfter = REGIONS[targetRegion].territories.every(
      (tid) => territories[tid].ownerId === attacker.id
    );
    if (!hadRegionBefore && hasRegionAfter) {
      capturedRegion = targetRegion;
    }

    conqueredThisTurn = true;

    // Check if defender was eliminated
    const defenderRemaining = countPlayerTerritories(territories, defender.id);
    const defenderEliminated = defenderRemaining === 0;
    if (defenderEliminated) {
      eliminatedPlayerId = defender.id;
      capturedCardsCount = defender.cards.length;
      players = state.players.map((p) => {
        if (p.id === attacker.id) {
          return {
            ...p,
            cards: [...p.cards, ...defender.cards],
            conquestsTotal: p.conquestsTotal + 1,
            eliminationsCount: p.eliminationsCount + 1,
          };
        }
        if (p.id === defender.id) {
          return {
            ...p,
            eliminated: true,
            cards: [],
          };
        }
        return p;
      });
      const updatedAttacker = players.find((p) => p.id === attacker.id)!;
      if (updatedAttacker.cards.length >= 6) {
        mustTradeMidTurn = true;
      }
    } else {
      players = state.players.map((p) =>
        p.id === attacker.id ? { ...p, conquestsTotal: p.conquestsTotal + 1 } : p
      );
    }

    nextCombat.capturedRegion = capturedRegion;
    nextCombat.eliminatedPlayerId = eliminatedPlayerId;
    nextCombat.capturedCardsCount = capturedCardsCount;

    next = {
      ...next,
      territories,
      players,
      combat: nextCombat,
      conqueredThisTurn,
      mustTradeMidTurn,
    };

    next = appendLog(
      next,
      attacker.color,
      `${attacker.name} tomó ${TERRITORIES[combat.toId].name} desde ${TERRITORIES[combat.fromId].name}.`,
      'conquest'
    );

    if (capturedRegion) {
      next = appendLog(
        next,
        attacker.color,
        `¡${attacker.name} controla ${REGIONS[capturedRegion].name} (+${REGIONS[capturedRegion].bonus} bots por turno)!`,
        'region'
      );
    }

    if (defenderEliminated) {
      next = appendLog(
        next,
        attacker.color,
        `¡${defender.name} queda fuera! ${attacker.name} se queda sus cartas (${capturedCardsCount}).`,
        'eliminate'
      );

      // Eliminar en persona al objetivo de la misión gana la partida
      const mission = attacker.mission;
      if (next.gameMode === 'missions' && mission?.type === 'eliminate' && mission.targetPlayerId === defender.id) {
        const winReason = `Misión cumplida: ${mission.title}.`;
        next = { ...next, winnerId: attacker.id, winReason, screen: 'gameover' };
        next = appendLog(next, attacker.color, `¡Gana ${attacker.name}! ${winReason}`, 'victory');
      }
    }

    next = settleVictory(next, attacker.id);
  } else {
    next = appendLog(
      next,
      attacker.color,
      `${TERRITORIES[combat.fromId].name} → ${TERRITORIES[combat.toId].name}: ataque -${roll.attackerLosses}, defensa -${roll.defenderLosses}.`,
      'attack'
    );
  }

  return next;
}

export function executeBlitzCombat(
  state: GameState,
  rng: RngFn = Math.random
): GameState {
  let curr = state;
  let guard = 0;
  while (curr.combat && !curr.combat.conquered && guard < 200) {
    const fromBots = curr.territories[curr.combat.fromId].bots;
    if (fromBots < 2) break;
    curr = executeCombatRound(curr, Math.min(3, fromBots - 1), rng);
    guard++;
  }
  return curr;
}

export function confirmConquestMove(state: GameState, moveBots: number): GameState {
  if (!state.combat || !state.combat.conquered) return state;
  const { fromId, toId, minMoveBots, maxMoveBots } = state.combat;
  const totalBots = state.territories[fromId].bots + state.territories[toId].bots;
  const desired = Math.max(minMoveBots, Math.min(maxMoveBots, Math.min(moveBots, totalBots - 1)));
  const remainingFrom = totalBots - desired;

  const territories = {
    ...state.territories,
    [fromId]: { ...state.territories[fromId], bots: remainingFrom },
    [toId]: { ...state.territories[toId], bots: desired },
  };

  const next: GameState = {
    ...state,
    territories,
    combat: null,
    // Se sigue atacando desde el nodo recién tomado, si puede
    selectedFrom: desired >= 2 ? toId : null,
    selectedTo: null,
  };
  return settleVictory(next, state.territories[toId].ownerId);
}

export function closeCombatModal(state: GameState): GameState {
  if (state.combat?.conquered) {
    return confirmConquestMove(state, state.combat.pendingMoveBots);
  }
  return {
    ...state,
    combat: null,
    selectedTo: null,
  };
}

export function executeFortify(
  state: GameState,
  fromId: TerritoryId,
  toId: TerritoryId,
  amount: number
): GameState {
  const player = state.players[state.currentPlayerIndex];
  if (!player || state.phase !== 'fortify' || state.fortifyUsed) return state;
  if (!canFortifyPath(state.territories, player.id, fromId, toId, state.cutLink)) return state;

  const from = state.territories[fromId];
  const to = state.territories[toId];
  const move = Math.max(1, Math.min(from.bots - 1, Math.floor(amount)));

  const territories = {
    ...state.territories,
    [fromId]: { ...from, bots: from.bots - move },
    [toId]: { ...to, bots: to.bots + move },
  };

  let next: GameState = {
    ...state,
    territories,
    fortifyUsed: true,
    selectedFrom: null,
    selectedTo: null,
  };

  next = appendLog(
    next,
    player.color,
    `${player.name} movió ${move} bots de ${TERRITORIES[fromId].name} a ${TERRITORIES[toId].name}.`,
    'fortify'
  );

  return settleVictory(next, player.id);
}

export function advancePhase(state: GameState, rng: RngFn = Math.random): GameState {
  if (state.screen !== 'playing' || state.combat) return state;
  const player = state.players[state.currentPlayerIndex];
  if (!player) return state;

  if (state.phase === 'reinforce') {
    if (mustTradeCards(state) || state.reinforcementsLeft > 0) return state;
    return {
      ...state,
      phase: 'attack',
      deployHistory: [],
      selectedFrom: null,
      selectedTo: null,
    };
  }

  if (state.phase === 'attack') {
    if (mustTradeCards(state) || state.reinforcementsLeft > 0) return state;
    let next: GameState = state;
    if (state.conqueredThisTurn) {
      next = drawCardFromDeck(next, player.id, rng);
      next = appendLog(next, player.color, `${player.name} se lleva una carta.`, 'card');
    }
    return {
      ...next,
      phase: 'fortify',
      selectedFrom: null,
      selectedTo: null,
    };
  }

  if (state.phase === 'fortify') {
    // Advance to next non-eliminated player
    let nextIdx = (state.currentPlayerIndex + 1) % state.players.length;
    let nextTurn = state.turnNumber;
    for (let i = 0; i < state.players.length; i++) {
      if (nextIdx === 0) nextTurn += 1;
      if (!state.players[nextIdx].eliminated) break;
      nextIdx = (nextIdx + 1) % state.players.length;
    }

    const nextPlayer = state.players[nextIdx];
    const reinf = calculateReinforcements(state.territories, nextPlayer.id);
    const wrappedNewRound = nextTurn > state.turnNumber;

    let next: GameState = {
      ...state,
      currentPlayerIndex: nextIdx,
      turnNumber: nextTurn,
      phase: 'reinforce',
      reinforcementsLeft: reinf.total,
      deployHistory: [],
      conqueredThisTurn: false,
      fortifyUsed: false,
      mustTradeMidTurn: false,
      quiz: null,
      selectedFrom: null,
      selectedTo: null,
      combat: null,
    };

    const bonusTxt = reinf.regionBonus > 0 ? ` (${reinf.base} base + ${reinf.regionBonus} por regiones)` : '';
    next = appendLog(
      next,
      nextPlayer.color,
      `Turno de ${nextPlayer.name}: +${reinf.total} bots${bonusTxt}.`,
      'info'
    );

    if (wrappedNewRound) {
      if (next.cutLink) {
        next = appendLog({ ...next, cutLink: null }, '#38bdf8', 'El cable averiado vuelve a funcionar.', 'info');
      }
      // Un evento cada dos rondas, juegue quien juegue primero
      if (state.educationalMode && nextTurn % 2 === 0) {
        next = applyCyberEvent(next, CYBER_EVENTS[Math.floor(rng() * CYBER_EVENTS.length)], rng);
      }
    }

    return next;
  }

  return state;
}

// ================= RETO DE CIBERSEGURIDAD =================

const quizKey = (state: GameState) => `${state.turnNumber}-${state.players[state.currentPlayerIndex].id}`;

export function canTakeQuiz(state: GameState): boolean {
  const player = state.players[state.currentPlayerIndex];
  return (
    state.screen === 'playing' &&
    state.educationalMode &&
    state.phase === 'reinforce' &&
    !player.isAI &&
    !state.quiz &&
    state.quizUsedKey !== quizKey(state)
  );
}

/** Saca la siguiente pregunta de la baraja; al agotarse se vuelve a barajar entera */
export function openQuiz(state: GameState, rng: RngFn = Math.random): GameState {
  if (!canTakeQuiz(state)) return state;
  const deck = state.quizDeck.length > 0 ? state.quizDeck : shuffle(QUESTIONS.map((q) => q.id), rng);
  return {
    ...state,
    quiz: { questionId: deck[0], order: shuffle([0, 1, 2, 3], rng), selected: null },
    quizDeck: deck.slice(1),
    quizUsedKey: quizKey(state),
  };
}

/** La primera opción de cada pregunta es la correcta; se muestran barajadas */
export function answerQuiz(state: GameState, option: number): GameState {
  if (!state.quiz || state.quiz.selected !== null) return state;
  const player = state.players[state.currentPlayerIndex];
  const correct = option === 0;
  return appendLog(
    {
      ...state,
      quiz: { ...state.quiz, selected: option },
      reinforcementsLeft: state.reinforcementsLeft + (correct ? 1 : 0),
      quizCorrect: state.quizCorrect + (correct ? 1 : 0),
      quizTotal: state.quizTotal + 1,
    },
    player.color,
    correct ? `${player.name} acierta el reto: +1 bot.` : `${player.name} falla el reto.`,
    'info'
  );
}

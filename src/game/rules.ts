import {
  CONTINENTS,
  CONTINENT_LIST,
  FACTION_COLORS,
  TERRITORIES,
  TERRITORY_IDS,
} from './mapData';
import {
  ActiveCombat,
  AIDifficulty,
  CardSymbol,
  CombatRollResult,
  ContinentId,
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

export type RngFn = () => number;

export function getInitialBotsPerPlayer(playerCount: number): number {
  switch (playerCount) {
    case 2:
      return 40;
    case 3:
      return 35;
    case 4:
      return 30;
    case 5:
      return 25;
    case 6:
      return 20;
    default:
      return 30;
  }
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
    territoryName: TERRITORIES[tid].shortName,
    symbol: symbols[idx % 3],
  }));
  // 2 Zero-Day Wildcards
  cards.push(
    { id: 'card_wild_1', territoryId: null, territoryName: 'Zero-Day', symbol: 'wild' },
    { id: 'card_wild_2', territoryId: null, territoryName: 'Zero-Day', symbol: 'wild' }
  );
  return shuffle(cards, rng);
}

export function getCardTradeBonus(setsTradedSoFar: number): number {
  // Progressive Risk bonus: 4, 6, 8, 10, 12, 15, 20, 25, 30...
  const table = [4, 6, 8, 10, 12, 15];
  if (setsTradedSoFar < table.length) {
    return table[setsTradedSoFar];
  }
  return 15 + (setsTradedSoFar - 5) * 5;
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

export function findAnyValidCardSet(cards: NetworkCard[]): NetworkCard[] | null {
  if (cards.length < 3) return null;
  for (let i = 0; i < cards.length - 2; i++) {
    for (let j = i + 1; j < cards.length - 1; j++) {
      for (let k = j + 1; k < cards.length; k++) {
        const combo = [cards[i], cards[j], cards[k]];
        if (isValidCardSet(combo)) return combo;
      }
    }
  }
  return null;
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

export function getPlayerContinents(
  territories: Record<TerritoryId, TerritoryState>,
  playerId: string
): ContinentId[] {
  return CONTINENT_LIST.filter((c) =>
    c.territories.every((tid) => territories[tid].ownerId === playerId)
  ).map((c) => c.id);
}

export function calculateReinforcements(
  territories: Record<TerritoryId, TerritoryState>,
  playerId: string
): { base: number; continentBonus: number; total: number; ownedContinents: ContinentId[] } {
  const territoryCount = countPlayerTerritories(territories, playerId);
  const base = Math.max(3, Math.floor(territoryCount / 3));
  const ownedContinents = getPlayerContinents(territories, playerId);
  const continentBonus = ownedContinents.reduce((sum, cid) => sum + CONTINENTS[cid].bonus, 0);
  return {
    base,
    continentBonus,
    total: base + continentBonus,
    ownedContinents,
  };
}

export function generateSecretMissions(
  players: PlayerState[],
  rng: RngFn = Math.random
): SecretMission[] {
  const pool: SecretMission[] = [
    {
      id: 'm_na_af',
      type: 'continents_2',
      title: 'Eje Transatlántico',
      description: 'Controla por completo Norteamérica y África.',
      targetContinents: ['north_america', 'africa'],
    },
    {
      id: 'm_na_oc',
      type: 'continents_2',
      title: 'Anillo del Pacífico',
      description: 'Controla por completo Norteamérica y Oceanía.',
      targetContinents: ['north_america', 'oceania'],
    },
    {
      id: 'm_as_sa',
      type: 'continents_2',
      title: 'Red Hemisférica',
      description: 'Controla por completo Asia y Sudamérica.',
      targetContinents: ['asia', 'south_america'],
    },
    {
      id: 'm_as_af',
      type: 'continents_2',
      title: 'Corredor Afroasiático',
      description: 'Controla por completo Asia y África.',
      targetContinents: ['asia', 'africa'],
    },
    {
      id: 'm_eu_sa_plus',
      type: 'continents_2',
      title: 'Dominio Occidental +1',
      description: 'Controla Europa, Sudamérica y un tercer continente de tu elección.',
      targetContinents: ['europe', 'south_america'],
      extraContinent: true,
    },
    {
      id: 'm_eu_oc_plus',
      type: 'continents_2',
      title: 'Eje Euro-Pacífico +1',
      description: 'Controla Europa, Oceanía y un tercer continente de tu elección.',
      targetContinents: ['europe', 'oceania'],
      extraContinent: true,
    },
    {
      id: 'm_24',
      type: 'territories_24',
      title: 'Propagación Masiva',
      description: 'Controla al menos 24 nodos en todo el mapa global.',
    },
    {
      id: 'm_18_2',
      type: 'territories_18_2',
      title: 'Fortalezas Distribuidas',
      description: 'Controla al menos 18 nodos y mantén mínimo 2 bots en cada uno.',
    },
  ];

  // Add elimination missions for each player when >= 3 players
  if (players.length >= 3) {
    for (const target of players) {
      pool.push({
        id: `m_elim_${target.id}`,
        type: 'eliminate_player',
        title: `Desmantelar a ${target.name}`,
        description: `Elimina por completo a ${target.name} (si ya fue eliminado por otro jugador, controla 24 nodos).`,
        targetPlayerId: target.id,
      });
    }
  }

  const shuffled = shuffle(pool, rng);
  const assigned: SecretMission[] = [];
  const usedIds = new Set<string>();

  for (const player of players) {
    const valid = shuffled.find(
      (m) =>
        !usedIds.has(m.id) &&
        !(m.type === 'eliminate_player' && m.targetPlayerId === player.id)
    );
    if (valid) {
      usedIds.add(valid.id);
      assigned.push(valid);
    } else {
      assigned.push({
        id: `m_24_fb_${player.id}`,
        type: 'territories_24',
        title: 'Propagación Masiva',
        description: 'Controla al menos 24 nodos en todo el mapa global.',
      });
    }
  }

  return assigned;
}

export function checkPlayerVictory(
  state: GameState,
  playerId: string
): { won: boolean; reason: string } {
  const terrCount = countPlayerTerritories(state.territories, playerId);
  if (terrCount === TERRITORY_IDS.length) {
    return { won: true, reason: 'Dominación Global: los 42 nodos bajo control.' };
  }

  if (state.gameMode === 'domination') {
    return { won: false, reason: '' };
  }

  const player = state.players.find((p) => p.id === playerId);
  if (!player || !player.mission) return { won: false, reason: '' };

  const mission = player.mission;
  if (mission.type === 'territories_24') {
    if (terrCount >= 24) {
      return { won: true, reason: `Misión cumplida: ${mission.title} (${terrCount} nodos).` };
    }
  } else if (mission.type === 'territories_18_2') {
    let qualified = 0;
    for (const tid of TERRITORY_IDS) {
      if (state.territories[tid].ownerId === playerId && state.territories[tid].bots >= 2) {
        qualified++;
      }
    }
    if (qualified >= 18) {
      return {
        won: true,
        reason: `Misión cumplida: ${mission.title} (${qualified} nodos reforzados).`,
      };
    }
  } else if (mission.type === 'continents_2' && mission.targetContinents) {
    const owned = getPlayerContinents(state.territories, playerId);
    const hasBoth =
      owned.includes(mission.targetContinents[0]) && owned.includes(mission.targetContinents[1]);
    if (hasBoth) {
      if (!mission.extraContinent || owned.length >= 3) {
        return { won: true, reason: `Misión cumplida: ${mission.title}.` };
      }
    }
  } else if (mission.type === 'eliminate_player' && mission.targetPlayerId) {
    const target = state.players.find((p) => p.id === mission.targetPlayerId);
    if (target && target.eliminated) {
      // If eliminated by this player, they win; fallback rule is 24 territories
      if (terrCount >= 24) {
        return { won: true, reason: `Misión alternativa cumplida: 24 nodos controlados.` };
      }
      // Tracked via eliminator check at conquest time
    }
  }

  return { won: false, reason: '' };
}

export function getMissionProgressText(state: GameState, playerId: string): string {
  const player = state.players.find((p) => p.id === playerId);
  if (!player) return '';
  const terrCount = countPlayerTerritories(state.territories, playerId);
  if (state.gameMode === 'domination' || !player.mission) {
    return `${terrCount}/42 nodos controlados`;
  }
  const m = player.mission;
  const owned = getPlayerContinents(state.territories, playerId);
  if (m.type === 'territories_24') {
    return `${terrCount}/24 nodos`;
  }
  if (m.type === 'territories_18_2') {
    const q = TERRITORY_IDS.filter(
      (tid) => state.territories[tid].ownerId === playerId && state.territories[tid].bots >= 2
    ).length;
    return `${q}/18 nodos con ≥2 bots`;
  }
  if (m.type === 'continents_2' && m.targetContinents) {
    const c1 = CONTINENTS[m.targetContinents[0]];
    const c2 = CONTINENTS[m.targetContinents[1]];
    const h1 = owned.includes(c1.id) ? '✓' : '○';
    const h2 = owned.includes(c2.id) ? '✓' : '○';
    return m.extraContinent
      ? `${h1} ${c1.name} · ${h2} ${c2.name} · ${owned.length}/3 continentes`
      : `${h1} ${c1.name} · ${h2} ${c2.name}`;
  }
  if (m.type === 'eliminate_player' && m.targetPlayerId) {
    const target = state.players.find((p) => p.id === m.targetPlayerId);
    if (!target) return `${terrCount}/24 nodos`;
    if (target.eliminated) return `Objetivo eliminado (${terrCount}/24 nodos)`;
    return `${countPlayerTerritories(state.territories, target.id)} nodos restantes de ${target.name}`;
  }
  return '';
}

export function resolveDiceRoll(attackerDice: number[], defenderDice: number[]): CombatRollResult {
  const atkSorted = [...attackerDice].sort((a, b) => b - a);
  const defSorted = [...defenderDice].sort((a, b) => b - a);
  const pairCount = Math.min(atkSorted.length, defSorted.length);

  let attackerLosses = 0;
  let defenderLosses = 0;
  const comparisons: { atk: number; def: number; atkWon: boolean }[] = [];

  for (let i = 0; i < pairCount; i++) {
    // Official Risk rule: ties ALWAYS go to the defender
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
  toId: TerritoryId
): boolean {
  if (fromId === toId) return false;
  if (territories[fromId].ownerId !== playerId || territories[toId].ownerId !== playerId) {
    return false;
  }
  if (territories[fromId].bots < 2) return false;

  const visited = new Set<TerritoryId>([fromId]);
  const queue: TerritoryId[] = [fromId];

  while (queue.length > 0) {
    const curr = queue.shift()!;
    for (const neighbor of TERRITORIES[curr].neighbors) {
      if (neighbor === toId) return true;
      if (!visited.has(neighbor) && territories[neighbor].ownerId === playerId) {
        visited.add(neighbor);
        queue.push(neighbor);
      }
    }
  }
  return false;
}

export function getFortifyReachable(
  territories: Record<TerritoryId, TerritoryState>,
  playerId: string,
  fromId: TerritoryId
): TerritoryId[] {
  if (territories[fromId].ownerId !== playerId || territories[fromId].bots < 2) return [];
  const visited = new Set<TerritoryId>([fromId]);
  const queue: TerritoryId[] = [fromId];
  const reachable: TerritoryId[] = [];

  while (queue.length > 0) {
    const curr = queue.shift()!;
    for (const neighbor of TERRITORIES[curr].neighbors) {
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
  fromId: TerritoryId
): TerritoryId[] {
  if (territories[fromId].ownerId !== playerId || territories[fromId].bots < 2) return [];
  return TERRITORIES[fromId].neighbors.filter((n) => territories[n].ownerId !== playerId);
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
  colorblindMode?: boolean;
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
      name: cfg.name.trim() || `Facción ${cfg.colorId}`,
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
  const initialBots = getInitialBotsPerPlayer(players.length);
  const territories = {} as Record<TerritoryId, TerritoryState>;
  const setupPool: Record<string, number> = {};

  for (const p of players) {
    setupPool[p.id] = initialBots;
  }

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
    version: 1,
    screen: 'playing',
    gameMode,
    deployMode,
    aiDifficulty: options.aiDifficulty ?? 'tactical',
    educationalMode: options.educationalMode ?? true,
    colorblindMode: options.colorblindMode ?? false,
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
    setupRoundIndex: 0,
    setupPool,
    selectedFrom: null,
    selectedTo: null,
    combat: null,
    activeEventId: null,
    triviaUsedKeys: [],
    triviaCorrectCount: 0,
    triviaAttemptedCount: 0,
    winnerId: null,
    winReason: '',
    logs: [],
    nextLogId: 1,
  };

  state = appendLog(
    state,
    firstPlayer.color,
    deployMode === 'manual'
      ? `Operación iniciada. Despliegue manual por turnos (${players.length} facciones).`
      : `Operación iniciada. Turno de ${firstPlayer.name}: +${initialReinforce} bots de despliegue.`,
    'info'
  );

  return state;
}

export function tradeCardSet(
  state: GameState,
  playerId: string,
  cardIds: string[]
): { state: GameState; ok: boolean; bonus: number; territoryBonusIds: TerritoryId[]; error?: string } {
  const player = state.players.find((p) => p.id === playerId);
  if (!player) return { state, ok: false, bonus: 0, territoryBonusIds: [], error: 'Jugador no válido' };

  const selected = cardIds
    .map((id) => player.cards.find((c) => c.id === id))
    .filter((c): c is NetworkCard => Boolean(c));

  if (selected.length !== 3 || !isValidCardSet(selected)) {
    return {
      state,
      ok: false,
      bonus: 0,
      territoryBonusIds: [],
      error: 'Selecciona 3 símbolos iguales, 3 distintos o usa comodines Zero-Day.',
    };
  }

  const bonus = getCardTradeBonus(state.cardSetsTraded);
  const selectedIds = new Set(cardIds);
  const remainingCards = player.cards.filter((c) => !selectedIds.has(c.id));

  // Classic Risk: +2 bonus bots directly on any territory matching a traded card owned by player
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
      ? ` (+2 bots en ${territoryBonusIds.map((t) => TERRITORIES[t].shortName).join(', ')})`
      : '';

  next = appendLog(
    next,
    player.color,
    `${player.name} canjeó un set de cartas: +${bonus} bots${extraText}.`,
    'card'
  );

  return { state: next, ok: true, bonus, territoryBonusIds };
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
        `Despliegue inicial completado. Turno de ${firstPlayer.name}: +${firstReinf} bots.`,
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
      selectedFrom: territoryId,
    };
  }

  if (state.phase !== 'reinforce' || state.reinforcementsLeft <= 0) return state;
  const place = Math.min(amount, state.reinforcementsLeft);
  const nextTerrs = {
    ...state.territories,
    [territoryId]: { ...terr, bots: terr.bots + place },
  };
  const nextHistory = [...(state.deployHistory ?? []), { territoryId, amount: place }];
  return {
    ...state,
    territories: nextTerrs,
    reinforcementsLeft: state.reinforcementsLeft - place,
    deployHistory: nextHistory,
    selectedFrom: territoryId,
  };
}

export function undoLastDeploy(state: GameState): GameState {
  if (state.phase !== 'reinforce') return state;
  const history = state.deployHistory ?? [];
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
  const history = [...(state.deployHistory ?? [])];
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
  } else if (event.effectType === 'bonus_continent_holder') {
    for (const p of state.players) {
      if (p.eliminated) continue;
      const conts = getPlayerContinents(territories, p.id);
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

  let next: GameState = {
    ...state,
    territories,
    reinforcementsLeft,
    activeEventId: event.id,
  };
  next = appendLog(
    next,
    activePlayer?.color ?? '#38bdf8',
    `Evento SOC — ${event.title}: ${event.effectSummary}`,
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
  if (!TERRITORIES[fromId].neighbors.includes(toId)) return state;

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
    isRolling: false,
    conquered: false,
    minMoveBots: maxAtkDice,
    maxMoveBots: from.bots - 1,
    pendingMoveBots: from.bots - 1,
    roundsFought: 0,
    totalAtkLost: 0,
    totalDefLost: 0,
    capturedContinent: null,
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
  let capturedContinent: ContinentId | null = null;
  let eliminatedPlayerId: string | null = null;
  let capturedCardsCount = 0;
  let conqueredThisTurn = state.conqueredThisTurn;
  let mustTradeMidTurn = state.mustTradeMidTurn;
  let winnerId = state.winnerId;
  let winReason = state.winReason;
  let screen = state.screen;

  let nextCombat: ActiveCombat = {
    ...combat,
    attackerDiceCount: Math.min(atkCount, Math.max(1, nextFromBots - 1)),
    defenderDiceCount: Math.min(2, Math.max(1, nextToBots)),
    lastRoll: roll,
    isRolling: false,
    conquered,
    minMoveBots: atkCount,
    maxMoveBots: Math.max(atkCount, nextFromBots - 1),
    pendingMoveBots: Math.max(atkCount, nextFromBots - 1),
    roundsFought: combat.roundsFought + 1,
    totalAtkLost: combat.totalAtkLost + roll.attackerLosses,
    totalDefLost: combat.totalDefLost + roll.defenderLosses,
    capturedContinent: null,
    eliminatedPlayerId: null,
    capturedCardsCount: 0,
  };

  let next: GameState = {
    ...state,
    territories,
    combat: nextCombat,
  };

  if (conquered) {
    // Check continent control before conquest
    const targetCont = TERRITORIES[combat.toId].continent;
    const hadContBefore = CONTINENTS[targetCont].territories.every(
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

    const hasContAfter = CONTINENTS[targetCont].territories.every(
      (tid) => territories[tid].ownerId === attacker.id
    );
    if (!hadContBefore && hasContAfter) {
      capturedContinent = targetCont;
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

    nextCombat.capturedContinent = capturedContinent;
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
      `${attacker.name} vulneró ${TERRITORIES[combat.toId].shortName} desde ${TERRITORIES[combat.fromId].shortName}.`,
      'conquest'
    );

    if (capturedContinent) {
      next = appendLog(
        next,
        attacker.color,
        `¡${attacker.name} controla ${CONTINENTS[capturedContinent].name} (+${CONTINENTS[capturedContinent].bonus} bots/turno)!`,
        'continent'
      );
    }

    if (defenderEliminated) {
      next = appendLog(
        next,
        attacker.color,
        `¡${defender.name} eliminado! ${attacker.name} confiscó ${capturedCardsCount} cartas.`,
        'eliminate'
      );

      // Direct elimination secret mission win check
      if (
        next.gameMode === 'missions' &&
        attacker.mission?.type === 'eliminate_player' &&
        attacker.mission.targetPlayerId === defender.id
      ) {
        winnerId = attacker.id;
        winReason = `Misión cumplida: ${attacker.mission.title}.`;
        screen = 'gameover';
      }
    }

    // Check general victory condition
    if (!winnerId) {
      const vic = checkPlayerVictory(next, attacker.id);
      if (vic.won) {
        winnerId = attacker.id;
        winReason = vic.reason;
        screen = 'gameover';
      }
    }

    if (winnerId) {
      next = {
        ...next,
        winnerId,
        winReason,
        screen,
      };
      next = appendLog(next, attacker.color, `¡VICTORIA de ${attacker.name}! ${winReason}`, 'victory');
    }
  } else {
    next = appendLog(
      next,
      attacker.color,
      `${TERRITORIES[combat.fromId].shortName} → ${TERRITORIES[combat.toId].shortName}: Atk -${roll.attackerLosses} / Def -${roll.defenderLosses}.`,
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

  return {
    ...state,
    territories,
    combat: null,
    selectedFrom: toId,
    selectedTo: null,
  };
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
  if (!canFortifyPath(state.territories, player.id, fromId, toId)) return state;

  const from = state.territories[fromId];
  const to = state.territories[toId];
  const move = Math.max(1, Math.min(from.bots - 1, amount));

  const territories = {
    ...state.territories,
    [fromId]: { ...from, bots: from.bots - move },
    [toId]: { ...to, bots: to.bots + move },
  };

  let next: GameState = {
    ...state,
    territories,
    fortifyUsed: true,
    selectedFrom: toId,
    selectedTo: null,
  };

  next = appendLog(
    next,
    player.color,
    `${player.name} movió ${move} bots de ${TERRITORIES[fromId].shortName} a ${TERRITORIES[toId].shortName}.`,
    'fortify'
  );

  return next;
}

export function advancePhase(state: GameState, rng: RngFn = Math.random): GameState {
  if (state.screen !== 'playing' || state.combat) return state;
  const player = state.players[state.currentPlayerIndex];
  if (!player) return state;

  if (state.phase === 'reinforce') {
    if (player.cards.length >= 5) return state; // Must trade cards first
    if (state.reinforcementsLeft > 0) return state; // Must deploy all bots first
    return {
      ...state,
      phase: 'attack',
      deployHistory: [],
      selectedFrom: null,
      selectedTo: null,
    };
  }

  if (state.phase === 'attack') {
    if (state.mustTradeMidTurn && player.cards.length >= 5) return state;
    let next: GameState = state;
    if (state.conqueredThisTurn) {
      next = drawCardFromDeck(next, player.id, rng);
      next = appendLog(next, player.color, `${player.name} robó 1 Carta de Red.`, 'card');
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
      selectedFrom: null,
      selectedTo: null,
      combat: null,
    };

    const bonusTxt = reinf.continentBonus > 0 ? ` (${reinf.base} base + ${reinf.continentBonus} cont.)` : '';
    next = appendLog(
      next,
      nextPlayer.color,
      `Turno de ${nextPlayer.name}: +${reinf.total} bots${bonusTxt}.`,
      'info'
    );

    // Every 2 rounds in Educational Mode, trigger a global cybersecurity event
    if (state.educationalMode && wrappedNewRound && nextTurn % 2 === 0 && !nextPlayer.isAI) {
      const ev = CYBER_EVENTS[Math.floor(rng() * CYBER_EVENTS.length)];
      next = applyCyberEvent(next, ev, rng);
    }

    return next;
  }

  return state;
}

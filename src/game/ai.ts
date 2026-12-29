import { neighborsOf, REGION_LIST, REGIONS, TERRITORIES, TERRITORY_IDS } from './mapData';
import {
  advancePhase,
  closeCombatModal,
  confirmConquestMove,
  countPlayerTerritories,
  deployBots,
  executeBlitzCombat,
  executeFortify,
  getAttackableTargets,
  getFortifyReachable,
  isValidCardSet,
  mustTradeCards,
  RngFn,
  startCombat,
  tradeCardSet,
} from './rules';
import type { GameState, NetworkCard, RegionId, TerritoryId } from './types';

/** Interés de cada región: las que faltan poco para completar y, si la dificultad lo permite, las de la misión */
function regionInterest(state: GameState, playerId: string): Record<RegionId, number> {
  const level = state.aiDifficulty;
  const mission = state.players.find((p) => p.id === playerId)?.mission;
  const out = {} as Record<RegionId, number>;
  for (const r of REGION_LIST) {
    const owned = r.territories.filter((t) => state.territories[t].ownerId === playerId).length;
    const missing = r.territories.length - owned;
    let v = missing === 0 ? r.bonus : missing === 1 ? 6 + r.bonus : missing === 2 ? 3 + r.bonus * 0.6 : (owned / r.territories.length) * 2;
    if (level === 'basic') v *= 0.3;
    if (level === 'apt') v *= 1.4;
    if (level !== 'basic' && mission?.targetRegions?.includes(r.id)) v += level === 'apt' ? 9 : 5;
    out[r.id] = v;
  }
  return out;
}

const enemiesOf = (state: GameState, id: TerritoryId, playerId: string) =>
  neighborsOf(id, state.cutLink).filter((n) => state.territories[n].ownerId !== playerId);

export function aiChooseCardSet(state: GameState, playerId: string): string[] | null {
  const player = state.players.find((p) => p.id === playerId);
  if (!player) return null;
  let best: NetworkCard[] | null = null;
  let bestScore = -Infinity;
  const c = player.cards;
  for (let i = 0; i < c.length - 2; i++) {
    for (let j = i + 1; j < c.length - 1; j++) {
      for (let k = j + 1; k < c.length; k++) {
        const combo = [c[i], c[j], c[k]];
        if (!isValidCardSet(combo)) continue;
        // Mejor con cartas de nodos propios y guardando los comodines
        const score = combo.reduce(
          (s, x) => s + (x.symbol === 'wild' ? -1.5 : x.territoryId && state.territories[x.territoryId].ownerId === playerId ? 4 : 0),
          0
        );
        if (score > bestScore) {
          bestScore = score;
          best = combo;
        }
      }
    }
  }
  return best ? best.map((x) => x.id) : null;
}

export function aiChooseDeployTerritory(state: GameState, playerId: string, rng: RngFn = Math.random): TerritoryId | null {
  const owned = TERRITORY_IDS.filter((t) => state.territories[t].ownerId === playerId);
  if (owned.length === 0) return null;
  const borders = owned.filter((t) => enemiesOf(state, t, playerId).length > 0);
  const pool = borders.length > 0 ? borders : owned;
  if (state.aiDifficulty === 'basic') return pool[Math.floor(rng() * pool.length)];

  const interest = regionInterest(state, playerId);
  let best = pool[0];
  let bestScore = -Infinity;
  for (const t of pool) {
    const mine = state.territories[t].bots;
    const enemies = enemiesOf(state, t, playerId);
    // Concentra la fuerza donde hay algo que ganar y un rival al alcance
    const prize = Math.max(0, ...enemies.map((n) => interest[TERRITORIES[n].region] - state.territories[n].bots * 0.9));
    const threat = enemies.reduce((s, n) => s + state.territories[n].bots, 0) - mine;
    const score =
      state.aiDifficulty === 'apt'
        ? prize * 1.6 + mine * 0.7 + (state.phase === 'setup_deploy' ? -mine * 0.5 : 0) + Math.min(threat, 6) * 0.2
        : prize + threat * 0.6;
    if (score > bestScore) {
      bestScore = score;
      best = t;
    }
  }
  return best;
}

export function aiChooseAttack(state: GameState, playerId: string): { fromId: TerritoryId; toId: TerritoryId } | null {
  const level = state.aiDifficulty;
  const interest = regionInterest(state, playerId);
  const mission = state.players.find((p) => p.id === playerId)?.mission;
  // Con la primera conquista ya hay carta: después se exige más ventaja
  const minRatio = level === 'basic' ? 1.1 : state.conqueredThisTurn ? (level === 'apt' ? 1.35 : 1.5) : 1.15;
  let best: { fromId: TerritoryId; toId: TerritoryId } | null = null;
  let bestScore = -Infinity;

  for (const fromId of TERRITORY_IDS) {
    const from = state.territories[fromId];
    for (const toId of getAttackableTargets(state.territories, playerId, fromId, state.cutLink)) {
      const to = state.territories[toId];
      const advantage = from.bots - to.bots;
      if (advantage < 1 || from.bots / to.bots < minRatio) continue;
      let score = Math.min(advantage, 8) * 1.2 + interest[TERRITORIES[toId].region] * 1.2 - to.bots * 0.5;
      if (level !== 'basic') {
        if (countPlayerTerritories(state.territories, to.ownerId) <= 3) score += level === 'apt' ? 12 : 6;
        if (mission?.targetPlayerId === to.ownerId) score += level === 'apt' ? 7 : 4;
        // Romper la bonificación de un rival
        const region = REGIONS[TERRITORIES[toId].region];
        if (region.territories.every((t) => state.territories[t].ownerId === to.ownerId)) score += region.bonus * 1.5;
      }
      if (score > bestScore) {
        bestScore = score;
        best = { fromId, toId };
      }
    }
  }
  return best;
}

/** Bots que avanzan tras conquistar: todos los posibles si el origen queda a salvo, la mitad si sigue en el frente */
function aiAdvanceAmount(state: GameState): number {
  const { fromId, toId, minMoveBots, maxMoveBots, attackerId } = state.combat!;
  if (state.aiDifficulty === 'basic') return maxMoveBots;
  const rearEnemies = enemiesOf(state, fromId, attackerId).length;
  const frontEnemies = enemiesOf(state, toId, attackerId).length;
  if (rearEnemies === 0) return maxMoveBots;
  if (frontEnemies === 0) return minMoveBots;
  return Math.max(minMoveBots, Math.ceil(maxMoveBots * 0.7));
}

export function aiChooseFortify(
  state: GameState,
  playerId: string
): { fromId: TerritoryId; toId: TerritoryId; amount: number } | null {
  let best: { fromId: TerritoryId; toId: TerritoryId; amount: number } | null = null;
  let bestGain = 0;
  for (const fromId of TERRITORY_IDS) {
    const from = state.territories[fromId];
    // Solo se vacían nodos interiores: en el frente cada bot cuenta
    if (from.ownerId !== playerId || from.bots < 2 || enemiesOf(state, fromId, playerId).length > 0) continue;
    for (const toId of getFortifyReachable(state.territories, playerId, fromId, state.cutLink)) {
      const enemies = enemiesOf(state, toId, playerId);
      if (enemies.length === 0) continue;
      const threat = enemies.reduce((s, n) => s + state.territories[n].bots, 0) - state.territories[toId].bots;
      const gain = (from.bots - 1) * 10 + threat;
      if (gain > bestGain) {
        bestGain = gain;
        best = { fromId, toId, amount: from.bots - 1 };
      }
    }
  }
  return best;
}

export interface AiMove {
  state: GameState;
  /** Movimiento que se dibuja en el mapa */
  line?: { from: TerritoryId; to: TerritoryId };
  pulse?: TerritoryId;
}

/** Hace una sola acción de la CPU. Siempre avanza la partida, así que no puede quedarse parada. */
export function aiStep(state: GameState, rng: RngFn = Math.random): AiMove {
  const player = state.players[state.currentPlayerIndex];
  if (!player.isAI || state.screen !== 'playing') return { state };

  if (mustTradeCards(state) || (state.phase === 'reinforce' && player.cards.length >= 3 && rng() < 0.65)) {
    const combo = aiChooseCardSet(state, player.id);
    if (combo) return { state: tradeCardSet(state, player.id, combo).state };
  }
  const pending = state.phase === 'setup_deploy' ? (state.setupPool[player.id] ?? 0) : state.reinforcementsLeft;
  if (pending > 0) {
    const target = aiChooseDeployTerritory(state, player.id, rng)!;
    const amount = state.phase === 'setup_deploy' ? 1 : pending >= 6 ? 3 : pending >= 3 ? 2 : 1;
    return { state: deployBots(state, target, amount), pulse: target };
  }
  // La CPU básica se conforma pronto: al principio suele parar tras una o dos conquistas
  const content = state.aiDifficulty === 'basic' && state.conqueredThisTurn && rng() < 0.4 - state.turnNumber * 0.05;
  if (state.phase === 'attack' && !content) {
    const plan = aiChooseAttack(state, player.id);
    if (plan) {
      const fought = executeBlitzCombat(startCombat(state, plan.fromId, plan.toId), rng);
      const won = fought.combat?.conquered;
      return {
        state: won ? confirmConquestMove(fought, aiAdvanceAmount(fought)) : closeCombatModal(fought),
        line: { from: plan.fromId, to: plan.toId },
        pulse: won ? plan.toId : undefined,
      };
    }
  }
  if (state.phase === 'fortify' && !state.fortifyUsed) {
    const move = aiChooseFortify(state, player.id);
    if (move) {
      const moved = executeFortify(state, move.fromId, move.toId, move.amount);
      return { state: moved, line: { from: move.fromId, to: move.toId }, pulse: move.toId };
    }
  }
  return { state: advancePhase(state, rng) };
}

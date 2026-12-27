import { CONTINENTS, CONTINENT_LIST, TERRITORIES, TERRITORY_IDS } from './mapData';
import {
  getAttackableTargets,
  getFortifyReachable,
  isValidCardSet,
} from './rules';
import { GameState, NetworkCard, TerritoryId } from './types';

function scoreTerritoryThreat(state: GameState, playerId: string, tid: TerritoryId): number {
  const terr = state.territories[tid];
  if (terr.ownerId !== playerId) return -999;

  let enemyBotsAdjacent = 0;
  let enemyNeighbors = 0;
  let weakEnemyNeighbors = 0;

  for (const nid of TERRITORIES[tid].neighbors) {
    const n = state.territories[nid];
    if (n.ownerId !== playerId) {
      enemyNeighbors++;
      enemyBotsAdjacent += n.bots;
      if (n.bots <= 2) weakEnemyNeighbors++;
    }
  }

  if (enemyNeighbors === 0) return -100; // Interior node

  let score = enemyBotsAdjacent * 1.4 - terr.bots * 0.45 + weakEnemyNeighbors * 1.8;

  // Continent completion bonus & defense priority
  const cont = CONTINENTS[TERRITORIES[tid].continent];
  const ownedInCont = cont.territories.filter((t) => state.territories[t].ownerId === playerId).length;
  const ratio = ownedInCont / cont.territories.length;
  if (ratio === 1) {
    // Border guarding a complete continent is critical
    score += 5 + cont.bonus * 1.5;
  } else if (ratio >= 0.65) {
    score += 4 + cont.bonus;
  } else if (ratio >= 0.5) {
    score += 2;
  }

  return score;
}

export function aiChooseCardSet(state: GameState, playerId: string): string[] | null {
  const player = state.players.find((p) => p.id === playerId);
  if (!player || player.cards.length < 3) return null;

  let bestCombo: NetworkCard[] | null = null;
  let bestScore = -1;

  for (let i = 0; i < player.cards.length - 2; i++) {
    for (let j = i + 1; j < player.cards.length - 1; j++) {
      for (let k = j + 1; k < player.cards.length; k++) {
        const combo = [player.cards[i], player.cards[j], player.cards[k]];
        if (!isValidCardSet(combo)) continue;
        // Prefer combos that match owned territories (+2 bots) and save wildcards if possible
        const matchBonus = combo.reduce(
          (sum, c) =>
            sum + (c.territoryId && state.territories[c.territoryId].ownerId === playerId ? 4 : 0),
          0
        );
        const wildPenalty = combo.filter((c) => c.symbol === 'wild').length * 1.5;
        const score = matchBonus - wildPenalty;
        if (score > bestScore) {
          bestScore = score;
          bestCombo = combo;
        }
      }
    }
  }

  return bestCombo ? bestCombo.map((c) => c.id) : null;
}

export function aiChooseDeployTerritory(state: GameState, playerId: string): TerritoryId | null {
  const owned = TERRITORY_IDS.filter((tid) => state.territories[tid].ownerId === playerId);
  if (owned.length === 0) return null;

  const diff = state.aiDifficulty ?? 'tactical';
  if (diff === 'basic') {
    // Basic AI mostly reinforces random borders
    const borders = owned.filter((tid) =>
      TERRITORIES[tid].neighbors.some((n) => state.territories[n].ownerId !== playerId)
    );
    const pool = borders.length > 0 ? borders : owned;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  let best = owned[0];
  let bestScore = -9999;

  for (const tid of owned) {
    let score = scoreTerritoryThreat(state, playerId, tid);
    if (diff === 'apt') {
      // APT aggressively reinforces nodes bordering 1-bot weak enemies to finish continents
      const cont = CONTINENTS[TERRITORIES[tid].continent];
      const missing = cont.territories.filter((t) => state.territories[t].ownerId !== playerId).length;
      if (missing > 0 && missing <= 2) score += 4;
    }
    if (score > bestScore) {
      bestScore = score;
      best = tid;
    }
  }
  return best;
}

export function aiChooseAttack(
  state: GameState,
  playerId: string
): { fromId: TerritoryId; toId: TerritoryId } | null {
  let bestFrom: TerritoryId | null = null;
  let bestTo: TerritoryId | null = null;
  let bestScore = -999;

  // Target nearly completed continents first
  const contPriorities = new Map<string, number>();
  for (const c of CONTINENT_LIST) {
    const owned = c.territories.filter((t) => state.territories[t].ownerId === playerId).length;
    const missing = c.territories.length - owned;
    if (missing === 1) contPriorities.set(c.id, 9 + c.bonus);
    else if (missing === 2) contPriorities.set(c.id, 4 + c.bonus * 0.6);
    else contPriorities.set(c.id, 0);
  }

  for (const fromId of TERRITORY_IDS) {
    const from = state.territories[fromId];
    if (from.ownerId !== playerId || from.bots < 2) continue;

    const diff = state.aiDifficulty ?? 'tactical';
    const targets = getAttackableTargets(state.territories, playerId, fromId);
    for (const toId of targets) {
      const to = state.territories[toId];
      const advantage = from.bots - to.bots;
      const ratio = from.bots / Math.max(1, to.bots);

      // Difficulty-scaled attack selectivity
      const minAdv = diff === 'basic' ? 1 : diff === 'apt' ? (state.conqueredThisTurn ? 2 : 1) : state.conqueredThisTurn ? 2 : 1;
      const minRatio = diff === 'basic' ? 1.05 : diff === 'apt' ? (state.conqueredThisTurn ? 1.55 : 1.2) : state.conqueredThisTurn ? 1.45 : 1.25;
      if (advantage < minAdv || ratio < minRatio) continue;
      if (from.bots === 2 && to.bots >= 2) continue;

      const contBonus = (contPriorities.get(TERRITORIES[toId].continent) ?? 0) * (diff === 'apt' ? 1.4 : diff === 'basic' ? 0.5 : 1);
      const elimBonus =
        TERRITORY_IDS.filter((t) => state.territories[t].ownerId === to.ownerId).length <= 2
          ? diff === 'apt'
            ? 12
            : 6
          : 0;
      const score = advantage * 2.1 + ratio * 3 + contBonus + elimBonus;

      if (score > bestScore) {
        bestScore = score;
        bestFrom = fromId;
        bestTo = toId;
      }
    }
  }

  if (!bestFrom || !bestTo) return null;
  return { fromId: bestFrom, toId: bestTo };
}

export function aiChooseFortify(
  state: GameState,
  playerId: string
): { fromId: TerritoryId; toId: TerritoryId; amount: number } | null {
  let bestMove: { fromId: TerritoryId; toId: TerritoryId; amount: number } | null = null;
  let bestGain = 0;

  for (const fromId of TERRITORY_IDS) {
    const from = state.territories[fromId];
    if (from.ownerId !== playerId || from.bots < 2) continue;

    const isBorder = TERRITORIES[fromId].neighbors.some(
      (n) => state.territories[n].ownerId !== playerId
    );
    // Only fortify out of interior territories (or heavily stacked low-threat borders)
    const fromThreat = scoreTerritoryThreat(state, playerId, fromId);
    if (isBorder && from.bots <= 4) continue;

    const reachable = getFortifyReachable(state.territories, playerId, fromId);
    for (const toId of reachable) {
      const toThreat = scoreTerritoryThreat(state, playerId, toId);
      if (toThreat <= 0) continue; // Don't move to another interior node

      const movable = isBorder ? Math.floor((from.bots - 1) / 2) : from.bots - 1;
      if (movable < 1) continue;

      const gain = (isBorder ? toThreat - fromThreat : toThreat + 10) * Math.min(movable, 8);
      if (gain > bestGain) {
        bestGain = gain;
        bestMove = { fromId, toId, amount: movable };
      }
    }
  }

  return bestMove;
}

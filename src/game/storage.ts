import { LINK_BY_ID, TERRITORIES, TERRITORY_IDS } from './mapData';
import { QUESTION_BY_ID } from './quizData';
import type { GameState } from './types';

const SAVE_KEY = 'ghostnodos_save_v1';

const isCount = (v: unknown, min = 0) => Number.isInteger(v) && (v as number) >= min;

/** Comprueba que una partida guardada se puede abrir; una dañada se ignora en vez de romper la pantalla */
export function isValidSave(s: GameState | null): s is GameState {
  try {
    if (!s || s.version !== 2 || s.screen !== 'playing') return false;
    if (s.players.length < 2 || s.players.length > 6 || !s.players[s.currentPlayerIndex]) return false;
    const ids = new Set(s.players.map((p) => p.id));
    if (ids.size !== s.players.length) return false;
    if (!s.players.every((p) => typeof p.name === 'string' && p.color && p.cards.every((c) => c.id && c.symbol))) return false;
    if (s.gameMode === 'missions' && !s.players.every((p) => p.mission?.type && (!p.mission.targetPlayerId || ids.has(p.mission.targetPlayerId)))) return false;
    if (!['setup_deploy', 'reinforce', 'attack', 'fortify'].includes(s.phase)) return false;
    if (!TERRITORY_IDS.every((t) => ids.has(s.territories[t].ownerId) && isCount(s.territories[t].bots, 1))) return false;
    if (!isCount(s.reinforcementsLeft) || !isCount(s.turnNumber, 1) || !Array.isArray(s.logs) || !Array.isArray(s.deck) || !Array.isArray(s.deployHistory)) return false;
    if (!Array.isArray(s.quizDeck) || !s.quizDeck.every((q) => QUESTION_BY_ID.has(q))) return false;
    if (s.quiz && (!QUESTION_BY_ID.has(s.quiz.questionId) || s.quiz.order.length !== 4)) return false;
    if (s.cutLink && !LINK_BY_ID.has(s.cutLink)) return false;
    if (s.combat && (!TERRITORIES[s.combat.fromId] || !TERRITORIES[s.combat.toId] || !ids.has(s.combat.attackerId) || !ids.has(s.combat.defenderId))) return false;
    return true;
  } catch {
    return false;
  }
}

/** Guarda la partida en curso; al terminar, la borra */
export function saveGame(state: GameState): void {
  try {
    if (state.screen === 'playing') localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    else localStorage.removeItem(SAVE_KEY);
  } catch {
    // Sin almacenamiento se puede jugar igual, solo que no se guarda
  }
}

export function loadGame(): GameState | null {
  try {
    const parsed = JSON.parse(localStorage.getItem(SAVE_KEY) ?? 'null') as GameState | null;
    return isValidSave(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

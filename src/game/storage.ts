import { GameState } from './types';

const SAVE_KEY = 'botnet_wars_save_v1';

export function saveGameState(state: GameState): void {
  if (typeof window === 'undefined') return;
  try {
    if (state.screen === 'playing' || state.screen === 'gameover') {
      const sanitized: GameState = {
        ...state,
        combat: state.combat ? { ...state.combat, isRolling: false } : null,
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(sanitized));
    }
  } catch {
    // ignore quota errors
  }
}

export function loadGameState(): GameState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (!parsed || parsed.version !== 1 || !parsed.players || !parsed.territories) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearSavedGame(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // ignore
  }
}

import { describe, expect, test } from 'bun:test';
import { aiChooseCardSet, aiStep } from './ai';
import { CYBER_EVENTS } from './education';
import { FACTION_COLORS, linkId, LINKS, neighborsOf, REGION_LIST, TERRITORIES, TERRITORY_IDS } from './mapData';
import { estimateBlitzOdds } from './odds';
import { QUESTIONS } from './quizData';
import {
  advancePhase,
  answerQuiz,
  applyCyberEvent,
  calculateReinforcements,
  canFortifyPath,
  checkPlayerVictory,
  confirmConquestMove,
  createNewGame,
  deployBots,
  executeCombatRound,
  executeFortify,
  getCardTradeBonus,
  getInitialBots,
  isValidCardSet,
  mustTradeCards,
  openQuiz,
  resolveDiceRoll,
  startCombat,
  tradeCardSet,
  undoLastDeploy,
} from './rules';
import { isValidSave } from './storage';
import type { CardSymbol, GameMode, GameState, TerritoryId } from './types';

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** H = persona, C = CPU */
function newGame(kinds = 'HC', mode: GameMode = 'domination', seed = 1, options = {}): GameState {
  const configs = [...kinds].map((k, i) => ({ id: `p${i + 1}`, name: `J${i + 1}`, colorId: FACTION_COLORS[i].id, isAI: k === 'C' }));
  return createNewGame(configs, mode, 'auto', seeded(seed), options);
}

/** Reparte el mapa: lo indicado para p1 y el resto para otro jugador */
function own(g: GameState, mine: Partial<Record<TerritoryId, number>>, other = 'p2', bots = 1): GameState {
  const territories = Object.fromEntries(TERRITORY_IDS.map((t) => [t, mine[t] ? { ownerId: 'p1', bots: mine[t] } : { ownerId: other, bots }]));
  return { ...g, territories: territories as GameState['territories'] };
}

const cards = (g: GameState, symbols: CardSymbol[]) => symbols.map((s, i) => ({ ...g.deck.filter((c) => c.symbol === s)[i % (s === 'wild' ? 2 : 12)] }));
const giveCards = (g: GameState, id: string, symbols: CardSymbol[]): GameState => ({ ...g, players: g.players.map((p) => (p.id === id ? { ...p, cards: cards(g, symbols) } : p)) });
/** Primero los dados del ataque y luego los de la defensa */
const dice = (...v: number[]) => { let i = 0; return () => (v[i++ % v.length] - 0.5) / 6; };

describe('mapa', () => {
  test('36 nodos en 8 regiones, con enlaces en los dos sentidos y todo conectado', () => {
    expect(TERRITORY_IDS.length).toBe(36);
    expect(REGION_LIST.reduce((n, r) => n + r.territories.length, 0)).toBe(36);
    expect(new Set(LINKS.map((l) => l.id)).size).toBe(LINKS.length);
    for (const t of TERRITORY_IDS) for (const n of TERRITORIES[t].neighbors) expect(TERRITORIES[n].neighbors).toContain(t);
    const seen = new Set<TerritoryId>(['paris']);
    for (const t of seen) TERRITORIES[t].neighbors.forEach((n) => seen.add(n));
    expect(seen.size).toBe(36);
  });

  test('ningún enlace averiado deja un nodo aislado', () => {
    for (const l of LINKS.filter((x) => x.cable)) {
      const seen = new Set<TerritoryId>(['paris']);
      for (const t of seen) neighborsOf(t, l.id).forEach((n) => seen.add(n));
      expect([l.id, seen.size]).toEqual([l.id, 36]);
    }
  });

  test('los nodos no se pisan en el mapa', () => {
    for (const a of TERRITORY_IDS) for (const b of TERRITORY_IDS) if (a < b) expect(Math.hypot(TERRITORIES[a].x - TERRITORIES[b].x, TERRITORIES[a].y - TERRITORIES[b].y)).toBeGreaterThan(48);
  });
});

describe('reglas', () => {
  test('el reparto inicial usa todos los bots y compensa a quien juega después', () => {
    for (let n = 2; n <= 6; n++) {
      const g = newGame('C'.repeat(n), 'domination', n);
      g.players.forEach((p, i) => {
        const total = TERRITORY_IDS.filter((t) => g.territories[t].ownerId === p.id).reduce((s, t) => s + g.territories[t].bots, 0);
        expect(total).toBe(getInitialBots(n, i));
      });
      expect(getInitialBots(n, 1)).toBeGreaterThan(getInitialBots(n, 0));
    }
  });

  test('refuerzos: un tercio de los nodos, mínimo 3, más las regiones completas', () => {
    const g = own(newGame(), { guam: 1, perth: 1, sidney: 1 });
    expect(calculateReinforcements(g.territories, 'p1').total).toBe(3 + 2);
  });

  test('en los dados gana el más alto y el empate es de la defensa', () => {
    const r = resolveDiceRoll([2, 6, 4], [4, 5]);
    expect([r.attackerLosses, r.defenderLosses]).toEqual([1, 1]);
  });

  test('tríos válidos y valor creciente de los canjes', () => {
    const g = newGame();
    expect(isValidCardSet(cards(g, ['bot', 'bot', 'bot']))).toBe(true);
    expect(isValidCardSet(cards(g, ['bot', 'exploit', 'rootkit']))).toBe(true);
    expect(isValidCardSet(cards(g, ['bot', 'bot', 'wild']))).toBe(true);
    expect(isValidCardSet(cards(g, ['bot', 'bot', 'exploit']))).toBe(false);
    expect([0, 1, 5, 30].map(getCardTradeBonus)).toEqual([5, 7, 15, 25]);
  });

  test('con 5 cartas hay que canjear antes de desplegar o atacar', () => {
    let g = giveCards(newGame(), 'p1', ['bot', 'bot', 'bot', 'exploit', 'exploit']);
    expect(mustTradeCards(g)).toBe(true);
    const mine = TERRITORY_IDS.find((t) => g.territories[t].ownerId === 'p1')!;
    expect(deployBots(g, mine, 1)).toBe(g);
    g = tradeCardSet(g, 'p1', g.players[0].cards.slice(0, 3).map((c) => c.id)).state;
    expect(g.players[0].cards.length).toBe(2);
    expect(deployBots(g, mine, 1)).not.toBe(g);
  });

  test('no se canjea fuera del despliegue', () => {
    const g = { ...giveCards(newGame(), 'p1', ['bot', 'bot', 'bot']), phase: 'attack' as const };
    expect(tradeCardSet(g, 'p1', g.players[0].cards.map((c) => c.id)).ok).toBe(false);
  });

  test('eliminar a un rival entrega sus cartas y los bots del canje se pueden colocar', () => {
    let g = own(newGame('HCC'), { paris: 9 }, 'p3', 3);
    g.territories.bilbao = { ownerId: 'p2', bots: 1 };
    g = { ...giveCards(giveCards(g, 'p2', ['bot', 'bot', 'bot']), 'p1', ['exploit', 'exploit', 'exploit']), phase: 'attack', reinforcementsLeft: 0 };
    g = executeCombatRound(startCombat(g, 'paris', 'bilbao'), 3, dice(6, 6, 6, 1));
    expect(g.players[1].eliminated).toBe(true);
    g = confirmConquestMove(g, 4);
    expect(mustTradeCards(g)).toBe(true);
    expect(advancePhase(g)).toBe(g);
    const ids = g.players[0].cards.filter((c) => c.symbol === 'bot').map((c) => c.id);
    g = tradeCardSet(g, 'p1', ids).state;
    expect(g.reinforcementsLeft).toBe(5);
    expect(startCombat(g, 'paris', 'londres')).toBe(g);
    g = deployBots(g, 'paris', 5);
    expect(g.reinforcementsLeft).toBe(0);
    expect(startCombat(g, 'paris', 'londres').combat).not.toBeNull();
  });

  test('la conquista mueve al menos los dados usados y deja 1 bot atrás', () => {
    let g: GameState = { ...own(newGame(), { paris: 5 }), phase: 'attack', reinforcementsLeft: 0 };
    g = executeCombatRound(startCombat(g, 'paris', 'bilbao'), 3, dice(6, 6, 6, 1));
    expect(confirmConquestMove(g, 0).territories.bilbao.bots).toBe(3);
    const all = confirmConquestMove(g, 99).territories;
    expect([all.paris.bots, all.bilbao.bots]).toEqual([1, 4]);
  });

  test('un enlace averiado no sirve para atacar ni para trasladar', () => {
    const g: GameState = { ...own(newGame(), { lisboa: 5, bilbao: 2 }), phase: 'attack', reinforcementsLeft: 0, cutLink: linkId('fortaleza', 'lisboa') };
    expect(startCombat(g, 'lisboa', 'fortaleza')).toBe(g);
    expect(startCombat({ ...g, cutLink: null }, 'lisboa', 'fortaleza').combat).not.toBeNull();
    expect(canFortifyPath(g.territories, 'p1', 'lisboa', 'bilbao', linkId('bilbao', 'lisboa'))).toBe(false);
    expect(canFortifyPath(g.territories, 'p1', 'lisboa', 'bilbao')).toBe(true);
  });

  test('el traslado sigue una cadena de nodos propios y solo se hace una vez', () => {
    let g: GameState = { ...own(newGame(), { lisboa: 5, bilbao: 1, paris: 1, dakar: 1, tokio: 1 }), phase: 'fortify' };
    expect(executeFortify(g, 'lisboa', 'tokio', 2)).toBe(g);
    g = executeFortify(g, 'lisboa', 'paris', 9);
    expect([g.territories.lisboa.bots, g.territories.paris.bots]).toEqual([1, 5]);
    expect(executeFortify(g, 'paris', 'lisboa', 1)).toBe(g);
  });

  test('deshacer devuelve los bots colocados', () => {
    const g = newGame();
    const t = TERRITORY_IDS.find((x) => g.territories[x].ownerId === 'p1')!;
    const back = undoLastDeploy(deployBots(g, t, 2));
    expect([back.reinforcementsLeft, back.territories[t].bots]).toEqual([g.reinforcementsLeft, g.territories[t].bots]);
  });
});

describe('misiones', () => {
  const withMission = (g: GameState, mission: object): GameState => ({ ...g, players: g.players.map((p) => (p.id === 'p1' ? { ...p, mission: { id: 'x', title: 'M', description: '', nodes: 1, ...mission } as never } : p)) });

  test('nadie recibe la misión de eliminarse ni una repetida', () => {
    for (let s = 0; s < 200; s++) {
      const g = newGame('CCCCCC'.slice(0, 2 + (s % 5)), 'missions', s);
      g.players.forEach((p) => expect(p.mission!.targetPlayerId).not.toBe(p.id));
      expect(new Set(g.players.map((p) => p.mission!.id)).size).toBe(g.players.length);
      expect(g.players.some((p) => checkPlayerVictory(g, p.id).won)).toBe(false);
    }
  });

  test('la de regiones pide también el total de nodos', () => {
    const g = own(withMission(newGame('HC', 'missions'), { type: 'regions', targetRegions: ['pacifico'], nodes: 4 }), { guam: 1, perth: 1, sidney: 1 });
    expect(checkPlayerVictory(g, 'p1').won).toBe(false);
    expect(checkPlayerVictory(own(g, { guam: 1, perth: 1, sidney: 1, tokio: 1 }), 'p1').won).toBe(true);
  });

  test('la de eliminar cambia de objetivo si se adelanta otro', () => {
    let g = own(withMission(newGame('HCC', 'missions'), { type: 'eliminate', targetPlayerId: 'p2', nodes: 2 }), { guam: 1, perth: 1 }, 'p3');
    expect(checkPlayerVictory(g, 'p1').won).toBe(false);
    g = { ...g, players: g.players.map((p) => (p.id === 'p2' ? { ...p, eliminated: true } : p)) };
    expect(checkPlayerVictory(g, 'p1').won).toBe(true);
  });

  test('la de red blindada se puede ganar trasladando o desplegando', () => {
    const g = { ...own(withMission(newGame('HC', 'missions'), { type: 'fortified', nodes: 2 }), { guam: 3, perth: 2 }), reinforcementsLeft: 1 };
    expect(deployBots(g, 'perth', 1).winnerId).toBe('p1');
  });
});

describe('retos y eventos', () => {
  test('una pregunta por turno, sin repetir hasta agotar la baraja', () => {
    let g = newGame();
    const seen = new Set<string>();
    for (let i = 0; i < QUESTIONS.length; i++) {
      g = openQuiz({ ...g, turnNumber: i + 1, quiz: null }, seeded(i));
      seen.add(g.quiz!.questionId);
      expect(openQuiz({ ...g, quiz: null })).toEqual({ ...g, quiz: null });
    }
    expect(seen.size).toBe(QUESTIONS.length);
    expect(openQuiz({ ...g, turnNumber: 99, quiz: null }).quiz).not.toBeNull();
  });

  test('acertar da 1 bot una sola vez', () => {
    const g = openQuiz(newGame());
    const ok = answerQuiz(g, 0);
    expect(ok.reinforcementsLeft).toBe(g.reinforcementsLeft + 1);
    expect(answerQuiz(ok, 0)).toBe(ok);
    expect(answerQuiz(g, 2).reinforcementsLeft).toBe(g.reinforcementsLeft);
  });

  test('la respuesta correcta no se adivina por la longitud', () => {
    const longest = QUESTIONS.filter((q) => q.options.slice(1).every((o) => o.length < q.options[0].length)).length;
    const shortest = QUESTIONS.filter((q) => q.options.slice(1).every((o) => o.length > q.options[0].length)).length;
    expect(longest / QUESTIONS.length).toBeLessThan(0.35);
    expect(shortest / QUESTIONS.length).toBeLessThan(0.35);
    for (const q of QUESTIONS) {
      expect(new Set(q.options).size).toBe(4);
      const l = q.options.map((o) => o.length);
      expect([q.question, Math.max(...l) / Math.min(...l) < 2]).toEqual([q.question, true]);
    }
  });

  test('ningún evento deja nodos vacíos y el corte dura una ronda', () => {
    for (const ev of CYBER_EVENTS) {
      const g = applyCyberEvent(newGame('HCC'), ev, seeded(3));
      expect(g.activeEventId).toBe(ev.id);
      expect(TERRITORY_IDS.every((t) => g.territories[t].bots >= 1)).toBe(true);
      expect(Boolean(g.cutLink)).toBe(ev.effectType === 'cut_link');
    }
    const cut: GameState = { ...applyCyberEvent(newGame(), CYBER_EVENTS[0], seeded(3)), phase: 'fortify', currentPlayerIndex: 1, turnNumber: 2 };
    expect(advancePhase(cut).cutLink).toBeNull();
  });

  test('hay eventos aunque la primera facción sea de la CPU, y sin aviso si nadie mira', () => {
    const last = (k: string): GameState => ({ ...newGame(k), phase: 'fortify', currentPlayerIndex: 1 });
    expect(advancePhase(last('CH')).activeEventId).not.toBeNull();
    const quiet = advancePhase(last('CC'));
    expect(quiet.activeEventId).toBeNull();
    expect(quiet.logs.length).toBeGreaterThan(last('CC').logs.length + 1);
    expect(advancePhase({ ...last('CH'), educationalMode: false }).activeEventId).toBeNull();
  });
});

describe('CPU', () => {
  test('canjea aunque el único trío válido lleve comodín', () => {
    const g = giveCards(own(newGame('CC'), { guam: 1 }), 'p1', ['bot', 'bot', 'exploit', 'exploit', 'wild']);
    expect(aiChooseCardSet(g, 'p1')).toHaveLength(3);
    expect(aiStep(g).state).not.toBe(g);
  });

  test('todas las partidas terminan, con cualquier número de jugadores, modo y nivel', () => {
    for (let i = 0; i < 180; i++) {
      const rng = seeded(1000 + i);
      const mode = i % 2 ? 'missions' : 'domination';
      let g = newGame('C'.repeat(2 + (i % 5)), mode, i, { aiDifficulty: (['basic', 'tactical', 'apt'] as const)[i % 3] });
      let steps = 0;
      while (g.screen === 'playing' && steps++ < 20000) {
        const next = aiStep(g, rng).state;
        if (next === g) throw new Error(`Partida ${i} parada en ${g.phase}`);
        g = next;
      }
      expect([i, g.screen, TERRITORY_IDS.every((t) => g.territories[t].bots >= 1)]).toEqual([i, 'gameover', true]);
      expect(g.turnNumber).toBeLessThan(120);
    }
  });
});

test('la probabilidad estimada es estable y crece con los bots', () => {
  expect(estimateBlitzOdds(8, 4)).toEqual(estimateBlitzOdds(8, 4));
  expect(estimateBlitzOdds(1, 4).winProbability).toBe(0);
  expect(estimateBlitzOdds(12, 4).winProbability).toBeGreaterThan(estimateBlitzOdds(5, 4).winProbability);
});

test('solo se abren partidas guardadas en buen estado', () => {
  const g = newGame('HCC', 'missions');
  const copy = () => JSON.parse(JSON.stringify(g)) as GameState;
  expect(isValidSave(copy())).toBe(true);
  expect(isValidSave(null)).toBe(false);
  expect(isValidSave({ ...copy(), players: [{}, {}] as never })).toBe(false);
  expect(isValidSave({ ...copy(), currentPlayerIndex: 9 })).toBe(false);
  const bad = copy();
  bad.territories.paris.bots = -3;
  expect(isValidSave(bad)).toBe(false);
});

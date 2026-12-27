import test from 'node:test';
import assert from 'node:assert/strict';
import { CONTINENTS, CONTINENT_LIST, SEA_CABLES, TERRITORIES, TERRITORY_IDS } from './mapData';
import {
  advancePhase,
  applyCyberEvent,
  calculateReinforcements,
  canFortifyPath,
  checkPlayerVictory,
  confirmConquestMove,
  createDeck,
  createNewGame,
  deployBots,
  executeBlitzCombat,
  executeCombatRound,
  executeFortify,
  getCardTradeBonus,
  getFortifyReachable,
  getInitialBotsPerPlayer,
  isValidCardSet,
  resolveDiceRoll,
  startCombat,
  tradeCardSet,
  undeploySingleBot,
  undoLastDeploy,
} from './rules';
import { aiChooseAttack, aiChooseCardSet, aiChooseDeployTerritory, aiChooseFortify } from './ai';
import { CYBER_EVENTS, NODE_INTEL, TRIVIA_QUESTIONS } from './education';
import { estimateBlitzOdds } from './odds';
import { AIDifficulty, NetworkCard, PlayerConfig, TerritoryId } from './types';

function makeRng(seed = 42): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const sampleConfigs: PlayerConfig[] = [
  { id: 'p1', name: 'RedTeam', colorId: 'red', isAI: false },
  { id: 'p2', name: 'BlueTeam', colorId: 'blue', isAI: true },
  { id: 'p3', name: 'GreenTeam', colorId: 'green', isAI: true },
];

test('map has exactly 42 territories, 6 continents, exact counts and bonuses', () => {
  assert.equal(TERRITORY_IDS.length, 42);
  assert.equal(CONTINENT_LIST.length, 6);
  assert.equal(CONTINENTS.north_america.territories.length, 9);
  assert.equal(CONTINENTS.north_america.bonus, 5);
  assert.equal(CONTINENTS.south_america.territories.length, 4);
  assert.equal(CONTINENTS.south_america.bonus, 2);
  assert.equal(CONTINENTS.europe.territories.length, 7);
  assert.equal(CONTINENTS.europe.bonus, 5);
  assert.equal(CONTINENTS.africa.territories.length, 6);
  assert.equal(CONTINENTS.africa.bonus, 3);
  assert.equal(CONTINENTS.asia.territories.length, 12);
  assert.equal(CONTINENTS.asia.bonus, 7);
  assert.equal(CONTINENTS.oceania.territories.length, 4);
  assert.equal(CONTINENTS.oceania.bonus, 2);

  // Every territory belongs to exactly one continent
  const seen = new Set<string>();
  for (const c of CONTINENT_LIST) {
    for (const tid of c.territories) {
      assert.equal(seen.has(tid), false, `Duplicate territory in continents: ${tid}`);
      seen.add(tid);
      assert.equal(TERRITORIES[tid].continent, c.id);
    }
  }
  assert.equal(seen.size, 42);
});

test('adjacency graph is symmetric, connected, and includes official sea crossings', () => {
  for (const tid of TERRITORY_IDS) {
    for (const nid of TERRITORIES[tid].neighbors) {
      assert.ok(TERRITORIES[nid], `Missing neighbor ${nid} of ${tid}`);
      assert.ok(
        TERRITORIES[nid].neighbors.includes(tid),
        `Asymmetric edge: ${tid} -> ${nid}`
      );
      assert.notEqual(tid, nid, `Self-loop on ${tid}`);
    }
  }

  // BFS full graph connectivity
  const visited = new Set<TerritoryId>([TERRITORY_IDS[0]]);
  const queue: TerritoryId[] = [TERRITORY_IDS[0]];
  while (queue.length > 0) {
    const curr = queue.shift()!;
    for (const n of TERRITORIES[curr].neighbors) {
      if (!visited.has(n)) {
        visited.add(n);
        queue.push(n);
      }
    }
  }
  assert.equal(visited.size, 42, 'World map graph must be fully connected');

  // Key official sea links
  assert.ok(TERRITORIES.alaska.neighbors.includes('kamchatka'));
  assert.ok(TERRITORIES.greenland.neighbors.includes('iceland'));
  assert.ok(TERRITORIES.brazil.neighbors.includes('north_africa'));
  assert.ok(TERRITORIES.western_europe.neighbors.includes('north_africa'));
  assert.ok(TERRITORIES.southern_europe.neighbors.includes('egypt'));
  assert.ok(TERRITORIES.siam.neighbors.includes('indonesia'));
  assert.ok(SEA_CABLES.length >= 15);
});

test('deck creation has 42 territory cards plus 2 Zero-Day wildcards', () => {
  const deck = createDeck(makeRng(7));
  assert.equal(deck.length, 44);
  assert.equal(deck.filter((c) => c.symbol === 'wild').length, 2);
  assert.equal(deck.filter((c) => c.symbol === 'bot').length, 14);
  assert.equal(deck.filter((c) => c.symbol === 'exploit').length, 14);
  assert.equal(deck.filter((c) => c.symbol === 'rootkit').length, 14);
});

test('card trade progression and valid set rules', () => {
  assert.equal(getCardTradeBonus(0), 4);
  assert.equal(getCardTradeBonus(1), 6);
  assert.equal(getCardTradeBonus(2), 8);
  assert.equal(getCardTradeBonus(3), 10);
  assert.equal(getCardTradeBonus(4), 12);
  assert.equal(getCardTradeBonus(5), 15);
  assert.equal(getCardTradeBonus(6), 20);
  assert.equal(getCardTradeBonus(7), 25);

  const mk = (id: string, symbol: NetworkCard['symbol']): NetworkCard => ({
    id,
    territoryId: null,
    territoryName: id,
    symbol,
  });

  assert.equal(isValidCardSet([mk('1', 'bot'), mk('2', 'bot'), mk('3', 'bot')]), true);
  assert.equal(isValidCardSet([mk('1', 'bot'), mk('2', 'exploit'), mk('3', 'rootkit')]), true);
  assert.equal(isValidCardSet([mk('1', 'bot'), mk('2', 'bot'), mk('3', 'wild')]), true);
  assert.equal(isValidCardSet([mk('1', 'bot'), mk('2', 'exploit'), mk('3', 'wild')]), true);
  assert.equal(isValidCardSet([mk('1', 'bot'), mk('2', 'bot'), mk('3', 'exploit')]), false);
});

test('initial bots per player and auto game setup totals match', () => {
  assert.equal(getInitialBotsPerPlayer(2), 40);
  assert.equal(getInitialBotsPerPlayer(3), 35);
  assert.equal(getInitialBotsPerPlayer(4), 30);
  assert.equal(getInitialBotsPerPlayer(5), 25);
  assert.equal(getInitialBotsPerPlayer(6), 20);

  const state = createNewGame(sampleConfigs, 'domination', 'auto', makeRng(1));
  for (const p of state.players) {
    const total = TERRITORY_IDS.filter((t) => state.territories[t].ownerId === p.id).reduce(
      (sum, t) => sum + state.territories[t].bots,
      0
    );
    assert.equal(total, 35);
  }
  assert.equal(state.phase, 'reinforce');
  assert.ok(state.reinforcementsLeft >= 3);
});

test('reinforcement formula computes base minimum 3 plus full continent bonuses', () => {
  const state = createNewGame(sampleConfigs, 'domination', 'auto', makeRng(2));
  // Force p1 to own all of Oceania (4 territories, +2) and nothing else
  for (const tid of TERRITORY_IDS) {
    state.territories[tid].ownerId = CONTINENTS.oceania.territories.includes(tid) ? 'p1' : 'p2';
  }
  const r1 = calculateReinforcements(state.territories, 'p1');
  assert.equal(r1.base, 3);
  assert.equal(r1.continentBonus, 2);
  assert.equal(r1.total, 5);

  // Force p1 to own Asia (12, +7) + South America (4, +2) = 16 -> floor(16/3)=5 + 9 = 14
  for (const tid of TERRITORY_IDS) {
    const inAsia = CONTINENTS.asia.territories.includes(tid);
    const inSA = CONTINENTS.south_america.territories.includes(tid);
    state.territories[tid].ownerId = inAsia || inSA ? 'p1' : 'p2';
  }
  const r2 = calculateReinforcements(state.territories, 'p1');
  assert.equal(r2.base, 5);
  assert.equal(r2.continentBonus, 9);
  assert.equal(r2.total, 14);
});

test('dice resolution sorts descending and ties always favor defender', () => {
  const tie = resolveDiceRoll([5, 3, 2], [5, 1]);
  assert.equal(tie.attackerLosses, 1); // 5 vs 5 -> defender wins
  assert.equal(tie.defenderLosses, 1); // 3 vs 1 -> attacker wins

  const defSweep = resolveDiceRoll([4, 4], [6, 4]);
  assert.equal(defSweep.attackerLosses, 2);
  assert.equal(defSweep.defenderLosses, 0);

  const atkSweep = resolveDiceRoll([6, 5, 1], [5, 4]);
  assert.equal(atkSweep.attackerLosses, 0);
  assert.equal(atkSweep.defenderLosses, 2);
});

test('card trade grants progressive bonus and +2 directly on owned matching territory', () => {
  const state = createNewGame(sampleConfigs, 'domination', 'auto', makeRng(5));
  const ownedTid = TERRITORY_IDS.find((t) => state.territories[t].ownerId === 'p1')!;
  const beforeBots = state.territories[ownedTid].bots;
  const beforeReinf = state.reinforcementsLeft;
  state.players[0].cards = [
    { id: 'c1', territoryId: ownedTid, territoryName: TERRITORIES[ownedTid].shortName, symbol: 'bot' },
    { id: 'c2', territoryId: null, territoryName: 'Zero-Day', symbol: 'wild' },
    { id: 'c3', territoryId: null, territoryName: 'Dummy', symbol: 'exploit' },
  ];
  const res = tradeCardSet(state, 'p1', ['c1', 'c2', 'c3']);
  assert.equal(res.ok, true);
  assert.equal(res.bonus, 4);
  assert.equal(res.state.reinforcementsLeft, beforeReinf + 4);
  assert.equal(res.state.territories[ownedTid].bots, beforeBots + 2);
  assert.equal(res.state.players[0].cards.length, 0);
});

test('combat, blitz conquest, elimination card transfer, and BFS fortification work end-to-end', () => {
  let state = createNewGame(sampleConfigs, 'domination', 'auto', makeRng(9));
  // Make p1 own 40 territories, p2 own 1 (madagascar), p3 own 1 (east_africa)
  for (const tid of TERRITORY_IDS) {
    state.territories[tid] = { ownerId: 'p1', bots: 5 };
  }
  state.territories.south_africa = { ownerId: 'p1', bots: 12 };
  state.territories.madagascar = { ownerId: 'p2', bots: 1 };
  state.territories.east_africa = { ownerId: 'p3', bots: 1 };
  state.players[1].cards = [
    { id: 'stolen_1', territoryId: 'alaska', territoryName: 'Alaska', symbol: 'bot' },
    { id: 'stolen_2', territoryId: 'peru', territoryName: 'Perú', symbol: 'exploit' },
  ];

  // Deploy remaining reinforcements to south_africa and advance to attack
  state = deployBots(state, 'south_africa', state.reinforcementsLeft);
  state = advancePhase(state);
  assert.equal(state.phase, 'attack');

  state = startCombat(state, 'south_africa', 'madagascar');
  assert.ok(state.combat);
  state = executeBlitzCombat(state, makeRng(100));
  assert.ok(state.combat?.conquered);
  assert.equal(state.players[1].eliminated, true);
  assert.equal(state.players[0].cards.length, 2);

  state = confirmConquestMove(state, 5);
  assert.equal(state.combat, null);
  assert.equal(state.territories.madagascar.ownerId, 'p1');
  assert.equal(state.territories.madagascar.bots, 5);

  // BFS Fortify check: alaska -> argentina should be reachable through connected p1 chain
  assert.equal(canFortifyPath(state.territories, 'p1', 'alaska', 'argentina'), true);
  assert.equal(canFortifyPath(state.territories, 'p1', 'alaska', 'east_africa'), false); // p3 owns east_africa
  const reach = getFortifyReachable(state.territories, 'p1', 'alaska');
  assert.ok(reach.includes('argentina'));

  // Advance to fortify (draws 1 card because p1 conquered this turn)
  state = advancePhase(state, makeRng(11));
  assert.equal(state.phase, 'fortify');
  assert.equal(state.players[0].cards.length, 3);

  const beforeFrom = state.territories.alaska.bots;
  const beforeTo = state.territories.argentina.bots;
  state = executeFortify(state, 'alaska', 'argentina', 2);
  assert.equal(state.territories.alaska.bots, beforeFrom - 2);
  assert.equal(state.territories.argentina.bots, beforeTo + 2);
  assert.equal(state.fortifyUsed, true);

  // End turn skips eliminated p2 and goes to p3
  state = advancePhase(state);
  assert.equal(state.currentPlayerIndex, 2);
  assert.equal(state.phase, 'reinforce');
});

test('secret mission generation and victory check', () => {
  const state = createNewGame(sampleConfigs, 'missions', 'auto', makeRng(21));
  for (const p of state.players) {
    assert.ok(p.mission);
    if (p.mission?.type === 'eliminate_player') {
      assert.notEqual(p.mission.targetPlayerId, p.id);
    }
  }

  // Test 24 territories victory
  state.players[0].mission = {
    id: 'm_24',
    type: 'territories_24',
    title: 'Propagación Masiva',
    description: '24 nodos',
  };
  TERRITORY_IDS.forEach((tid, idx) => {
    state.territories[tid].ownerId = idx < 24 ? 'p1' : 'p2';
  });
  const vic = checkPlayerVictory(state, 'p1');
  assert.equal(vic.won, true);

  // Test 18 territories with >=2 bots
  state.players[0].mission = {
    id: 'm_18_2',
    type: 'territories_18_2',
    title: 'Fortalezas',
    description: '18x2',
  };
  TERRITORY_IDS.forEach((tid, idx) => {
    state.territories[tid] = {
      ownerId: idx < 18 ? 'p1' : 'p2',
      bots: idx < 16 ? 2 : 1,
    };
  });
  assert.equal(checkPlayerVictory(state, 'p1').won, false);
  state.territories[TERRITORY_IDS[16]].bots = 2;
  state.territories[TERRITORY_IDS[17]].bots = 2;
  assert.equal(checkPlayerVictory(state, 'p1').won, true);
});

test('AI helper functions return valid legal actions', () => {
  const state = createNewGame(sampleConfigs, 'domination', 'auto', makeRng(33));
  state.players[1].cards = [
    { id: 'a1', territoryId: null, territoryName: '1', symbol: 'bot' },
    { id: 'a2', territoryId: null, territoryName: '2', symbol: 'exploit' },
    { id: 'a3', territoryId: null, territoryName: '3', symbol: 'rootkit' },
  ];
  const cardChoice = aiChooseCardSet(state, 'p2');
  assert.equal(cardChoice?.length, 3);

  const deployTarget = aiChooseDeployTerritory(state, 'p2');
  assert.ok(deployTarget);
  assert.equal(state.territories[deployTarget!].ownerId, 'p2');

  // Give p2 huge stack on border
  const border = TERRITORY_IDS.find(
    (t) =>
      state.territories[t].ownerId === 'p2' &&
      TERRITORIES[t].neighbors.some((n) => state.territories[n].ownerId !== 'p2')
  )!;
  state.territories[border].bots = 20;
  const atk = aiChooseAttack(state, 'p2');
  assert.ok(atk);
  assert.equal(state.territories[atk!.fromId].ownerId, 'p2');
  assert.notEqual(state.territories[atk!.toId].ownerId, 'p2');

  const fort = aiChooseFortify(state, 'p2');
  if (fort) {
    assert.equal(canFortifyPath(state.territories, 'p2', fort.fromId, fort.toId), true);
  }
});

test('combat round with manual rng respects dice counts and never leaves 0 bots on attacker', () => {
  let state = createNewGame(sampleConfigs, 'domination', 'auto', makeRng(15));
  state.territories.alaska = { ownerId: 'p1', bots: 3 };
  state.territories.alberta = { ownerId: 'p2', bots: 2 };
  state.phase = 'attack';
  state = startCombat(state, 'alaska', 'alberta');
  // attacker max dice = min(3, 3-1) = 2
  assert.equal(state.combat?.attackerDiceCount, 2);
  // rng always returns 0.0 -> rolls all 1s -> ties favor defender -> attacker loses 2 bots
  state = executeCombatRound(state, 2, () => 0);
  assert.equal(state.territories.alaska.bots, 1);
  assert.equal(state.territories.alberta.bots, 2);
  assert.equal(state.combat?.conquered, false);
});

test('estimateBlitzOdds handles edge cases, determinism, and win probability bounds', () => {
  assert.equal(estimateBlitzOdds(1, 2).winProbability, 0);
  assert.equal(estimateBlitzOdds(4, 0).winProbability, 100);

  const a = estimateBlitzOdds(12, 3, 400, makeRng(77));
  const b = estimateBlitzOdds(12, 3, 400, makeRng(77));
  assert.deepEqual(a, b);
  assert.ok(a.winProbability > 85, `Expected high win prob, got ${a.winProbability}`);

  const low = estimateBlitzOdds(3, 12, 400, makeRng(77));
  assert.ok(low.winProbability < 25, `Expected low win prob, got ${low.winProbability}`);
});

test('undoLastDeploy and undeploySingleBot restore reinforcements without dropping below 1 bot', () => {
  let state = createNewGame(sampleConfigs, 'domination', 'auto', makeRng(50));
  const tid = TERRITORY_IDS.find((t) => state.territories[t].ownerId === 'p1')!;
  const startBots = state.territories[tid].bots;
  const startReinf = state.reinforcementsLeft;

  state = deployBots(state, tid, Math.min(3, startReinf));
  const placed = Math.min(3, startReinf);
  assert.equal(state.territories[tid].bots, startBots + placed);
  assert.equal(state.reinforcementsLeft, startReinf - placed);

  state = undeploySingleBot(state, tid);
  assert.equal(state.territories[tid].bots, startBots + placed - 1);
  assert.equal(state.reinforcementsLeft, startReinf - placed + 1);

  state = undoLastDeploy(state);
  assert.equal(state.territories[tid].bots, startBots);
  assert.equal(state.reinforcementsLeft, startReinf);

  // Calling undo when history is empty is a safe no-op
  const unchanged = undoLastDeploy(state);
  assert.equal(unchanged.reinforcementsLeft, startReinf);
});

test('applyCyberEvent applies each global event type cleanly', () => {
  for (const ev of CYBER_EVENTS) {
    const base = createNewGame(sampleConfigs, 'domination', 'auto', makeRng(12));
    // Give p1 all of Oceania so bonus_continent_holder triggers deterministically
    for (const tid of CONTINENTS.oceania.territories) {
      base.territories[tid].ownerId = 'p1';
      base.territories[tid].bots = 1;
    }
    const beforeTotal = TERRITORY_IDS.reduce((s, t) => s + base.territories[t].bots, 0);
    const next = applyCyberEvent(base, ev, makeRng(12));
    const afterTotal = TERRITORY_IDS.reduce((s, t) => s + next.territories[t].bots, 0);
    assert.equal(next.activeEventId, ev.id);
    if (ev.effectType === 'bonus_current') {
      assert.equal(next.reinforcementsLeft, base.reinforcementsLeft + ev.amount);
    } else {
      assert.ok(afterTotal >= beforeTotal, `Event ${ev.id} should not destroy bots`);
    }
  }
});

test('NODE_INTEL covers all 42 territories and trivia entries are valid', () => {
  for (const tid of TERRITORY_IDS) {
    const intel = NODE_INTEL[tid];
    assert.ok(intel, `Missing NODE_INTEL for ${tid}`);
    assert.ok(intel.keyHub.length > 0);
    assert.ok(intel.fact.length > 0);
    assert.ok(intel.defenseTip.length > 0);
  }
  assert.ok(TRIVIA_QUESTIONS.length >= 10);
  for (const q of TRIVIA_QUESTIONS) {
    assert.equal(q.options.length, 4);
    assert.ok(q.correctIndex >= 0 && q.correctIndex < 4);
  }
});

test('AI works validly across basic, tactical, and apt difficulty modes', () => {
  const diffs: AIDifficulty[] = ['basic', 'tactical', 'apt'];
  for (const diff of diffs) {
    const state = createNewGame(sampleConfigs, 'domination', 'auto', makeRng(33), {
      aiDifficulty: diff,
      educationalMode: true,
      colorblindMode: false,
    });
    assert.equal(state.aiDifficulty, diff);
    const deploy = aiChooseDeployTerritory(state, 'p2');
    assert.ok(deploy);
    assert.equal(state.territories[deploy!].ownerId, 'p2');

    const border = TERRITORY_IDS.find(
      (t) =>
        state.territories[t].ownerId === 'p2' &&
        TERRITORIES[t].neighbors.some((n) => state.territories[n].ownerId !== 'p2')
    )!;
    state.territories[border].bots = 18;
    const atk = aiChooseAttack(state, 'p2');
    assert.ok(atk);
    assert.equal(state.territories[atk!.fromId].ownerId, 'p2');
    assert.notEqual(state.territories[atk!.toId].ownerId, 'p2');
  }
});

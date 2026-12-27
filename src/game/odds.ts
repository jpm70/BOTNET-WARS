import { resolveDiceRoll, RngFn, rollDie } from './rules';

export interface BlitzOddsResult {
  winProbability: number; // 0..100
  avgAtkRemainingOnWin: number;
  avgDefRemainingOnLoss: number;
  trials: number;
}

/**
 * Fast deterministic Monte Carlo estimator for official Risk Blitz odds.
 * Runs cleanly in < 2ms client-side for 1,200 trials.
 */
export function estimateBlitzOdds(
  attackerBots: number,
  defenderBots: number,
  trials = 1200,
  rng?: RngFn
): BlitzOddsResult {
  if (attackerBots < 2) {
    return {
      winProbability: 0,
      avgAtkRemainingOnWin: 0,
      avgDefRemainingOnLoss: defenderBots,
      trials: 0,
    };
  }
  if (defenderBots <= 0) {
    return {
      winProbability: 100,
      avgAtkRemainingOnWin: attackerBots,
      avgDefRemainingOnLoss: 0,
      trials: 0,
    };
  }

  // Default fast pseudo-RNG so UI renders stable numbers for the same troop pair
  let seed = (attackerBots * 73856093) ^ (defenderBots * 19349663) ^ 0x5f3759df;
  const rand: RngFn =
    rng ??
    (() => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    });

  let wins = 0;
  let sumAtkLeft = 0;
  let sumDefLeft = 0;

  for (let i = 0; i < trials; i++) {
    let atk = attackerBots;
    let def = defenderBots;
    while (atk >= 2 && def >= 1) {
      const aDiceCount = Math.min(3, atk - 1);
      const dDiceCount = Math.min(2, def);
      const aDice: number[] = [];
      const dDice: number[] = [];
      for (let a = 0; a < aDiceCount; a++) aDice.push(rollDie(rand));
      for (let d = 0; d < dDiceCount; d++) dDice.push(rollDie(rand));
      const res = resolveDiceRoll(aDice, dDice);
      atk -= res.attackerLosses;
      def -= res.defenderLosses;
    }
    if (def <= 0) {
      wins++;
      sumAtkLeft += atk;
    } else {
      sumDefLeft += def;
    }
  }

  const winProbability = (wins / trials) * 100;
  return {
    winProbability,
    avgAtkRemainingOnWin: wins > 0 ? sumAtkLeft / wins : 0,
    avgDefRemainingOnLoss: trials - wins > 0 ? sumDefLeft / (trials - wins) : 0,
    trials,
  };
}

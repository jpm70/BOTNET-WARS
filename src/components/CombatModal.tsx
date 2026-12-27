import React, { useEffect, useMemo, useState } from 'react';
import { Shield, Swords, TrendingUp, Zap } from 'lucide-react';
import { CONTINENTS, TERRITORIES } from '../game/mapData';
import { estimateBlitzOdds } from '../game/odds';
import { GameState } from '../game/types';
import { DiceFace } from './DiceFace';

interface CombatModalProps {
  game: GameState;
  onSelectDice: (count: number) => void;
  onRoll: () => void;
  onBlitz: () => void;
  onConfirmMove: (amount: number) => void;
  onClose: () => void;
}

export const CombatModal: React.FC<CombatModalProps> = ({
  game,
  onSelectDice,
  onRoll,
  onBlitz,
  onConfirmMove,
  onClose,
}) => {
  const combat = game.combat;
  const [moveAmount, setMoveAmount] = useState<number>(1);

  useEffect(() => {
    if (combat?.conquered) {
      setMoveAmount(combat.maxMoveBots);
    }
  }, [combat?.conquered, combat?.maxMoveBots]);

  if (!combat) return null;

  const fromDef = TERRITORIES[combat.fromId];
  const toDef = TERRITORIES[combat.toId];
  const fromState = game.territories[combat.fromId];
  const toState = game.territories[combat.toId];
  const attacker = game.players.find((p) => p.id === combat.attackerId)!;
  const defender = game.players.find((p) => p.id === combat.defenderId)!;

  const maxAtkDice = Math.min(3, Math.max(0, fromState.bots - 1));
  const maxDefDice = Math.min(2, Math.max(0, toState.bots));
  const canAttackAgain = !combat.conquered && fromState.bots >= 2 && toState.bots >= 1;

  const blitzOdds = useMemo(
    () => estimateBlitzOdds(fromState.bots, toState.bots, 1000),
    [fromState.bots, toState.bots]
  );

  const totalPool = fromState.bots + toState.bots;
  const safeMaxMove = Math.max(combat.minMoveBots, Math.min(combat.maxMoveBots, totalPool - 1));
  const safeMinMove = Math.min(combat.minMoveBots, safeMaxMove);
  const eliminatedPlayer = combat.eliminatedPlayerId
    ? game.players.find((p) => p.id === combat.eliminatedPlayerId)
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="combat-title"
    >
      <div className="w-full max-w-xl bg-[#0c1626] border border-slate-700/80 rounded-xl shadow-2xl overflow-hidden animate-panel-in">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 bg-[#08101c]">
          <div className="flex items-center gap-2.5">
            <Swords className="w-5 h-5 text-red-400" />
            <h2 id="combat-title" className="font-display text-xl font-bold tracking-wide text-slate-100">
              {combat.conquered ? 'Nodo Vulnerado' : 'Combate de Intrusión'}
            </h2>
          </div>
          <span className="text-xs font-mono text-slate-400 tabular-nums">
            Ronda {combat.roundsFought}
          </span>
        </div>

        {/* Combatants Strip */}
        <div className="grid grid-cols-2 divide-x divide-slate-800 border-b border-slate-800">
          <div className="p-4 flex flex-col items-center text-center bg-red-950/15">
            <span className="text-[11px] font-semibold text-red-300">
              {combat.conquered ? 'Origen' : 'Atacante'}
            </span>
            <span className="font-display text-lg font-bold text-white mt-0.5 leading-tight">
              {fromDef.shortName}
            </span>
            <span className="text-xs font-medium mt-0.5" style={{ color: attacker.lightColor }}>
              {attacker.name}
            </span>
            <div className="font-mono text-3xl font-bold text-white tabular-nums mt-2">
              {combat.conquered ? totalPool - moveAmount : fromState.bots}
            </div>
            <span className="text-[11px] text-slate-400">
              {combat.conquered ? 'permanecen aquí' : 'bots disponibles'}
            </span>
          </div>

          <div className="p-4 flex flex-col items-center text-center bg-blue-950/15">
            <span className="text-[11px] font-semibold text-blue-300">
              {combat.conquered ? 'Capturado' : 'Defensor'}
            </span>
            <span className="font-display text-lg font-bold text-white mt-0.5 leading-tight">
              {toDef.shortName}
            </span>
            <span className="text-xs font-medium mt-0.5" style={{ color: combat.conquered ? attacker.lightColor : defender.lightColor }}>
              {combat.conquered ? attacker.name : defender.name}
            </span>
            <div className="font-mono text-3xl font-bold text-white tabular-nums mt-2">
              {combat.conquered ? moveAmount : toState.bots}
            </div>
            <span className="text-[11px] text-slate-400">
              {combat.conquered ? 'avanzan al nodo' : 'bots defendiendo'}
            </span>
          </div>
        </div>

        {/* Conquest View vs Dice View */}
        {combat.conquered ? (
          <div className="p-6 space-y-5">
            <div className="text-center space-y-1.5">
              <div className="text-emerald-300 font-display text-2xl font-bold">
                ¡{toDef.name} conquistado!
              </div>
              {combat.capturedContinent && (
                <p className="text-sm text-amber-300 font-medium">
                  Control total de {CONTINENTS[combat.capturedContinent].name} (+
                  {CONTINENTS[combat.capturedContinent].bonus} bots/turno)
                </p>
              )}
              {eliminatedPlayer && (
                <p className="text-sm text-red-300 font-medium">
                  {eliminatedPlayer.name} eliminado · {combat.capturedCardsCount} cartas confiscadas
                </p>
              )}
              <p className="text-xs text-slate-400">
                Elige cuántos bots desplegar en el nodo capturado (mínimo {safeMinMove}).
              </p>
            </div>

            <div className="bg-[#08101c] border border-slate-800 rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-300 tabular-nums">
                <span>
                  Quedan en <strong>{fromDef.shortName}</strong>:{' '}
                  <strong className="text-white font-mono">{totalPool - moveAmount}</strong>
                </span>
                <span>
                  Avanzan a <strong>{toDef.shortName}</strong>:{' '}
                  <strong className="text-emerald-300 font-mono">{moveAmount}</strong>
                </span>
              </div>
              <input
                type="range"
                min={safeMinMove}
                max={safeMaxMove}
                value={moveAmount}
                onChange={(e) => setMoveAmount(Number(e.target.value))}
                aria-label="Cantidad de bots a mover al nodo conquistado"
                className="w-full accent-sky-400"
              />
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setMoveAmount(safeMinMove)}
                  className="px-3 py-1 text-xs font-semibold rounded bg-slate-800 text-slate-200 hover:bg-slate-700"
                >
                  Mín ({safeMinMove})
                </button>
                <button
                  type="button"
                  onClick={() => setMoveAmount(Math.floor((safeMinMove + safeMaxMove) / 2))}
                  className="px-3 py-1 text-xs font-semibold rounded bg-slate-800 text-slate-200 hover:bg-slate-700"
                >
                  Mitad
                </button>
                <button
                  type="button"
                  onClick={() => setMoveAmount(safeMaxMove)}
                  className="px-3 py-1 text-xs font-semibold rounded bg-slate-800 text-slate-200 hover:bg-slate-700"
                >
                  Máx ({safeMaxMove})
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onConfirmMove(moveAmount)}
              className="w-full py-2.5 text-sm font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors"
            >
              Confirmar avance ({moveAmount} bots)
            </button>
          </div>
        ) : (
          <div className="p-5 space-y-5">
            {/* Dice Selection */}
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-xs font-medium text-slate-300 mb-1.5">
                  Dados de ataque (máx. {maxAtkDice})
                </div>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3].map((n) => (
                    <button
                      key={n}
                      type="button"
                      disabled={n > maxAtkDice || combat.isRolling}
                      onClick={() => onSelectDice(n)}
                      className={`w-10 h-9 rounded-md font-mono text-sm font-bold border transition-colors ${
                        combat.attackerDiceCount === n
                          ? 'bg-red-600 border-red-300 text-white'
                          : 'bg-[#08101c] border-slate-700 text-slate-300 hover:border-red-400 disabled:opacity-30'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs font-medium text-slate-300 mb-1.5">
                  Defensa automática
                </div>
                <div className="inline-flex items-center gap-1.5 text-xs font-mono text-blue-300 bg-blue-950/50 border border-blue-800/60 px-3 py-1.5 rounded-md">
                  <Shield className="w-3.5 h-3.5" />
                  <span>{maxDefDice} {maxDefDice === 1 ? 'dado' : 'dados'}</span>
                </div>
              </div>
            </div>

            {/* Last Roll Visualization */}
            <div className="bg-[#08101c] border border-slate-800 rounded-lg p-4 min-h-[112px] flex flex-col items-center justify-center">
              {combat.lastRoll ? (
                <div className="w-full space-y-3">
                  <div className="flex items-center justify-around gap-4">
                    <div className="flex items-start gap-2.5">
                      {combat.lastRoll.attackerDice.map((val, i) => {
                        const comp = combat.lastRoll!.comparisons[i];
                        return (
                          <div key={`atk-${i}`} className="flex flex-col items-center gap-1">
                            <DiceFace
                              value={val}
                              variant="attack"
                              rolling={combat.isRolling}
                              won={comp?.atkWon ?? null}
                            />
                            <span
                              className={`text-[10px] font-mono font-bold tabular-nums ${
                                comp ? (comp.atkWon ? 'text-emerald-300' : 'text-red-400') : 'text-slate-500'
                              }`}
                            >
                              {comp ? (comp.atkWon ? `${val} ✓` : `${val} ✕`) : val}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                    <span className="font-display text-sm font-bold text-slate-500 mt-4">VS</span>
                    <div className="flex items-start gap-2.5">
                      {combat.lastRoll.defenderDice.map((val, i) => {
                        const comp = combat.lastRoll!.comparisons[i];
                        const defWon = comp ? !comp.atkWon : null;
                        return (
                          <div key={`def-${i}`} className="flex flex-col items-center gap-1">
                            <DiceFace
                              value={val}
                              variant="defense"
                              rolling={combat.isRolling}
                              won={defWon}
                            />
                            <span
                              className={`text-[10px] font-mono font-bold tabular-nums ${
                                comp ? (defWon ? 'text-emerald-300' : 'text-blue-300/70') : 'text-slate-500'
                              }`}
                            >
                              {comp ? (defWon ? `${val} ✓` : `${val} ✕`) : val}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <div className="flex items-center justify-center gap-4 text-xs tabular-nums">
                    <span className="text-red-300 font-semibold">
                      Atacante -{combat.lastRoll.attackerLosses} {combat.lastRoll.attackerLosses === 1 ? 'bot' : 'bots'}
                    </span>
                    <span aria-hidden="true" className="text-slate-600">·</span>
                    <span className="text-blue-300 font-semibold">
                      Defensor -{combat.lastRoll.defenderLosses} {combat.lastRoll.defenderLosses === 1 ? 'bot' : 'bots'}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="text-center text-xs text-slate-400">
                  Los empates favorecen siempre al defensor. Elige dados y lanza la intrusión.
                </div>
              )}
            </div>

            {/* Totals when multiple rounds fought */}
            {combat.roundsFought > 0 && (
              <div className="text-center text-[11px] text-slate-400 tabular-nums">
                Bajas acumuladas · Atacante: <span className="text-red-300">-{combat.totalAtkLost}</span> · Defensor:{' '}
                <span className="text-blue-300">-{combat.totalDefLost}</span>
              </div>
            )}

            {/* Blitz Probability Forecast */}
            {canAttackAgain && (
              <div className="flex items-center justify-between gap-3 px-3.5 py-2 rounded-lg bg-[#08101c] border border-slate-800 text-xs tabular-nums">
                <div className="flex items-center gap-2 text-slate-300">
                  <TrendingUp className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>Probabilidad Blitz:</span>
                  <strong
                    className={`font-mono ${
                      blitzOdds.winProbability >= 65
                        ? 'text-emerald-300'
                        : blitzOdds.winProbability >= 38
                        ? 'text-amber-300'
                        : 'text-red-300'
                    }`}
                  >
                    {blitzOdds.winProbability.toFixed(0)}%
                  </strong>
                </div>
                {blitzOdds.winProbability > 5 && (
                  <span className="text-[11px] text-slate-400">
                    Media si ganas: <strong className="text-slate-200 font-mono">{Math.round(blitzOdds.avgAtkRemainingOnWin)}</strong> bots
                  </span>
                )}
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                disabled={combat.isRolling}
                className="px-4 py-2.5 text-sm font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors"
              >
                {canAttackAgain ? 'Retirarse' : 'Cerrar'}
              </button>
              <button
                type="button"
                onClick={onRoll}
                disabled={!canAttackAgain || combat.isRolling}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold text-white bg-red-600 hover:bg-red-500 disabled:opacity-40 rounded-lg transition-colors"
              >
                <Swords className="w-4 h-4" />
                {combat.isRolling ? 'Tirando...' : 'Tirar dados'}
              </button>
              <button
                type="button"
                onClick={onBlitz}
                disabled={!canAttackAgain || combat.isRolling}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 disabled:opacity-40 rounded-lg transition-colors"
              >
                <Zap className="w-4 h-4" />
                Ataque Blitz
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

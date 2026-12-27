import React from 'react';
import { GraduationCap, RotateCcw, Trophy } from 'lucide-react';
import { countPlayerBots, countPlayerTerritories, getPlayerContinents } from '../game/rules';
import { GameState } from '../game/types';

interface VictoryModalProps {
  game: GameState;
  onNewGame: () => void;
  onBackToTitle: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  game,
  onNewGame,
  onBackToTitle,
}) => {
  const winner = game.players.find((p) => p.id === game.winnerId) ?? game.players[0];

  const ranked = [...game.players].sort((a, b) => {
    if (a.id === winner.id) return -1;
    if (b.id === winner.id) return 1;
    return (
      countPlayerTerritories(game.territories, b.id) -
        countPlayerTerritories(game.territories, a.id) ||
      countPlayerBots(game.territories, b.id) - countPlayerBots(game.territories, a.id)
    );
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="victory-title"
    >
      <div className="w-full max-w-lg bg-[#0c1626] border border-slate-700/80 rounded-xl shadow-2xl overflow-hidden animate-panel-in">
        <div
          className="px-6 py-6 text-center border-b border-slate-800"
          style={{
            background: `linear-gradient(180deg, ${winner.darkColor}88 0%, rgba(12,22,38,0.95) 100%)`,
          }}
        >
          <Trophy className="w-12 h-12 mx-auto text-amber-400 mb-2" />
          <h2 id="victory-title" className="font-display text-4xl font-extrabold tracking-wide text-white">
            {winner.name}
          </h2>
          <p className="text-sm text-amber-200 font-medium mt-1">
            {game.winReason || 'Dominio global alcanzado.'}
          </p>
          <div className="flex items-center justify-center gap-6 mt-4 text-xs font-mono text-slate-200 tabular-nums">
            <div>
              <div className="text-xl font-bold text-white">{game.turnNumber}</div>
              <div className="text-slate-400">Turnos</div>
            </div>
            <div>
              <div className="text-xl font-bold text-white">
                {countPlayerTerritories(game.territories, winner.id)}
              </div>
              <div className="text-slate-400">Nodos</div>
            </div>
            <div>
              <div className="text-xl font-bold text-white">
                {countPlayerBots(game.territories, winner.id)}
              </div>
              <div className="text-slate-400">Bots</div>
            </div>
          </div>
        </div>

        <div className="p-5 space-y-3 max-h-64 overflow-y-auto war-scroll">
          <div className="space-y-1.5">
            {ranked.map((p, idx) => (
              <div
                key={p.id}
                className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#08101c] border border-slate-800/80 text-xs tabular-nums"
              >
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-slate-500 w-4">#{idx + 1}</span>
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: p.color }}
                  />
                  <span className="font-semibold text-slate-100">{p.name}</span>
                </div>
                <div className="flex items-center gap-3 font-mono text-slate-300">
                  <span>{countPlayerTerritories(game.territories, p.id)} nodos</span>
                  <span>{countPlayerBots(game.territories, p.id)} bots</span>
                </div>
              </div>
            ))}
          </div>

          <div className="p-3.5 rounded-lg bg-sky-950/35 border border-sky-500/30 space-y-1.5 text-xs">
            <div className="flex items-center gap-1.5 font-semibold text-sky-200">
              <GraduationCap className="w-4 h-4 text-emerald-400" />
              <span>Análisis SOC de la partida</span>
            </div>
            <p className="text-slate-300 leading-snug">
              {getPlayerContinents(game.territories, winner.id).length > 0
                ? `${winner.name} consolidó ${getPlayerContinents(game.territories, winner.id).length} segmento(s) completos de red (segmentación y control perimetral).`
                : 'La partida se resolvió sin monopolio continental prolongado, demostrando la importancia de reducir cuellos de botella.'}
            </p>
            {(game.triviaAttemptedCount ?? 0) > 0 && (
              <p className="text-emerald-300 font-mono text-[11px] tabular-nums">
                Retos SOC acertados: {game.triviaCorrectCount ?? 0} / {game.triviaAttemptedCount ?? 0}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 px-5 py-4 border-t border-slate-800 bg-[#08101c]">
          <button
            type="button"
            onClick={onBackToTitle}
            className="flex-1 py-2.5 text-sm font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors"
          >
            Inicio
          </button>
          <button
            type="button"
            data-start="true"
            onClick={onNewGame}
            className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 text-sm font-bold text-slate-950 bg-sky-400 hover:bg-sky-300 rounded-lg transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            Nueva Partida
          </button>
        </div>
      </div>
    </div>
  );
};

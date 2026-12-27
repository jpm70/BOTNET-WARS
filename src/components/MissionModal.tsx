import React, { useState } from 'react';
import { Eye, EyeOff, Target, X } from 'lucide-react';
import { getMissionProgressText } from '../game/rules';
import { GameState } from '../game/types';

interface MissionModalProps {
  game: GameState;
  onClose: () => void;
}

export const MissionModal: React.FC<MissionModalProps> = ({ game, onClose }) => {
  const player = game.players[game.currentPlayerIndex];
  const [revealed, setRevealed] = useState<boolean>(true);
  const progress = getMissionProgressText(game, player.id);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mission-title"
    >
      <div className="w-full max-w-md bg-[#0c1626] border border-slate-700/80 rounded-xl shadow-2xl overflow-hidden animate-panel-in">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 bg-[#08101c]">
          <div className="flex items-center gap-2">
            <Target className="w-5 h-5 text-amber-400" />
            <h2 id="mission-title" className="font-display text-xl font-bold text-slate-100">
              Misión Secreta
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar misión"
            className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>
              Facción:{' '}
              <strong style={{ color: player.lightColor }}>{player.name}</strong>
            </span>
            <button
              type="button"
              onClick={() => setRevealed((r) => !r)}
              className="inline-flex items-center gap-1.5 text-sky-300 hover:text-sky-200 font-medium"
            >
              {revealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {revealed ? 'Ocultar' : 'Mostrar'}
            </button>
          </div>

          <div className="bg-[#08101c] border border-slate-800 rounded-xl p-5 min-h-[130px] flex flex-col justify-center">
            {revealed ? (
              player.mission ? (
                <div className="space-y-2">
                  <div className="font-display text-2xl font-bold text-amber-300">
                    {player.mission.title}
                  </div>
                  <p className="text-sm text-slate-200 leading-relaxed">
                    {player.mission.description}
                  </p>
                  <div className="pt-2 border-t border-slate-800 text-xs font-mono text-sky-300 tabular-nums">
                    Progreso: {progress}
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="font-display text-2xl font-bold text-sky-300">
                    Dominación Global
                  </div>
                  <p className="text-sm text-slate-200">
                    Conquista los 42 nodos de la red mundial.
                  </p>
                  <div className="pt-2 border-t border-slate-800 text-xs font-mono text-sky-300 tabular-nums">
                    Progreso: {progress}
                  </div>
                </div>
              )
            ) : (
              <div className="text-center text-sm text-slate-500">
                Misión oculta para mantener la confidencialidad en partida local.
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 text-sm font-semibold text-slate-100 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors"
          >
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
};

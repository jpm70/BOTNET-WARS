import React, { useState } from 'react';
import { ArrowRightLeft, X } from 'lucide-react';
import { TERRITORIES } from '../game/mapData';
import { GameState, TerritoryId } from '../game/types';

interface FortifyModalProps {
  game: GameState;
  fromId: TerritoryId;
  toId: TerritoryId;
  onConfirm: (amount: number) => void;
  onCancel: () => void;
}

export const FortifyModal: React.FC<FortifyModalProps> = ({
  game,
  fromId,
  toId,
  onConfirm,
  onCancel,
}) => {
  const fromDef = TERRITORIES[fromId];
  const toDef = TERRITORIES[toId];
  const fromBots = game.territories[fromId].bots;
  const toBots = game.territories[toId].bots;
  const maxMove = Math.max(1, fromBots - 1);
  const [amount, setAmount] = useState<number>(Math.max(1, Math.floor(maxMove / 2)));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="fortify-title"
    >
      <div className="w-full max-w-md bg-[#0c1626] border border-slate-700/80 rounded-xl shadow-2xl overflow-hidden animate-panel-in">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 bg-[#08101c]">
          <div className="flex items-center gap-2">
            <ArrowRightLeft className="w-5 h-5 text-sky-400" />
            <h2 id="fortify-title" className="font-display text-xl font-bold text-slate-100">
              Fortificar Red
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancelar fortificación"
            className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="p-3 rounded-lg bg-[#08101c] border border-slate-800">
              <div className="text-[11px] text-slate-400">Origen</div>
              <div className="font-display text-lg font-bold text-white leading-tight mt-0.5">
                {fromDef.shortName}
              </div>
              <div className="font-mono text-xl font-bold text-amber-300 tabular-nums mt-1">
                {fromBots - amount}
              </div>
              <div className="text-[11px] text-slate-500">quedan</div>
            </div>
            <div className="p-3 rounded-lg bg-[#08101c] border border-slate-800">
              <div className="text-[11px] text-slate-400">Destino (BFS)</div>
              <div className="font-display text-lg font-bold text-white leading-tight mt-0.5">
                {toDef.shortName}
              </div>
              <div className="font-mono text-xl font-bold text-sky-300 tabular-nums mt-1">
                {toBots + amount}
              </div>
              <div className="text-[11px] text-slate-500">total</div>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs text-slate-300 tabular-nums">
              <span>Bots a transferir</span>
              <span className="font-mono font-bold text-sky-300 text-sm">{amount}</span>
            </div>
            <input
              type="range"
              min={1}
              max={maxMove}
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              aria-label="Cantidad de bots a transferir"
              className="w-full accent-sky-400"
            />
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setAmount(1)}
                className="px-3 py-1 text-xs font-semibold rounded bg-slate-800 text-slate-200 hover:bg-slate-700"
              >
                1
              </button>
              <button
                type="button"
                onClick={() => setAmount(Math.max(1, Math.floor(maxMove / 2)))}
                className="px-3 py-1 text-xs font-semibold rounded bg-slate-800 text-slate-200 hover:bg-slate-700"
              >
                Mitad
              </button>
              <button
                type="button"
                onClick={() => setAmount(maxMove)}
                className="px-3 py-1 text-xs font-semibold rounded bg-slate-800 text-slate-200 hover:bg-slate-700"
              >
                Máx ({maxMove})
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 py-2.5 text-sm font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => onConfirm(amount)}
              className="flex-1 py-2.5 text-sm font-bold text-slate-950 bg-sky-400 hover:bg-sky-300 rounded-lg transition-colors"
            >
              Mover {amount} bots
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

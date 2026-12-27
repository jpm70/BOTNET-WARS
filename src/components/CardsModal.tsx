import React, { useMemo, useState } from 'react';
import { Cpu, ShieldAlert, Sparkles, Terminal, X } from 'lucide-react';
import { CARD_EDU_INFO } from '../game/education';
import { findAnyValidCardSet, getCardTradeBonus, isValidCardSet } from '../game/rules';
import { CardSymbol, GameState, NetworkCard } from '../game/types';

interface CardsModalProps {
  game: GameState;
  onTrade: (cardIds: string[]) => void;
  onClose: () => void;
}

const SYMBOL_META: Record<CardSymbol, { label: string; color: string; Icon: React.FC<{ className?: string }> }> = {
  bot: { label: 'Bot', color: '#38bdf8', Icon: Cpu },
  exploit: { label: 'Exploit', color: '#f87171', Icon: ShieldAlert },
  rootkit: { label: 'Rootkit', color: '#c084fc', Icon: Terminal },
  wild: { label: 'Zero-Day', color: '#fbbf24', Icon: Sparkles },
};

export const CardsModal: React.FC<CardsModalProps> = ({ game, onTrade, onClose }) => {
  const player = game.players[game.currentPlayerIndex];
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<string>('');

  const nextBonus = getCardTradeBonus(game.cardSetsTraded);
  const canTradePhase =
    (game.phase === 'reinforce' || game.mustTradeMidTurn) && !player.isAI;
  const forced =
    (game.phase === 'reinforce' && player.cards.length >= 5) ||
    (game.mustTradeMidTurn && player.cards.length >= 5);

  const selectedCards: NetworkCard[] = useMemo(
    () =>
      selectedIds
        .map((id) => player.cards.find((c) => c.id === id))
        .filter((c): c is NetworkCard => Boolean(c)),
    [selectedIds, player.cards]
  );

  const validSelection = selectedCards.length === 3 && isValidCardSet(selectedCards);
  const autoCombo = useMemo(() => findAnyValidCardSet(player.cards), [player.cards]);

  const toggleCard = (id: string) => {
    setFeedback('');
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const handleAutoSelect = () => {
    if (autoCombo) {
      setSelectedIds(autoCombo.map((c) => c.id));
      setFeedback('');
    }
  };

  const handleConfirmTrade = () => {
    if (!validSelection) {
      setFeedback('Elige 3 cartas iguales, 3 distintas o usa un comodín Zero-Day.');
      return;
    }
    onTrade(selectedIds);
    setSelectedIds([]);
  };

  const territoryMatches = selectedCards.filter(
    (c) => c.territoryId && game.territories[c.territoryId].ownerId === player.id
  ).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cards-title"
    >
      <div className="w-full max-w-2xl bg-[#0c1626] border border-slate-700/80 rounded-xl shadow-2xl overflow-hidden animate-panel-in max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 bg-[#08101c]">
          <div>
            <h2 id="cards-title" className="font-display text-2xl font-bold text-slate-100">
              Cartas de Red · {player.name}
            </h2>
            <p className="text-xs text-slate-400 tabular-nums mt-0.5">
              {player.cards.length} cartas en mano · Próximo canje:{' '}
              <strong className="text-amber-300">+{nextBonus} bots</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar cartas"
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto war-scroll space-y-4">
          {forced && (
            <div className="px-4 py-2.5 rounded-lg bg-amber-950/60 border border-amber-500/60 text-xs text-amber-200 font-medium">
              Tienes 5 o más cartas: debes canjear un set obligatoriamente para continuar.
            </div>
          )}

          {!canTradePhase && (
            <div className="px-4 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-400">
              El canje solo está disponible durante la Fase 1 (Despliegue).
            </div>
          )}

          {player.cards.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-400">
              No tienes Cartas de Red todavía. Conquista al menos 1 nodo en tu turno para robar una.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {player.cards.map((card) => {
                  const meta = SYMBOL_META[card.symbol];
                  const edu = CARD_EDU_INFO[card.symbol];
                  const Icon = meta.Icon;
                  const isSelected = selectedIds.includes(card.id);
                  const ownsTerr =
                    card.territoryId !== null && game.territories[card.territoryId].ownerId === player.id;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => toggleCard(card.id)}
                      className={`relative p-3.5 rounded-xl border text-left transition-all ${
                        isSelected
                          ? 'bg-sky-950/70 border-sky-400 ring-2 ring-sky-400/50 -translate-y-0.5'
                          : 'bg-[#08101c] border-slate-700/80 hover:border-slate-500'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <Icon className="w-5 h-5" />
                        <span
                          className="text-[11px] font-mono font-bold uppercase tracking-wide"
                          style={{ color: meta.color }}
                        >
                          {meta.label}
                        </span>
                      </div>
                      <div className="font-display text-lg font-bold text-slate-100 leading-tight">
                        {card.territoryName}
                      </div>
                      <div className="text-[11px] mt-1 text-slate-400">
                        {card.symbol === 'wild'
                          ? 'Comodín válido en cualquier set'
                          : ownsTerr
                          ? 'Nodo propio (+2 bots extra)'
                          : 'Nodo enemigo'}
                      </div>
                      <div className="text-[10px] mt-2 pt-2 border-t border-slate-800/80 text-slate-400 leading-snug line-clamp-2">
                        {edu.realExample}
                      </div>
                    </button>
                  );
                })}
              </div>

              {selectedCards.length > 0 && (
                <div className="p-3.5 rounded-lg bg-[#08101c] border border-slate-800 space-y-1">
                  <div className="text-xs font-bold text-sky-300">
                    {CARD_EDU_INFO[selectedCards[selectedCards.length - 1].symbol].title}
                  </div>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    {CARD_EDU_INFO[selectedCards[selectedCards.length - 1].symbol].summary}
                  </p>
                  <p className="text-[11px] text-emerald-300/90">
                    Mitigación real: {CARD_EDU_INFO[selectedCards[selectedCards.length - 1].symbol].mitigation}
                  </p>
                </div>
              )}
            </div>
          )}

          <div className="text-[11px] text-slate-400 border-t border-slate-800 pt-3">
            Escala oficial de canje: 4, 6, 8, 10, 12, 15, +5 sucesivos. Set válido: 3 iguales, 1 de cada tipo o con comodín Zero-Day.
          </div>

          {feedback && (
            <div className="text-xs text-red-300" role="alert">
              {feedback}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-t border-slate-800 bg-[#08101c]">
          <div className="text-xs text-slate-300 tabular-nums">
            {selectedCards.length}/3 seleccionadas
            {validSelection && territoryMatches > 0 && (
              <span className="text-emerald-300 ml-2">
                (+2 en {territoryMatches} nodo{territoryMatches > 1 ? 's' : ''})
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {canTradePhase && autoCombo && (
              <button
                type="button"
                onClick={handleAutoSelect}
                className="px-3 py-2 text-xs font-semibold text-sky-300 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors"
              >
                Auto-seleccionar
              </button>
            )}
            <button
              type="button"
              onClick={handleConfirmTrade}
              disabled={!canTradePhase || !validSelection}
              className="px-4 py-2 text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 disabled:opacity-35 rounded-lg transition-colors"
            >
              Canjear (+{nextBonus} bots)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

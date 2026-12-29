import React, { useMemo, useState } from 'react';
import { Cpu, ShieldAlert, Sparkles, Swords, Terminal, Zap } from 'lucide-react';
import { aiChooseCardSet } from '../game/ai';
import { CARD_INFO } from '../game/education';
import { REGIONS, TERRITORIES } from '../game/mapData';
import { estimateBlitzOdds } from '../game/odds';
import { getCardTradeBonus, isValidCardSet, mustTradeCards } from '../game/rules';
import type { CardSymbol, GameState, PlayerState, TerritoryId } from '../game/types';
import { btnGhost, btnPrimary, Dialog, Secret } from './Dialog';
import { DiceFace } from './DiceFace';

const bots = (n: number) => `${n} ${n === 1 ? 'bot' : 'bots'}`;

/** Control para elegir cuántos bots se mueven */
const AmountPicker: React.FC<{ min: number; max: number; value: number; label: string; onChange: (n: number) => void }> = ({ min, max, value, label, onChange }) => (
  <div className="space-y-3">
    <input type="range" min={min} max={max} value={value} disabled={min === max} onChange={(e) => onChange(Number(e.target.value))} aria-label={label} className="w-full h-8 accent-sky-400" />
    <div className="flex justify-center gap-2">
      {(
        [
          ['Mínimo', min],
          ['Mitad', Math.floor((min + max) / 2)],
          ['Máximo', max],
        ] as const
      ).map(([t, n]) => (
        <button key={t} type="button" onClick={() => onChange(n)} className="px-3 py-2 text-xs font-semibold rounded bg-slate-800 hover:bg-slate-700">
          {t} ({n})
        </button>
      ))}
    </div>
  </div>
);

const Side: React.FC<{ role: string; name: string; owner: PlayerState; bots: number; note: string }> = ({ role, name, owner, bots: n, note }) => (
  <div className="text-center rounded-lg bg-[#08101c] border border-slate-800 p-3">
    <div className="text-xs text-slate-400">{role}</div>
    <div className="font-display text-lg font-bold leading-tight">{name}</div>
    <div className="text-xs" style={{ color: owner.lightColor }}>
      {owner.name}
    </div>
    <div className="font-mono text-3xl font-bold mt-1">{n}</div>
    <div className="text-xs text-slate-400">{note}</div>
  </div>
);

interface CombatProps {
  game: GameState;
  rolling: boolean;
  onDice: (n: number) => void;
  onRoll: () => void;
  onBlitz: () => void;
  onAdvance: (n: number) => void;
  onClose: () => void;
}

export const CombatModal: React.FC<CombatProps> = (p) => (p.game.combat!.conquered ? <AdvanceStep {...p} /> : <DiceStep {...p} />);

const AdvanceStep: React.FC<CombatProps> = ({ game, onAdvance }) => {
  const c = game.combat!;
  const from = game.territories[c.fromId];
  const total = from.bots + game.territories[c.toId].bots;
  const attacker = game.players.find((x) => x.id === c.attackerId)!;
  const loser = game.players.find((x) => x.id === c.eliminatedPlayerId);
  const [amount, setAmount] = useState(c.maxMoveBots);
  return (
    <Dialog title={`${TERRITORIES[c.toId].name} es tuyo`} subtitle="Elige cuántos bots avanzan" footer={<button type="button" onClick={() => onAdvance(amount)} className={btnPrimary}>Avanzar con {bots(amount)}</button>}>
      {c.lastRoll && (
        <p className="text-sm text-slate-300">
          Última tirada: {c.lastRoll.attackerDice.join(', ')} contra {c.lastRoll.defenderDice.join(', ')}. En total has perdido {bots(c.totalAtkLost)} y la defensa {c.totalDefLost}.
        </p>
      )}
      {c.capturedRegion && (
        <p className="text-amber-300 font-semibold">
          Controlas {REGIONS[c.capturedRegion].name}: +{REGIONS[c.capturedRegion].bonus} bots por turno.
        </p>
      )}
      {loser && (
        <p className="text-red-300 font-semibold">
          {loser.name} queda fuera. Te quedas sus cartas ({c.capturedCardsCount}).
        </p>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Side role="Origen" name={TERRITORIES[c.fromId].name} owner={attacker} bots={total - amount} note="se quedan" />
        <Side role="Destino" name={TERRITORIES[c.toId].name} owner={attacker} bots={amount} note="avanzan" />
      </div>
      <AmountPicker min={c.minMoveBots} max={c.maxMoveBots} value={amount} onChange={setAmount} label="Bots que avanzan" />
    </Dialog>
  );
};

const DiceStep: React.FC<CombatProps> = ({ game, rolling, onDice, onRoll, onBlitz, onClose }) => {
  const c = game.combat!;
  const from = game.territories[c.fromId];
  const to = game.territories[c.toId];
  const owner = (id: string) => game.players.find((x) => x.id === id)!;
  const maxDice = Math.min(3, from.bots - 1);
  const canAttack = from.bots >= 2;
  const odds = useMemo(() => estimateBlitzOdds(from.bots, to.bots, 1000), [from.bots, to.bots]);
  const roll = c.lastRoll;
  return (
    <Dialog
      title={`Ataque a ${TERRITORIES[c.toId].name}`}
      onClose={rolling ? undefined : onClose}
      footer={
        <>
          <button type="button" onClick={onClose} disabled={rolling} className={btnGhost}>{canAttack ? 'Retirarse' : 'Cerrar'}</button>
          <button type="button" onClick={onBlitz} disabled={!canAttack || rolling} className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-bold rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 disabled:opacity-40">
            <Zap className="w-4 h-4" /> Hasta el final
          </button>
          <button type="button" onClick={onRoll} disabled={!canAttack || rolling} className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-bold rounded-lg bg-red-600 hover:bg-red-500 disabled:opacity-40">
            <Swords className="w-4 h-4" /> Tirar dados
          </button>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        <Side role="Ataca" name={TERRITORIES[c.fromId].name} owner={owner(c.attackerId)} bots={from.bots} note="bots" />
        <Side role="Defiende" name={TERRITORIES[c.toId].name} owner={owner(c.defenderId)} bots={to.bots} note="bots" />
      </div>
      <div className="min-h-24 flex flex-col items-center justify-center rounded-lg bg-[#08101c] border border-slate-800 p-3" aria-live="polite">
        {roll ? (
          <>
            <div className="flex items-center gap-4">
              {([['attack', roll.attackerDice], ['defense', roll.defenderDice]] as const).map(([variant, dice]) => (
                <div key={variant} className="space-y-1 text-center text-xs text-slate-300">
                  {variant === 'attack' ? 'Ataque' : 'Defensa'}
                  <div className="flex gap-1.5">
                  {dice.map((v, i) => {
                    const cmp = roll.comparisons[i];
                    return <DiceFace key={i} value={v} variant={variant} size="sm" rolling={rolling} won={cmp ? cmp.atkWon === (variant === 'attack') : null} />;
                  })}
                  </div>
                </div>
              ))}
            </div>
            <p className="text-xs mt-2 text-slate-300">
              El ataque pierde {bots(roll.attackerLosses)} y la defensa {roll.defenderLosses}.
              {c.roundsFought > 1 && ` En total: ${c.totalAtkLost} y ${c.totalDefLost}.`}
            </p>
          </>
        ) : (
          <p className="text-sm text-slate-300 text-center">Se comparan los dados más altos de cada lado. Si empatan, gana la defensa.</p>
        )}
      </div>
      {canAttack ? (
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <div className="flex items-center gap-1.5" role="group" aria-label="Dados de ataque">
            Dados:
            {[1, 2, 3].map((n) => (
              <button key={n} type="button" aria-pressed={c.attackerDiceCount === n} disabled={n > maxDice || rolling} onClick={() => onDice(n)} className={`w-10 h-10 rounded-md font-bold border ${c.attackerDiceCount === n ? 'bg-red-600 border-red-300' : 'bg-[#08101c] border-slate-700 disabled:opacity-30'}`}>
                {n}
              </button>
            ))}
          </div>
          <p>
            Ganar atacando hasta el final: <strong className={odds.winProbability >= 60 ? 'text-emerald-300' : odds.winProbability >= 40 ? 'text-amber-300' : 'text-red-300'}>{Math.min(99, Math.round(odds.winProbability))} %</strong>
          </p>
        </div>
      ) : (
        <p className="text-sm text-amber-300">Solo te queda 1 bot aquí: no puedes seguir atacando.</p>
      )}
    </Dialog>
  );
};

export const FortifyModal: React.FC<{ game: GameState; fromId: TerritoryId; toId: TerritoryId; onConfirm: (n: number) => void; onCancel: () => void }> = ({ game, fromId, toId, onConfirm, onCancel }) => {
  const from = game.territories[fromId].bots;
  const to = game.territories[toId].bots;
  const [amount, setAmount] = useState(from - 1);
  const owner = game.players[game.currentPlayerIndex];
  return (
    <Dialog
      title="Trasladar bots"
      onClose={onCancel}
      footer={
        <>
          <button type="button" onClick={onCancel} className={btnGhost}>Cancelar</button>
          <button type="button" onClick={() => onConfirm(amount)} className={btnPrimary}>Mover {bots(amount)}</button>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        <Side role="Origen" name={TERRITORIES[fromId].name} owner={owner} bots={from - amount} note="se quedan" />
        <Side role="Destino" name={TERRITORIES[toId].name} owner={owner} bots={to + amount} note="en total" />
      </div>
      <AmountPicker min={1} max={from - 1} value={amount} onChange={setAmount} label="Bots que se trasladan" />
    </Dialog>
  );
};

const CARD_LOOK: Record<CardSymbol, { color: string; Icon: React.FC<{ className?: string; style?: React.CSSProperties }> }> = {
  bot: { color: '#38bdf8', Icon: Cpu },
  exploit: { color: '#f87171', Icon: ShieldAlert },
  rootkit: { color: '#c084fc', Icon: Terminal },
  wild: { color: '#fbbf24', Icon: Sparkles },
};

export const CardsModal: React.FC<{ game: GameState; viewer: PlayerState; shared: boolean; onTrade: (ids: string[]) => void; onClose: () => void }> = ({ game, viewer, shared, onTrade, onClose }) => {
  const [picked, setPicked] = useState<string[]>([]);
  const [last, setLast] = useState<CardSymbol | null>(null);
  const canTrade = game.players[game.currentPlayerIndex].id === viewer.id && !game.combat && (game.phase === 'reinforce' || game.mustTradeMidTurn);
  const cards = viewer.cards.filter((c) => picked.includes(c.id));
  const valid = isValidCardSet(cards);
  const auto = aiChooseCardSet(game, viewer.id);
  const bonus = getCardTradeBonus(game.cardSetsTraded);
  const mine = (id: TerritoryId | null) => id !== null && game.territories[id].ownerId === viewer.id;
  const matches = cards.filter((c) => mine(c.territoryId)).length;
  return (
    <Dialog
      title={`Cartas de ${viewer.name}`}
      subtitle={`El próximo canje vale ${bonus} bots. Cada canje de la partida vale más que el anterior.`}
      onClose={onClose}
      wide
      footer={
        <>
          {canTrade && auto && (
            <button type="button" onClick={() => setPicked(auto)} className={btnGhost}>Elegir por mí</button>
          )}
          <button type="button" disabled={!canTrade || !valid} onClick={() => { onTrade(picked); setPicked([]); }} className={btnPrimary}>
            Canjear por {bots(bonus)}
          </button>
        </>
      }
    >
      <Secret player={viewer} shared={shared}>
        {canTrade && mustTradeCards(game) && <p className="p-3 rounded-lg bg-amber-950 border border-amber-500/60 text-sm text-amber-100">Con 5 cartas o más hay que canjear antes de seguir.</p>}
        {viewer.cards.length === 0 ? (
          <p className="text-center text-slate-300 py-6">Todavía no hay cartas. Conquista al menos un nodo en tu turno y te llevas una.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {viewer.cards.map((c) => {
              const { color, Icon } = CARD_LOOK[c.symbol];
              const on = picked.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => {
                    setLast(c.symbol);
                    setPicked(on ? picked.filter((x) => x !== c.id) : [...picked, c.id].slice(-3));
                  }}
                  className={`p-3 rounded-lg border text-left text-sm ${on ? 'bg-sky-950 border-sky-400 ring-2 ring-sky-400/50' : 'bg-[#08101c] border-slate-700 hover:border-slate-500'}`}
                >
                  <span className="flex items-center gap-1.5 font-bold" style={{ color }}>
                    <Icon className="w-4 h-4" /> {CARD_INFO[c.symbol].title}
                  </span>
                  <span className="block mt-1">{c.territoryId ? TERRITORIES[c.territoryId].name : 'Comodín'}</span>
                  {mine(c.territoryId) && <span className="block text-xs text-emerald-300">Es tuyo: +2 bots allí</span>}
                </button>
              );
            })}
          </div>
        )}
        <p className="text-xs text-slate-300">
          Vale cualquier trío igual, uno de cada tipo o un grupo con comodín.
          {!canTrade && viewer.cards.length > 0 && ' Se canjean en tu fase de despliegue.'}
          {valid && matches > 0 && <strong className="text-emerald-300"> Además, +2 bots en {matches === 1 ? 'un nodo tuyo' : `${matches} nodos tuyos`}.</strong>}
        </p>
        {last && (
          <div className="p-3 rounded-lg bg-[#08101c] border border-slate-800 text-sm space-y-1">
            <strong>{CARD_INFO[last].title}</strong>
            <p className="text-slate-300">{CARD_INFO[last].summary} {CARD_INFO[last].example}</p>
            <p className="text-emerald-300">Defensa: {CARD_INFO[last].defense}</p>
          </div>
        )}
      </Secret>
    </Dialog>
  );
};

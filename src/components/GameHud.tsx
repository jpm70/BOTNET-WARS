import React from 'react';
import { BookOpen, ChevronRight, CreditCard, GraduationCap, Home, Target, Undo2, Volume2, VolumeX } from 'lucide-react';
import { LINK_BY_ID, LINKS, REGION_LIST, REGIONS, TERRITORIES } from '../game/mapData';
import { calculateReinforcements, canTakeQuiz, countPlayerBots, countPlayerTerritories, getCardTradeBonus, mustTradeCards } from '../game/rules';
import type { GameState, PlayerState, RegionId, TerritoryId } from '../game/types';
import { FactionBadge } from './FactionShape';

export type DeployStep = 1 | 5 | 'max';

interface GameHudProps {
  game: GameState;
  muted: boolean;
  fastAi: boolean;
  deployStep: DeployStep;
  infoId: TerritoryId | null;
  /** Persona cuyas cartas y misión se pueden mirar ahora, o null */
  viewer: PlayerState | null;
  onDeployStep: (step: DeployStep) => void;
  onUndo: () => void;
  onRemoveBot: (id: TerritoryId) => void;
  onToggleMute: () => void;
  onToggleSpeed: () => void;
  onNextPhase: () => void;
  onCards: () => void;
  onMission: () => void;
  onGlossary: () => void;
  onQuiz: () => void;
  onExit: () => void;
  onHoverRegion: (id: RegionId | null) => void;
}

const PHASES = [
  ['reinforce', '1. Despliegue'],
  ['attack', '2. Ataque'],
  ['fortify', '3. Traslado'],
] as const;

const iconBtn = 'w-9 h-9 inline-flex items-center justify-center rounded-md text-slate-300 hover:text-white hover:bg-slate-800';
const sideBtn = 'inline-flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg text-xs font-semibold border bg-[#08101c] border-slate-700 text-slate-200 hover:border-slate-500 disabled:opacity-40';
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function hint(game: GameState, base: number, regions: number): string {
  if (mustTradeCards(game)) return 'Tienes 5 cartas o más: abre «Cartas» y canjea tres para seguir.';
  if (game.phase === 'setup_deploy') return 'Toca uno de tus nodos para colocar un bot. Os turnáis hasta terminar.';
  if (game.phase === 'reinforce')
    return game.reinforcementsLeft > 0
      ? `Toca tus nodos para repartir los bots (${base} por nodos${regions ? ` y ${regions} por regiones` : ''}).`
      : 'Todo colocado. Puedes deshacer o pasar al ataque.';
  if (game.phase === 'attack') {
    if (game.reinforcementsLeft > 0) return 'Coloca los bots del canje antes de seguir atacando.';
    return game.selectedFrom ? 'Toca un nodo enemigo marcado en ámbar.' : 'Elige un nodo tuyo con 2 bots o más y luego a quién atacar.';
  }
  return game.fortifyUsed ? 'Traslado hecho. Termina el turno.' : 'Opcional: mueve bots una vez entre dos nodos tuyos que estén conectados.';
}

export const GameHud: React.FC<GameHudProps> = (p) => {
  const { game, viewer, infoId } = p;
  const player = game.players[game.currentPlayerIndex];
  const human = !player.isAI;
  const reinf = calculateReinforcements(game.territories, player.id);
  const mustTrade = human && mustTradeCards(game);
  const placing = game.phase === 'setup_deploy' ? (game.setupPool[player.id] ?? 0) : game.reinforcementsLeft;
  const blocked = !mustTrade && (!human || Boolean(game.combat) || game.phase === 'setup_deploy' || placing > 0);
  const nextLabel = !human
    ? 'Juega la CPU…'
    : mustTrade
      ? 'Canjea cartas para seguir'
      : placing > 0
        ? `Coloca ${plural(placing, 'bot', 'bots')}`
        : game.phase === 'reinforce'
          ? 'Pasar al ataque'
          : game.phase === 'attack'
            ? game.conqueredThisTurn
              ? 'Coger carta y pasar al traslado'
              : 'Pasar al traslado'
            : 'Terminar turno';
  const cut = game.cutLink ? LINK_BY_ID.get(game.cutLink) : null;
  const info = infoId ? TERRITORIES[infoId] : null;
  const infoOwner = info ? game.players.find((x) => x.id === game.territories[info.id].ownerId) : null;
  const canRemove = Boolean(info && human && (game.phase === 'reinforce' || game.phase === 'attack') && game.deployHistory.some((h) => h.territoryId === info.id));

  return (
    <aside className="flex-1 landscape:flex-none w-full landscape:w-[300px] xl:landscape:w-[348px] min-h-0 bg-[#0b1322] border-t landscape:border-t-0 landscape:border-l border-slate-800 flex flex-col" aria-label="Panel de juego">
      <div className="flex items-center justify-between pl-3 pr-1.5 py-1 border-b border-slate-800 bg-[#08101c] shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <img src="./logo.png" alt="" className="w-6 h-6" />
          <span className="font-display text-lg font-bold">GhostNodos</span>
          <span className="text-xs text-sky-300 whitespace-nowrap">Ronda {game.turnNumber}</span>
        </div>
        <div className="flex shrink-0">
          <button type="button" onClick={p.onGlossary} aria-label="Glosario" title="Glosario" className={iconBtn}>
            <BookOpen className="w-4 h-4" />
          </button>
          <button type="button" onClick={p.onToggleMute} aria-label={p.muted ? 'Activar sonido' : 'Silenciar'} title={p.muted ? 'Activar sonido' : 'Silenciar'} className={iconBtn}>
            {p.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button type="button" onClick={p.onExit} aria-label="Volver al inicio" title="Volver al inicio (la partida queda guardada)" className={iconBtn}>
            <Home className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto war-scroll divide-y divide-slate-800">
        <section className="p-3 space-y-2.5" aria-label="Turno">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <FactionBadge colorId={player.colorId} color={player.color} size={26} />
              <div className="min-w-0">
                <div className="text-xs text-slate-400">{human ? 'Turno de' : 'Turno de la CPU'}</div>
                <div className="font-display text-xl font-bold leading-tight truncate" style={{ color: player.lightColor }} data-testid="turn">
                  {player.name}
                </div>
              </div>
            </div>
            {placing > 0 && (
              <div className="text-right shrink-0 leading-none">
                <div className="font-mono text-2xl font-bold">+{placing}</div>
                <div className="text-xs text-slate-400 mt-0.5">por colocar</div>
              </div>
            )}
          </div>

          {game.phase !== 'setup_deploy' && (
            <ol className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#08101c] border border-slate-800">
              {PHASES.map(([id, label]) => (
                <li key={id} aria-current={game.phase === id ? 'step' : undefined} className={`py-1 text-center rounded-md text-xs font-semibold ${game.phase === id ? 'bg-sky-500/20 text-sky-200' : 'text-slate-400'}`}>
                  {label}
                </li>
              ))}
            </ol>
          )}

          {human && <p className="text-xs text-slate-300 leading-snug">{hint(game, reinf.base, reinf.regionBonus)}</p>}
          {cut && (
            <p className="text-xs text-red-200 leading-snug bg-red-950/50 border border-red-500/40 rounded-md px-2 py-1.5">
              Enlace averiado esta ronda: {TERRITORIES[cut.from].name} – {TERRITORIES[cut.to].name}.
            </p>
          )}

          {human && (game.phase === 'reinforce' || (game.phase === 'attack' && placing > 0)) && (
            <div className="flex items-center justify-between gap-2">
              <div className="flex gap-1 p-0.5 rounded-md bg-[#08101c] border border-slate-800" role="group" aria-label="Bots por toque">
                {([1, 5, 'max'] as DeployStep[]).map((s) => (
                  <button key={s} type="button" aria-pressed={p.deployStep === s} onClick={() => p.onDeployStep(s)} className={`px-3 py-1.5 rounded text-xs font-bold ${p.deployStep === s ? 'bg-sky-500/25 text-sky-200' : 'text-slate-400 hover:text-slate-200'}`}>
                    {s === 'max' ? 'Todos' : `+${s}`}
                  </button>
                ))}
              </div>
              <button type="button" disabled={game.deployHistory.length === 0} onClick={p.onUndo} className="inline-flex items-center gap-1 px-2.5 py-2 rounded-md text-xs bg-[#08101c] border border-slate-700 hover:border-slate-500 disabled:opacity-35">
                <Undo2 className="w-3 h-3" /> Deshacer
              </button>
            </div>
          )}

          <button type="button" disabled={blocked} onClick={mustTrade ? p.onCards : p.onNextPhase} className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg text-sm font-bold bg-sky-400 hover:bg-sky-300 text-slate-950 disabled:bg-slate-800 disabled:text-slate-400">
            {nextLabel}
            {!blocked && <ChevronRight className="w-4 h-4" />}
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={p.onCards} disabled={!viewer} className={`${sideBtn} ${mustTrade ? '!border-amber-400 !text-amber-200' : ''}`}>
              <CreditCard className="w-3.5 h-3.5" /> Cartas ({viewer?.cards.length ?? '–'})
            </button>
            <button type="button" onClick={p.onMission} disabled={!viewer} className={sideBtn}>
              <Target className="w-3.5 h-3.5 text-amber-400" /> {game.gameMode === 'missions' ? 'Misión' : 'Objetivo'}
            </button>
          </div>
          {canTakeQuiz(game) && (
            <button type="button" onClick={p.onQuiz} className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg text-xs font-semibold bg-emerald-950/60 border border-emerald-500/50 text-emerald-200 hover:bg-emerald-900/60">
              <GraduationCap className="w-4 h-4" /> Reto de ciberseguridad (+1 bot)
            </button>
          )}
          {!human && (
            <button type="button" onClick={p.onToggleSpeed} className={`${sideBtn} w-full`}>
              {p.fastAi ? 'CPU rápida: pasar a normal' : 'CPU normal: pasar a rápida'}
            </button>
          )}
        </section>

        <section className="p-3" aria-label="Ficha del nodo">
          {info && infoOwner ? (
            <div className="space-y-1.5 text-xs leading-snug" data-testid="node-info">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-display text-lg font-bold">{info.name}</h2>
                <span className="text-slate-400">{REGIONS[info.region].name}</span>
              </div>
              <p>
                <span style={{ color: infoOwner.lightColor }} className="font-semibold">
                  {infoOwner.name}
                </span>
                {' · '}
                {plural(game.territories[info.id].bots, 'bot', 'bots')} · {info.role}
              </p>
              {canRemove && (
                <button type="button" onClick={() => p.onRemoveBot(info.id)} className="px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 font-semibold">
                  Quitar 1 bot recién colocado
                </button>
              )}
              <p className="text-slate-300">{info.fact}</p>
              <p className="text-emerald-300">Defensa: {info.tip}</p>
              <p className="text-slate-400">
                Enlaces:{' '}
                {LINKS.filter((l) => l.from === info.id || l.to === info.id)
                  .map((l) => `${TERRITORIES[l.from === info.id ? l.to : l.from].name} (${l.cable ?? 'por tierra'})`)
                  .join(', ')}
                .
              </p>
            </div>
          ) : (
            <p className="text-xs text-slate-400">Señala o toca un nodo para ver su ficha.</p>
          )}
        </section>

        <section className="p-3 space-y-1" aria-label="Facciones">
          <div className="flex justify-between text-xs text-slate-400 mb-1.5">
            <span>Facciones</span>
            <span>nodos · bots · cartas</span>
          </div>
          {game.players.map((x, i) => (
            <div key={x.id} className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded-md text-xs ${x.eliminated ? 'opacity-50' : i === game.currentPlayerIndex ? 'bg-slate-800' : 'bg-[#08101c]'}`}>
              <span className="flex items-center gap-2 min-w-0">
                <FactionBadge colorId={x.colorId} color={x.color} size={16} />
                <span className={`truncate font-medium ${x.eliminated ? 'line-through' : ''}`}>{x.name}</span>
                <span className="text-slate-400 shrink-0">{x.isAI ? 'CPU' : ''}</span>
              </span>
              <span className="font-mono shrink-0 whitespace-pre">
                {String(countPlayerTerritories(game.territories, x.id)).padStart(2)} · {String(countPlayerBots(game.territories, x.id)).padStart(3)} · {x.cards.length}
              </span>
            </div>
          ))}
          <p className="text-xs text-slate-400 pt-1">El próximo canje de cartas vale {getCardTradeBonus(game.cardSetsTraded)} bots.</p>
        </section>

        <details className="p-3 text-xs">
          <summary className="cursor-pointer font-semibold py-1">Bots extra por región completa</summary>
          <ul className="mt-1">
            {REGION_LIST.map((r) => (
              <li key={r.id} onMouseEnter={() => p.onHoverRegion(r.id)} onMouseLeave={() => p.onHoverRegion(null)} className="flex justify-between px-1.5 py-1 rounded hover:bg-slate-800">
                <span>
                  <span style={{ color: r.color }}>■</span> {r.name} ({r.territories.length} nodos)
                </span>
                <span className="font-mono text-emerald-300">+{r.bonus}</span>
              </li>
            ))}
          </ul>
        </details>

        <section className="p-3" aria-label="Registro">
          <h2 className="text-xs text-slate-400 mb-1.5">Registro</h2>
          <ul className="space-y-1">
            {game.logs.slice(0, 20).map((e) => (
              <li key={e.id} className="text-xs leading-snug text-slate-300 border-l-2 pl-2" style={{ borderColor: e.color }}>
                {e.message}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </aside>
  );
};

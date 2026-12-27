import React, { useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  CreditCard,
  Eye,
  GraduationCap,
  Home,
  Layers,
  Target,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CONTINENT_LIST } from '../game/mapData';
import {
  calculateReinforcements,
  countPlayerBots,
  countPlayerTerritories,
  getCardTradeBonus,
} from '../game/rules';
import { ContinentId, GameState, TurnPhase } from '../game/types';

export type DeployStep = 1 | 5 | 'max';

interface GameHudProps {
  game: GameState;
  muted: boolean;
  aiBusy: boolean;
  deployStep: DeployStep;
  canUndoDeploy: boolean;
  canTakeTrivia: boolean;
  onChangeDeployStep: (step: DeployStep) => void;
  onUndoDeploy: () => void;
  onToggleColorblind: () => void;
  onToggleMute: () => void;
  onNextPhase: () => void;
  onOpenCards: () => void;
  onOpenMission: () => void;
  onOpenGlossary: () => void;
  onOpenTrivia: () => void;
  onBackToTitle: () => void;
  onHoverContinent: (cid: ContinentId | null) => void;
}

const PHASE_STEPS: { id: TurnPhase; num: string; label: string }[] = [
  { id: 'reinforce', num: '1', label: 'Despliegue' },
  { id: 'attack', num: '2', label: 'Ataque' },
  { id: 'fortify', num: '3', label: 'Fortificación' },
];

export const GameHud: React.FC<GameHudProps> = ({
  game,
  muted,
  aiBusy,
  deployStep,
  canUndoDeploy,
  canTakeTrivia,
  onChangeDeployStep,
  onUndoDeploy,
  onToggleColorblind,
  onToggleMute,
  onNextPhase,
  onOpenCards,
  onOpenMission,
  onOpenGlossary,
  onOpenTrivia,
  onBackToTitle,
  onHoverContinent,
}) => {
  const [showBonuses, setShowBonuses] = useState<boolean>(false);
  const currentPlayer = game.players[game.currentPlayerIndex];
  const reinfBreakdown = calculateReinforcements(game.territories, currentPlayer.id);
  const nextTradeBonus = getCardTradeBonus(game.cardSetsTraded);

  const mustTradeNow =
    !currentPlayer.isAI &&
    ((game.phase === 'reinforce' && currentPlayer.cards.length >= 5) ||
      (game.mustTradeMidTurn && currentPlayer.cards.length >= 5));

  const nextPhaseDisabled =
    currentPlayer.isAI ||
    aiBusy ||
    Boolean(game.combat) ||
    game.phase === 'setup_deploy' ||
    mustTradeNow ||
    (game.phase === 'reinforce' && game.reinforcementsLeft > 0);

  const nextPhaseLabel =
    game.phase === 'setup_deploy'
      ? `Coloca ${game.setupPool[currentPlayer.id] ?? 0} bots`
      : game.phase === 'reinforce'
      ? mustTradeNow
        ? 'Canje obligatorio'
        : game.reinforcementsLeft > 0
        ? `Despliega ${game.reinforcementsLeft} ${game.reinforcementsLeft === 1 ? 'bot' : 'bots'}`
        : 'Ir a Ataque'
      : game.phase === 'attack'
      ? mustTradeNow
        ? 'Canje obligatorio'
        : game.conqueredThisTurn
        ? 'Robar carta y Fortificar'
        : 'Ir a Fortificación'
      : 'Finalizar Turno';

  return (
    <aside
      className="w-full lg:w-[320px] xl:w-[344px] flex-1 lg:flex-none shrink-0 bg-[#0b1322] border-t lg:border-t-0 lg:border-l border-slate-800 flex flex-col min-h-0 lg:max-h-full overflow-hidden"
      aria-label="Panel táctico de control"
    >
      {/* Top Compact Bar */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-800 bg-[#08101c] shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-display text-lg font-extrabold tracking-wide text-slate-100 whitespace-nowrap">
            BOTNET WARS
          </span>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span className="font-mono text-xs text-sky-300 tabular-nums whitespace-nowrap">
            T{game.turnNumber}
          </span>
        </div>
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenGlossary();
            }}
            aria-label="Abrir Academia SOC y Glosario"
            title="Academia SOC (Glosario)"
            className="w-8 h-8 inline-flex items-center justify-center rounded-md text-sky-300 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <BookOpen className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleColorblind();
            }}
            aria-label={game.colorblindMode ? 'Desactivar patrones accesibles' : 'Activar patrones accesibles'}
            title="Patrones para daltonismo"
            className={`w-8 h-8 inline-flex items-center justify-center rounded-md transition-colors ${
              game.colorblindMode
                ? 'bg-sky-500/25 text-sky-200'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'}
            title={muted ? 'Activar sonido' : 'Silenciar sonido'}
            className="w-8 h-8 inline-flex items-center justify-center rounded-md text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
          >
            {muted ? <VolumeX className="w-4 h-4 text-slate-500" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onBackToTitle}
            aria-label="Volver al inicio"
            title="Menú principal"
            className="w-8 h-8 inline-flex items-center justify-center rounded-md text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <Home className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Scrollable HUD Body */}
      <div className="flex-1 overflow-y-auto war-scroll divide-y divide-slate-800/80">
        {/* Active Turn & Phase */}
        <div className="p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="w-3.5 h-8 rounded-sm shrink-0"
                style={{ backgroundColor: currentPlayer.color }}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <div className="text-[11px] text-slate-400">
                  {currentPlayer.isAI ? 'Turno CPU / IA' : 'Tu turno'}
                </div>
                <div
                  className="font-display text-xl font-bold leading-tight truncate"
                  style={{ color: currentPlayer.lightColor }}
                >
                  {currentPlayer.name}
                </div>
              </div>
            </div>
            {(game.phase === 'reinforce' || game.phase === 'setup_deploy') && (
              <div className="text-right shrink-0">
                <div className="font-mono text-2xl font-bold text-white tabular-nums leading-none">
                  +{game.phase === 'setup_deploy' ? game.setupPool[currentPlayer.id] ?? 0 : game.reinforcementsLeft}
                </div>
                <div className="text-[10px] text-slate-400">bots</div>
              </div>
            )}
          </div>

          {/* 3-Phase Indicator */}
          {game.phase === 'setup_deploy' ? (
            <div className="px-3 py-2 rounded-lg bg-sky-950/50 border border-sky-700/60 text-xs text-sky-200 font-medium">
              Despliegue inicial manual · Haz clic en tus nodos
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#08101c] border border-slate-800">
              {PHASE_STEPS.map((st) => {
                const active = game.phase === st.id;
                return (
                  <div
                    key={st.id}
                    className={`py-1.5 px-1 text-center rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap truncate ${
                      active
                        ? 'bg-sky-500/20 text-sky-200 border border-sky-400/50'
                        : 'text-slate-500'
                    }`}
                  >
                    {st.num}. {st.label}
                  </div>
                );
              })}
            </div>
          )}

          {/* Deploy Increment & Undo Controls */}
          {!currentPlayer.isAI && game.phase === 'reinforce' && (
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1 p-0.5 rounded-md bg-[#08101c] border border-slate-800">
                {([1, 5, 'max'] as DeployStep[]).map((st) => (
                  <button
                    key={String(st)}
                    type="button"
                    onClick={() => onChangeDeployStep(st)}
                    className={`px-2 py-1 rounded text-[11px] font-mono font-bold transition-colors ${
                      deployStep === st
                        ? 'bg-sky-500/25 text-sky-200'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {st === 'max' ? 'Máx' : `+${st}`}
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={!canUndoDeploy}
                onClick={onUndoDeploy}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium bg-[#08101c] border border-slate-700/80 text-slate-200 hover:border-slate-500 disabled:opacity-35 transition-colors"
              >
                <Undo2 className="w-3 h-3" />
                Deshacer
              </button>
            </div>
          )}

          {/* Contextual Hint */}
          {!currentPlayer.isAI && (
            <div className="text-[11px] text-slate-400 leading-snug">
              {game.phase === 'setup_deploy' && 'Haz clic en un nodo propio para asignar 1 bot inicial.'}
              {game.phase === 'reinforce' &&
                (mustTradeNow
                  ? 'Tienes 5+ cartas. Abre "Mis Cartas" y canjea un set.'
                  : game.reinforcementsLeft > 0
                  ? `Base +${reinfBreakdown.base}${reinfBreakdown.continentBonus > 0 ? ` · Cont. +${reinfBreakdown.continentBonus}` : ''}. Clic der. retira 1 bot.`
                  : 'Todos los refuerzos colocados. Avanza a Ataque.')}
              {game.phase === 'attack' &&
                (game.selectedFrom
                  ? 'Pulsa un nodo enemigo resaltado en ámbar para atacar.'
                  : 'Elige un nodo propio con ≥ 2 bots para iniciar intrusión.')}
              {game.phase === 'fortify' &&
                (game.fortifyUsed
                  ? 'Rebalanceo realizado. Pulsa Finalizar Turno.'
                  : 'Opcional: mueve bots entre nodos propios conectados (BFS).')}
            </div>
          )}

          {/* Optional Educational SOC Trivia Button */}
          {!currentPlayer.isAI && game.phase === 'reinforce' && canTakeTrivia && (
            <button
              type="button"
              onClick={onOpenTrivia}
              className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-semibold bg-emerald-950/55 border border-emerald-500/50 text-emerald-200 hover:bg-emerald-900/60 transition-colors"
            >
              <GraduationCap className="w-3.5 h-3.5" />
              Reto SOC (+1 bot extra)
            </button>
          )}

          {/* Primary Action Button */}
          <button
            type="button"
            disabled={nextPhaseDisabled}
            onClick={onNextPhase}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-lg text-sm font-bold transition-colors bg-sky-400 hover:bg-sky-300 text-slate-950 disabled:bg-slate-800 disabled:text-slate-500"
          >
            <span>{currentPlayer.isAI ? 'IA ejecutando turno...' : nextPhaseLabel}</span>
            {!currentPlayer.isAI && !nextPhaseDisabled && <ChevronRight className="w-4 h-4" />}
          </button>

          {/* Cards & Mission Buttons */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onOpenCards}
              className={`inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${
                mustTradeNow
                  ? 'bg-amber-950/70 border-amber-400 text-amber-200 hover:bg-amber-900/70'
                  : 'bg-[#08101c] border-slate-700/80 text-slate-200 hover:border-slate-500'
              }`}
            >
              <CreditCard className="w-3.5 h-3.5 shrink-0" />
              <span>Mis Cartas ({currentPlayer.cards.length})</span>
            </button>
            <button
              type="button"
              onClick={onOpenMission}
              className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-xs font-semibold bg-[#08101c] border border-slate-700/80 text-slate-200 hover:border-slate-500 transition-colors whitespace-nowrap"
            >
              <Target className="w-3.5 h-3.5 shrink-0 text-amber-400" />
              <span>{game.gameMode === 'missions' ? 'Mi Misión' : 'Objetivo'}</span>
            </button>
          </div>
          <div className="text-[10px] text-slate-500 text-center tabular-nums">
            Próximo canje: +{nextTradeBonus} bots · IA:{' '}
            {game.aiDifficulty === 'basic'
              ? 'Básica'
              : game.aiDifficulty === 'apt'
                ? 'APT'
                : 'Táctica'}
          </div>
        </div>

        {/* Collapsible Continent Bonus Table */}
        <div className="px-3.5 py-2.5">
          <button
            type="button"
            onClick={() => setShowBonuses((s) => !s)}
            aria-expanded={showBonuses}
            className="w-full flex items-center justify-between text-xs font-semibold text-slate-200 hover:text-white py-1"
          >
            <span className="inline-flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-sky-400" />
              Bonificaciones por Continente
            </span>
            {showBonuses ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
          </button>

          {showBonuses && (
            <div className="mt-2 space-y-1">
              {CONTINENT_LIST.map((cont) => {
                const ownerCounts = new Map<string, number>();
                for (const tid of cont.territories) {
                  const oid = game.territories[tid].ownerId;
                  ownerCounts.set(oid, (ownerCounts.get(oid) ?? 0) + 1);
                }
                const fullOwnerId =
                  ownerCounts.size === 1
                    ? cont.territories.map((t) => game.territories[t].ownerId)[0]
                    : null;
                const fullOwner = fullOwnerId
                  ? game.players.find((p) => p.id === fullOwnerId)
                  : null;

                return (
                  <div
                    key={cont.id}
                    onMouseEnter={() => onHoverContinent(cont.id)}
                    onMouseLeave={() => onHoverContinent(null)}
                    className="flex items-center justify-between px-2 py-1.5 rounded text-xs hover:bg-slate-800/70 transition-colors cursor-default tabular-nums"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: cont.stroke }}
                      />
                      <span className="text-slate-200 truncate">{cont.name}</span>
                      {fullOwner && (
                        <span
                          className="text-[10px] font-medium truncate"
                          style={{ color: fullOwner.lightColor }}
                        >
                          ({fullOwner.name})
                        </span>
                      )}
                    </div>
                    <span className="font-mono font-bold text-emerald-300 shrink-0 ml-2">
                      +{cont.bonus}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Scoreboard */}
        <div className="p-3.5 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
            <span>Facciones</span>
            <span className="text-[11px] font-normal text-slate-500">Nodos / Bots</span>
          </div>
          <div className="space-y-1.5">
            {game.players.map((p, idx) => {
              const terrs = countPlayerTerritories(game.territories, p.id);
              const bots = countPlayerBots(game.territories, p.id);
              const isCurr = idx === game.currentPlayerIndex;
              return (
                <div
                  key={p.id}
                  className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs tabular-nums transition-colors ${
                    p.eliminated
                      ? 'opacity-40 bg-slate-900/40'
                      : isCurr
                      ? 'bg-slate-800/90 border border-slate-600/80'
                      : 'bg-[#08101c]'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: p.color }}
                    />
                    <span
                      className={`font-medium truncate ${
                        p.eliminated ? 'line-through text-slate-500' : 'text-slate-100'
                      }`}
                    >
                      {p.name}
                    </span>
                    <span className="text-[10px] text-slate-500 shrink-0">
                      {p.isAI ? 'IA' : 'HUM'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 font-mono shrink-0">
                    <span className="text-slate-300">{terrs}</span>
                    <span className="text-slate-600">/</span>
                    <span className="text-white font-bold">{bots}</span>
                    <span className="text-[10px] text-amber-300 w-5 text-right" title="Cartas">
                      {p.cards.length}c
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Compact Combat Log */}
        <div className="p-3.5 space-y-2">
          <div className="text-xs font-semibold text-slate-300">Registro de Combates</div>
          <div className="space-y-1.5 max-h-36 overflow-y-auto war-scroll pr-1">
            {game.logs.slice(0, 20).map((entry) => (
              <div
                key={entry.id}
                className="text-[11px] leading-snug text-slate-300 flex items-start gap-2"
              >
                <span
                  className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0"
                  style={{ backgroundColor: entry.color }}
                  aria-hidden="true"
                />
                <span className="tabular-nums">
                  <span className="font-mono text-slate-500 mr-1">T{entry.turn}</span>
                  {entry.message}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
};

import { useCallback, useEffect, useRef, useState } from 'react';
import { CardsModal, CombatModal, FortifyModal } from './components/ActionModals';
import { DeployStep, GameHud } from './components/GameHud';
import { EventModal, GlossaryModal, MissionModal, QuizModal, VictoryModal } from './components/InfoModals';
import { SetupModal } from './components/SetupModal';
import { TitleOverlay } from './components/TitleOverlay';
import { WorldMap } from './components/WorldMap';
import { aiStep } from './game/ai';
import { CYBER_EVENTS } from './game/education';
import { TERRITORIES } from './game/mapData';
import {
  advancePhase,
  answerQuiz,
  canFortifyPath,
  closeCombatModal,
  confirmConquestMove,
  createNewGame,
  deployBots,
  executeBlitzCombat,
  executeCombatRound,
  executeFortify,
  GameOptions,
  getAttackableTargets,
  mustTradeCards,
  openQuiz,
  startCombat,
  tradeCardSet,
  undeploySingleBot,
  undoLastDeploy,
} from './game/rules';
import { sound } from './game/sound';
import { loadGame, saveGame } from './game/storage';
import type { DeployMode, GameMode, GameState, PlayerConfig, RegionId, TerritoryId } from './game/types';

type Pair = { from: TerritoryId; to: TerritoryId };

/** Sonidos según lo que ha cambiado entre dos estados */
function playEffects(prev: GameState | null, next: GameState): void {
  if (!prev) return;
  if (next.screen === 'gameover' && prev.screen !== 'gameover') return sound.victory();
  const kind = next.nextLogId > prev.nextLogId ? next.logs[0]?.kind : null;
  if (kind === 'region') return sound.regionCapture();
  if (kind === 'conquest' || kind === 'eliminate') return sound.conquest();
  if (kind === 'card') return sound.cardTrade();
  if (kind === 'fortify') return sound.fortify();
  if (kind === 'attack') return (next.combat?.lastRoll?.defenderLosses ?? 0) > 0 ? sound.breachHit() : sound.defenseBlock();
  if (next.quizCorrect > prev.quizCorrect) return sound.cardTrade();
  if (next.reinforcementsLeft < prev.reinforcementsLeft && next.deployHistory.length > prev.deployHistory.length) return sound.deploy();
}

export default function App() {
  const [game, setGame] = useState<GameState | null>(loadGame);
  const [screen, setScreen] = useState<'title' | 'setup' | 'playing'>('title');
  const [modal, setModal] = useState<'cards' | 'mission' | 'glossary' | null>(null);
  const [deployStep, setDeployStep] = useState<DeployStep>(1);
  const [move, setMove] = useState<Pair | null>(null);
  const [rolling, setRolling] = useState(false);
  const [region, setRegion] = useState<RegionId | null>(null);
  const [infoId, setInfoId] = useState<TerritoryId | null>(null);
  const [pulse, setPulse] = useState<TerritoryId | null>(null);
  const [line, setLine] = useState<Pair | null>(null);
  const [fastAi, setFastAi] = useState(false);
  const [muted, setMuted] = useState(() => sound.isMuted());
  const [toast, setToast] = useState<string | null>(null);
  const stateRef = useRef(game);

  /** Único punto por el que cambia la partida: guarda y hace sonar lo que corresponda */
  const update = useCallback((change: (g: GameState) => GameState) => {
    const prev = stateRef.current;
    if (!prev) return;
    const next = change(prev);
    if (next === prev) return;
    stateRef.current = next;
    setGame(next);
    saveGame(next);
    playEffects(prev, next);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    if (!pulse) return;
    const t = setTimeout(() => setPulse(null), 320);
    return () => clearTimeout(t);
  }, [pulse]);

  const player = game?.players[game.currentPlayerIndex] ?? null;
  const humans = game?.players.filter((p) => !p.isAI) ?? [];
  // En el turno de la CPU solo se pueden mirar las cartas propias si juega una única persona
  const viewer = player && !player.isAI ? player : humans.length === 1 ? humans[0] : null;
  const playing = screen === 'playing' && game !== null;
  const event = game?.activeEventId ? CYBER_EVENTS.find((e) => e.id === game.activeEventId) : undefined;
  const finished = game?.screen === 'gameover';

  const resetUi = () => {
    setModal(null);
    setMove(null);
    setLine(null);
    setInfoId(null);
    setDeployStep(1);
    setRolling(false);
  };

  const start = (configs: PlayerConfig[], mode: GameMode, deploy: DeployMode, options: GameOptions) => {
    const next = createNewGame(configs, mode, deploy, Math.random, options);
    stateRef.current = next;
    setGame(next);
    saveGame(next);
    resetUi();
    setScreen('playing');
  };

  const exit = () => {
    resetUi();
    // Una partida terminada ya no se puede continuar
    if (stateRef.current?.screen === 'gameover') {
      stateRef.current = null;
      setGame(null);
    }
    setScreen('title');
  };

  const clickNode = (id: TerritoryId, five: boolean) => {
    const g = stateRef.current;
    if (!g || !player || player.isAI || g.combat || g.screen !== 'playing') return;
    const t = g.territories[id];
    const mine = t.ownerId === player.id;
    if (mustTradeCards(g)) return setModal('cards');

    if (g.phase === 'setup_deploy' || g.reinforcementsLeft > 0) {
      if (!mine) return setToast('Ese nodo no es tuyo.');
      setPulse(id);
      return update((s) => deployBots(s, id, s.phase === 'setup_deploy' ? 1 : five ? 5 : deployStep === 'max' ? s.reinforcementsLeft : deployStep));
    }
    if (g.phase === 'reinforce') return setToast('Ya está todo colocado. Pasa al ataque.');

    if (g.phase === 'attack') {
      if (!mine) {
        if (!g.selectedFrom) return setToast('Elige primero un nodo tuyo con 2 bots o más.');
        const next = startCombat(g, g.selectedFrom, id);
        if (next === g) return setToast(`${TERRITORIES[g.selectedFrom].name} no tiene enlace con ${TERRITORIES[id].name}.`);
        return update(() => next);
      }
      if (g.selectedFrom === id) return update((s) => ({ ...s, selectedFrom: null }));
      if (t.bots < 2) return setToast('Hacen falta 2 bots para atacar desde ahí.');
      if (getAttackableTargets(g.territories, player.id, id, g.cutLink).length === 0) return setToast('Ese nodo no tiene enemigos al lado.');
      sound.click();
      return update((s) => ({ ...s, selectedFrom: id }));
    }

    if (g.fortifyUsed) return setToast('Ya has hecho el traslado de este turno.');
    if (!mine) return setToast('Solo se trasladan bots entre nodos tuyos.');
    if (g.selectedFrom === id) return update((s) => ({ ...s, selectedFrom: null }));
    if (g.selectedFrom && canFortifyPath(g.territories, player.id, g.selectedFrom, id, g.cutLink)) return setMove({ from: g.selectedFrom, to: id });
    if (t.bots < 2) return setToast(g.selectedFrom ? 'No hay camino por nodos tuyos hasta ahí.' : 'Ese nodo solo tiene 1 bot.');
    sound.click();
    update((s) => ({ ...s, selectedFrom: id }));
  };

  const removeBot = (id: TerritoryId) => player && !player.isAI && update((s) => undeploySingleBot(s, id));

  // La tirada espera a la animación. Si se sale antes, no se pierde nada: aún no se ha tirado.
  useEffect(() => {
    if (!rolling) return;
    const t = setTimeout(() => {
      setRolling(false);
      update((s) => executeCombatRound(s));
    }, 300);
    return () => clearTimeout(t);
  }, [rolling, update]);

  // Turno de la CPU: una acción cada vez, y en pausa mientras haya una ventana abierta
  const aiReady = playing && !finished && Boolean(player?.isAI) && !modal && !event;
  useEffect(() => {
    if (!aiReady || !game) return;
    const attacking = game.phase === 'attack';
    const t = setTimeout(
      () => {
        const res = aiStep(stateRef.current!);
        setLine(res.line ?? null);
        if (res.pulse) setPulse(res.pulse);
        update(() => res.state);
      },
      game.phase === 'setup_deploy' ? 60 : fastAi ? 90 : attacking ? 650 : 320
    );
    return () => clearTimeout(t);
  }, [aiReady, game, fastAi, update]);
  useEffect(() => {
    if (!player?.isAI) setLine(null);
  }, [player]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (e.key.toLowerCase() === 'm') return setMuted(sound.toggleMute());
      if (e.key !== 'Escape') return;
      const g = stateRef.current;
      if (modal) setModal(null);
      else if (screen === 'setup') setScreen('title');
      else if (screen !== 'playing' || !g) return;
      else if (move) setMove(null);
      else if (g.activeEventId) update((s) => ({ ...s, activeEventId: null }));
      else if (g.quiz) update((s) => ({ ...s, quiz: null }));
      else if (g.combat && !g.combat.conquered && !rolling) update(closeCombatModal);
      else if (g.selectedFrom) update((s) => ({ ...s, selectedFrom: null }));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modal, screen, move, rolling, update]);

  const shared = humans.length > 1;
  // Una sola ventana a la vez, por orden de importancia
  const dialog = !playing || !game ? null : finished ? (
    <VictoryModal game={game} onNewGame={() => { exit(); setScreen('setup'); }} onExit={exit} />
  ) : modal === 'glossary' ? (
    <GlossaryModal onClose={() => setModal(null)} />
  ) : event ? (
    <EventModal event={event} game={game} onClose={() => update((s) => ({ ...s, activeEventId: null }))} />
  ) : game.combat && player && !player.isAI ? (
    <CombatModal
      game={game}
      rolling={rolling}
      onDice={(n) => update((s) => (s.combat ? { ...s, combat: { ...s.combat, attackerDiceCount: n } } : s))}
      onRoll={() => { sound.diceRoll(); setRolling(true); }}
      onBlitz={() => update((s) => executeBlitzCombat(s))}
      onAdvance={(n) => update((s) => confirmConquestMove(s, n))}
      onClose={() => update(closeCombatModal)}
    />
  ) : game.quiz ? (
    <QuizModal game={game} onAnswer={(o) => update((s) => answerQuiz(s, o))} onClose={() => update((s) => ({ ...s, quiz: null }))} />
  ) : modal === 'cards' && viewer ? (
    <CardsModal
      key={viewer.id}
      game={game}
      viewer={viewer}
      shared={shared}
      onTrade={(ids) => {
        const res = tradeCardSet(stateRef.current!, viewer.id, ids);
        if (!res.ok) return setToast(res.error ?? '');
        update(() => res.state);
        setToast(`Canje hecho: +${res.bonus} bots por colocar.`);
        if (!mustTradeCards(res.state)) setModal(null);
      }}
      onClose={() => setModal(null)}
    />
  ) : modal === 'mission' && viewer ? (
    <MissionModal key={viewer.id} game={game} viewer={viewer} shared={shared} onClose={() => setModal(null)} />
  ) : move ? (
    <FortifyModal
      game={game}
      fromId={move.from}
      toId={move.to}
      onConfirm={(n) => { setPulse(move.to); update((s) => executeFortify(s, move.from, move.to, n)); setMove(null); }}
      onCancel={() => setMove(null)}
    />
  ) : null;

  const saved = game && !finished ? `Guardada: ronda ${game.turnNumber}, ${game.players.length} facciones, ${game.gameMode === 'missions' ? 'misiones secretas' : 'red completa'}.` : null;

  return (
    <>
      <div className="h-dvh flex flex-col landscape:flex-row overflow-hidden" inert={!playing || dialog !== null}>
        <div className={`relative min-w-0 min-h-0 ${playing ? 'h-[46dvh] shrink-0 landscape:h-auto landscape:shrink landscape:flex-1' : 'flex-1'}`}>
          <WorldMap game={playing ? game : null} interactive={playing} highlightedRegion={region} pulseId={pulse} line={line} onNodeClick={clickNode} onNodeRemove={removeBot} onNodeInfo={setInfoId} />
          {playing && line && player?.isAI && (
            <p className="absolute top-2 left-1/2 -translate-x-1/2 pointer-events-none px-3 py-1 rounded-lg bg-[#0c1626] border border-slate-600 text-xs whitespace-nowrap">
              {TERRITORIES[line.from].name} → {TERRITORIES[line.to].name}
            </p>
          )}
        </div>
        {playing && game && (
          <GameHud
            game={game}
            muted={muted}
            fastAi={fastAi}
            deployStep={deployStep}
            infoId={infoId}
            viewer={viewer}
            onDeployStep={setDeployStep}
            onUndo={() => update(undoLastDeploy)}
            onRemoveBot={removeBot}
            onToggleMute={() => setMuted(sound.toggleMute())}
            onToggleSpeed={() => setFastAi((v) => !v)}
            onNextPhase={() => update((s) => advancePhase(s))}
            onCards={() => setModal('cards')}
            onMission={() => setModal('mission')}
            onGlossary={() => setModal('glossary')}
            onQuiz={() => update((s) => openQuiz(s))}
            onExit={exit}
            onHoverRegion={setRegion}
          />
        )}
      </div>

      {screen === 'title' && <TitleOverlay savedSummary={saved} onNewGame={() => setScreen('setup')} onContinue={() => { resetUi(); setScreen('playing'); }} />}
      {screen === 'setup' && <SetupModal hasSave={saved !== null} onStart={start} onCancel={() => setScreen('title')} />}
      {dialog}
      <div role="status" className="fixed z-[60] top-3 inset-x-3 flex justify-center pointer-events-none">
        {toast && playing && <span className="px-4 py-2 rounded-lg bg-[#0c1626] border border-sky-400 text-sm shadow-xl">{toast}</span>}
      </div>
    </>
  );
}

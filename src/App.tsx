import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CardsModal } from './components/CardsModal';
import { CombatModal } from './components/CombatModal';
import { EventModal } from './components/EventModal';
import { FortifyModal } from './components/FortifyModal';
import { DeployStep, GameHud } from './components/GameHud';
import { GlossaryModal } from './components/GlossaryModal';
import { MissionModal } from './components/MissionModal';
import { SetupModal } from './components/SetupModal';
import { TitleOverlay } from './components/TitleOverlay';
import { TriviaModal } from './components/TriviaModal';
import { VictoryModal } from './components/VictoryModal';
import { WorldMap } from './components/WorldMap';
import {
  aiChooseAttack,
  aiChooseCardSet,
  aiChooseDeployTerritory,
  aiChooseFortify,
} from './game/ai';
import { CYBER_EVENTS, TRIVIA_QUESTIONS, TriviaQuestion } from './game/education';
import { CONTINENTS, TERRITORIES } from './game/mapData';
import {
  advancePhase,
  canFortifyPath,
  closeCombatModal,
  confirmConquestMove,
  createNewGame,
  deployBots,
  executeBlitzCombat,
  executeCombatRound,
  executeFortify,
  getAttackableTargets,
  startCombat,
  tradeCardSet,
  undeploySingleBot,
  undoLastDeploy,
} from './game/rules';
import { sound } from './game/sound';
import { loadGameState, saveGameState } from './game/storage';
import {
  AIDifficulty,
  ContinentId,
  DeployMode,
  GameMode,
  GameState,
  PlayerConfig,
  TerritoryId,
} from './game/types';

export default function App() {
  const [savedGame, setSavedGame] = useState<GameState | null>(() => loadGameState());
  const [game, setGame] = useState<GameState | null>(null);
  const [screen, setScreen] = useState<'title' | 'setup' | 'playing' | 'gameover'>('title');

  const [showCards, setShowCards] = useState(false);
  const [showMission, setShowMission] = useState(false);
  const [showGlossary, setShowGlossary] = useState(false);
  const [activeTrivia, setActiveTrivia] = useState<TriviaQuestion | null>(null);
  const [triviaOpen, setTriviaOpen] = useState(false);
  const [deployStep, setDeployStep] = useState<DeployStep>(1);
  const [fortifyPair, setFortifyPair] = useState<{ fromId: TerritoryId; toId: TerritoryId } | null>(null);
  const [highlightedContinent, setHighlightedContinent] = useState<ContinentId | null>(null);
  const [pulseTerritoryId, setPulseTerritoryId] = useState<TerritoryId | null>(null);
  const [aiLine, setAiLine] = useState<{ from: TerritoryId; to: TerritoryId } | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [muted, setMuted] = useState(() => sound.isMuted());
  const [toast, setToast] = useState<string | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const pulseTimerRef = useRef<number | null>(null);
  const gameRef = useRef<GameState | null>(null);
  gameRef.current = game;

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const triggerPulse = useCallback((tid: TerritoryId) => {
    setPulseTerritoryId(tid);
    if (pulseTimerRef.current) window.clearTimeout(pulseTimerRef.current);
    pulseTimerRef.current = window.setTimeout(() => setPulseTerritoryId(null), 350);
  }, []);

  // Sync body[data-state] for accessibility & testing
  useEffect(() => {
    document.body.dataset.state =
      screen === 'gameover' ? 'gameover' : screen === 'playing' ? 'playing' : 'title';
  }, [screen]);

  // Autosave to localStorage
  useEffect(() => {
    if (game && (game.screen === 'playing' || game.screen === 'gameover')) {
      saveGameState(game);
      setSavedGame(game);
    }
  }, [game]);

  // ?autostart=1 support to jump directly into active gameplay
  const autoStartedRef = useRef(false);
  useEffect(() => {
    if (autoStartedRef.current) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      autoStartedRef.current = true;
      const defaultPlayers: PlayerConfig[] = [
        { id: 'p1', name: 'RedTeam', colorId: 'red', isAI: false },
        { id: 'p2', name: 'BlueShield', colorId: 'blue', isAI: true },
        { id: 'p3', name: 'ZeroDay', colorId: 'green', isAI: true },
      ];
      const next = createNewGame(defaultPlayers, 'domination', 'auto', Math.random, {
        aiDifficulty: 'tactical',
        educationalMode: true,
        colorblindMode: false,
      });
      setGame(next);
      setScreen('playing');
    }
  }, []);

  // Start new game from setup modal
  const handleStartGame = useCallback(
    (
      configs: PlayerConfig[],
      gameMode: GameMode,
      deployMode: DeployMode,
      options: { aiDifficulty: AIDifficulty; educationalMode: boolean; colorblindMode: boolean }
    ) => {
      sound.click();
      const next = createNewGame(configs, gameMode, deployMode, Math.random, options);
      setGame(next);
      setScreen('playing');
      setShowCards(false);
      setShowMission(false);
      setShowGlossary(false);
      setTriviaOpen(false);
      setActiveTrivia(null);
      setDeployStep(1);
      setFortifyPair(null);
      setAiLine(null);
      setAiBusy(false);
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      showToast(
        deployMode === 'manual'
          ? 'Despliegue inicial manual activo.'
          : `Turno de ${next.players[0].name}: +${next.reinforcementsLeft} bots.`
      );
    },
    [showToast]
  );

  const handleContinueSaved = useCallback(() => {
    if (!savedGame) return;
    sound.click();
    setGame(savedGame);
    setScreen(savedGame.screen === 'gameover' ? 'gameover' : 'playing');
    setShowCards(false);
    setShowMission(false);
    setShowGlossary(false);
    setTriviaOpen(false);
    setActiveTrivia(null);
    setDeployStep(1);
    setFortifyPair(null);
    setAiLine(null);
    setAiBusy(false);
  }, [savedGame]);

  const handleBackToTitle = useCallback(() => {
    sound.click();
    setScreen('title');
    setShowCards(false);
    setShowMission(false);
    setShowGlossary(false);
    setTriviaOpen(false);
    setActiveTrivia(null);
    setFortifyPair(null);
    setAiLine(null);
    setAiBusy(false);
  }, []);

  // Title Enter/Space handshake & Escape closes modals
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) {
        return;
      }
      if (screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        setScreen('setup');
        return;
      }
      if (e.key === 'Escape') {
        if (triviaOpen) setTriviaOpen(false);
        else if (showGlossary) setShowGlossary(false);
        else if (gameRef.current?.activeEventId) {
          setGame((prev) => (prev ? { ...prev, activeEventId: null } : prev));
        } else if (showCards) setShowCards(false);
        else if (showMission) setShowMission(false);
        else if (fortifyPair) setFortifyPair(null);
        else if (gameRef.current?.combat && !gameRef.current.combat.conquered && !gameRef.current.combat.isRolling) {
          setGame((prev) => (prev ? closeCombatModal(prev) : prev));
        } else if (screen === 'setup') {
          setScreen('title');
        }
      }
      if (e.key === 'm' || e.key === 'M') {
        setMuted(sound.toggleMute());
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, showCards, showMission, showGlossary, triviaOpen, fortifyPair]);

  // Open cards modal automatically when player is forced to trade mid-turn
  useEffect(() => {
    if (!game || screen !== 'playing') return;
    const p = game.players[game.currentPlayerIndex];
    if (!p.isAI && game.mustTradeMidTurn && p.cards.length >= 5 && !game.combat) {
      setShowCards(true);
    }
  }, [game?.mustTradeMidTurn, game?.combat, game?.currentPlayerIndex, game?.players, screen]);

  // Check victory transition
  useEffect(() => {
    if (game && game.screen === 'gameover' && screen !== 'gameover') {
      sound.victory();
      setScreen('gameover');
      setAiLine(null);
      setAiBusy(false);
    }
  }, [game?.screen, screen]);

  // ================= TERRITORY CLICK HANDLER =================
  const handleTerritoryClick = useCallback(
    (id: TerritoryId, shiftKey?: boolean) => {
      if (!game || screen !== 'playing' || game.combat || aiBusy) return;
      const player = game.players[game.currentPlayerIndex];
      if (!player || player.isAI) return;
      const terr = game.territories[id];

      if (game.phase === 'setup_deploy' || game.phase === 'reinforce') {
        if (terr.ownerId !== player.id) {
          showToast('Selecciona uno de tus propios nodos.');
          return;
        }
        if (game.phase === 'reinforce' && game.reinforcementsLeft <= 0) {
          showToast('Ya colocaste todos tus bots. Avanza a Ataque.');
          return;
        }
        if (game.phase === 'reinforce' && player.cards.length >= 5) {
          setShowCards(true);
          showToast('Debes canjear cartas primero (5+ en mano).');
          return;
        }
        const amount =
          game.phase === 'setup_deploy'
            ? 1
            : shiftKey
              ? 5
              : deployStep === 'max'
                ? game.reinforcementsLeft
                : deployStep;
        sound.deploy();
        triggerPulse(id);
        setGame((prev) => (prev ? deployBots(prev, id, amount) : prev));
        return;
      }

      if (game.phase === 'attack') {
        if (game.mustTradeMidTurn && player.cards.length >= 5) {
          setShowCards(true);
          return;
        }
        // Clicking own territory selects it as attacker source (if >=2 bots)
        if (terr.ownerId === player.id) {
          if (game.selectedFrom === id) {
            setGame((prev) => (prev ? { ...prev, selectedFrom: null, selectedTo: null } : prev));
            return;
          }
          if (terr.bots < 2) {
            showToast('Necesitas al menos 2 bots para atacar desde este nodo.');
            return;
          }
          const targets = getAttackableTargets(game.territories, player.id, id);
          if (targets.length === 0) {
            showToast('Este nodo no tiene fronteras enemigas.');
            return;
          }
          sound.click();
          setGame((prev) => (prev ? { ...prev, selectedFrom: id, selectedTo: null } : prev));
          return;
        }

        // Clicking enemy territory initiates combat if valid adjacent target
        if (game.selectedFrom) {
          const validTargets = getAttackableTargets(game.territories, player.id, game.selectedFrom);
          if (validTargets.includes(id)) {
            sound.click();
            setGame((prev) => (prev ? startCombat(prev, prev.selectedFrom!, id) : prev));
          } else {
            showToast('Ese nodo enemigo no es adyacente al nodo seleccionado.');
          }
        } else {
          showToast('Primero selecciona un nodo propio con ≥ 2 bots.');
        }
        return;
      }

      if (game.phase === 'fortify') {
        if (game.fortifyUsed) {
          showToast('Ya realizaste la fortificación de este turno.');
          return;
        }
        if (terr.ownerId !== player.id) {
          showToast('Solo puedes fortificar entre nodos propios.');
          return;
        }
        if (!game.selectedFrom) {
          if (terr.bots < 2) {
            showToast('Necesitas al menos 2 bots para mover tropas.');
            return;
          }
          sound.click();
          setGame((prev) => (prev ? { ...prev, selectedFrom: id } : prev));
          return;
        }
        if (game.selectedFrom === id) {
          setGame((prev) => (prev ? { ...prev, selectedFrom: null } : prev));
          return;
        }
        if (canFortifyPath(game.territories, player.id, game.selectedFrom, id)) {
          sound.click();
          setFortifyPair({ fromId: game.selectedFrom, toId: id });
        } else if (terr.bots >= 2) {
          sound.click();
          setGame((prev) => (prev ? { ...prev, selectedFrom: id } : prev));
          showToast('Sin ruta propia conectada; origen actualizado.');
        } else {
          showToast('No existe una cadena conectada de nodos propios hacia ese destino.');
        }
      }
    },
    [game, screen, aiBusy, deployStep, showToast, triggerPulse]
  );

  const handleTerritoryRightClick = useCallback(
    (id: TerritoryId) => {
      if (!game || screen !== 'playing' || game.combat || aiBusy) return;
      const player = game.players[game.currentPlayerIndex];
      if (!player || player.isAI || game.phase !== 'reinforce') return;
      const next = undeploySingleBot(game, id);
      if (next !== game) {
        sound.click();
        setGame(next);
      }
    },
    [game, screen, aiBusy]
  );

  const handleUndoDeploy = useCallback(() => {
    setGame((prev) => {
      if (!prev) return prev;
      const next = undoLastDeploy(prev);
      if (next !== prev) {
        sound.click();
        showToast('Último despliegue deshecho.');
      }
      return next;
    });
  }, [showToast]);

  const handleToggleColorblind = useCallback(() => {
    sound.click();
    setGame((prev) => (prev ? { ...prev, colorblindMode: !prev.colorblindMode } : prev));
  }, []);

  const handleOpenTrivia = useCallback(() => {
    const curr = gameRef.current;
    if (!curr) return;
    const player = curr.players[curr.currentPlayerIndex];
    if (!player || player.isAI || curr.phase !== 'reinforce') return;
    const usedKey = `${curr.turnNumber}-${player.id}`;
    if ((curr.triviaUsedKeys ?? []).includes(usedKey)) return;

    const attempted = curr.triviaAttemptedCount ?? 0;
    const q = TRIVIA_QUESTIONS[attempted % TRIVIA_QUESTIONS.length];
    sound.click();
    setActiveTrivia(q);
    setTriviaOpen(true);
  }, []);

  const handleTriviaComplete = useCallback(
    (correct: boolean) => {
      setGame((prev) => {
        if (!prev) return prev;
        const player = prev.players[prev.currentPlayerIndex];
        if (!player) return prev;
        const usedKey = `${prev.turnNumber}-${player.id}`;
        const prevKeys = prev.triviaUsedKeys ?? [];
        if (prevKeys.includes(usedKey)) return prev;

        const nextReinforce = prev.reinforcementsLeft + (correct ? 1 : 0);
        const logEntry = {
          id: prev.nextLogId,
          turn: prev.turnNumber,
          color: correct ? '#34d399' : '#fbbf24',
          message: correct
            ? `${player.name} superó el Reto SOC (+1 bot extra).`
            : `${player.name} completó el Reto SOC.`,
          kind: 'info' as const,
        };
        if (correct) {
          sound.cardTrade();
          showToast('¡Correcto! +1 bot de refuerzo añadido.');
        }
        return {
          ...prev,
          reinforcementsLeft: nextReinforce,
          triviaUsedKeys: [...prevKeys, usedKey],
          triviaAttemptedCount: (prev.triviaAttemptedCount ?? 0) + 1,
          triviaCorrectCount: (prev.triviaCorrectCount ?? 0) + (correct ? 1 : 0),
          logs: [...prev.logs.slice(-79), logEntry],
          nextLogId: prev.nextLogId + 1,
        };
      });
    },
    [showToast]
  );

  // ================= COMBAT ACTIONS =================
  const handleSelectDice = useCallback((count: number) => {
    sound.click();
    setGame((prev) =>
      prev && prev.combat ? { ...prev, combat: { ...prev.combat, attackerDiceCount: count } } : prev
    );
  }, []);

  const handleRollDice = useCallback(() => {
    const snap = gameRef.current;
    if (!snap || !snap.combat || snap.combat.isRolling || snap.combat.conquered) return;
    sound.diceRoll();
    setGame((prev) =>
      prev && prev.combat ? { ...prev, combat: { ...prev.combat, isRolling: true } } : prev
    );

    window.setTimeout(() => {
      setGame((prev) => {
        if (!prev || !prev.combat) return prev;
        const next = executeCombatRound(prev, prev.combat.attackerDiceCount);
        const roll = next.combat?.lastRoll;
        if (next.combat?.capturedContinent) {
          sound.continentCapture();
        } else if (next.combat?.conquered) {
          sound.conquest();
        } else if (roll && roll.defenderLosses > 0) {
          sound.breachHit();
        } else {
          sound.defenseBlock();
        }
        return next;
      });
    }, 260);
  }, []);

  const handleBlitz = useCallback(() => {
    const snap = gameRef.current;
    if (!snap || !snap.combat || snap.combat.isRolling || snap.combat.conquered) return;
    sound.diceRoll();
    setGame((prev) => {
      if (!prev || !prev.combat) return prev;
      const next = executeBlitzCombat(prev);
      if (next.combat?.capturedContinent) {
        sound.continentCapture();
      } else if (next.combat?.conquered) {
        sound.conquest();
      } else {
        sound.defenseBlock();
      }
      return next;
    });
  }, []);

  const handleConfirmConquestMove = useCallback(
    (amount: number) => {
      sound.fortify();
      const targetId = gameRef.current?.combat?.toId ?? null;
      setGame((prev) => (prev ? confirmConquestMove(prev, amount) : prev));
      if (targetId) triggerPulse(targetId);
    },
    [triggerPulse]
  );

  const handleCloseCombat = useCallback(() => {
    sound.click();
    setGame((prev) => (prev ? closeCombatModal(prev) : prev));
  }, []);

  // ================= CARDS, PHASE & FORTIFY =================
  const handleTradeCards = useCallback(
    (cardIds: string[]) => {
      setGame((prev) => {
        if (!prev) return prev;
        const player = prev.players[prev.currentPlayerIndex];
        const res = tradeCardSet(prev, player.id, cardIds);
        if (!res.ok) {
          showToast(res.error || 'Set inválido');
          return prev;
        }
        sound.cardTrade();
        showToast(
          `Canje exitoso: +${res.bonus} bots${
            res.territoryBonusIds.length > 0 ? ` y +2 extra en nodos propios` : ''
          }.`
        );
        return res.state;
      });
    },
    [showToast]
  );

  const handleNextPhase = useCallback(() => {
    sound.click();
    setGame((prev) => {
      if (!prev) return prev;
      const wasAttack = prev.phase === 'attack' && prev.conqueredThisTurn;
      const next = advancePhase(prev);
      if (wasAttack) {
        sound.cardTrade();
        showToast('¡Recibiste 1 Carta de Red!');
      }
      return next;
    });
  }, [showToast]);

  const handleConfirmFortify = useCallback(
    (amount: number) => {
      if (!fortifyPair) return;
      sound.fortify();
      triggerPulse(fortifyPair.toId);
      setGame((prev) =>
        prev ? executeFortify(prev, fortifyPair.fromId, fortifyPair.toId, amount) : prev
      );
      setFortifyPair(null);
    },
    [fortifyPair, triggerPulse]
  );

  // ================= AI TURN RUNNER =================
  useEffect(() => {
    if (!game || screen !== 'playing' || game.screen !== 'playing') return;
    const player = game.players[game.currentPlayerIndex];
    if (!player || !player.isAI || game.combat) {
      setAiBusy(false);
      return;
    }

    setAiBusy(true);
    let cancelled = false;
    const delay = game.phase === 'setup_deploy' ? 95 : 240;

    const timer = window.setTimeout(() => {
      if (cancelled) return;
      const curr = gameRef.current;
      if (!curr || curr.screen !== 'playing') return;
      const p = curr.players[curr.currentPlayerIndex];
      if (!p.isAI) return;

      // 1. Manual setup deploy
      if (curr.phase === 'setup_deploy') {
        const target = aiChooseDeployTerritory(curr, p.id);
        if (target) {
          triggerPulse(target);
          setGame(deployBots(curr, target, 1));
        }
        return;
      }

      // 2. Reinforce phase (auto-trade cards if >=5 or strategic set)
      if (curr.phase === 'reinforce') {
        if (p.cards.length >= 5 || (p.cards.length >= 3 && Math.random() < 0.65)) {
          const combo = aiChooseCardSet(curr, p.id);
          if (combo) {
            const res = tradeCardSet(curr, p.id, combo);
            if (res.ok) {
              sound.cardTrade();
              setGame(res.state);
              return;
            }
          }
        }
        if (curr.reinforcementsLeft > 0) {
          const target = aiChooseDeployTerritory(curr, p.id);
          if (target) {
            const amount = curr.reinforcementsLeft >= 6 ? 3 : curr.reinforcementsLeft >= 3 ? 2 : 1;
            triggerPulse(target);
            setGame(deployBots(curr, target, amount));
            return;
          }
        }
        setGame(advancePhase(curr));
        return;
      }

      // 3. Attack phase
      if (curr.phase === 'attack') {
        if (curr.mustTradeMidTurn && p.cards.length >= 5) {
          const combo = aiChooseCardSet(curr, p.id);
          if (combo) {
            const res = tradeCardSet(curr, p.id, combo);
            if (res.ok) {
              setGame(res.state);
              return;
            }
          }
        }
        const plan = aiChooseAttack(curr, p.id);
        if (plan) {
          setAiLine({ from: plan.fromId, to: plan.toId });
          let next = startCombat(curr, plan.fromId, plan.toId);
          next = executeBlitzCombat(next);
          if (next.combat?.conquered) {
            if (next.combat.capturedContinent) {
              sound.continentCapture();
              showToast(`${p.name} capturó ${CONTINENTS[next.combat.capturedContinent].name}!`);
            } else {
              sound.conquest();
            }
            // Keep 1 bot on interior origin, advance max bots to frontier
            const moveAmount = next.combat.maxMoveBots;
            next = confirmConquestMove(next, moveAmount);
            triggerPulse(plan.toId);
          } else {
            sound.defenseBlock();
            next = closeCombatModal(next);
          }
          setGame(next);
          window.setTimeout(() => setAiLine(null), 320);
          return;
        }
        setAiLine(null);
        setGame(advancePhase(curr));
        return;
      }

      // 4. Fortify phase
      if (curr.phase === 'fortify') {
        if (!curr.fortifyUsed) {
          const fort = aiChooseFortify(curr, p.id);
          if (fort) {
            setAiLine({ from: fort.fromId, to: fort.toId });
            sound.fortify();
            triggerPulse(fort.toId);
            const next = executeFortify(curr, fort.fromId, fort.toId, fort.amount);
            setGame(advancePhase(next));
            window.setTimeout(() => setAiLine(null), 320);
            return;
          }
        }
        setAiLine(null);
        setGame(advancePhase(curr));
      }
    }, delay);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [game, screen, showToast, triggerPulse]);

  const activePlayer = game ? game.players[game.currentPlayerIndex] : null;
  const triviaTurnKey = game && activePlayer ? `${game.turnNumber}-${activePlayer.id}` : '';
  const canTakeTrivia = Boolean(
    game &&
      screen === 'playing' &&
      activePlayer &&
      !activePlayer.isAI &&
      game.educationalMode !== false &&
      game.phase === 'reinforce' &&
      !(game.triviaUsedKeys ?? []).includes(triviaTurnKey)
  );
  const activeEvent =
    game && game.activeEventId
      ? CYBER_EVENTS.find((ev) => ev.id === game.activeEventId) ?? null
      : null;

  const savedSummary = savedGame
    ? `Guardado: Turno ${savedGame.turnNumber} · ${savedGame.players.length} facciones · ${
        savedGame.gameMode === 'missions' ? 'Misiones Secretas' : 'Dominación Global'
      }`
    : undefined;

  return (
    <div className="w-screen h-screen flex flex-col lg:flex-row bg-[#070d17] text-slate-100 overflow-hidden relative">
      {/* Main Interactive World Map */}
      <main
        className={`min-h-0 min-w-0 relative ${
          screen === 'playing' || screen === 'gameover'
            ? 'h-[42vh] shrink-0 lg:h-auto lg:flex-1'
            : 'flex-1'
        }`}
      >
        <WorldMap
          game={game}
          interactive={screen === 'playing'}
          highlightedContinent={highlightedContinent}
          pulseTerritoryId={pulseTerritoryId}
          onTerritoryClick={handleTerritoryClick}
          onTerritoryRightClick={handleTerritoryRightClick}
          activeLineFrom={aiLine?.from ?? null}
          activeLineTo={aiLine?.to ?? null}
        />

        {/* Transient Toast Notification */}
        {toast && screen === 'playing' && (
          <div
            role="status"
            aria-live="polite"
            className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 pointer-events-none px-4 py-2 rounded-lg bg-[#0c1626]/95 border border-sky-400/50 text-xs font-medium text-sky-100 shadow-xl whitespace-nowrap max-w-[90%] truncate"
          >
            {toast}
          </div>
        )}

        {/* Active Player Prompt Banner on Map for Mobile/Clarity */}
        {screen === 'playing' && game && aiLine && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 pointer-events-none px-3.5 py-1.5 rounded-lg bg-[#0c1626]/95 border border-slate-700 text-xs text-slate-200 whitespace-nowrap">
            {TERRITORIES[aiLine.from].shortName} → {TERRITORIES[aiLine.to].shortName}
          </div>
        )}
      </main>

      {/* Right-Hand / Bottom Tactical HUD during Active Play */}
      {game && (screen === 'playing' || screen === 'gameover') && (
        <GameHud
          game={game}
          muted={muted}
          aiBusy={aiBusy}
          deployStep={deployStep}
          canUndoDeploy={(game.deployHistory?.length ?? 0) > 0}
          canTakeTrivia={canTakeTrivia}
          onChangeDeployStep={(step) => {
            sound.click();
            setDeployStep(step);
          }}
          onUndoDeploy={handleUndoDeploy}
          onToggleColorblind={handleToggleColorblind}
          onToggleMute={() => setMuted(sound.toggleMute())}
          onNextPhase={handleNextPhase}
          onOpenCards={() => {
            sound.click();
            setShowCards(true);
          }}
          onOpenMission={() => {
            sound.click();
            setShowMission(true);
          }}
          onOpenGlossary={() => {
            sound.click();
            setShowGlossary(true);
          }}
          onOpenTrivia={handleOpenTrivia}
          onBackToTitle={handleBackToTitle}
          onHoverContinent={setHighlightedContinent}
        />
      )}

      {/* Title Screen Overlay */}
      {screen === 'title' && (
        <TitleOverlay
          hasSavedGame={Boolean(savedGame && savedGame.screen === 'playing')}
          savedSummary={savedSummary}
          onNewGame={() => {
            sound.click();
            setScreen('setup');
          }}
          onContinue={handleContinueSaved}
        />
      )}

      {/* Game Setup Modal */}
      {screen === 'setup' && (
        <SetupModal onStart={handleStartGame} onCancel={() => setScreen('title')} />
      )}

      {/* Combat Modal */}
      {screen === 'playing' && game?.combat && (
        <CombatModal
          game={game}
          onSelectDice={handleSelectDice}
          onRoll={handleRollDice}
          onBlitz={handleBlitz}
          onConfirmMove={handleConfirmConquestMove}
          onClose={handleCloseCombat}
        />
      )}

      {/* Cards Modal */}
      {screen === 'playing' && game && showCards && (
        <CardsModal
          game={game}
          onTrade={handleTradeCards}
          onClose={() => setShowCards(false)}
        />
      )}

      {/* Secret Mission Modal */}
      {screen === 'playing' && game && showMission && (
        <MissionModal game={game} onClose={() => setShowMission(false)} />
      )}

      {/* Fortify Transfer Modal */}
      {screen === 'playing' && game && fortifyPair && (
        <FortifyModal
          game={game}
          fromId={fortifyPair.fromId}
          toId={fortifyPair.toId}
          onConfirm={handleConfirmFortify}
          onCancel={() => setFortifyPair(null)}
        />
      )}

      {/* SOC Glossary / Academy Modal */}
      {showGlossary && <GlossaryModal onClose={() => setShowGlossary(false)} />}

      {/* SOC Trivia Challenge Modal */}
      {screen === 'playing' && triviaOpen && activeTrivia && (
        <TriviaModal
          question={activeTrivia}
          onComplete={handleTriviaComplete}
          onClose={() => setTriviaOpen(false)}
        />
      )}

      {/* Global Cyber Event Modal */}
      {screen === 'playing' && activeEvent && (
        <EventModal
          event={activeEvent}
          onClose={() => setGame((prev) => (prev ? { ...prev, activeEventId: null } : prev))}
        />
      )}

      {/* Victory Modal */}
      {screen === 'gameover' && game && (
        <VictoryModal
          game={game}
          onNewGame={() => {
            sound.click();
            setScreen('setup');
          }}
          onBackToTitle={handleBackToTitle}
        />
      )}
    </div>
  );
}

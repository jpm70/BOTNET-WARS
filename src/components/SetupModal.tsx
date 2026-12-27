import React, { useState } from 'react';
import { Bot, Plus, Trash2, User, X } from 'lucide-react';
import { FACTION_COLORS } from '../game/mapData';
import { getInitialBotsPerPlayer } from '../game/rules';
import { AIDifficulty, DeployMode, GameMode, PlayerConfig } from '../game/types';

interface SetupModalProps {
  onStart: (
    players: PlayerConfig[],
    gameMode: GameMode,
    deployMode: DeployMode,
    options: { aiDifficulty: AIDifficulty; educationalMode: boolean; colorblindMode: boolean }
  ) => void;
  onCancel: () => void;
}

const DEFAULT_NAMES = [
  'RedTeam',
  'BlueShield',
  'ZeroDay',
  'MiraiOps',
  'ShadowNet',
  'CipherCore',
];

export const SetupModal: React.FC<SetupModalProps> = ({ onStart, onCancel }) => {
  const [players, setPlayers] = useState<PlayerConfig[]>([
    { id: 'p1', name: 'RedTeam', colorId: 'red', isAI: false },
    { id: 'p2', name: 'BlueShield', colorId: 'blue', isAI: true },
    { id: 'p3', name: 'ZeroDay', colorId: 'green', isAI: true },
  ]);
  const [gameMode, setGameMode] = useState<GameMode>('domination');
  const [deployMode, setDeployMode] = useState<DeployMode>('auto');
  const [aiDifficulty, setAiDifficulty] = useState<AIDifficulty>('tactical');
  const [educationalMode, setEducationalMode] = useState<boolean>(true);
  const [colorblindMode, setColorblindMode] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const addPlayer = () => {
    if (players.length >= 6) return;
    const usedColors = new Set(players.map((p) => p.colorId));
    const nextColor = FACTION_COLORS.find((c) => !usedColors.has(c.id)) ?? FACTION_COLORS[players.length % FACTION_COLORS.length];
    const nextNum = players.length + 1;
    setPlayers([
      ...players,
      {
        id: `p${Date.now()}_${nextNum}`,
        name: DEFAULT_NAMES[players.length] || `Facción ${nextNum}`,
        colorId: nextColor.id,
        isAI: true,
      },
    ]);
  };

  const removePlayer = (idx: number) => {
    if (players.length <= 2) return;
    setPlayers(players.filter((_, i) => i !== idx));
  };

  const updatePlayer = (idx: number, patch: Partial<PlayerConfig>) => {
    setPlayers(players.map((p, i) => (i === idx ? { ...p, ...patch } : p)));
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = players.map((p, i) => ({
      ...p,
      name: p.name.trim() || `Facción ${i + 1}`,
    }));
    const colorSet = new Set(cleaned.map((p) => p.colorId));
    if (colorSet.size !== cleaned.length) {
      setError('Cada facción debe tener un color diferente.');
      return;
    }
    if (!cleaned.some((p) => !p.isAI)) {
      // Allow all AI if user wants, or keep it valid — no blocker needed
    }
    onStart(cleaned, gameMode, deployMode, {
      aiDifficulty,
      educationalMode,
      colorblindMode,
    });
  };

  const botsEach = getInitialBotsPerPlayer(players.length);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="setup-title"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-2xl bg-[#0c1626] border border-slate-700/80 rounded-xl shadow-2xl overflow-hidden animate-panel-in max-h-[92vh] flex flex-col"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div>
            <h2 id="setup-title" className="font-display text-2xl font-bold tracking-wide text-slate-100">
              Configurar Operación
            </h2>
            <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
              {players.length} facciones · {botsEach} bots iniciales por jugador
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cerrar configuración"
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 overflow-y-auto war-scroll">
          {/* Players list */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-slate-200">
                Facciones (2–6 jugadores)
              </h3>
              <button
                type="button"
                onClick={addPlayer}
                disabled={players.length >= 6}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-800 text-slate-100 hover:bg-slate-700 disabled:opacity-40 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Añadir facción
              </button>
            </div>

            <div className="space-y-2.5">
              {players.map((p, idx) => {
                const selectedColor = FACTION_COLORS.find((c) => c.id === p.colorId) ?? FACTION_COLORS[0];
                return (
                  <div
                    key={p.id}
                    className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 p-2.5 rounded-lg bg-[#08101c] border border-slate-800"
                  >
                    <span
                      className="w-3.5 h-8 rounded-sm shrink-0"
                      style={{ backgroundColor: selectedColor.hex }}
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      value={p.name}
                      maxLength={18}
                      onChange={(e) => updatePlayer(idx, { name: e.target.value })}
                      aria-label={`Nombre de la facción ${idx + 1}`}
                      className="flex-1 min-w-[120px] bg-[#0f1b2e] border border-slate-700/80 rounded-md px-3 py-1.5 text-sm text-slate-100 focus:outline-none focus:border-sky-400"
                    />
                    <select
                      value={p.colorId}
                      onChange={(e) => updatePlayer(idx, { colorId: e.target.value })}
                      aria-label={`Color de ${p.name}`}
                      className="bg-[#0f1b2e] border border-slate-700/80 rounded-md px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-sky-400"
                    >
                      {FACTION_COLORS.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => updatePlayer(idx, { isAI: !p.isAI })}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        p.isAI
                          ? 'bg-slate-800 text-sky-300 hover:bg-slate-700'
                          : 'bg-emerald-900/60 text-emerald-200 hover:bg-emerald-800/70'
                      }`}
                    >
                      {p.isAI ? <Bot className="w-3.5 h-3.5" /> : <User className="w-3.5 h-3.5" />}
                      {p.isAI ? 'CPU / IA' : 'Humano'}
                    </button>
                    <button
                      type="button"
                      onClick={() => removePlayer(idx)}
                      disabled={players.length <= 2}
                      aria-label={`Eliminar ${p.name}`}
                      className="w-8 h-8 inline-flex items-center justify-center rounded-md text-slate-500 hover:text-red-400 hover:bg-slate-800/70 disabled:opacity-30 transition-colors shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
            {error && (
              <p className="text-xs text-red-400 mt-2" role="alert">
                {error}
              </p>
            )}
          </div>

          {/* Victory Mode */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-200 mb-2">
                Condición de victoria
              </h3>
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setGameMode('domination')}
                  className={`w-full text-left p-3 rounded-lg border transition-colors ${
                    gameMode === 'domination'
                      ? 'bg-sky-950/55 border-sky-400/80 text-white'
                      : 'bg-[#08101c] border-slate-800 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <div className="text-sm font-semibold">Dominación Global</div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    Conquista los 42 nodos de la red mundial.
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setGameMode('missions')}
                  className={`w-full text-left p-3 rounded-lg border transition-colors ${
                    gameMode === 'missions'
                      ? 'bg-sky-950/55 border-sky-400/80 text-white'
                      : 'bg-[#08101c] border-slate-800 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <div className="text-sm font-semibold">Misiones Secretas</div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    2 continentes, 24 nodos, 18×2 bots o eliminar rival.
                  </div>
                </button>
              </div>
            </div>

            {/* Deployment Mode */}
            <div>
              <h3 className="text-sm font-semibold text-slate-200 mb-2">
                Reparto inicial
              </h3>
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setDeployMode('auto')}
                  className={`w-full text-left p-3 rounded-lg border transition-colors ${
                    deployMode === 'auto'
                      ? 'bg-sky-950/55 border-sky-400/80 text-white'
                      : 'bg-[#08101c] border-slate-800 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <div className="text-sm font-semibold">Automático equilibrado</div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    Despliega bots rápidamente listo para atacar.
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setDeployMode('manual')}
                  className={`w-full text-left p-3 rounded-lg border transition-colors ${
                    deployMode === 'manual'
                      ? 'bg-sky-950/55 border-sky-400/80 text-white'
                      : 'bg-[#08101c] border-slate-800 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <div className="text-sm font-semibold">Manual por turnos</div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    Coloca tus bots iniciales uno a uno en el mapa.
                  </div>
                </button>
              </div>
            </div>
          </div>
          {/* AI Difficulty & Educational / Accessibility Options */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-800/80">
            <div>
              <h3 className="text-sm font-semibold text-slate-200 mb-2">
                Dificultad de la IA
              </h3>
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-lg bg-[#08101c] border border-slate-800">
                {(
                  [
                    { id: 'basic', label: 'Básica' },
                    { id: 'tactical', label: 'Táctica' },
                    { id: 'apt', label: 'APT' },
                  ] as const
                ).map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setAiDifficulty(d.id)}
                    className={`py-1.5 px-2 rounded-md text-xs font-semibold transition-colors ${
                      aiDifficulty === d.id
                        ? 'bg-sky-500/25 text-sky-200 border border-sky-400/50'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-slate-400 mt-1.5">
                {aiDifficulty === 'basic'
                  ? 'Refuerzos sencillos y ataques directos.'
                  : aiDifficulty === 'tactical'
                  ? 'Equilibrada: protege fronteras y busca continentes.'
                  : 'Agresiva: prioriza eliminaciones y bonificaciones.'}
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-slate-200">
                Opciones adicionales
              </h3>
              <label className="flex items-start gap-2.5 p-2.5 rounded-lg bg-[#08101c] border border-slate-800 cursor-pointer hover:border-slate-600 transition-colors">
                <input
                  type="checkbox"
                  checked={educationalMode}
                  onChange={(e) => setEducationalMode(e.target.checked)}
                  className="mt-0.5 accent-emerald-400"
                />
                <span className="text-xs">
                  <strong className="text-slate-100 block">Modo educativo SOC</strong>
                  <span className="text-slate-400">
                    Eventos globales y retos (+1 bot) en cada turno.
                  </span>
                </span>
              </label>
              <label className="flex items-start gap-2.5 p-2.5 rounded-lg bg-[#08101c] border border-slate-800 cursor-pointer hover:border-slate-600 transition-colors">
                <input
                  type="checkbox"
                  checked={colorblindMode}
                  onChange={(e) => setColorblindMode(e.target.checked)}
                  className="mt-0.5 accent-sky-400"
                />
                <span className="text-xs">
                  <strong className="text-slate-100 block">Patrones accesibles</strong>
                  <span className="text-slate-400">
                    Añade texturas distintas a cada facción.
                  </span>
                </span>
              </label>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-800 bg-[#08101c]">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-slate-300 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            Cancelar
          </button>
          <button
            type="submit"
            data-start="true"
            className="px-6 py-2 text-sm font-bold text-slate-950 bg-sky-400 hover:bg-sky-300 rounded-lg transition-colors shadow-lg shadow-sky-900/40"
          >
            Iniciar Partida
          </button>
        </div>
      </form>
    </div>
  );
};

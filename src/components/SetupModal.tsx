import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { FACTION_COLORS, TERRITORY_IDS } from '../game/mapData';
import type { GameOptions } from '../game/rules';
import type { AIDifficulty, DeployMode, GameMode, PlayerConfig } from '../game/types';
import { btnGhost, btnPrimary, Dialog } from './Dialog';
import { FactionBadge } from './FactionShape';

const NAMES = ['Equipo Rojo', 'Escudo Azul', 'Nodo Verde', 'Faro Ámbar', 'Eco Morado', 'Marea Cian'];
const freshPlayer = (i: number, isAI: boolean): PlayerConfig => ({ id: `p${i + 1}`, name: NAMES[i], colorId: FACTION_COLORS[i].id, isAI });

interface ChoiceProps<T extends string> {
  legend: string;
  value: T;
  options: [T, string, string][];
  onChange: (v: T) => void;
}

function Choice<T extends string>({ legend, value, options, onChange }: ChoiceProps<T>) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold mb-2">{legend}</legend>
      <div className="space-y-2">
        {options.map(([id, title, text]) => (
          <label key={id} className={`flex gap-2.5 p-2.5 rounded-lg border text-sm cursor-pointer ${value === id ? 'bg-sky-950/60 border-sky-400' : 'bg-[#08101c] border-slate-700'}`}>
            <input type="radio" name={legend} checked={value === id} onChange={() => onChange(id)} className="accent-sky-400" />
            <span>
              <strong className="block">{title}</strong>
              <span className="text-xs text-slate-300">{text}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

interface SetupModalProps {
  hasSave: boolean;
  onStart: (players: PlayerConfig[], mode: GameMode, deploy: DeployMode, options: GameOptions) => void;
  onCancel: () => void;
}

export const SetupModal: React.FC<SetupModalProps> = ({ hasSave, onStart, onCancel }) => {
  const [players, setPlayers] = useState<PlayerConfig[]>([freshPlayer(0, false), freshPlayer(1, true), freshPlayer(2, true)]);
  const [mode, setMode] = useState<GameMode>('domination');
  const [deploy, setDeploy] = useState<DeployMode>('auto');
  const [level, setLevel] = useState<AIDifficulty>('basic');
  const [learn, setLearn] = useState(true);

  const patch = (i: number, change: Partial<PlayerConfig>) =>
    setPlayers(
      players.map((p, j) => {
        if (j === i) return { ...p, ...change };
        // Si el color ya lo tenía otra facción, se intercambian
        return change.colorId && p.colorId === change.colorId ? { ...p, colorId: players[i].colorId } : p;
      })
    );
  const add = () => {
    const free = [0, 1, 2, 3, 4, 5].find((i) => !players.some((p) => p.id === `p${i + 1}`))!;
    const base = freshPlayer(free, true);
    const color = FACTION_COLORS.find((c) => !players.some((p) => p.colorId === c.id))!;
    setPlayers([...players, { ...base, colorId: color.id }]);
  };
  const start = () => onStart(players.map((p, i) => ({ ...p, name: p.name.trim() || `Facción ${i + 1}` })), mode, deploy, { aiDifficulty: level, educationalMode: learn });

  return (
    <Dialog
      title="Nueva partida"
      onClose={onCancel}
      wide
      footer={
        <>
          {hasSave && <p className="text-sm text-amber-300 mr-auto">Al empezar se borrará la partida guardada.</p>}
          <button type="button" onClick={onCancel} className={btnGhost}>Cancelar</button>
          <button type="button" onClick={start} className={btnPrimary}>Empezar partida</button>
        </>
      }
    >
      <div>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-semibold">Facciones (de 2 a 6)</h3>
          <button type="button" onClick={add} disabled={players.length >= 6} className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40">
            <Plus className="w-3.5 h-3.5" /> Añadir
          </button>
        </div>
        <div className="space-y-2">
          {players.map((p, i) => {
            const color = FACTION_COLORS.find((c) => c.id === p.colorId)!;
            return (
              <div key={p.id} className="flex flex-wrap items-center gap-2 p-2 rounded-lg bg-[#08101c] border border-slate-800">
                <FactionBadge colorId={color.id} color={color.hex} size={24} />
                <input type="text" value={p.name} maxLength={18} onChange={(e) => patch(i, { name: e.target.value })} aria-label={`Nombre de la facción ${i + 1}`} className="flex-1 min-w-32 bg-[#0f1b2e] border border-slate-600 rounded-md px-2.5 py-2 text-sm" />
                <select value={p.colorId} onChange={(e) => patch(i, { colorId: e.target.value })} aria-label={`Color de la facción ${i + 1}`} className="bg-[#0f1b2e] border border-slate-600 rounded-md px-2 py-2 text-sm">
                  {FACTION_COLORS.map((c) => (
                    <option key={c.id} value={c.id}>{c.label}</option>
                  ))}
                </select>
                <select value={p.isAI ? 'cpu' : 'persona'} onChange={(e) => patch(i, { isAI: e.target.value === 'cpu' })} aria-label={`Quién lleva la facción ${i + 1}`} className="bg-[#0f1b2e] border border-slate-600 rounded-md px-2 py-2 text-sm">
                  <option value="persona">Persona</option>
                  <option value="cpu">CPU</option>
                </select>
                <button type="button" onClick={() => setPlayers(players.filter((_, j) => j !== i))} disabled={players.length <= 2} aria-label={`Quitar la facción ${i + 1}`} className="w-9 h-9 inline-flex items-center justify-center rounded-md text-slate-400 hover:text-red-300 disabled:opacity-30">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <Choice legend="Cómo se gana" value={mode} onChange={setMode} options={[
          ['domination', 'Red completa', `Conquistar los ${TERRITORY_IDS.length} nodos.`],
          ['missions', 'Misiones secretas', 'Cada facción tiene su objetivo. Es más corta.'],
        ]} />
        <Choice legend="Bots iniciales" value={deploy} onChange={setDeploy} options={[
          ['auto', 'Reparto automático', 'Se empieza a jugar al momento.'],
          ['manual', 'Colocarlos por turnos', 'Más estrategia y bastantes más toques.'],
        ]} />
        <Choice legend="Nivel de la CPU" value={level} onChange={setLevel} options={[
          ['basic', 'Fácil', 'Ataca poco al principio.'],
          ['tactical', 'Media', 'Protege fronteras y busca regiones.'],
          ['apt', 'Difícil', 'Va a por su misión y remata a quien esté débil.'],
        ]} />
        <fieldset>
          <legend className="text-sm font-semibold mb-2">Aprendizaje</legend>
          <label className="flex gap-2.5 p-2.5 rounded-lg bg-[#08101c] border border-slate-700 text-sm cursor-pointer">
            <input type="checkbox" checked={learn} onChange={(e) => setLearn(e.target.checked)} className="accent-sky-400" />
            <span>
              <strong className="block">Retos y eventos</strong>
              <span className="text-xs text-slate-300">Una pregunta opcional por turno y un suceso cada dos rondas.</span>
            </span>
          </label>
        </fieldset>
      </div>
    </Dialog>
  );
};

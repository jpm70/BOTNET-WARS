import React, { useState } from 'react';
import { CheckCircle2, Trophy, XCircle } from 'lucide-react';
import { CyberEventDef, GLOSSARY, GlossaryEntry } from '../game/education';
import { LINK_BY_ID, TERRITORIES, TERRITORY_IDS } from '../game/mapData';
import { QUESTION_BY_ID } from '../game/quizData';
import { countPlayerBots, countPlayerTerritories, getMissionProgressText } from '../game/rules';
import type { GameState, PlayerState } from '../game/types';
import { btnGhost, btnPrimary, Dialog, Secret } from './Dialog';
import { FactionBadge } from './FactionShape';

export const MissionModal: React.FC<{ game: GameState; viewer: PlayerState; shared: boolean; onClose: () => void }> = ({ game, viewer, shared, onClose }) => {
  const m = viewer.mission;
  const body = (
    <div className="space-y-2">
      <h3 className="font-display text-2xl font-bold text-amber-300">{m?.title ?? 'Red completa'}</h3>
      <p>{m?.description ?? `Conquista los ${TERRITORY_IDS.length} nodos del mapa.`}</p>
      <p className="text-sm text-sky-300">{getMissionProgressText(game, viewer.id)}</p>
      {m && <p className="text-xs text-slate-400">También gana quien controle los {TERRITORY_IDS.length} nodos.</p>}
    </div>
  );
  return (
    <Dialog title={m ? 'Misión secreta' : 'Objetivo'} onClose={onClose}>
      {m ? (
        <Secret player={viewer} shared={shared}>
          {body}
        </Secret>
      ) : (
        body
      )}
    </Dialog>
  );
};

export const EventModal: React.FC<{ event: CyberEventDef; game: GameState; onClose: () => void }> = ({ event, game, onClose }) => {
  const cut = event.effectType === 'cut_link' && game.cutLink ? LINK_BY_ID.get(game.cutLink) : null;
  return (
    <Dialog title={event.title} subtitle={`Evento de la ronda ${game.turnNumber}`} onClose={onClose} footer={<button type="button" onClick={onClose} className={btnPrimary}>Entendido</button>}>
      <p>{event.description}</p>
      <p className="p-3 rounded-lg bg-sky-950/60 border border-sky-500/40 text-sm">
        <strong>En el mapa:</strong> {event.effectSummary}
        {cut && (
          <>
            : <strong>{TERRITORIES[cut.from].name} – {TERRITORIES[cut.to].name}</strong> ({cut.cable})
          </>
        )}
        .
      </p>
      <p className="text-sm text-emerald-200">
        <strong>En la realidad:</strong> {event.lesson}
      </p>
    </Dialog>
  );
};

export const QuizModal: React.FC<{ game: GameState; onAnswer: (option: number) => void; onClose: () => void }> = ({ game, onAnswer, onClose }) => {
  const quiz = game.quiz!;
  const q = QUESTION_BY_ID.get(quiz.questionId)!;
  const done = quiz.selected !== null;
  return (
    <Dialog title="Reto de ciberseguridad" subtitle={`${q.topic} · acertar da 1 bot`} footer={<button type="button" onClick={onClose} className={done ? btnPrimary : btnGhost}>{done ? 'Seguir jugando' : 'Pasar del reto'}</button>}>
      <p className="font-medium">{q.question}</p>
      <div className="space-y-2">
        {quiz.order.map((opt) => (
          <button
            key={opt}
            type="button"
            disabled={done}
            data-option={opt}
            onClick={() => onAnswer(opt)}
            className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-sm flex items-center justify-between gap-2 ${
              !done ? 'bg-[#08101c] border-slate-700 hover:border-sky-400' : opt === 0 ? 'bg-emerald-950 border-emerald-400' : opt === quiz.selected ? 'bg-red-950 border-red-400' : 'bg-[#08101c] border-slate-800 text-slate-400'
            }`}
          >
            {q.options[opt]}
            {done && opt === 0 && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-label="Correcta" />}
            {done && opt === quiz.selected && opt !== 0 && <XCircle className="w-4 h-4 text-red-400 shrink-0" aria-label="Tu respuesta, incorrecta" />}
          </button>
        ))}
      </div>
      {done && (
        <p role="status" className="p-3 rounded-lg bg-slate-900 border border-slate-700 text-sm">
          <strong>{quiz.selected === 0 ? 'Correcto: +1 bot. ' : 'No era esa. '}</strong>
          {q.explanation}
        </p>
      )}
    </Dialog>
  );
};

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export const GlossaryModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<'Todo' | GlossaryEntry['category']>('Todo');
  const list = GLOSSARY.filter((e) => (cat === 'Todo' || e.category === cat) && norm(e.term + e.definition).includes(norm(query.trim())));
  return (
    <Dialog title="Glosario" onClose={onClose} wide>
      <div className="flex flex-wrap gap-2">
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar" aria-label="Buscar en el glosario" className="flex-1 min-w-40 bg-[#070d17] border border-slate-600 rounded-md px-3 py-2 text-sm" />
        {(['Todo', 'Ataque', 'Defensa', 'Red'] as const).map((c) => (
          <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)} className={`px-3 py-2 rounded-md text-sm ${cat === c ? 'bg-sky-500/25 text-sky-200' : 'bg-slate-800 text-slate-300'}`}>
            {c}
          </button>
        ))}
      </div>
      <dl className="space-y-2.5">
        {list.map((e) => (
          <div key={e.term} className="p-3 rounded-lg bg-[#08101c] border border-slate-800 text-sm">
            <dt className="font-bold">{e.term}</dt>
            <dd className="text-slate-300">
              {e.definition}
              {e.inGame && <span className="block text-emerald-300 mt-1">En el juego: {e.inGame}</span>}
            </dd>
          </div>
        ))}
      </dl>
      {list.length === 0 && <p className="text-center text-slate-400 py-6">Nada con ese texto.</p>}
    </Dialog>
  );
};

export const VictoryModal: React.FC<{ game: GameState; onNewGame: () => void; onExit: () => void }> = ({ game, onNewGame, onExit }) => {
  const winner = game.players.find((p) => p.id === game.winnerId)!;
  const nodes = (p: PlayerState) => countPlayerTerritories(game.territories, p.id);
  const ranked = [...game.players].sort((a, b) => Number(b === winner) - Number(a === winner) || nodes(b) - nodes(a));
  return (
    <Dialog
      title={`Gana ${winner.name}`}
      subtitle={`En ${game.turnNumber} ${game.turnNumber === 1 ? 'ronda' : 'rondas'}`}
      footer={
        <>
          <button type="button" onClick={onExit} className={btnGhost}>Inicio</button>
          <button type="button" onClick={onNewGame} className={btnPrimary}>Nueva partida</button>
        </>
      }
    >
      <div className="flex gap-3 items-center">
        <Trophy className="w-10 h-10 text-amber-400 shrink-0" />
        <p>{game.winReason}</p>
      </div>
      <table className="w-full text-sm">
        <thead className="text-xs text-slate-400">
          <tr>
            <th className="text-left font-normal py-1">Facción</th>
            <th className="text-right font-normal">Nodos</th>
            <th className="text-right font-normal">Bots</th>
            <th className="text-right font-normal">Conquistas</th>
          </tr>
        </thead>
        <tbody>
          {ranked.map((p) => (
            <tr key={p.id} className="border-t border-slate-800">
              <td className="py-2">
                <span className="flex items-center gap-2">
                  <FactionBadge colorId={p.colorId} color={p.color} size={16} /> {p.name}
                </span>
                {p.mission && <span className="block text-xs text-slate-400 pl-6">Misión: {p.mission.title}</span>}
              </td>
              <td className="text-right">{nodes(p)}</td>
              <td className="text-right">{countPlayerBots(game.territories, p.id)}</td>
              <td className="text-right">{p.conquestsTotal}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {game.quizTotal > 0 && (
        <p className="text-sm text-emerald-300">
          Retos de ciberseguridad acertados: {game.quizCorrect} de {game.quizTotal}.
        </p>
      )}
    </Dialog>
  );
};

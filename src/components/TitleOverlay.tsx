import React from 'react';
import { Play, RotateCcw } from 'lucide-react';

interface TitleOverlayProps {
  savedSummary: string | null;
  onNewGame: () => void;
  onContinue: () => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({ savedSummary, onNewGame, onContinue }) => (
  <div className="fixed inset-0 z-30 overflow-y-auto bg-[#070d17]/90 flex flex-col">
    <main className="m-auto w-full max-w-2xl px-5 py-8 text-center">
      <img src="./logo.png" alt="Logo de Un Fantasma en el Sistema" className="w-20 h-20 mx-auto" />
      <h1 className="font-display text-6xl font-extrabold mt-2">GhostNodos</h1>
      <p className="text-lg text-slate-200 mt-2">Estrategia sobre un mapa inspirado en los cables de Internet. Conquista nodos, controla regiones y defiende tus enlaces.</p>
      <div className="mt-6 flex flex-col sm:flex-row justify-center gap-3">
        {savedSummary && (
          <button type="button" onClick={onContinue} className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 font-bold">
            <RotateCcw className="w-4 h-4" /> Continuar partida
          </button>
        )}
        <button type="button" onClick={onNewGame} className={`inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg font-bold ${savedSummary ? 'bg-[#0c1626] border border-slate-600 hover:bg-slate-800' : 'bg-sky-400 hover:bg-sky-300 text-slate-950'}`}>
          <Play className="w-4 h-4" /> Nueva partida
        </button>
      </div>
      {savedSummary && <p className="mt-2 text-sm text-slate-300">{savedSummary}</p>}
      <ol className="mt-8 grid sm:grid-cols-3 gap-3 text-left text-sm">
        {[
          ['1. Despliega', 'Recibes bots según tus nodos y las regiones que controles enteras. Un acierto en el reto te da uno más.'],
          ['2. Ataca', 'Desde un nodo con 2 bots o más, a un vecino. Deciden los dados y el empate es para la defensa.'],
          ['3. Traslada', 'Mueve bots una vez entre dos nodos tuyos conectados y pasa el turno.'],
        ].map(([t, d]) => (
          <li key={t} className="bg-[#0c1626] border border-slate-700 rounded-lg p-3">
            <strong className="block text-sky-300">{t}</strong>
            {d}
          </li>
        ))}
      </ol>
    </main>
    <footer className="text-center text-sm text-slate-300 pb-5 px-4">
      Proyecto de{' '}
      <a className="underline hover:text-white" href="https://www.unfantasmaenelsistema.com/" target="_blank" rel="noopener">
        Un Fantasma en el Sistema
      </a>
      {' · '}
      <a className="underline hover:text-white" href="https://github.com/unfantasmaenelsistema/GhostNodos" target="_blank" rel="noopener">
        Código abierto
      </a>
    </footer>
  </div>
);

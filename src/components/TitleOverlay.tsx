import React from 'react';
import { Play, RotateCcw } from 'lucide-react';

interface TitleOverlayProps {
  hasSavedGame: boolean;
  savedSummary?: string;
  onNewGame: () => void;
  onContinue: () => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  hasSavedGame,
  savedSummary,
  onNewGame,
  onContinue,
}) => {
  return (
    <div className="fixed inset-0 z-30 flex flex-col items-center justify-center p-6 pointer-events-none">
      {/* Subtle scrim so title lockup reads effortlessly over live world map */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 68% 60% at 50% 48%, rgba(7, 13, 23, 0.86) 0%, rgba(7, 13, 23, 0.52) 60%, rgba(7, 13, 23, 0.35) 100%)',
        }}
      />

      <div className="relative z-10 pointer-events-auto flex flex-col items-center text-center max-w-xl animate-panel-in">
        {/* Custom Inline SVG Emblem Lockup */}
        <svg
          viewBox="0 0 540 144"
          className="w-[320px] sm:w-[460px] h-auto drop-shadow-[0_10px_28px_rgba(0,0,0,0.8)]"
          role="img"
          aria-label="BOTNET WARS: Dominio Global"
        >
          <defs>
            <linearGradient id="bw-shield" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#0284c7" />
            </linearGradient>
          </defs>
          {/* Minimal tactical crosshair/globe mark */}
          <g transform="translate(270, 22)">
            <circle r="15" fill="#0c1626" stroke="url(#bw-shield)" strokeWidth="2.2" />
            <ellipse rx="15" ry="6.2" fill="none" stroke="#38bdf8" strokeWidth="1.2" opacity="0.7" />
            <ellipse rx="6.2" ry="15" fill="none" stroke="#38bdf8" strokeWidth="1.2" opacity="0.7" />
            <circle r="2.8" fill="#f87171" />
          </g>
          <text
            x="270"
            y="96"
            textAnchor="middle"
            className="font-display font-extrabold"
            fontSize="62"
            letterSpacing="3"
            fill="#f8fafc"
            style={{
              paintOrder: 'stroke fill',
              stroke: '#070d17',
              strokeWidth: '6px',
              strokeLinejoin: 'round',
            }}
          >
            BOTNET WARS
          </text>
          <line x1="120" y1="112" x2="420" y2="112" stroke="#38bdf8" strokeWidth="1.5" strokeOpacity="0.6" />
          <text
            x="270"
            y="134"
            textAnchor="middle"
            className="font-sans font-semibold uppercase"
            fontSize="14"
            letterSpacing="6"
            fill="#93c5fd"
          >
            Dominio Global
          </text>
        </svg>

        <div className="mt-7 flex flex-col sm:flex-row items-center gap-3">
          <button
            type="button"
            data-start="true"
            onClick={onNewGame}
            className="inline-flex items-center justify-center gap-2 px-7 py-3 rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 font-bold text-sm tracking-wide shadow-xl shadow-sky-950/50 transition-colors whitespace-nowrap"
          >
            <Play className="w-4 h-4 fill-current" />
            Nueva Partida
          </button>

          {hasSavedGame && (
            <button
              type="button"
              onClick={onContinue}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#0c1626] hover:bg-slate-800 border border-slate-600/80 text-slate-100 font-semibold text-sm transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4 text-sky-400" />
              Continuar Partida
            </button>
          )}
        </div>

        {hasSavedGame && savedSummary && (
          <p className="mt-3 text-xs text-slate-400 tabular-nums">{savedSummary}</p>
        )}
      </div>

      {/* Single flat control hint in bottom safe margin */}
      <p className="absolute bottom-5 left-0 right-0 text-center text-xs text-slate-400/90 pointer-events-none px-4">
        42 nodos · 6 continentes · Cartas de red · IA táctica · Guardado automático local
      </p>
    </div>
  );
};

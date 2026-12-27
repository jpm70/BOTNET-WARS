import React from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { CyberEventDef } from '../game/education';

interface EventModalProps {
  event: CyberEventDef;
  onClose: () => void;
}

export const EventModal: React.FC<EventModalProps> = ({ event, onClose }) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-title"
    >
      <div className="w-full max-w-md bg-[#0c1626] border border-amber-500/50 rounded-xl shadow-2xl overflow-hidden animate-panel-in">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 bg-[#08101c]">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-400" />
            <div>
              <h2 id="event-title" className="font-display text-xl font-bold text-amber-200 leading-none">
                {event.title}
              </h2>
              <p className="text-[11px] text-slate-400 mt-0.5">Evento Global · {event.badge}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar evento"
            className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-3.5">
          <p className="text-sm text-slate-200 leading-relaxed">{event.description}</p>
          <div className="p-3 rounded-lg bg-sky-950/45 border border-sky-500/40 text-xs text-sky-200">
            <strong className="text-white">Efecto en el tablero:</strong> {event.effectSummary}
          </div>
          <div className="p-3 rounded-lg bg-[#08101c] border border-slate-800 text-xs text-emerald-200/90 leading-relaxed">
            <strong className="text-emerald-300">Lección real:</strong> {event.lesson}
          </div>
        </div>

        <div className="flex justify-end px-5 py-3.5 border-t border-slate-800 bg-[#08101c]">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-xs font-bold rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 transition-colors"
          >
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
};

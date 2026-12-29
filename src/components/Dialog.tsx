import React, { useState } from 'react';
import { Eye, X } from 'lucide-react';
import type { PlayerState } from '../game/types';
import { focusDialog } from './focusDialog';

interface DialogProps {
  title: string;
  subtitle?: string;
  /** Sin onClose, hay que elegir una de las acciones */
  onClose?: () => void;
  wide?: boolean;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

export const Dialog: React.FC<DialogProps> = ({ title, subtitle, onClose, wide, footer, children }) => (
  <div ref={focusDialog} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="dialog-title" className="fixed inset-0 z-50 flex justify-center bg-black/75 p-3">
    <div className={`w-full ${wide ? 'max-w-2xl' : 'max-w-lg'} bg-[#0c1626] border border-slate-700 rounded-xl shadow-2xl animate-panel-in`}>
      <div className="flex items-start justify-between gap-3 px-5 py-3.5 border-b border-slate-800">
        <div>
          <h2 id="dialog-title" className="font-display text-2xl font-bold leading-tight">
            {title}
          </h2>
          {subtitle && <p className="text-xs text-slate-300 mt-0.5">{subtitle}</p>}
        </div>
        {onClose && (
          <button type="button" onClick={onClose} aria-label="Cerrar" className="w-9 h-9 shrink-0 inline-flex items-center justify-center rounded-lg text-slate-300 hover:text-white hover:bg-slate-800">
            <X className="w-5 h-5" />
          </button>
        )}
      </div>
      <div className="p-5 space-y-4">{children}</div>
      {footer && <div className="flex flex-wrap items-center justify-end gap-2.5 px-5 py-3 border-t border-slate-800 sticky -bottom-3 bg-[#0c1626] rounded-b-xl">{footer}</div>}
    </div>
  </div>
);

export const btnPrimary = 'px-5 py-2.5 text-sm font-bold rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 disabled:opacity-40';
export const btnGhost = 'px-5 py-2.5 text-sm font-semibold rounded-lg bg-slate-800 hover:bg-slate-700';

/** Si varias personas comparten pantalla, lo secreto se tapa hasta que quien toca lo pide */
export const Secret: React.FC<{ player: PlayerState; shared: boolean; children: React.ReactNode }> = ({ player, shared, children }) => {
  const [shown, setShown] = useState(!shared);
  if (shown) return <>{children}</>;
  return (
    <div className="text-center py-6 space-y-4">
      <p>
        Solo para <strong style={{ color: player.lightColor }}>{player.name}</strong>. Que nadie más mire la pantalla.
      </p>
      <button type="button" onClick={() => setShown(true)} className={`${btnPrimary} inline-flex items-center gap-2`}>
        <Eye className="w-4 h-4" /> Mostrar
      </button>
    </div>
  );
};

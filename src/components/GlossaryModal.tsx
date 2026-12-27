import React, { useMemo, useState } from 'react';
import { BookOpen, Search, X } from 'lucide-react';
import { GLOSSARY_ENTRIES, GlossaryEntry } from '../game/education';

interface GlossaryModalProps {
  onClose: () => void;
}

const CATEGORIES: ('Todas' | GlossaryEntry['category'])[] = [
  'Todas',
  'Ataque',
  'Defensa',
  'Arquitectura',
];

export const GlossaryModal: React.FC<GlossaryModalProps> = ({ onClose }) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'Todas' | GlossaryEntry['category']>('Todas');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GLOSSARY_ENTRIES.filter((entry) => {
      if (category !== 'Todas' && entry.category !== category) return false;
      if (!q) return true;
      return (
        entry.term.toLowerCase().includes(q) ||
        entry.definition.toLowerCase().includes(q) ||
        (entry.gameMapping?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [query, category]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="glossary-title"
    >
      <div className="w-full max-w-2xl bg-[#0c1626] border border-slate-700/80 rounded-xl shadow-2xl overflow-hidden animate-panel-in max-h-[88vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 bg-[#08101c]">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-sky-400" />
            <div>
              <h2 id="glossary-title" className="font-display text-2xl font-bold text-slate-100 leading-none">
                Academia SOC · Glosario
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Conceptos reales de ciberseguridad conectados con las mecánicas del juego.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar glosario"
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 py-3 border-b border-slate-800 bg-[#0a1322] flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar concepto..."
              aria-label="Buscar en el glosario de ciberseguridad"
              className="w-full bg-[#070d17] border border-slate-700/80 rounded-md pl-8 pr-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
            />
          </div>
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#070d17] border border-slate-800">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                  category === cat
                    ? 'bg-sky-500/25 text-sky-200'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="p-5 overflow-y-auto war-scroll space-y-3">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-400">
              No se encontraron conceptos con ese filtro.
            </div>
          ) : (
            filtered.map((entry) => (
              <div
                key={entry.term}
                className="p-3.5 rounded-lg bg-[#08101c] border border-slate-800 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-lg font-bold text-slate-100">{entry.term}</h3>
                  <span className="text-[11px] font-medium text-sky-300">{entry.category}</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">{entry.definition}</p>
                {entry.gameMapping && (
                  <p className="text-[11px] text-emerald-300/90 pt-1 border-t border-slate-800/80">
                    En el juego: {entry.gameMapping}
                  </p>
                )}
              </div>
            ))
          )}
        </div>

        <div className="flex justify-end px-5 py-3 border-t border-slate-800 bg-[#08101c]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-100 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};

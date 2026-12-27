import React, { useState } from 'react';
import { CheckCircle2, GraduationCap, X, XCircle } from 'lucide-react';
import { TriviaQuestion } from '../game/education';

interface TriviaModalProps {
  question: TriviaQuestion;
  onComplete: (correct: boolean) => void;
  onClose: () => void;
}

export const TriviaModal: React.FC<TriviaModalProps> = ({
  question,
  onComplete,
  onClose,
}) => {
  const [selected, setSelected] = useState<number | null>(null);
  const answered = selected !== null;
  const isCorrect = selected === question.correctIndex;

  const handleChoose = (idx: number) => {
    if (answered) return;
    setSelected(idx);
    onComplete(idx === question.correctIndex);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="trivia-title"
    >
      <div className="w-full max-w-lg bg-[#0c1626] border border-slate-700/80 rounded-xl shadow-2xl overflow-hidden animate-panel-in">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 bg-[#08101c]">
          <div className="flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-emerald-400" />
            <div>
              <h2 id="trivia-title" className="font-display text-xl font-bold text-slate-100 leading-none">
                Reto SOC · +1 bot de refuerzo
              </h2>
              <p className="text-[11px] text-slate-400 mt-0.5">{question.category}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar reto SOC"
            className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-base font-medium text-slate-100 leading-snug">
            {question.question}
          </p>

          <div className="space-y-2">
            {question.options.map((opt, idx) => {
              let style =
                'bg-[#08101c] border-slate-700/80 text-slate-200 hover:border-sky-400/70 hover:bg-slate-800/70';
              if (answered) {
                if (idx === question.correctIndex) {
                  style = 'bg-emerald-950/70 border-emerald-400 text-emerald-100';
                } else if (idx === selected) {
                  style = 'bg-red-950/70 border-red-400 text-red-100';
                } else {
                  style = 'bg-[#08101c] border-slate-800 text-slate-500 opacity-65';
                }
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={answered}
                  onClick={() => handleChoose(idx)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-sm transition-colors flex items-center justify-between gap-2 ${style}`}
                >
                  <span>{opt}</span>
                  {answered && idx === question.correctIndex && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  )}
                  {answered && idx === selected && idx !== question.correctIndex && (
                    <XCircle className="w-4 h-4 text-red-400 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {answered && (
            <div
              className={`p-3.5 rounded-lg border text-xs leading-relaxed ${
                isCorrect
                  ? 'bg-emerald-950/40 border-emerald-500/50 text-emerald-100'
                  : 'bg-amber-950/40 border-amber-500/50 text-amber-100'
              }`}
            >
              <div className="font-bold mb-1">
                {isCorrect
                  ? '¡Correcto! Recibes +1 bot extra para desplegar este turno.'
                  : 'No fue correcta esta vez — sigue aprendiendo:'}
              </div>
              <p>{question.explanation}</p>
            </div>
          )}
        </div>

        <div className="flex justify-end px-5 py-3.5 border-t border-slate-800 bg-[#08101c]">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-xs font-bold rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 transition-colors"
          >
            {answered ? 'Continuar' : 'Omitir reto'}
          </button>
        </div>
      </div>
    </div>
  );
};

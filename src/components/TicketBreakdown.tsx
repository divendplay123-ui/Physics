import type { PhysicsTicket } from '../types/physics';
import { MathFormula } from './MathFormula';
import { PhysicsText } from './PhysicsText';

interface TicketBreakdownProps {
  ticket: PhysicsTicket;
  compact?: boolean;
}

export function TicketBreakdown({ ticket, compact = false }: TicketBreakdownProps) {
  return (
    <div className={compact ? 'space-y-5' : 'space-y-6'}>
      {/* Key Formulas */}
      <section aria-label="Ключевые формулы">
        <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-3">
          Ключевые формулы
        </h4>
        <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl bg-slate-50/80 dark:bg-slate-800/50 px-4">
          {ticket.formulas.map((formula, idx) => (
            <div key={idx} className="py-3.5 first:pt-4 last:pb-4">
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                <PhysicsText text={formula.label} />
              </p>
              <MathFormula latex={formula.latex} display />
              {formula.legend && (
                <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  <PhysicsText text={formula.legend} />
                </p>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Structured Summary */}
      <section aria-label="Суть и структура ответа">
        <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-3">
          Структура ответа на коллоквиуме
        </h4>
        <ul className="space-y-2.5 text-[15px] leading-relaxed text-slate-800 dark:text-slate-200">
          {ticket.summaryPoints.map((point, idx) => (
            <li key={idx} className="flex gap-3">
              <span className="font-mono text-xs font-semibold text-blue-700 dark:text-blue-400 pt-1 shrink-0 tabular-nums">
                {String(idx + 1).padStart(2, '0')}
              </span>
              <span>
                <PhysicsText text={point} />
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* Step-by-step Derivation */}
      {ticket.derivationSteps && ticket.derivationSteps.length > 0 && (
        <section
          aria-label="Пошаговый вывод формулы"
          className="pt-4 border-t border-slate-100 dark:border-slate-800"
        >
          <h4 className="text-xs font-semibold text-blue-700 dark:text-blue-400 mb-3">
            Пошаговый вывод
          </h4>
          <ol className="space-y-2.5 text-[14.5px] leading-relaxed text-slate-700 dark:text-slate-300">
            {ticket.derivationSteps.map((step, idx) => (
              <li key={idx} className="flex gap-3">
                <span className="font-mono text-xs font-semibold text-slate-400 dark:text-slate-500 pt-1 shrink-0 tabular-nums">
                  Шаг {idx + 1}
                </span>
                <span>
                  <PhysicsText text={step} />
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* Exam Trap / Tip */}
      <section
        aria-label="На что обратит внимание преподаватель"
        className="rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/60 px-4 py-3.5"
      >
        <p className="text-xs font-semibold text-amber-800 dark:text-amber-300 mb-1">
          Совет и ловушка на коллоквиуме
        </p>
        <p className="text-sm leading-relaxed text-amber-950/90 dark:text-amber-100/90">
          <PhysicsText text={ticket.examTip} />
        </p>
      </section>
    </div>
  );
}

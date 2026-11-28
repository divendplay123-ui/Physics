import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import type {
  ColloquiumMeta,
  QuizMode,
  QuizQuestion,
  ReviewGrade,
} from '../types/physics';
import { getQuizzesByColloquium, getTicketById } from '../data/tickets';
import { MathFormula } from './MathFormula';
import { PhysicsText } from './PhysicsText';

interface QuizViewProps {
  colloquium: ColloquiumMeta;
  onSyncSrsFromQuiz: (ticketId: number, grade: ReviewGrade) => void;
  onOpenTicket: (ticketId: number) => void;
}

const MODE_TABS: { id: QuizMode; label: string; subtitle: string }[] = [
  { id: 'choice', label: 'Тест', subtitle: 'Понимание законов и условий' },
  { id: 'formula', label: 'Формулы', subtitle: 'Узнавание точных уравнений' },
  { id: 'blitz', label: 'Блиц', subtitle: 'Верно / Неверно: ловушки коллока' },
];

export function QuizView({
  colloquium,
  onSyncSrsFromQuiz,
  onOpenTicket,
}: QuizViewProps) {
  const [mode, setMode] = useState<QuizMode>('choice');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [results, setResults] = useState<{ question: QuizQuestion; correct: boolean }[]>([]);
  const [finished, setFinished] = useState(false);

  const questions = useMemo(
    () => getQuizzesByColloquium(colloquium.id, mode),
    [colloquium.id, mode]
  );

  // Reset quiz session whenever colloquium or mode changes
  useEffect(() => {
    setCurrentIndex(0);
    setSelectedOptionId(null);
    setResults([]);
    setFinished(false);
  }, [colloquium.id, mode]);

  const currentQuestion = questions[currentIndex];
  const isAnswered = selectedOptionId !== null;
  const isCorrect = currentQuestion ? selectedOptionId === currentQuestion.correctOptionId : false;

  const handleSelectOption = (optionId: string) => {
    if (!currentQuestion || isAnswered) return;
    setSelectedOptionId(optionId);
    const correct = optionId === currentQuestion.correctOptionId;
    setResults((prev) => [...prev, { question: currentQuestion, correct }]);
    onSyncSrsFromQuiz(currentQuestion.ticketId, correct ? 'good' : 'again');
  };

  const handleNext = () => {
    if (currentIndex + 1 >= questions.length) {
      setFinished(true);
    } else {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOptionId(null);
    }
  };

  const handleRestart = () => {
    setCurrentIndex(0);
    setSelectedOptionId(null);
    setResults([]);
    setFinished(false);
  };

  const correctCount = results.filter((r) => r.correct).length;
  const relatedTicket = currentQuestion ? getTicketById(currentQuestion.ticketId) : undefined;

  return (
    <div className="space-y-5 max-w-4xl">
      {/* Mode Switcher Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Режимы тестирования"
          className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/90 self-start"
        >
          {MODE_TABS.map((tab) => {
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setMode(tab.id)}
                className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          {colloquium.shortLabel} ({colloquium.rangeLabel}) ·{' '}
          {MODE_TABS.find((t) => t.id === mode)?.subtitle}
        </p>
      </div>

      {/* Finished Summary Screen */}
      {finished ? (
        <section
          aria-label="Результаты теста"
          className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-6 sm:p-8 space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
            <div>
              <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                Раунд завершён · {colloquium.shortLabel}
              </p>
              <h2 className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
                Верно {correctCount} из {questions.length} (
                {Math.round((correctCount / Math.max(1, questions.length)) * 100)}%)
              </h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Результаты автоматически учтены в расписании SM-2: ошибочные билеты перенесены в начало очереди повторения.
              </p>
            </div>
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Пройти заново</span>
            </button>
          </div>

          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {results.map((item, idx) => (
              <li key={item.question.id} className="py-3.5 flex items-start justify-between gap-4">
                <div className="flex items-start gap-3 min-w-0">
                  {item.correct ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                      {idx + 1}. <PhysicsText text={item.question.prompt} />
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      <PhysicsText text={item.question.explanation} />
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenTicket(item.question.ticketId)}
                  className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 min-h-[36px] px-2 cursor-pointer"
                >
                  Билет №{item.question.ticketId}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : currentQuestion ? (
        <article className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
          {/* Progress Bar */}
          <div className="h-1 bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full bg-blue-700 dark:bg-blue-500 transition-all duration-200"
              style={{ width: `${((currentIndex + (isAnswered ? 1 : 0)) / questions.length) * 100}%` }}
            />
          </div>

          <div className="p-5 sm:p-6 space-y-5">
            {/* Unboxed Question Metadata */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <div className="flex items-center gap-2 tabular-nums">
                <span className="font-mono font-semibold text-blue-700 dark:text-blue-400">
                  Вопрос {currentIndex + 1} / {questions.length}
                </span>
                <span aria-hidden="true">·</span>
                <span>Билет №{currentQuestion.ticketId}</span>
              </div>
              <span className="tabular-nums">
                Верно в сессии: <strong className="text-slate-800 dark:text-slate-200">{correctCount}</strong>
              </span>
            </div>

            {/* Prompt */}
            <h2 className="text-lg sm:text-xl font-bold leading-snug text-slate-900 dark:text-slate-50 [text-wrap:balance]">
              <PhysicsText text={currentQuestion.prompt} />
            </h2>

            {currentQuestion.promptLatex && (
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 px-4 py-3">
                <MathFormula latex={currentQuestion.promptLatex} display />
              </div>
            )}

            {/* Options Grid */}
            <div className={mode === 'blitz' ? 'grid grid-cols-1 sm:grid-cols-2 gap-2.5' : 'space-y-2'}>
              {currentQuestion.options.map((opt, idx) => {
                const isSelected = selectedOptionId === opt.id;
                const isRightOption = opt.id === currentQuestion.correctOptionId;

                let stateClasses =
                  'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-400 dark:hover:border-blue-600 hover:bg-blue-50/40 dark:hover:bg-blue-950/30 text-slate-800 dark:text-slate-100';

                if (isAnswered) {
                  if (isRightOption) {
                    stateClasses =
                      'border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-100';
                  } else if (isSelected) {
                    stateClasses =
                      'border-rose-400 bg-rose-50/80 dark:bg-rose-950/40 text-rose-950 dark:text-rose-100';
                  } else {
                    stateClasses =
                      'border-slate-200/70 dark:border-slate-800/70 bg-slate-50/50 dark:bg-slate-900/50 text-slate-400 dark:text-slate-500';
                  }
                }

                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={isAnswered}
                    onClick={() => handleSelectOption(opt.id)}
                    className={`w-full min-h-[48px] px-4 py-2.5 rounded-xl border text-left transition-colors duration-100 flex items-center justify-between gap-3 ${
                      isAnswered ? 'cursor-default' : 'cursor-pointer active:scale-[0.99]'
                    } ${stateClasses}`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      {mode !== 'blitz' && (
                        <span className="font-mono text-xs font-semibold opacity-60 shrink-0">
                          {String.fromCharCode(65 + idx)}
                        </span>
                      )}
                      {opt.latex ? (
                        <div className="overflow-x-auto flex-1">
                          <MathFormula latex={opt.latex} display={false} />
                        </div>
                      ) : (
                        <span className="text-sm sm:text-[15px] font-medium leading-snug">
                          <PhysicsText text={opt.text} />
                        </span>
                      )}
                    </div>

                    {isAnswered && isRightOption && (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    )}
                    {isAnswered && isSelected && !isRightOption && (
                      <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Instant Pre-Generated Breakdown After Answer */}
            {isAnswered && (
              <div
                role="region"
                aria-label="Разбор ответа"
                className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    {isCorrect ? (
                      <>
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
                          Верно · Билет №{currentQuestion.ticketId} закреплён в SM-2
                        </span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
                        <span className="text-sm font-bold text-rose-700 dark:text-rose-400">
                          Ошибка · Билет №{currentQuestion.ticketId} возвращён на повтор
                        </span>
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex items-center justify-center gap-2 min-h-[42px] px-5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>
                      {currentIndex + 1 >= questions.length ? 'Показать итоги' : 'Следующий вопрос'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 px-4 py-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Готовый разбор
                    </p>
                    <button
                      type="button"
                      onClick={() => onOpenTicket(currentQuestion.ticketId)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Билет №{currentQuestion.ticketId} в карточках</span>
                    </button>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                    <PhysicsText text={currentQuestion.explanation} />
                  </p>
                  {currentQuestion.explanationLatex && (
                    <div className="pt-0.5">
                      <MathFormula latex={currentQuestion.explanationLatex} display />
                    </div>
                  )}
                  {relatedTicket && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200/70 dark:border-slate-700/70">
                      Ловушка билета: <PhysicsText text={relatedTicket.examTip} />
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </article>
      ) : null}
    </div>
  );
}

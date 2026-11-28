import { useEffect, useMemo, useState } from 'react';
import {
  ChevronRight,
  Clock,
  Eye,
  Lightbulb,
  RotateCcw,
  SkipForward,
  Zap,
} from 'lucide-react';
import type {
  CardProgress,
  ColloquiumMeta,
  MemorySettings,
  PhysicsTicket,
  ReviewGrade,
} from '../types/physics';
import {
  buildStudyQueue,
  createInitialProgress,
  estimateRetentionPercent,
  formatNextReviewRelative,
  isCardDue,
  LEITNER_BOX_LABELS,
  previewIntervals,
  summarizeColloquiumProgress,
} from '../utils/srs';
import { TicketBreakdown } from './TicketBreakdown';
import { PhysicsText } from './PhysicsText';

interface FlashcardsViewProps {
  colloquium: ColloquiumMeta;
  tickets: PhysicsTicket[];
  progressMap: Record<number, CardProgress>;
  settings: MemorySettings;
  pinnedTicketId: number | null;
  onClearPin: () => void;
  onGrade: (ticketId: number, grade: ReviewGrade) => void;
  onToggleCramMode: (enabled: boolean) => void;
}

const GRADE_CONFIG: {
  grade: ReviewGrade;
  label: string;
  shortcut: string;
  className: string;
}[] = [
  {
    grade: 'again',
    label: 'Снова',
    shortcut: '1',
    className:
      'bg-rose-50 hover:bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-950/50 dark:hover:bg-rose-950/80 dark:text-rose-300 dark:border-rose-900',
  },
  {
    grade: 'hard',
    label: 'Трудно',
    shortcut: '2',
    className:
      'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:hover:bg-amber-950/80 dark:text-amber-300 dark:border-amber-900',
  },
  {
    grade: 'good',
    label: 'Хорошо',
    shortcut: '3',
    className:
      'bg-blue-50 hover:bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-950/50 dark:hover:bg-blue-950/80 dark:text-blue-300 dark:border-blue-900',
  },
  {
    grade: 'easy',
    label: 'Легко',
    shortcut: '4',
    className:
      'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:hover:bg-emerald-950/80 dark:text-emerald-300 dark:border-emerald-900',
  },
];

export function FlashcardsView({
  colloquium,
  tickets,
  progressMap,
  settings,
  pinnedTicketId,
  onClearPin,
  onGrade,
  onToggleCramMode,
}: FlashcardsViewProps) {
  const [now, setNow] = useState(() => Date.now());
  const [isFlipped, setIsFlipped] = useState(false);
  const [showHints, setShowHints] = useState(false);
  const [skippedIds, setSkippedIds] = useState<number[]>([]);
  const [selectedQueueId, setSelectedQueueId] = useState<number | null>(null);
  const [lastFeedback, setLastFeedback] = useState<string | null>(null);

  // Reset local card UI when switching colloquium or receiving a pinned ticket
  useEffect(() => {
    setIsFlipped(false);
    setShowHints(false);
    setSkippedIds([]);
    setSelectedQueueId(pinnedTicketId);
    setNow(Date.now());
  }, [colloquium.id, pinnedTicketId]);

  const queue = useMemo(
    () => buildStudyQueue(tickets, progressMap, now, { shuffleNew: settings.shuffleNew }),
    [tickets, progressMap, now, settings.shuffleNew]
  );

  const summary = useMemo(
    () => summarizeColloquiumProgress(tickets, progressMap, now),
    [tickets, progressMap, now]
  );

  const activeTicket = useMemo(() => {
    if (selectedQueueId !== null) {
      const found = tickets.find((t) => t.id === selectedQueueId);
      if (found) return found;
    }
    const nonSkipped = queue.find((t) => !skippedIds.includes(t.id));
    return nonSkipped ?? queue[0] ?? tickets[0];
  }, [queue, tickets, skippedIds, selectedQueueId]);

  const activeProgress = useMemo(() => {
    if (!activeTicket) return createInitialProgress(1);
    return progressMap[activeTicket.id] ?? createInitialProgress(activeTicket.id);
  }, [activeTicket, progressMap]);

  const intervalPreviews = useMemo(
    () => previewIntervals(activeProgress, now, settings.cramMode),
    [activeProgress, now, settings.cramMode]
  );

  const handleGrade = (grade: ReviewGrade) => {
    if (!activeTicket) return;
    const nextInterval = intervalPreviews[grade];
    onGrade(activeTicket.id, grade);
    setLastFeedback(`Билет №${activeTicket.id} → повтор через ${nextInterval}`);
    setIsFlipped(false);
    setShowHints(false);
    setSelectedQueueId(null);
    if (pinnedTicketId === activeTicket.id) {
      onClearPin();
    }
    setSkippedIds((prev) => prev.filter((id) => id !== activeTicket.id));
    setNow(Date.now());
  };

  const handleSkip = () => {
    if (!activeTicket) return;
    setIsFlipped(false);
    setShowHints(false);
    setSelectedQueueId(null);
    onClearPin();
    setSkippedIds((prev) => {
      const next = [...prev, activeTicket.id];
      return next.length >= tickets.length ? [] : next;
    });
  };

  // Keyboard shortcuts for fast desktop study (Space to flip, 1-4 to rate)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey
      ) {
        return;
      }
      if (e.code === 'Space' && !isFlipped) {
        e.preventDefault();
        setIsFlipped(true);
      } else if (isFlipped) {
        if (e.key === '1') handleGrade('again');
        else if (e.key === '2') handleGrade('hard');
        else if (e.key === '3') handleGrade('good');
        else if (e.key === '4') handleGrade('easy');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (!activeTicket) return null;

  const boxInfo = LEITNER_BOX_LABELS[activeProgress.leitnerBox];
  const retention = estimateRetentionPercent(activeProgress, now);
  const dueNow = isCardDue(activeProgress, now);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Main Active Recall Card Stage */}
      <div className="lg:col-span-8 space-y-4">
        {/* Compact Colloquium Context Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {colloquium.shortLabel}: {colloquium.title}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              К повтору: <strong className="text-slate-800 dark:text-slate-200">{summary.dueCount}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              Новые: <strong className="text-slate-800 dark:text-slate-200">{summary.newCount}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              Освоено: <strong className="text-emerald-700 dark:text-emerald-400">{summary.masteredCount}/{summary.total}</strong>
            </span>
          </div>

          {lastFeedback && (
            <span className="text-blue-700 dark:text-blue-400 font-medium tabular-nums">
              {lastFeedback}
            </span>
          )}
        </div>

        {/* Flashcard Surface */}
        <article
          aria-label={`Карточка билета ${activeTicket.id}`}
          className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden"
        >
          {/* Card Header Metadata (Zero-Pill Clean Typography) */}
          <div className="px-5 sm:px-7 pt-5 pb-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-mono font-semibold text-blue-700 dark:text-blue-400 tabular-nums">
                Билет №{activeTicket.id}
              </span>
              {activeTicket.hasDerivation && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-amber-700 dark:text-amber-400">
                    Вывод формулы
                  </span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>Коробка {activeProgress.leitnerBox} ({boxInfo.name})</span>
              {activeProgress.leitnerBox > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className={dueNow ? 'text-rose-600 dark:text-rose-400 font-medium' : ''}>
                    {formatNextReviewRelative(activeProgress, now)}
                  </span>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={handleSkip}
              className="inline-flex items-center gap-1 min-h-[36px] px-2.5 rounded-lg text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              aria-label="Пропустить билет и перейти к следующему"
            >
              <span>Другой</span>
              <SkipForward className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Question Body */}
          <div className="px-5 sm:px-7 py-6">
            <h2 className="text-lg sm:text-xl font-bold leading-snug text-slate-900 dark:text-slate-50 [text-wrap:balance]">
              {activeTicket.title}
            </h2>

            {!isFlipped ? (
              <div className="mt-6 space-y-5">
                <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                  Попробуйте мысленно проговорить определения, записать главные формулы и ключевые шаги вывода, затем переверните карточку для проверки.
                </p>

                {/* Optional Recall Hint Disclosure */}
                <div>
                  <button
                    type="button"
                    onClick={() => setShowHints((prev) => !prev)}
                    aria-expanded={showHints}
                    className="inline-flex items-center gap-2 min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100/90 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                  >
                    <Lightbulb className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                    <span>{showHints ? 'Скрыть опорные пункты' : 'Показать опорные пункты (подсказка)'}</span>
                  </button>

                  {showHints && (
                    <ul className="mt-3 space-y-1.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 px-4 py-3.5 text-sm text-slate-700 dark:text-slate-300">
                      {activeTicket.hints.map((hint, idx) => (
                        <li key={idx} className="flex gap-2.5">
                          <span className="font-mono text-xs text-slate-400 pt-0.5">{idx + 1}.</span>
                          <span>
                            <PhysicsText text={hint} />
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Primary Flip Action */}
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setIsFlipped(true)}
                    className="w-full min-h-[48px] px-6 py-3 rounded-xl bg-blue-700 hover:bg-blue-800 active:scale-[0.99] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
                  >
                    <Eye className="w-4 h-4 shrink-0" />
                    <span>Показать разбор и формулы</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-6 pt-6 border-t border-slate-100 dark:border-slate-800 space-y-6">
                {/* Pre-generated Breakdown */}
                <TicketBreakdown ticket={activeTicket} />

                {/* SM-2 Rating Dock */}
                <div className="pt-5 border-t border-slate-100 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Насколько уверенно вспомнили? (SM-2)
                    </p>
                    <button
                      type="button"
                      onClick={() => setIsFlipped(false)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Свернуть ответ</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {GRADE_CONFIG.map(({ grade, label, shortcut, className }) => (
                      <button
                        key={grade}
                        type="button"
                        onClick={() => handleGrade(grade)}
                        className={`min-h-[54px] px-3 py-2 rounded-xl border text-center flex flex-col items-center justify-center transition-colors active:scale-[0.98] cursor-pointer ${className}`}
                        aria-label={`Оценить как ${label}, следующий повтор через ${intervalPreviews[grade]}`}
                      >
                        <span className="text-sm font-bold leading-tight">{label}</span>
                        <span className="text-[11px] opacity-80 font-mono tabular-nums mt-0.5">
                          {intervalPreviews[grade]}
                          <span className="hidden sm:inline opacity-60"> · [{shortcut}]</span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </article>
      </div>

      {/* Right Rail (Desktop) / Below-Card Control Deck (Mobile): SM-2 Queue & Cram Toggle */}
      <aside
        aria-label="Очередь интервального повторения"
        className="lg:col-span-4 space-y-4"
      >
        {/* Exam Cram Mode Toggle Card */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Режим «До коллока &lt; 24ч»
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {settings.cramMode
                  ? 'Интервалы сжаты в минуты и часы (1м → 15м → 1ч → 4ч) для быстрого прогона перед сдачей.'
                  : 'Стандартная схема SM-2 по дням (1д → 6д → 15д) для долгосрочного запоминания.'}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.cramMode}
              aria-label="Переключить экспресс-режим до коллоквиума"
              onClick={() => onToggleCramMode(!settings.cramMode)}
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                settings.cramMode ? 'bg-blue-700' : 'bg-slate-200 dark:bg-slate-700'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                  settings.cramMode ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-3">
            <div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Удержание памяти</p>
              <p className="text-xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
                {summary.averageRetention}%
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Текущий билет</p>
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 tabular-nums mt-1.5 flex items-center gap-1.5">
                {activeProgress.leitnerBox > 0 ? (
                  <>
                    <Clock className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    <span>Память ~{retention}%</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                    <span>Первое изучение</span>
                  </>
                )}
              </p>
            </div>
          </div>
        </div>

        {/* Priority Queue Preview */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Очередь повторения ({colloquium.rangeLabel})
            </h3>
            <span className="text-[11px] font-mono text-slate-400 tabular-nums">
              {tickets.length} билетов
            </span>
          </div>

          <ul className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[340px] overflow-y-auto">
            {queue.slice(0, 8).map((ticket) => {
              const p = progressMap[ticket.id] ?? createInitialProgress(ticket.id);
              const isCurrent = ticket.id === activeTicket.id;
              const due = isCardDue(p, now);
              return (
                <li key={ticket.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedQueueId(ticket.id);
                      setIsFlipped(false);
                      setShowHints(false);
                    }}
                    className={`w-full text-left px-5 py-3 min-h-[48px] flex items-center gap-3 transition-colors cursor-pointer ${
                      isCurrent
                        ? 'bg-blue-50/80 dark:bg-blue-950/40'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <span
                      className={`font-mono text-xs font-bold tabular-nums shrink-0 w-7 ${
                        isCurrent
                          ? 'text-blue-700 dark:text-blue-400'
                          : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      №{ticket.id}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                        {ticket.title}
                      </p>
                      <p
                        className={`text-[11px] mt-0.5 ${
                          due
                            ? 'text-rose-600 dark:text-rose-400 font-medium'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        Коробка {p.leitnerBox} · {formatNextReviewRelative(p, now)}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0" />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </aside>
    </div>
  );
}

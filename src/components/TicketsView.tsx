import { useEffect, useMemo, useState } from 'react';
import {
  ChevronRight,
  Layers,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import type { CardProgress, ColloquiumMeta, PhysicsTicket } from '../types/physics';
import {
  createInitialProgress,
  formatNextReviewRelative,
  isCardDue,
  LEITNER_BOX_LABELS,
} from '../utils/srs';
import { TicketBreakdown } from './TicketBreakdown';

interface TicketsViewProps {
  colloquium: ColloquiumMeta;
  tickets: PhysicsTicket[];
  progressMap: Record<number, CardProgress>;
  onPracticeTicket: (ticketId: number) => void;
  onResetTicket: (ticketId: number) => void;
}

type TicketFilter = 'all' | 'due' | 'derivation' | 'mastered';

const FILTERS: { id: TicketFilter; label: string }[] = [
  { id: 'all', label: 'Все' },
  { id: 'due', label: 'К повтору' },
  { id: 'derivation', label: 'С выводом' },
  { id: 'mastered', label: 'Освоено' },
];

export function TicketsView({
  colloquium,
  tickets,
  progressMap,
  onPracticeTicket,
  onResetTicket,
}: TicketsViewProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<TicketFilter>('all');
  const [selectedTicketId, setSelectedTicketId] = useState<number>(tickets[0]?.id ?? 1);
  const [mobileModalOpen, setMobileModalOpen] = useState(false);

  const now = Date.now();

  useEffect(() => {
    setSelectedTicketId(tickets[0]?.id ?? 1);
    setMobileModalOpen(false);
    setQuery('');
    setFilter('all');
  }, [colloquium.id, tickets]);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const handleChange = (e: MediaQueryListEvent) => {
      if (e.matches) setMobileModalOpen(false);
    };
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  const filteredTickets = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tickets.filter((ticket) => {
      const p = progressMap[ticket.id] ?? createInitialProgress(ticket.id);
      if (filter === 'due' && !(p.leitnerBox === 0 || isCardDue(p, now))) return false;
      if (filter === 'derivation' && !ticket.hasDerivation) return false;
      if (filter === 'mastered' && p.leitnerBox < 3) return false;

      if (!q) return true;
      return (
        String(ticket.id) === q ||
        ticket.title.toLowerCase().includes(q) ||
        ticket.tags.some((tag) => tag.toLowerCase().includes(q)) ||
        ticket.summaryPoints.some((pt) => pt.toLowerCase().includes(q))
      );
    });
  }, [tickets, progressMap, filter, query, now]);

  const selectedTicket =
    filteredTickets.find((t) => t.id === selectedTicketId) ??
    tickets.find((t) => t.id === selectedTicketId) ??
    filteredTickets[0] ??
    tickets[0];

  const selectedProgress = selectedTicket
    ? progressMap[selectedTicket.id] ?? createInitialProgress(selectedTicket.id)
    : createInitialProgress(1);

  return (
    <div className="space-y-4">
      {/* Search & Filter Row */}
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <label htmlFor="ticket-search-input" className="sr-only">
            Поиск по билетам
          </label>
          <input
            id="ticket-search-input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Поиск в ${colloquium.shortLabel} (№, формула, термин)...`}
            className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600"
          />
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/90 overflow-x-auto self-start sm:self-auto">
          {FILTERS.map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Desktop 2-Column Split / Mobile List + Modal */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Ticket List */}
        <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              {colloquium.title}
            </span>
            <span className="font-mono tabular-nums">
              {filteredTickets.length} из {tickets.length}
            </span>
          </div>

          {filteredTickets.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                По вашему запросу билетов не найдено.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setFilter('all');
                }}
                className="mt-3 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
              >
                Сбросить фильтры
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800 lg:max-h-[68vh] lg:overflow-y-auto">
              {filteredTickets.map((ticket) => {
                const p = progressMap[ticket.id] ?? createInitialProgress(ticket.id);
                const active = selectedTicket?.id === ticket.id;
                const due = isCardDue(p, now);
                return (
                  <li key={ticket.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedTicketId(ticket.id);
                        if (window.matchMedia('(max-width: 1023px)').matches) {
                          setMobileModalOpen(true);
                        }
                      }}
                      className={`w-full text-left px-5 py-3.5 min-h-[64px] flex items-start gap-3.5 transition-colors cursor-pointer ${
                        active
                          ? 'bg-blue-50/80 dark:bg-blue-950/40'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <span
                        className={`font-mono text-sm font-bold tabular-nums pt-0.5 w-7 shrink-0 ${
                          active
                            ? 'text-blue-700 dark:text-blue-400'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        {String(ticket.id).padStart(2, '0')}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug line-clamp-2">
                          {ticket.title}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                          <span>Коробка {p.leitnerBox}</span>
                          <span aria-hidden="true">·</span>
                          <span className={due ? 'text-rose-600 dark:text-rose-400 font-medium' : ''}>
                            {formatNextReviewRelative(p, now)}
                          </span>
                          {ticket.hasDerivation && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-amber-700 dark:text-amber-400 font-medium">
                                Вывод
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0 mt-1" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Desktop Right Breakdown Panel */}
        {selectedTicket && (
          <section
            aria-label={`Полный разбор билета ${selectedTicket.id}`}
            className="hidden lg:block lg:col-span-7 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-7 space-y-6"
          >
            <div className="pb-5 border-b border-slate-100 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono font-bold text-blue-700 dark:text-blue-400">
                    Билет №{selectedTicket.id}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Коробка {selectedProgress.leitnerBox} ({LEITNER_BOX_LABELS[selectedProgress.leitnerBox].name})
                  </span>
                  {selectedTicket.hasDerivation && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-amber-700 dark:text-amber-400 font-medium">
                        Требуется вывод
                      </span>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {selectedProgress.leitnerBox > 0 && (
                    <button
                      type="button"
                      onClick={() => onResetTicket(selectedTicket.id)}
                      className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      aria-label={`Сбросить прогресс билета ${selectedTicket.id}`}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Сбросить</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onPracticeTicket(selectedTicket.id)}
                    className="inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>В карточки</span>
                  </button>
                </div>
              </div>

              <h2 className="text-xl font-bold leading-snug text-slate-900 dark:text-slate-50 [text-wrap:balance]">
                {selectedTicket.title}
              </h2>
            </div>

            <TicketBreakdown ticket={selectedTicket} />
          </section>
        )}
      </div>

      {/* Mobile Bottom Sheet / Modal for Ticket Breakdown */}
      {mobileModalOpen && selectedTicket && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex items-end bg-slate-950/60 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="mobile-ticket-title"
        >
          <div className="w-full max-h-[88vh] flex flex-col rounded-t-3xl bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 shadow-2xl">
            <div className="pt-3 pb-1 flex justify-center">
              <div className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700" />
            </div>

            <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-mono font-bold text-blue-700 dark:text-blue-400">
                  Билет №{selectedTicket.id} · Коробка {selectedProgress.leitnerBox}
                </p>
                <h2
                  id="mobile-ticket-title"
                  className="mt-1 text-base font-bold leading-snug text-slate-900 dark:text-slate-100"
                >
                  {selectedTicket.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setMobileModalOpen(false)}
                className="min-h-[44px] min-w-[44px] -mt-1 -mr-2 flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0 cursor-pointer"
                aria-label="Закрыть разбор билета"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-5">
              <TicketBreakdown ticket={selectedTicket} compact />
            </div>

            <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2.5 pb-safe">
              {selectedProgress.leitnerBox > 0 && (
                <button
                  type="button"
                  onClick={() => onResetTicket(selectedTicket.id)}
                  className="min-h-[46px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  Сбросить
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setMobileModalOpen(false);
                  onPracticeTicket(selectedTicket.id);
                }}
                className="flex-1 min-h-[46px] px-5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Layers className="w-4 h-4" />
                <span>Повторить в карточках</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

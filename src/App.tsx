import { useMemo, useState } from 'react';
import {
  BookOpen,
  Brain,
  CheckSquare,
  Layers,
  Moon,
  Sun,
} from 'lucide-react';
import type { AppTab, ColloquiumId } from './types/physics';
import {
  COLLOQUIUMS,
  getColloquiumMeta,
  getTicketById,
  getTicketsByColloquium,
} from './data/tickets';
import { useStudyState } from './hooks/useStudyState';
import { FlashcardsView } from './components/FlashcardsView';
import { QuizView } from './components/QuizView';
import { TicketsView } from './components/TicketsView';
import { MemoryView } from './components/MemoryView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

const NAV_ITEMS: {
  id: AppTab;
  label: string;
  desktopLabel: string;
  icon: typeof Layers;
}[] = [
  { id: 'cards', label: 'Карточки', desktopLabel: 'Карточки SM-2', icon: Layers },
  { id: 'quiz', label: 'Тесты', desktopLabel: 'Тесты и формулы', icon: CheckSquare },
  { id: 'tickets', label: 'Билеты', desktopLabel: 'Билеты (1–47)', icon: BookOpen },
  { id: 'memory', label: 'Память', desktopLabel: 'Схема памяти', icon: Brain },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('cards');
  const [pinnedTicketId, setPinnedTicketId] = useState<number | null>(null);

  const {
    activeColloquium,
    setActiveColloquium,
    progressMap,
    settings,
    updateSettings,
    stats,
    recordCardReview,
    resetTicketProgress,
    resetAllProgress,
  } = useStudyState();

  const colloquiumMeta = useMemo(
    () => getColloquiumMeta(activeColloquium),
    [activeColloquium]
  );

  const colloquiumTickets = useMemo(
    () => getTicketsByColloquium(activeColloquium),
    [activeColloquium]
  );

  const handleSelectColloquium = (id: ColloquiumId) => {
    setActiveColloquium(id);
    setPinnedTicketId(null);
  };

  const handleOpenTicketInCards = (ticketId: number) => {
    const ticket = getTicketById(ticketId);
    if (ticket && ticket.colloquium !== activeColloquium) {
      setActiveColloquium(ticket.colloquium);
    }
    setPinnedTicketId(ticketId);
    setActiveTab('cards');
  };

  return (
    <div className="min-h-screen bg-[#F6F8FB] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] flex flex-col lg:flex-row">
      {/* Desktop Left Navigation Rail */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-white dark:bg-slate-900 border-r border-slate-200/90 dark:border-slate-800 px-4 py-6 justify-between">
        <div className="space-y-8">
          <div className="px-2">
            <span className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
              ФизКоллок
            </span>
          </div>

          <nav aria-label="Основная навигация" className="space-y-1">
            {NAV_ITEMS.map(({ id, desktopLabel, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  aria-current={active ? 'page' : undefined}
                  className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px] shrink-0" />
                  <span>{desktopLabel}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800 px-1">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 px-1 tabular-nums">
            <span>Сегодня: {stats.reviewedToday}</span>
            <span>Серия: {stats.streakDays} дн</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => updateSettings({ darkMode: !settings.darkMode })}
              className="flex-1 min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
              aria-label={settings.darkMode ? 'Включить светлую тему' : 'Включить тёмную тему'}
            >
              {settings.darkMode ? (
                <>
                  <Sun className="w-4 h-4 text-amber-400" />
                  <span>Светлая</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-slate-500" />
                  <span>Тёмная</span>
                </>
              )}
            </button>
            <PWAInstallButton variant="compact" />
          </div>
        </div>
      </aside>

      {/* Mobile Compact Sticky Top App Bar (52px + safe-area top) */}
      <header className="lg:hidden sticky top-0 z-30 pt-safe bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800">
        <div className="h-[52px] px-4 flex items-center justify-between gap-3">
          <span className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0">
            ФизКоллок
          </span>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton variant="compact" />
            <button
              type="button"
              onClick={() => updateSettings({ darkMode: !settings.darkMode })}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label={settings.darkMode ? 'Включить светлую тему' : 'Включить тёмную тему'}
            >
              {settings.darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Canvas */}
      <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-10 pt-4 sm:pt-6 pb-main-safe lg:pb-12">
        <div className="max-w-6xl mx-auto space-y-5 sm:space-y-6">
          {/* Colloquium Switcher (Always 1-Tap Accessible, Non-Sticky on Mobile to Respect 15% Cap) */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-slate-200/80 dark:border-slate-800/90">
            <div
              role="tablist"
              aria-label="Переключатель коллоквиумов"
              className="grid grid-cols-3 sm:inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/75 dark:bg-slate-800/90"
            >
              {COLLOQUIUMS.map((col) => {
                const active = col.id === activeColloquium;
                return (
                  <button
                    key={col.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleSelectColloquium(col.id)}
                    className={`min-h-[42px] px-2 sm:px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer flex items-center justify-center gap-1 sm:gap-1.5 ${
                      active
                        ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    <span>{col.shortLabel}</span>
                    <span className="font-mono text-[11px] opacity-70 tabular-nums">
                      {col.rangeLabel}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between md:justify-end gap-3 text-xs text-slate-500 dark:text-slate-400">
              <span className="truncate">{colloquiumMeta.subtitle}</span>
              {settings.cramMode && (
                <span className="font-semibold text-blue-700 dark:text-blue-400 whitespace-nowrap shrink-0">
                  · Экспресс &lt;24ч
                </span>
              )}
            </div>
          </div>

          {/* Active Workspace View */}
          {activeTab === 'cards' && (
            <FlashcardsView
              colloquium={colloquiumMeta}
              tickets={colloquiumTickets}
              progressMap={progressMap}
              settings={settings}
              pinnedTicketId={pinnedTicketId}
              onClearPin={() => setPinnedTicketId(null)}
              onGrade={recordCardReview}
              onToggleCramMode={(enabled) => updateSettings({ cramMode: enabled })}
            />
          )}

          {activeTab === 'quiz' && (
            <QuizView
              colloquium={colloquiumMeta}
              onSyncSrsFromQuiz={recordCardReview}
              onOpenTicket={handleOpenTicketInCards}
            />
          )}

          {activeTab === 'tickets' && (
            <TicketsView
              colloquium={colloquiumMeta}
              tickets={colloquiumTickets}
              progressMap={progressMap}
              onPracticeTicket={handleOpenTicketInCards}
              onResetTicket={resetTicketProgress}
            />
          )}

          {activeTab === 'memory' && (
            <MemoryView
              activeColloquium={colloquiumMeta}
              progressMap={progressMap}
              settings={settings}
              stats={stats}
              onUpdateSettings={updateSettings}
              onSelectColloquium={handleSelectColloquium}
              onResetAll={resetAllProgress}
            />
          )}
        </div>
      </main>

      {/* Mobile Android Fixed Bottom Navigation Bar (64px) */}
      <nav
        aria-label="Нижняя навигация"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 pb-safe"
      >
        <div className="grid grid-cols-4 h-16 items-center">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                aria-current={active ? 'page' : undefined}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                  active
                    ? 'text-blue-700 dark:text-blue-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-[21px] h-[21px]" strokeWidth={active ? 2.4 : 1.9} />
                <span className="text-[11px] font-semibold tracking-tight leading-none whitespace-nowrap">
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      <OfflineIndicator />
    </div>
  );
}

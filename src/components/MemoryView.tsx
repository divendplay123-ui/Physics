import { useMemo, useState } from 'react';
import { FileText, Moon, Shuffle, Sun, Trash2, Zap } from 'lucide-react';
import type {
  CardProgress,
  ColloquiumId,
  ColloquiumMeta,
  LeitnerBox,
  MemorySettings,
  StudySessionStats,
} from '../types/physics';
import { COLLOQUIUMS, getTicketsByColloquium } from '../data/tickets';
import { LEITNER_BOX_LABELS, summarizeColloquiumProgress } from '../utils/srs';
import { PWAInstallButton } from './PWAInstallButton';

interface MemoryViewProps {
  activeColloquium: ColloquiumMeta;
  progressMap: Record<number, CardProgress>;
  settings: MemorySettings;
  stats: StudySessionStats;
  onUpdateSettings: (patch: Partial<MemorySettings>) => void;
  onSelectColloquium: (id: ColloquiumId) => void;
  onResetAll: () => void;
}

const BOX_ORDER: LeitnerBox[] = [0, 1, 2, 3, 4];

const BOX_BAR_COLORS: Record<LeitnerBox, string> = {
  0: 'bg-slate-300 dark:bg-slate-700',
  1: 'bg-rose-500',
  2: 'bg-amber-500',
  3: 'bg-blue-600',
  4: 'bg-emerald-600',
};

export function MemoryView({
  activeColloquium,
  progressMap,
  settings,
  stats,
  onUpdateSettings,
  onSelectColloquium,
  onResetAll,
}: MemoryViewProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const now = Date.now();

  const summariesByColloquium = useMemo(() => {
    return COLLOQUIUMS.map((col) => {
      const tickets = getTicketsByColloquium(col.id);
      return {
        meta: col,
        summary: summarizeColloquiumProgress(tickets, progressMap, now),
      };
    });
  }, [progressMap, now]);

  const activeSummary =
    summariesByColloquium.find((s) => s.meta.id === activeColloquium.id)?.summary ??
    summariesByColloquium[0].summary;

  const accuracyToday =
    stats.reviewedToday > 0 ? Math.round((stats.correctToday / stats.reviewedToday) * 100) : 0;

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Top 4-KPI Strip */}
      <section aria-label="Статистика запоминания" className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Повторено сегодня</p>
          <p className="mt-1.5 text-2xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
            {stats.reviewedToday}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            Точность: {accuracyToday}%
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Серия дней</p>
          <p className="mt-1.5 text-2xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
            {stats.streakDays}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Регулярность по Эббингаузу
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Освоено ({activeColloquium.shortLabel})
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
            {activeSummary.masteredCount}/{activeSummary.total}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            Коробки 3–4 (уверенно)
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Прогноз удержания</p>
          <p className="mt-1.5 text-2xl font-extrabold text-blue-700 dark:text-blue-400 tabular-nums">
            {activeSummary.averageRetention}%
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            По кривой забывания
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Leitner 5-Box Breakdown + All 3 Colloquiums Overview */}
        <div className="lg:col-span-7 space-y-6">
          <section
            aria-label="Распределение по коробкам Лейтнера"
            className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-5 sm:p-6 space-y-4"
          >
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Схема запоминания: SM-2 + Коробки Лейтнера ({activeColloquium.shortLabel})
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Алгоритм SuperMemo-2 рассчитывает индивидуальный интервал повтора для каждого билета перед тем, как вы его забудете. Ошибочные билеты возвращаются в коробку 1 и показываются чаще.
              </p>
            </div>

            <div className="space-y-3 pt-1">
              {BOX_ORDER.map((box) => {
                const count = activeSummary.boxCounts[box];
                const pct = Math.round((count / Math.max(1, activeSummary.total)) * 100);
                const info = LEITNER_BOX_LABELS[box];
                return (
                  <div key={box} className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2 text-xs">
                      <div>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          Коробка {box} · {info.name}
                        </span>
                        <span className="hidden sm:inline text-slate-400 dark:text-slate-500 ml-2">
                          {info.description}
                        </span>
                      </div>
                      <span className="font-mono font-semibold text-slate-700 dark:text-slate-300 tabular-nums shrink-0">
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${BOX_BAR_COLORS[box]}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* All 3 Colloquiums Readiness */}
          <section
            aria-label="Готовность по трём коллоквиумам"
            className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 overflow-hidden"
          >
            <div className="px-5 sm:px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Готовность по всем 3 коллоквиумам (1–47)
              </h2>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {summariesByColloquium.map(({ meta, summary }) => {
                const isActive = meta.id === activeColloquium.id;
                const progressPct = Math.round(
                  ((summary.total - summary.newCount) / Math.max(1, summary.total)) * 100
                );
                return (
                  <button
                    key={meta.id}
                    type="button"
                    onClick={() => onSelectColloquium(meta.id)}
                    className={`w-full text-left px-5 sm:px-6 py-4 transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-blue-50/60 dark:bg-blue-950/30'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                          {meta.shortLabel} ({meta.rangeLabel}) · {meta.title}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          Изучено {summary.total - summary.newCount}/{summary.total} · К повтору:{' '}
                          {summary.dueCount} · Освоено: {summary.masteredCount}
                        </p>
                      </div>
                      <span className="font-mono text-sm font-bold text-blue-700 dark:text-blue-400 tabular-nums shrink-0">
                        {progressPct}%
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right: Settings, Android Install, Original PDF, Reset */}
        <div className="lg:col-span-5 space-y-5">
          <section
            aria-label="Настройки алгоритма памяти"
            className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800"
          >
            <div className="p-5 flex items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <Zap className="w-5 h-5 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Экспресс-режим (&lt; 24ч)
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Сжимает SM-2 интервалы до минут и часов перед сдачей
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.cramMode}
                aria-label="Экспресс-режим до коллоквиума"
                onClick={() => onUpdateSettings({ cramMode: !settings.cramMode })}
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

            <div className="p-5 flex items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <Shuffle className="w-5 h-5 text-slate-600 dark:text-slate-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Перемешивать новые билеты
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Вперемешку вместо строгого порядка номеров
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.shuffleNew}
                aria-label="Перемешивать новые билеты"
                onClick={() => onUpdateSettings({ shuffleNew: !settings.shuffleNew })}
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                  settings.shuffleNew ? 'bg-blue-700' : 'bg-slate-200 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                    settings.shuffleNew ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="p-5 flex items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                {settings.darkMode ? (
                  <Moon className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
                ) : (
                  <Sun className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Тёмная тема (OLED)
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Комфортное чтение формул ночью перед коллоквиумом
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.darkMode}
                aria-label="Переключить тёмную тему"
                onClick={() => onUpdateSettings({ darkMode: !settings.darkMode })}
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                  settings.darkMode ? 'bg-blue-700' : 'bg-slate-200 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                    settings.darkMode ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </section>

          {/* Android Install & Original PDF */}
          <section
            aria-label="Установка на Android и исходный PDF"
            className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-5 space-y-4"
          >
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Приложение для Android (PWA)
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Установите ФизКоллок на главный экран Android — все 47 билетов, формулы KaTeX и прогресс SM-2 сохраняются локально и работают без интернета.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <PWAInstallButton variant="full" />
              <a
                href="/assets/aistudio/Fiz3_1______d6f988ca.pdf"
                download="Вопросы_коллоквиумов_физика.pdf"
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                <FileText className="w-4 h-4 shrink-0" />
                <span>Скачать исходный PDF</span>
              </a>
            </div>
          </section>

          {/* Progress Reset */}
          <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-5">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline min-h-[40px] cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Сбросить весь прогресс запоминания</span>
              </button>
            ) : (
              <div className="space-y-3">
                <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Очистить историю SM-2 и статистику для всех 47 билетов?
                </p>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      onResetAll();
                      setConfirmReset(false);
                    }}
                    className="min-h-[40px] px-4 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    Да, сбросить
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="min-h-[40px] px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    Отмена
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

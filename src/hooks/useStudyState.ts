import { useCallback, useEffect, useState } from 'react';
import type {
  CardProgress,
  ColloquiumId,
  MemorySettings,
  ReviewGrade,
  StudySessionStats,
} from '../types/physics';
import { createInitialProgress, scheduleReview } from '../utils/srs';
import { syncSystemBars } from '../utils/systemBars';

const STORAGE_KEYS = {
  progress: 'fizkollok_srs_progress_v1',
  settings: 'fizkollok_settings_v1',
  stats: 'fizkollok_stats_v1',
  colloquium: 'fizkollok_active_colloquium_v1',
};

function getTodayDateString(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getYesterdayDateString(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function safeReadJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function useStudyState() {
  const [activeColloquium, setActiveColloquiumState] = useState<ColloquiumId>(() => {
    const saved = safeReadJson<number>(STORAGE_KEYS.colloquium, 1);
    return saved === 1 || saved === 2 || saved === 3 ? saved : 1;
  });

  const [progressMap, setProgressMap] = useState<Record<number, CardProgress>>(() =>
    safeReadJson<Record<number, CardProgress>>(STORAGE_KEYS.progress, {})
  );

  const [settings, setSettings] = useState<MemorySettings>(() =>
    safeReadJson<MemorySettings>(STORAGE_KEYS.settings, {
      cramMode: false,
      shuffleNew: false,
      darkMode: false,
    })
  );

  const [stats, setStats] = useState<StudySessionStats>(() => {
    const today = getTodayDateString();
    const saved = safeReadJson<StudySessionStats>(STORAGE_KEYS.stats, {
      reviewedToday: 0,
      correctToday: 0,
      lastStudyDate: today,
      streakDays: 0,
    });
    if (saved.lastStudyDate !== today) {
      const keptStreak = saved.lastStudyDate === getYesterdayDateString() ? saved.streakDays : 0;
      return {
        reviewedToday: 0,
        correctToday: 0,
        lastStudyDate: today,
        streakDays: keptStreak,
      };
    }
    return saved;
  });

  // Sync dark mode class on <html> and native Android system bars
  useEffect(() => {
    const root = document.documentElement;
    if (settings.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    syncSystemBars(settings.darkMode);
  }, [settings.darkMode]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.progress, JSON.stringify(progressMap));
    } catch {
      // ignore storage quota issues
    }
  }, [progressMap]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch {
      // ignore
    }
  }, [settings]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.stats, JSON.stringify(stats));
    } catch {
      // ignore
    }
  }, [stats]);

  const setActiveColloquium = useCallback((id: ColloquiumId) => {
    setActiveColloquiumState(id);
    try {
      window.localStorage.setItem(STORAGE_KEYS.colloquium, JSON.stringify(id));
    } catch {
      // ignore
    }
  }, []);

  const recordCardReview = useCallback(
    (ticketId: number, grade: ReviewGrade) => {
      const now = Date.now();
      setProgressMap((prev) => {
        const current = prev[ticketId] ?? createInitialProgress(ticketId);
        const updated = scheduleReview(current, grade, now, settings.cramMode);
        return { ...prev, [ticketId]: updated };
      });

      const today = getTodayDateString();
      const isCorrect = grade !== 'again';
      setStats((prev) => {
        const isNewDay = prev.lastStudyDate !== today;
        const baseStreak = isNewDay
          ? prev.lastStudyDate === getYesterdayDateString()
            ? prev.streakDays + 1
            : 1
          : Math.max(1, prev.streakDays);

        return {
          reviewedToday: (isNewDay ? 0 : prev.reviewedToday) + 1,
          correctToday: (isNewDay ? 0 : prev.correctToday) + (isCorrect ? 1 : 0),
          lastStudyDate: today,
          streakDays: baseStreak,
        };
      });
    },
    [settings.cramMode]
  );

  const resetTicketProgress = useCallback((ticketId: number) => {
    setProgressMap((prev) => {
      const next = { ...prev };
      delete next[ticketId];
      return next;
    });
  }, []);

  const resetColloquiumProgress = useCallback((ticketIds: number[]) => {
    setProgressMap((prev) => {
      const next = { ...prev };
      for (const id of ticketIds) {
        delete next[id];
      }
      return next;
    });
  }, []);

  const resetAllProgress = useCallback(() => {
    setProgressMap({});
    setStats({
      reviewedToday: 0,
      correctToday: 0,
      lastStudyDate: getTodayDateString(),
      streakDays: 0,
    });
  }, []);

  const updateSettings = useCallback((patch: Partial<MemorySettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  return {
    activeColloquium,
    setActiveColloquium,
    progressMap,
    settings,
    updateSettings,
    stats,
    recordCardReview,
    resetTicketProgress,
    resetColloquiumProgress,
    resetAllProgress,
  };
}

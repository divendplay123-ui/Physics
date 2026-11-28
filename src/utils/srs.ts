import type {
  CardProgress,
  LeitnerBox,
  MemorySettings,
  PhysicsTicket,
  ReviewGrade,
} from '../types/physics';

export const MINUTE_MS = 60 * 1000;
export const HOUR_MS = 60 * MINUTE_MS;
export const DAY_MS = 24 * HOUR_MS;

export const LEITNER_BOX_LABELS: Record<LeitnerBox, { name: string; description: string }> = {
  0: { name: 'Новые', description: 'Ещё не открывались' },
  1: { name: 'Учу сейчас', description: 'Частый повтор (минуты / 1 день)' },
  2: { name: 'Закрепляю', description: 'Средний интервал (2–6 дней)' },
  3: { name: 'Уверенно', description: 'Длинный интервал (1–2 недели)' },
  4: { name: 'Освоено', description: 'Устойчивая память (> 2 недель)' },
};

export function createInitialProgress(ticketId: number): CardProgress {
  return {
    ticketId,
    repetitions: 0,
    easeFactor: 2.5,
    intervalMinutes: 0,
    nextReviewAt: 0,
    lastReviewedAt: null,
    leitnerBox: 0,
    lapses: 0,
    totalAttempts: 0,
    totalCorrect: 0,
  };
}

/**
 * SM-2 + Leitner Hybrid Spaced Repetition Scheduler.
 * Supports standard multi-day scheduling AND Exam Cram Mode (< 24h before colloquium)
 * where intervals compress into minutes/hours while keeping Ebbinghaus spacing ratios.
 */
export function scheduleReview(
  current: CardProgress,
  grade: ReviewGrade,
  now: number,
  cramMode: boolean
): CardProgress {
  const qualityMap: Record<ReviewGrade, number> = {
    again: 1,
    hard: 3,
    good: 4,
    easy: 5,
  };
  const q = qualityMap[grade];

  // Classic SM-2 ease factor update clamped to [1.3, 3.0]
  let easeFactor = current.easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  easeFactor = Math.max(1.3, Math.min(3.0, Number(easeFactor.toFixed(2))));

  let repetitions = current.repetitions;
  let intervalMinutes = current.intervalMinutes;
  let lapses = current.lapses;
  let leitnerBox: LeitnerBox = current.leitnerBox;

  if (grade === 'again') {
    repetitions = 0;
    lapses += 1;
    intervalMinutes = cramMode ? 1 : 2;
    leitnerBox = 1;
  } else if (cramMode) {
    // Exam Cram Mode (< 24h): 5 min -> 20 min -> 90 min -> 4 h -> 8 h * EF
    if (grade === 'hard') {
      repetitions = Math.max(1, repetitions);
      intervalMinutes = repetitions <= 1 ? 5 : Math.max(10, Math.round(intervalMinutes * 0.8));
      leitnerBox = Math.max(1, Math.min(2, current.leitnerBox || 1)) as LeitnerBox;
    } else if (grade === 'good') {
      repetitions += 1;
      if (repetitions === 1) intervalMinutes = 15;
      else if (repetitions === 2) intervalMinutes = 60;
      else if (repetitions === 3) intervalMinutes = 240;
      else intervalMinutes = Math.min(720, Math.round(intervalMinutes * easeFactor));
      leitnerBox = Math.min(4, Math.max(1, repetitions)) as LeitnerBox;
    } else {
      // easy
      repetitions += 1;
      if (repetitions === 1) intervalMinutes = 45;
      else if (repetitions === 2) intervalMinutes = 180;
      else intervalMinutes = Math.min(960, Math.round(intervalMinutes * easeFactor * 1.25));
      leitnerBox = Math.min(4, Math.max(2, repetitions + 1)) as LeitnerBox;
    }
  } else {
    // Standard SM-2 multi-day scheduling
    const dayMin = 24 * 60;
    if (grade === 'hard') {
      if (repetitions === 0) {
        repetitions = 1;
        intervalMinutes = 10; // 10 minutes learning step
        leitnerBox = 1;
      } else {
        intervalMinutes = Math.max(Math.round(dayMin * 0.5), Math.round(intervalMinutes * 1.2));
        leitnerBox = Math.min(4, Math.max(1, current.leitnerBox)) as LeitnerBox;
      }
    } else if (grade === 'good') {
      repetitions += 1;
      if (repetitions === 1) intervalMinutes = dayMin; // 1 day
      else if (repetitions === 2) intervalMinutes = 6 * dayMin; // 6 days
      else intervalMinutes = Math.round(intervalMinutes * easeFactor);
      leitnerBox = computeLeitnerBoxFromInterval(intervalMinutes, repetitions);
    } else {
      // easy
      repetitions += 1;
      if (repetitions === 1) intervalMinutes = 4 * dayMin; // 4 days
      else if (repetitions === 2) intervalMinutes = 10 * dayMin; // 10 days
      else intervalMinutes = Math.round(intervalMinutes * easeFactor * 1.3);
      leitnerBox = computeLeitnerBoxFromInterval(intervalMinutes, repetitions + 1);
    }
  }

  const isCorrect = grade !== 'again';

  return {
    ticketId: current.ticketId,
    repetitions,
    easeFactor,
    intervalMinutes,
    nextReviewAt: now + intervalMinutes * MINUTE_MS,
    lastReviewedAt: now,
    leitnerBox,
    lapses,
    totalAttempts: current.totalAttempts + 1,
    totalCorrect: current.totalCorrect + (isCorrect ? 1 : 0),
  };
}

function computeLeitnerBoxFromInterval(intervalMinutes: number, reps: number): LeitnerBox {
  const days = intervalMinutes / (24 * 60);
  if (reps <= 0) return 0;
  if (days < 1.5) return 1;
  if (days < 6.5) return 2;
  if (days < 14.5) return 3;
  return 4;
}

export function previewIntervals(
  current: CardProgress,
  now: number,
  cramMode: boolean
): Record<ReviewGrade, string> {
  const grades: ReviewGrade[] = ['again', 'hard', 'good', 'easy'];
  const result = {} as Record<ReviewGrade, string>;
  for (const grade of grades) {
    const next = scheduleReview(current, grade, now, cramMode);
    result[grade] = formatIntervalRu(next.intervalMinutes);
  }
  return result;
}

export function formatIntervalRu(minutes: number): string {
  if (minutes < 1) return '< 1 мин';
  if (minutes < 60) return `${Math.round(minutes)} мин`;
  const hours = minutes / 60;
  if (hours < 24) {
    const rounded = Math.round(hours * 10) / 10;
    return `${Number.isInteger(rounded) ? rounded : rounded} ч`;
  }
  const days = Math.round(hours / 24);
  if (days < 30) return `${days} дн`;
  const months = Math.round((days / 30) * 10) / 10;
  return `${months} мес`;
}

export function formatNextReviewRelative(progress: CardProgress, now: number): string {
  if (progress.leitnerBox === 0 || progress.lastReviewedAt === null) {
    return 'Новый билет';
  }
  const diffMs = progress.nextReviewAt - now;
  if (diffMs <= 0) {
    return 'Пора повторить';
  }
  return `Через ${formatIntervalRu(diffMs / MINUTE_MS)}`;
}

export function isCardDue(progress: CardProgress, now: number): boolean {
  if (progress.leitnerBox === 0) return false;
  return progress.nextReviewAt <= now;
}

/**
 * Estimates current memory retention [0..100] via Ebbinghaus exponential decay R(t) = e^(-t / S).
 */
export function estimateRetentionPercent(progress: CardProgress, now: number): number {
  if (progress.leitnerBox === 0 || progress.lastReviewedAt === null) {
    return 0;
  }
  const elapsedMinutes = Math.max(0, (now - progress.lastReviewedAt) / MINUTE_MS);
  const stabilityMinutes = Math.max(5, progress.intervalMinutes * 1.45);
  const retention = Math.exp(-elapsedMinutes / stabilityMinutes);
  return Math.max(5, Math.min(100, Math.round(retention * 100)));
}

/**
 * Orders tickets for an Active Recall session:
 * 1. Due cards (most overdue first)
 * 2. New cards (ticket order or deterministic shuffle)
 * 3. Upcoming cards sorted by soonest review (so user can always keep practicing)
 */
export function buildStudyQueue(
  tickets: PhysicsTicket[],
  progressMap: Record<number, CardProgress>,
  now: number,
  settings: Pick<MemorySettings, 'shuffleNew'>
): PhysicsTicket[] {
  const due: PhysicsTicket[] = [];
  const fresh: PhysicsTicket[] = [];
  const upcoming: PhysicsTicket[] = [];

  for (const ticket of tickets) {
    const p = progressMap[ticket.id] ?? createInitialProgress(ticket.id);
    if (p.leitnerBox === 0) {
      fresh.push(ticket);
    } else if (p.nextReviewAt <= now) {
      due.push(ticket);
    } else {
      upcoming.push(ticket);
    }
  }

  due.sort((a, b) => {
    const pa = progressMap[a.id]?.nextReviewAt ?? 0;
    const pb = progressMap[b.id]?.nextReviewAt ?? 0;
    return pa - pb;
  });

  if (settings.shuffleNew) {
    fresh.sort((a, b) => ((a.id * 37) % 47) - ((b.id * 37) % 47));
  } else {
    fresh.sort((a, b) => a.id - b.id);
  }

  upcoming.sort((a, b) => {
    const pa = progressMap[a.id]?.nextReviewAt ?? Infinity;
    const pb = progressMap[b.id]?.nextReviewAt ?? Infinity;
    return pa - pb;
  });

  return [...due, ...fresh, ...upcoming];
}

export interface ColloquiumProgressSummary {
  total: number;
  newCount: number;
  dueCount: number;
  learningCount: number;
  masteredCount: number;
  averageRetention: number;
  boxCounts: Record<LeitnerBox, number>;
}

export function summarizeColloquiumProgress(
  tickets: PhysicsTicket[],
  progressMap: Record<number, CardProgress>,
  now: number
): ColloquiumProgressSummary {
  const boxCounts: Record<LeitnerBox, number> = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0 };
  let dueCount = 0;
  let retentionSum = 0;
  let studiedCount = 0;

  for (const t of tickets) {
    const p = progressMap[t.id] ?? createInitialProgress(t.id);
    boxCounts[p.leitnerBox] += 1;
    if (isCardDue(p, now)) {
      dueCount += 1;
    }
    if (p.leitnerBox > 0) {
      studiedCount += 1;
      retentionSum += estimateRetentionPercent(p, now);
    }
  }

  return {
    total: tickets.length,
    newCount: boxCounts[0],
    dueCount,
    learningCount: boxCounts[1] + boxCounts[2],
    masteredCount: boxCounts[3] + boxCounts[4],
    averageRetention: studiedCount > 0 ? Math.round(retentionSum / studiedCount) : 0,
    boxCounts,
  };
}

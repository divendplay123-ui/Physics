export type ColloquiumId = 1 | 2 | 3;

export interface ColloquiumMeta {
  id: ColloquiumId;
  shortLabel: string;
  rangeLabel: string;
  title: string;
  subtitle: string;
  startId: number;
  endId: number;
}

export interface TicketFormula {
  label: string;
  latex: string;
  legend?: string;
}

export interface PhysicsTicket {
  id: number;
  colloquium: ColloquiumId;
  title: string;
  hasDerivation: boolean;
  tags: string[];
  hints: string[];
  formulas: TicketFormula[];
  summaryPoints: string[];
  derivationSteps?: string[];
  examTip: string;
}

export type QuizMode = 'choice' | 'formula' | 'blitz';

export interface QuizQuestion {
  id: string;
  colloquium: ColloquiumId;
  ticketId: number;
  mode: QuizMode;
  prompt: string;
  promptLatex?: string;
  options: {
    id: string;
    text: string;
    latex?: string;
  }[];
  correctOptionId: string;
  explanation: string;
  explanationLatex?: string;
}

export type ReviewGrade = 'again' | 'hard' | 'good' | 'easy';

export type LeitnerBox = 0 | 1 | 2 | 3 | 4;

export interface CardProgress {
  ticketId: number;
  repetitions: number;
  easeFactor: number;
  intervalMinutes: number;
  nextReviewAt: number;
  lastReviewedAt: number | null;
  leitnerBox: LeitnerBox;
  lapses: number;
  totalAttempts: number;
  totalCorrect: number;
}

export interface MemorySettings {
  cramMode: boolean; // Compresses SM-2 intervals to minutes/hours for <24h exam prep
  shuffleNew: boolean;
  darkMode: boolean;
}

export interface StudySessionStats {
  reviewedToday: number;
  correctToday: number;
  lastStudyDate: string; // YYYY-MM-DD
  streakDays: number;
}

export type AppTab = 'cards' | 'quiz' | 'tickets' | 'memory';

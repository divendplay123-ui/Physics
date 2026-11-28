import type { ColloquiumId, ColloquiumMeta, PhysicsTicket, QuizMode, QuizQuestion } from '../types/physics';
import { COLLOQUIUM_1_TICKETS } from './colloquium1';
import { COLLOQUIUM_2_TICKETS } from './colloquium2';
import { COLLOQUIUM_3_TICKETS } from './colloquium3';
import { QUIZ_QUESTIONS } from './quizzes';

export const COLLOQUIUMS: ColloquiumMeta[] = [
  {
    id: 1,
    shortLabel: 'Коллок 1',
    rangeLabel: '1–19',
    title: 'Волновая оптика',
    subtitle: 'ЭМВ, интерференция и дифракция',
    startId: 1,
    endId: 19,
  },
  {
    id: 2,
    shortLabel: 'Коллок 2',
    rangeLabel: '20–34',
    title: 'Поляризация и кванты света',
    subtitle: 'Дисперсия, тепловое излучение, фотоэффект и Комптон',
    startId: 20,
    endId: 34,
  },
  {
    id: 3,
    shortLabel: 'Коллок 3',
    rangeLabel: '35–47',
    title: 'Квантовая и ядерная физика',
    subtitle: 'Уравнение Шрёдингера, атом, лазеры, ядро и частицы',
    startId: 35,
    endId: 47,
  },
];

export const ALL_TICKETS: PhysicsTicket[] = [
  ...COLLOQUIUM_1_TICKETS,
  ...COLLOQUIUM_2_TICKETS,
  ...COLLOQUIUM_3_TICKETS,
];

export function getColloquiumMeta(id: ColloquiumId): ColloquiumMeta {
  return COLLOQUIUMS.find((c) => c.id === id) ?? COLLOQUIUMS[0];
}

export function getTicketsByColloquium(id: ColloquiumId): PhysicsTicket[] {
  return ALL_TICKETS.filter((t) => t.colloquium === id);
}

export function getTicketById(ticketId: number): PhysicsTicket | undefined {
  return ALL_TICKETS.find((t) => t.id === ticketId);
}

export function getQuizzesByColloquium(id: ColloquiumId, mode?: QuizMode): QuizQuestion[] {
  return QUIZ_QUESTIONS.filter(
    (q) => q.colloquium === id && (mode ? q.mode === mode : true)
  );
}

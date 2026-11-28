import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildStudyQueue,
  createInitialProgress,
  DAY_MS,
  estimateRetentionPercent,
  formatIntervalRu,
  MINUTE_MS,
  previewIntervals,
  scheduleReview,
  summarizeColloquiumProgress,
} from './srs';
import type { PhysicsTicket } from '../types/physics';

const NOW = 1_760_000_000_000;

test('initial progress starts in box 0 with default SM-2 easeFactor 2.5', () => {
  const p = createInitialProgress(10);
  assert.equal(p.ticketId, 10);
  assert.equal(p.leitnerBox, 0);
  assert.equal(p.easeFactor, 2.5);
  assert.equal(p.repetitions, 0);
});

test('standard SM-2 good ratings grow intervals 1d -> 6d -> ~15d', () => {
  let p = createInitialProgress(1);
  p = scheduleReview(p, 'good', NOW, false);
  assert.equal(p.repetitions, 1);
  assert.equal(p.intervalMinutes, 24 * 60);
  assert.equal(p.leitnerBox, 1);

  p = scheduleReview(p, 'good', NOW + DAY_MS, false);
  assert.equal(p.repetitions, 2);
  assert.equal(p.intervalMinutes, 6 * 24 * 60);
  assert.equal(p.leitnerBox, 2);

  p = scheduleReview(p, 'good', NOW + 7 * DAY_MS, false);
  assert.equal(p.repetitions, 3);
  assert.ok(p.intervalMinutes >= 14 * 24 * 60);
  assert.equal(p.leitnerBox, 4);
});

test('rating "again" resets repetitions, increments lapses, and lowers easeFactor', () => {
  let p = createInitialProgress(5);
  p = scheduleReview(p, 'easy', NOW, false);
  const efBefore = p.easeFactor;
  p = scheduleReview(p, 'again', NOW + DAY_MS, false);
  assert.equal(p.repetitions, 0);
  assert.equal(p.lapses, 1);
  assert.equal(p.leitnerBox, 1);
  assert.ok(p.easeFactor < efBefore);
  assert.equal(p.intervalMinutes, 2);
});

test('cram mode compresses intervals into minutes and hours for <24h exam prep', () => {
  let p = createInitialProgress(20);
  const previews = previewIntervals(p, NOW, true);
  assert.equal(previews.again, '1 мин');
  assert.equal(previews.hard, '5 мин');
  assert.equal(previews.good, '15 мин');
  assert.equal(previews.easy, '45 мин');

  p = scheduleReview(p, 'good', NOW, true);
  assert.equal(p.intervalMinutes, 15);
  p = scheduleReview(p, 'good', NOW + 15 * MINUTE_MS, true);
  assert.equal(p.intervalMinutes, 60);
});

test('study queue prioritizes overdue cards before new cards and upcoming cards', () => {
  const mockTickets: PhysicsTicket[] = [1, 2, 3].map((id) => ({
    id,
    colloquium: 1,
    title: `Билет ${id}`,
    hasDerivation: false,
    tags: [],
    hints: [],
    formulas: [],
    summaryPoints: [],
    examTip: '',
  }));

  const p1 = { ...createInitialProgress(1), leitnerBox: 2 as const, nextReviewAt: NOW + DAY_MS, lastReviewedAt: NOW };
  const p2 = createInitialProgress(2); // new
  const p3 = { ...createInitialProgress(3), leitnerBox: 1 as const, nextReviewAt: NOW - 10 * MINUTE_MS, lastReviewedAt: NOW - 20 * MINUTE_MS };

  const queue = buildStudyQueue(mockTickets, { 1: p1, 2: p2, 3: p3 }, NOW, { shuffleNew: false });
  assert.deepEqual(queue.map((t) => t.id), [3, 2, 1]);
});

test('Ebbinghaus retention decays monotonically over time', () => {
  const p = scheduleReview(createInitialProgress(32), 'good', NOW, false);
  const r0 = estimateRetentionPercent(p, NOW);
  const rHalf = estimateRetentionPercent(p, NOW + 12 * 60 * MINUTE_MS);
  const rLate = estimateRetentionPercent(p, NOW + 3 * DAY_MS);
  assert.equal(r0, 100);
  assert.ok(rHalf < r0 && rHalf > rLate);
});

test('formatIntervalRu and summarizeColloquiumProgress return clean stats', () => {
  assert.equal(formatIntervalRu(15), '15 мин');
  assert.equal(formatIntervalRu(120), '2 ч');
  assert.equal(formatIntervalRu(6 * 24 * 60), '6 дн');

  const tickets: PhysicsTicket[] = [1, 2].map((id) => ({
    id,
    colloquium: 1,
    title: `T${id}`,
    hasDerivation: false,
    tags: [],
    hints: [],
    formulas: [],
    summaryPoints: [],
    examTip: '',
  }));
  const p1 = scheduleReview(createInitialProgress(1), 'easy', NOW, false);
  const summary = summarizeColloquiumProgress(tickets, { 1: p1 }, NOW);
  assert.equal(summary.total, 2);
  assert.equal(summary.newCount, 1);
  assert.equal(summary.learningCount, 1);
  assert.equal(summary.dueCount, 0);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_TICKETS, COLLOQUIUMS, getQuizzesByColloquium, getTicketsByColloquium } from './tickets';

test('contains all 47 tickets sequentially with exact colloquium ranges (1-19, 20-34, 35-47)', () => {
  assert.equal(ALL_TICKETS.length, 47);
  assert.deepEqual(
    ALL_TICKETS.map((t) => t.id),
    Array.from({ length: 47 }, (_, i) => i + 1)
  );

  const c1 = getTicketsByColloquium(1);
  const c2 = getTicketsByColloquium(2);
  const c3 = getTicketsByColloquium(3);

  assert.equal(c1.length, 19);
  assert.equal(c1[0].id, 1);
  assert.equal(c1[c1.length - 1].id, 19);

  assert.equal(c2.length, 15);
  assert.equal(c2[0].id, 20);
  assert.equal(c2[c2.length - 1].id, 34);

  assert.equal(c3.length, 13);
  assert.equal(c3[0].id, 35);
  assert.equal(c3[c3.length - 1].id, 47);
});

test('every ticket has non-empty pre-generated formulas, summaryPoints, hints, and examTip', () => {
  for (const ticket of ALL_TICKETS) {
    assert.ok(ticket.title.trim().length > 10, `Ticket ${ticket.id} title missing`);
    assert.ok(ticket.formulas.length >= 1, `Ticket ${ticket.id} needs formulas`);
    assert.ok(ticket.summaryPoints.length >= 3, `Ticket ${ticket.id} needs summary points`);
    assert.ok(ticket.hints.length >= 2, `Ticket ${ticket.id} needs hints`);
    assert.ok(ticket.examTip.trim().length > 10, `Ticket ${ticket.id} needs examTip`);
    if (ticket.hasDerivation) {
      assert.ok(
        Array.isArray(ticket.derivationSteps) && ticket.derivationSteps.length >= 3,
        `Ticket ${ticket.id} marked hasDerivation must have derivationSteps`
      );
    }
  }
});

test('every colloquium has quizzes in all 3 modes (choice, formula, blitz) with valid answers and breakdowns', () => {
  for (const col of COLLOQUIUMS) {
    for (const mode of ['choice', 'formula', 'blitz'] as const) {
      const questions = getQuizzesByColloquium(col.id, mode);
      assert.ok(questions.length >= 3, `Colloquium ${col.id} mode ${mode} needs at least 3 questions`);
      for (const q of questions) {
        assert.ok(
          q.options.some((o) => o.id === q.correctOptionId),
          `Question ${q.id} correctOptionId must exist in options`
        );
        assert.ok(q.explanation.trim().length > 15, `Question ${q.id} must have breakdown explanation`);
      }
    }
  }
});

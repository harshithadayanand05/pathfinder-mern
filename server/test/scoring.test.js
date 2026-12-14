import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import {
  calculateScores,
  interestPoints,
  topMatches,
  roundHalfEvenToTenth,
  INTEREST_WEIGHT,
  TASK_WEIGHT,
  ENJOY_WEIGHT,
} from '../src/services/matchingService.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const questions = JSON.parse(readFileSync(path.join(here, '../data/questions.json'), 'utf8'));
const golden = JSON.parse(readFileSync(path.join(here, 'fixtures/scoring_golden.json'), 'utf8'));
const { domainIds } = golden;

test('weights add up to 100%', () => {
  assert.equal(INTEREST_WEIGHT + TASK_WEIGHT + ENJOY_WEIGHT, 1);
});

test('skipped interest answers add no points', () => {
  const points = interestPoints(questions, questions.interest_questions.map(() => null), domainIds);
  for (const d of domainIds) assert.equal(points[d], 0);
});

test('no answers and no tasks gives the enjoyment baseline of 15 for every domain', () => {
  const results = calculateScores(questions, [], {}, {}, domainIds);
  for (const d of domainIds) {
    assert.equal(results[d].score, 15, `${d} should get only the default enjoyment share`);
  }
});

test('full marks show task and enjoyment reasons', () => {
  const answers = questions.interest_questions.map(() => 0);
  const dom = domainIds[0];
  const results = calculateScores(questions, answers, { [dom]: [true, true] }, { [dom]: [5, 5] }, domainIds);
  // Top quiz domain may not be dom, so check the formula directly on the task and enjoyment parts
  assert.equal(results[dom].reasons.includes('You solved all 2 task(s) correctly.'), true);
  assert.equal(results[dom].reasons.includes('You really enjoyed these tasks (5.0/5).'), true);
});

test('reasons follow the original thresholds', () => {
  const results = calculateScores(questions, [], { sde: [true, false] }, { sde: [4, 4] }, domainIds);
  assert.deepEqual(results.sde.reasons, [
    'You solved 1 of 2 tasks.',
    'You really enjoyed these tasks (4.0/5).',
  ]);
});

test('matches the original Python output on 303 cases', () => {
  for (const c of golden.cases) {
    const actual = calculateScores(questions, c.interestAnswers, c.taskResults, c.enjoyment, domainIds);
    for (const d of domainIds) {
      assert.equal(actual[d].score, c.expected[d].score, `${c.name} score for ${d}`);
      assert.deepEqual(actual[d].reasons, c.expected[d].reasons, `${c.name} reasons for ${d}`);
    }
    assert.deepEqual(topMatches(actual, 3), c.top3, `${c.name} top 3`);
  }
});

test('an out-of-range option index is ignored', () => {
  const points = interestPoints(questions, [999], domainIds);
  for (const d of domainIds) assert.equal(points[d], 0);
});

test('non-array task results are treated as no attempts', () => {
  const results = calculateScores(questions, [], { sde: 'oops' }, {}, domainIds);
  assert.equal(results.sde.score, 15);
});

test('non-numeric ratings are ignored', () => {
  const results = calculateScores(questions, [], {}, { sde: ['x', null, 5] }, domainIds);
  assert.equal(results.sde.reasons.includes('You really enjoyed these tasks (5.0/5).'), true);
});

// ---- Extra boundary tests (reviewed against the scoring formula) ----

const noAnswers = questions.interest_questions.map(() => null);

test('full marks: a domain holding the top quiz points, with perfect tasks and enjoyment, gives 100', () => {
  const dom = domainIds[0];
  const answers = questions.interest_questions.map((q) => {
    const idx = q.options.findIndex((o) => dom in o.domains);
    return idx === -1 ? null : idx;
  });
  const pts = interestPoints(questions, answers, domainIds);
  assert.equal(pts[dom], Math.max(...Object.values(pts)), 'precondition: dom holds the top quiz points');
  const r = calculateScores(questions, answers, { [dom]: [true, true, true] }, { [dom]: [5, 5, 5] }, domainIds);
  assert.equal(r[dom].score, 100);
});

test('no quiz points, perfect tasks and enjoyment gives 60', () => {
  const dom = domainIds[0];
  const r = calculateScores(questions, noAnswers, { [dom]: [true, true] }, { [dom]: [5, 5] }, domainIds);
  assert.equal(r[dom].score, 60);
});

test('two domains with identical inputs tie, and topMatches keeps domainIds order', () => {
  const [d1, d2] = [domainIds[0], domainIds[1]];
  const r = calculateScores(questions, noAnswers, { [d1]: [true], [d2]: [true] }, { [d1]: [5], [d2]: [5] }, domainIds);
  assert.equal(r[d1].score, r[d2].score, 'precondition: the scores are equal');
  assert.deepEqual(topMatches(r, 2), [d1, d2]);
});

test('topMatches with n larger than the number of domains returns every domain', () => {
  const r = calculateScores(questions, noAnswers, {}, {}, domainIds);
  assert.equal(topMatches(r, 50).length, domainIds.length);
});

test('topMatches with n = 0 returns an empty array', () => {
  const r = calculateScores(questions, noAnswers, {}, {}, domainIds);
  assert.deepEqual(topMatches(r, 0), []);
});

test('empty domainIds returns empty results', () => {
  const r = calculateScores(questions, [], {}, {}, []);
  assert.deepEqual(r, {});
  assert.deepEqual(topMatches(r, 3), []);
});

test('out-of-range, negative and non-integer option indices add no points', () => {
  const p = interestPoints(questions, [-1, 1.5, 'a', 999], domainIds);
  for (const d of domainIds) assert.equal(p[d], 0);
});

test('roundHalfEvenToTenth matches Python round() on exact binary ties', () => {
  assert.equal(roundHalfEvenToTenth(41.25), 41.2);
  assert.equal(roundHalfEvenToTenth(41.35), 41.4);
  assert.equal(roundHalfEvenToTenth(41.24), 41.2);
  assert.equal(roundHalfEvenToTenth(41.26), 41.3);
});

test('malformed inputs always give finite scores and reasons arrays', () => {
  const bad = [
    { a: [NaN], t: { [domainIds[0]]: [true, 'x'] }, e: { [domainIds[0]]: [null, 6] } },
    { a: [{}], t: { [domainIds[0]]: [] }, e: { [domainIds[0]]: [] } },
    { a: [], t: { [domainIds[0]]: 'oops' }, e: {} },
  ];
  for (const b of bad) {
    const r = calculateScores(questions, b.a, b.t, b.e, domainIds);
    for (const d of domainIds) {
      assert.ok(Number.isFinite(r[d].score));
      assert.ok(Array.isArray(r[d].reasons));
    }
  }
});
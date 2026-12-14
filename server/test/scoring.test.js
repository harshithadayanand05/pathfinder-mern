import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import {
  calculateScores,
  interestPoints,
  topMatches,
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
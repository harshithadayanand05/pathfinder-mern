/**
 * Turns quiz answers, task results and enjoyment ratings into a match score per domain.
 *
 * Final score for each domain (0-100):
 *   40% interest quiz + 30% tasks correct + 30% enjoyment of the tasks
 *
 * Ported from the original Python implementation (src/scoring.py).
 * Behaviour is kept identical, including the defaults, so results can be compared.
 */

/**
 * Rounds a non-negative number to one decimal place the way Python's round(x, 1) does:
 * the exact binary value is rounded, and exact ties go to the even digit (41.25 -> 41.2).
 * JavaScript's Math.round rounds ties up instead, which would make scores differ from the original app.
 */
export function roundHalfEvenToTenth(x) {
  const [whole, fraction] = x.toFixed(30).split('.');
  // digit that stays in the tenths place, then the digit that decides the rounding
  let tenths = Number(whole + fraction[0]);
  const deciding = fraction[1];
  const hasMoreAfter = /[1-9]/.test(fraction.slice(2));
  if (deciding > '5' || (deciding === '5' && hasMoreAfter)) {
    tenths += 1;
  } else if (deciding === '5' && tenths % 2 === 1) {
    tenths += 1;
  }
  return tenths / 10;
}

export const INTEREST_WEIGHT = 0.4;
export const TASK_WEIGHT = 0.3;
export const ENJOY_WEIGHT = 0.3;

/** Enjoyment assumed for a domain with no ratings (matches the original app). */
const DEFAULT_RATING = 3;

/**
 * @param {{interest_questions: Array}} questions
 * @param {Array<number|null>} interestAnswers chosen option index per question (null = skipped)
 * @param {string[]} domainIds
 * @returns {Record<string, number>} raw quiz points per domain
 */
export function interestPoints(questions, interestAnswers, domainIds) {
  const points = Object.fromEntries(domainIds.map((d) => [d, 0]));
  const count = Math.min(questions.interest_questions.length, interestAnswers.length);

  for (let i = 0; i < count; i += 1) {
    const chosen = interestAnswers[i];
    if (chosen === null || chosen === undefined) continue;

    const option = questions.interest_questions[i].options[chosen];
    if (!option) continue;

    for (const [domain, pts] of Object.entries(option.domains)) {
      if (domain in points) points[domain] += pts;
    }
  }
  return points;
}

/**
 * @param {object} questions the parsed questions.json
 * @param {Array<number|null>} interestAnswers
 * @param {Record<string, boolean[]>} taskResults per domain, one true/false per attempted task
 * @param {Record<string, number[]>} enjoyment per domain, one 1-5 rating per attempted task
 * @param {string[]} domainIds
 * @returns {Record<string, {score: number, reasons: string[]}>}
 */
export function calculateScores(questions, interestAnswers, taskResults, enjoyment, domainIds) {
  const points = interestPoints(questions, interestAnswers, domainIds);
  const values = Object.values(points);
  // Same as Python's `max(points.values()) or 1`
  const top = Math.max(0, ...values) || 1;

  const results = {};
  for (const domain of domainIds) {
    const reasons = [];

    // Interest: relative to the strongest domain, so the top domain always gets full credit
    const interestPart = points[domain] / top;
    if (interestPart >= 0.7) {
      reasons.push('Your quiz answers pointed strongly towards this area.');
    }

    // Tasks: fraction of attempted tasks solved
    const attempts = Array.isArray(taskResults[domain]) ? taskResults[domain] : [];
    const solved = attempts.filter(Boolean).length;
    const taskPart = attempts.length ? solved / attempts.length : 0;
    if (attempts.length && taskPart === 1) {
      reasons.push(`You solved all ${attempts.length} task(s) correctly.`);
    } else if (attempts.length && taskPart > 0) {
      reasons.push(`You solved ${solved} of ${attempts.length} tasks.`);
    }

    // Enjoyment: average rating mapped from 1..5 to 0..1
    const ratings = (enjoyment[domain] ?? []).filter(
      (r) => typeof r === 'number' && Number.isFinite(r)
    );
    const avg = ratings.length
      ? ratings.reduce((sum, r) => sum + r, 0) / ratings.length
      : DEFAULT_RATING;
    const enjoyPart = (avg - 1) / 4;
    if (avg >= 4) {
      reasons.push(`You really enjoyed these tasks (${avg.toFixed(1)}/5).`);
    }

    const score =
      100 * (INTEREST_WEIGHT * interestPart + TASK_WEIGHT * taskPart + ENJOY_WEIGHT * enjoyPart);

    results[domain] = { score: roundHalfEvenToTenth(score), reasons };
  }
  return results;
}

/**
 * @param {Record<string, {score: number}>} results
 * @param {number} n
 * @returns {string[]} the n best domain ids, highest score first (ties keep input order)
 */
export function topMatches(results, n = 3) {
  return Object.keys(results)
    .sort((a, b) => results[b].score - results[a].score)
    .slice(0, n);
}
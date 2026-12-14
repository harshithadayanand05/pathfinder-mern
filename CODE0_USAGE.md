# Code0 usage log

## Activity 1: Understanding the match score calculation

- **Task:** Understand how the match score is calculated.
- **Prompt:** Explain how the match score is calculated in this file, step by step, including what happens when a domain has no task attempts and no enjoyment ratings, and why the interest score is divided by the top domain's points. (Code0 could not read the repo, so I pasted the file below the prompt.)
- **Code0's help:** A six-point summary covering the interest, task and enjoyment parts, normalization, the final formula, and the defaults when there are no attempts or ratings.
- **My verification:** I checked each point against `matchingService.js`. I confirmed the enjoyment baseline with the test "no answers and no tasks gives the enjoyment baseline of 15". I noted that the top quiz domain always gets full interest credit, which Code0 did not state.
- **Outcome:** I accepted the summary and added the normalization note. The first attempt failed because Code0 could not read the repo, and I recorded that here.

## Activity 3: Generating extra unit tests for the scoring service

- **Task:** Get Code0 to suggest boundary tests for the scoring service.
- **Prompt:** "Suggest extra unit tests for this file. Focus on the boundaries of the score: a domain with full marks, a domain with zero everywhere, and ties between domains. Don't change matchingService.js. Give the tests as code I can paste in." (I pasted scoring.test.js below the prompt.)
- **Code0's help:** It suggested 11 tests covering full marks, zero quiz points, ties, topMatches edge cases, rounding ties and malformed inputs.
- **My verification:** I worked out each expected value from the formula and ran the suggestions against the code. Four expected values were wrong: the zero-quiz test actually scored 92 because the chosen option still gave the first domain 4 points, and the rounding test expected 41.2 for 41.15 when Python gives 41.1. One "tie" test wasn't a tie, because the two domains had different quiz points. One block used `await` in a non-async test, which is a syntax error. One test duplicated an existing check.
- **Outcome:** I kept 9 corrected tests that pass against the code, and dropped or fixed the rest. The suite now has 18 passing tests.
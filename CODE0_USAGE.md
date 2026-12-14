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

## Activity 4: Creating the User model

- **Task:** Create a Mongoose model for users with the required fields, a default role, and a JSON output that hides the password hash.
- **Prompt:** "Create a Mongoose model for User in this project. Fields: name (required, trimmed), email (required, unique, lowercase), passwordHash (required, never returned in JSON), role (default "student"), createdAt. Add a toJSON transform that removes passwordHash. Use ES modules. Don't add any routes or hashing yet."
- **Code0's help:** It produced a model with the required fields, a default role, a `toJSON` transform that deletes `passwordHash`, and an ES module export.
- **My verification:** I checked the output against my list of requirements and found three problems:
  1. `passwordHash` had no `select: false`, so a `.lean()` query could still return it. The `toJSON` transform doesn't run for `.lean()`, and Code0's comment said it did.
  2. `createdAt` was defined manually as well as through `timestamps: true`, which can conflict.
  3. The comment about the transform was wrong.
  I then ran a Node command that created a user with a padded, uppercase name and email, and confirmed the output trims the name, lowercases the email, sets `role` to `student`, and omits `passwordHash`. I haven't yet tested the unique index or `select: false` against the database, so those will be checked when the first query is written.
- **Outcome:** I replaced the file with a corrected version: `select: false` on `passwordHash`, `timestamps: true` only, and accurate comments. The check output matched the requirements, and I committed the change.

## Activity 5: [name the task you actually did with Code0]

- **Task:** [for example: "Review the register and login controllers for security issues"]
- **Prompt:** "[paste the exact prompt you sent to Code0]"
- **Code0's help:** [what it suggested, in your own words]
- **My verification:** I ran these checks against the running server:
  - Registering a new user returned the user without `passwordHash`, and returned a token.
  - Logging in with the right password returned a token. [if you ran it]
  - `/api/auth/me` with the token returned the user. [if you ran it]
  - A duplicate email returned 409, a wrong password returned 401, and a request without a token returned 401. [only list the status codes you checked]
- **Outcome:** [what you changed, kept or rejected, and why]
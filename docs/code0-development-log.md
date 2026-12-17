# CodeZero (Code0) AI IDE – Development Log

This log tracks three planned development activities to be carried out with the **CodeZero AI IDE** VS Code extension by Frigga Labs.

> **Status:** Planned. CodeZero has **not** been used on this codebase yet. Everything under "Actual changes", "Observed results" and "Final outcome" is intentionally blank and must be filled in by the developer after real usage. Do not paste in hypothetical output.

Baseline before any CodeZero activity:

- Backend tests: `npm test` → 2 test files, 18 tests, all passing (Vitest + Supertest + mongodb-memory-server)
- Frontend build: `npm run build` → succeeds

Record the git commit or date of the baseline here: `____________________`

---

## Activity 1 – Backend input validation and error handling

### Goal
Review and harden request validation and the centralized error handler so every invalid input returns a consistent `400` JSON response with field-level errors, and no unexpected input can cause a `500`.

### Relevant source files
- `server/src/validators/authValidators.js`
- `server/src/validators/issueValidators.js`
- `server/src/middleware/validate.js`
- `server/src/middleware/error.js`
- `server/src/controllers/issueController.js`
- `server/src/models/Issue.js`, `server/src/models/User.js`

### Prompt to submit to CodeZero
```
Review the Express input validation in server/src/validators/ and the error handling in
server/src/middleware/validate.js and server/src/middleware/error.js for the DevTrack API.

1. Identify any request fields or query parameters that can reach Mongoose without being
   validated (for example unexpected types such as arrays/objects for title, search or status,
   unknown body fields, or extremely long strings).
2. Identify any input that could produce a 500 response instead of a 4xx.
3. Propose minimal changes that keep the existing response shape:
   { success: false, message, errors?: [{ field, message }] }.
4. Do not change the public API routes or add new dependencies.
List each finding with file, line and a concrete failing request before proposing code.
```

### Independent verification steps
1. Run `npm test` and confirm all existing tests still pass.
2. Manually send malformed requests (with a valid token) and confirm 400, not 500:
   ```bash
   curl -s -X POST http://localhost:5000/api/issues -H "Authorization: Bearer $TOKEN" \
     -H 'Content-Type: application/json' -d '{"title":["array"],"priority":"Urgent"}'
   curl -s "http://localhost:5000/api/issues?status[$ne]=Open" -H "Authorization: Bearer $TOKEN"
   curl -s -X POST http://localhost:5000/api/issues -H "Authorization: Bearer $TOKEN" \
     -H 'Content-Type: application/json' -d '{bad json'
   ```
3. Review the diff by hand: confirm no validation was removed and response shapes are unchanged.
4. Add or keep at least one regression test per real issue found.

### Actual changes
_To be completed by the developer._

| File | Change summary | Accepted / modified / rejected |
| ---- | -------------- | ------------------------------ |
|      |                |                                |

### Observed results
_To be completed by the developer (test output, curl responses, anything CodeZero got wrong)._

### Final outcome
_To be completed by the developer._

---

## Activity 2 – JWT authentication and resource ownership security review

### Goal
Get an independent review of the authentication flow and confirm that no endpoint lets one user read, modify or delete another user's issues.

### Relevant source files
- `server/src/middleware/auth.js`
- `server/src/utils/token.js`
- `server/src/config/env.js`
- `server/src/controllers/authController.js`
- `server/src/controllers/issueController.js` (`findOwnedIssue`, `listIssues`, `createIssue`)
- `server/src/controllers/dashboardController.js`
- `server/src/routes/*.js`
- `client/src/services/api.js`, `client/src/context/AuthContext.jsx`

### Prompt to submit to CodeZero
```
Perform a security review of JWT authentication and resource ownership in the DevTrack
Express API (server/src). Specifically check:

1. Token verification in middleware/auth.js: algorithm handling, expiry, behaviour when the
   user is deleted, and error messages that might leak information.
2. JWT secret handling in config/env.js, including the development fallback.
3. Every route in routes/ is protected where it should be.
4. Every Mongoose query in controllers/ that reads or writes issues is scoped by owner,
   including the dashboard aggregation, so user A can never access user B's data.
5. Login/registration responses do not enable account enumeration and never return the
   password hash.
6. Client-side token storage in client/src/services/api.js: summarise the risks of
   localStorage and what mitigation would be proportionate for this project.

Report findings ranked by severity with file and line, and a proof-of-concept request for
any exploitable issue. Do not rewrite unrelated code.
```

### Independent verification steps
1. Run `npm test`; the test `prevents a user from reading, updating or deleting another user's issue` must pass.
2. Manual cross-user check: register two users, create an issue as user A, then with user B's token call `GET`, `PUT`, `PATCH /status` and `DELETE` on that issue id and confirm `404` each time; confirm user B's `GET /api/dashboard/stats` totals exclude user A's issues.
3. Tamper with a token (change one character, or sign with a different secret) and confirm `401` from `GET /api/auth/me`.
4. Confirm `grep -rn "Issue.find\|Issue.findOne\|Issue.aggregate" server/src` shows every query includes `owner`.
5. Treat any finding CodeZero reports as a claim to reproduce, not as fact.

### Actual changes
_To be completed by the developer._

| File | Change summary | Accepted / modified / rejected |
| ---- | -------------- | ------------------------------ |
|      |                |                                |

### Observed results
_To be completed by the developer._

### Final outcome
_To be completed by the developer._

---

## Activity 3 – Additional API test case generation

### Goal
Extend the backend test suite with meaningful edge cases not yet covered.

### Relevant source files
- `server/tests/setup.js`, `server/tests/helpers.js`
- `server/tests/auth.test.js`, `server/tests/issues.test.js`
- `server/vitest.config.mjs`
- Controllers and validators under `server/src/`

### Prompt to submit to CodeZero
```
The DevTrack API has Vitest + Supertest tests in server/tests/ using an in-memory MongoDB
(see tests/setup.js and tests/helpers.js). Read the existing tests and the controllers in
server/src/controllers/, then generate additional test cases for gaps such as:

- expired JWT and JWT signed with a different secret
- token for a user that has since been deleted
- PUT with an empty body and with unknown fields (e.g. owner, key) that must be ignored
- clearing a due date (dueDate: null) and invalid ISO dates
- search with regex special characters (e.g. "(" or ".*")
- combined filters (status + priority + type) and each sort option
- dashboard stats for a user with zero issues
- issue keys stay unique and sequential per user, independent across users

Follow the existing style and helpers, keep each test independent, and do not modify
application code. Output new test files or additions to the existing ones.
```

### Independent verification steps
1. Run `npm test` and record the new totals (files / tests / pass / fail).
2. For each new test, temporarily break the behaviour it covers (e.g. remove `owner` from a query or the field whitelist in `pick()`) and confirm the test fails; then revert.
3. Reject any test that only asserts implementation details or duplicates an existing test.
4. Confirm tests still use the in-memory database and never connect to `MONGO_URI`.

### Actual changes
_To be completed by the developer._

| Test file | Tests added | Kept / modified / rejected |
| --------- | ----------- | -------------------------- |
|           |             |                            |

### Observed results
_To be completed by the developer (paste the real `npm test` summary)._

### Final outcome
_To be completed by the developer._

---

## Overall CodeZero experience

_To be completed by the developer after the three activities: usefulness, accuracy, time saved, problems encountered, and what you would do differently._

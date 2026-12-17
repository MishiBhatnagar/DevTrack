# CodeZero (Code0) AI IDE – Development Log

This log records how the **CodeZero AI IDE** VS Code extension by Frigga Labs was used during DevTrack development. **GitHub Copilot** was the AI provider configured in CodeZero.

> **Scope:** All three activities below were **read-only development reviews**. CodeZero analysed existing source and test files and reported findings and recommendations. **CodeZero did not change the application code or tests in any of them.** Not every finding was independently verified. Each activity below lists the specific checks the developer performed and notes which findings those checks did not cover.

## Summary

| # | Activity | Files reviewed | Type | Code changed? | Outcome |
| - | -------- | -------------- | ---- | ------------- | ------- |
| 1 | Authentication and security review | `auth.js`, `authController.js`, `authValidators.js`, `User.js`, `token.js` | Read-only review | No | Confirmed existing authentication protections; identified future security improvements |
| 2 | Input validation review | `issueValidators.js` | Read-only review | No | Confirmed required-field validation; identified additional API validation edge cases |
| 3 | Test coverage review | `auth.test.js`, `issues.test.js` | Read-only review | No | Confirmed existing automated test coverage; identified future testing improvements |

### Note on rate limiting

During the CodeZero sessions, a separate implementation plan for rate limiting the authentication endpoints was generated and approved. **Its completion was not confirmed, and no rate-limiting code is present in the codebase covered by this log.** Rate limiting is still listed as a known limitation and a future improvement in the [README](../README.md#known-limitations).

---

## Baseline verification results (independent of CodeZero)

These results come from running the application and its tooling directly. They are the reference point used to verify the CodeZero review findings below. CodeZero did not produce any of them.

### Automated checks (17 December 2026)

| Check | Command | Result |
| ----- | ------- | ------ |
| Backend API tests | `npm test` | 2 test files, 18 tests: **18 passed, 0 failed** (Vitest 4.1.12) |
| Frontend production build | `npm run build` | **Succeeded** (Vite 8.4.4). One warning: the JS bundle is 814 kB minified, 243 kB gzipped |

### Manual testing (verified by the developer in the running application)

| # | Scenario | Expected result | Observed result | Status | Screenshot |
| - | -------- | --------------- | --------------- | ------ | ---------- |
| 1 | Invalid login credentials | Login is rejected with an error message | "Invalid email or password." was shown | ✅ Pass | [invalid-login.png](../screenshots/invalid-login.png) |
| 2 | Empty issue title | The form is blocked with a required-field error | "Title is required" was shown and no issue was created | ✅ Pass | [title-validation.png](../screenshots/title-validation.png) |
| 3 | Create a new issue | The issue is created and appears in the issue list | The new issue `DEV-15` appeared in All Issues | ✅ Pass | [issues-list.png](../screenshots/issues-list.png) |
| 4 | Dashboard after creation | The statistics reflect the new issues | Total went from 12 to 14, Open from 5 to 7, resolution rate from 33% to 29% | ✅ Pass | [dashboard.png](../screenshots/dashboard.png), [dashboard-after-creation.png](../screenshots/dashboard-after-creation.png) |
| 5 | Issue details | All issue fields are displayed correctly | The ID, type, status, priority, description, assignee, due date and timestamps were all shown | ✅ Pass | [issue-status-update.png](../screenshots/issue-status-update.png) |
| 6 | Status Open → In Progress | The status change is saved and displayed | `DEV-15` showed In Progress and its Updated timestamp changed | ✅ Pass | [issue-status-update.png](../screenshots/issue-status-update.png) |
| 7 | Delete an issue | The total issue count decreases | The count went from 14 to 13 | ✅ Pass (indirect evidence) | [dashboard-after-creation.png](../screenshots/dashboard-after-creation.png) → [issues-list.png](../screenshots/issues-list.png) |

Result: **7 of 7 manual scenarios passed.**

**Deletion evidence is indirect.** No screenshot captures the delete action itself. The evidence is the dashboard total of 14 followed by the issue list showing 13 issues.

**Not tested manually:** the Kanban board (including moving cards) and whether changes survive a page refresh were **not** part of this manual pass. No claims are made about them here.

---

## Activity 1 – Authentication and security review

**Type:** Read-only review. No code was changed.
**Tool:** CodeZero AI IDE (VS Code), with GitHub Copilot as the AI provider.

### Files reviewed
- `server/src/middleware/auth.js`
- `server/src/controllers/authController.js`
- `server/src/validators/authValidators.js`
- `server/src/models/User.js`
- `server/src/utils/token.js`

### CodeZero findings
These protections were already present:
- JWT Bearer token verification in the authentication middleware
- Token expiry handling (expired tokens are rejected with a distinct message)
- bcrypt password hashing before the user record is saved
- The password field is excluded from queries and JSON responses
- Deleted-user check: a valid token for a user that no longer exists is rejected
- Login messages resist account enumeration: the same "Invalid email or password." message is returned for an unknown email and for a wrong password

### CodeZero recommendations (future improvements, not implemented)
- Rate limiting on the authentication endpoints
- Stronger password rules
- JWT issuer and audience validation
- Token revocation support

### Independent verification
- **Manual:** signed in with incorrect credentials in the running application. The application showed an appropriate error ("Invalid email or password."); see [invalid-login.png](../screenshots/invalid-login.png).
- **Automated:** the existing test suite passed (`npm test`: 18 of 18 tests in 2 files). Relevant tests in `auth.test.js` check that:
  - a missing or malformed token on `GET /api/auth/me` returns `401`
  - a wrong password returns `401` with "Invalid email or password.", and an unknown email also returns `401`
  - the registration response does not include the password

**Not independently verified:** handling of expired tokens, the deleted-user check, and bcrypt hashing as such. No manual or automated check exercised these directly; hashing is covered only indirectly, by the login tests. These findings rest on CodeZero's reading of the code. Activity 3 recommended adding tests for expired tokens and deleted users.

### Actual changes
None. This was a read-only review.

### Outcome
Identified the authentication protections already in place and a set of future security improvements. The rate-limiting implementation plan mentioned [above](#note-on-rate-limiting) was not confirmed as completed.

---

## Activity 2 – Input validation review

**Type:** Read-only review. No code was changed.
**Tool:** CodeZero AI IDE (VS Code), with GitHub Copilot as the AI provider.

### Files reviewed
- `server/src/validators/issueValidators.js`

### CodeZero findings
The existing validation covers:
- MongoDB ObjectId route parameters
- Title and description lengths
- Enum fields (type, priority, status)
- The assignee field
- ISO 8601 due dates
- List query parameters (status, priority and type filters, sort, search)

### CodeZero recommendations (future improvements, not implemented)
- Reject empty update bodies
- Reject whitespace-only strings
- Handle repeated query parameters (for example `?status=Open&status=Closed`)
- Handle unknown fields explicitly
- Stricter date validation

### Independent verification
- **Manual:** tried to submit an issue with an empty title. The application blocked the submission and showed "Title is required"; see [title-validation.png](../screenshots/title-validation.png). This message comes from the **frontend** form validation (`client/src/components/IssueFormModal.jsx`). The request never reached the server-side validators that CodeZero reviewed.
- **Manual:** created valid issues successfully; see [issues-list.png](../screenshots/issues-list.png).
- **Automated:** the server-side rules in `issueValidators.js` are exercised by the existing tests in `issues.test.js`, which passed. They check that a missing title, invalid type or priority, an invalid due date, a malformed issue ID and an invalid status filter each return `400`, and that a malformed status update is rejected.

**Not independently verified:** the description and assignee length limits, and the search and sort query rules. No manual or automated check exercised these directly.

### Actual changes
None. This was a read-only review.

### Outcome
Confirmed that required-field validation works and identified additional API validation edge cases for future work.

---

## Activity 3 – Test coverage review

**Type:** Read-only review. No tests or code were changed.
**Tool:** CodeZero AI IDE (VS Code), with GitHub Copilot as the AI provider.

### Files reviewed
- `server/tests/auth.test.js`
- `server/tests/issues.test.js`

### CodeZero findings
The existing automated coverage includes:
- Authentication and registration
- Invalid credentials
- Issue CRUD operations
- Filtering and sorting
- Status updates
- Ownership isolation between users
- Dashboard statistics

### CodeZero recommendations (future tests, not written)
- Expired JWTs
- Tokens belonging to deleted users
- Duplicate emails that differ only in case or formatting
- Partial updates
- More cross-user operation scenarios

### Independent verification
- **Automated:** ran `npm test`. Result: 18 of 18 tests passed across 2 test files.
- **Build:** ran `npm run build`. Result: succeeded.
- **Manual:** checked issue creation, issue details, status updates and dashboard statistics in the running application; see the [manual testing table](#manual-testing-verified-by-the-developer-in-the-running-application).

CodeZero's description of what the tests cover matches the test names in the verbose test output. The verification did not measure coverage (for example with a coverage report).

### Actual changes
None. This was a read-only review.

### Outcome
Confirmed the existing automated test coverage and identified future testing improvements.

---

## Overall observations

- CodeZero was used as a **review assistant**, not to generate code. It summarised the protections and coverage already present and suggested concrete next steps for security, validation and testing.
- Findings were checked where practical, through manual tests in the running application, the automated test suite and the production build. Each activity lists the specific checks performed and the findings those checks did not cover.
- None of the recommendations from the three reviews have been implemented yet. They are tracked as future work in the README's [Known limitations](../README.md#known-limitations) and [Future improvements](../README.md#future-improvements) sections.

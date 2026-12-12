# CLAUDE.md

Vyom's Answering Machine: a customer types a question and gets Vyom Telecom's own answer from `data/answers.json`,
with its category and record id. Lab exercise for upGrad AI-Native Full-Stack.

## Run
- `npm run doctor` checks Node 22+ and the data. `npm test` runs every test (node:test, no install needed).
- `npm start` serves the UI and API on http://localhost:4500. `npm run ask -- "question"` uses the CLI.
- `npm run demo` runs sample questions. `npm run check` = doctor + tests + demo + validate.
- `final` branch: `npm run validate`, `npm run sweep`, `npm run chunks`, `npm run task -- T-804`, `npm run scope`,
  `npm run context -- T-804`. Read `docs/06-final.md`. A hook blocks edits outside the current task.

## Layout
`backend/server.js` (HTTP only) → `backend/services/queryService` (validate, shape) →
`backend/services/utilityService` (the only code that reads the JSON). UI in `ui/index.html`, CLI in `cli/ask.js`.
Each service has a `.md` next to it: read it before changing that service. On `final`, `vectorService` (embeddings,
cosine), `chunkService` (what goes in a vector), `catalogueService` (`data/plans.json`, citations, checks),
`verifyService` (last check before showing) and `queueService` (supervisor approval) join them.

## Rules
- Grounded: every answer is a record's answer from `data/answers.json`, unchanged except cut to 500 characters.
  Never generate, paraphrase or combine answers. No match → the fixed `NO_MATCH_ANSWER`. On `final`, anything
  unsafe for a Vyom question → the supervisor queue (`QUEUED_ANSWER`), never a guess.
- The spec (`docs/03-spec.md`) and decisions (`docs/04-decisions.md`) are agreed: follow them; ask before changing one.
- Catalogue answers use only record fields, each cited `id · field · version`. Change `THRESHOLD` only with a new
  `npm run sweep` and an updated `docs/threshold.md`. `docs/test-inputs.json` is protected.
- Don't edit `tests/` or `data/` to make something pass. If a test looks wrong, stop and say why.
- Plain Node 22 ES modules, no dependencies, no network calls, no LLM calls.
- Keep each change to the files the task names. Plan first; run `npm test` after each step.
- No keys or secrets anywhere.

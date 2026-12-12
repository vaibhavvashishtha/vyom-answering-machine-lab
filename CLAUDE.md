# CLAUDE.md

Vyom's Answering Machine: a customer types a question and gets Vyom Telecom's own answer from `data/answers.json`,
with its category and record id. Lab exercise for upGrad AI-Native Full-Stack.

## Run
- `npm run doctor` checks Node 22+ and the data. `npm test` runs every test (node:test, no install needed).
- `npm start` serves the UI and API on http://localhost:4500. `npm run ask -- "question"` uses the CLI.
- `npm run demo` runs sample questions. `npm run check` = doctor + tests.

## Layout
`backend/server.js` (HTTP only) → `backend/services/queryService` (validate, shape) →
`backend/services/utilityService` (the only code that reads the JSON). UI in `ui/index.html`, CLI in `cli/ask.js`.
Each service has a `.md` next to it: read it before changing that service.

## Rules
- Grounded: every answer is a record's answer from `data/answers.json`, unchanged except cut to 500 characters.
  Never generate, paraphrase or combine answers. No match → the fixed `NO_MATCH_ANSWER`.
- The spec (`docs/03-spec.md`) and decisions (`docs/04-decisions.md`) are agreed: follow them; ask before changing one.
- Don't edit `tests/` or `data/` to make something pass. If a test looks wrong, stop and say why.
- Plain Node 22 ES modules, no dependencies, no network calls, no LLM calls.
- Keep each change to the files the task names. Plan first; run `npm test` after each step.
- No keys or secrets anywhere.

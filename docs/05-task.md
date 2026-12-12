# 5 · Task: implement the two services

Hand this file to Claude Code: `Read docs/05-task.md and do the task. Plan first.`

## Goal
Make Vyom's Answering Machine answer from its data: implement `utilityService` and `queryService` so every test passes.

## Context
- Read `CLAUDE.md`, `docs/02-brief.md`, `docs/03-spec.md` and `docs/04-decisions.md` first.
- Service notes: `backend/services/utilityService/utilityService.md`, `backend/services/queryService/queryService.md`.
- The server, UI and CLI are already written and call your functions.

## Input (data)
`data/answers.json`: 12 records. Read it through `loadRecords()` only.

## Steps
1. Read the context files and the tests in `tests/`. Write a short plan: which functions, in what order.
2. Implement `normalise`, `tokens`, `score`, `backendConnectToJSON` (spec §3). Run `npm test`: U1–U7 go green.
3. Implement `getAnswer` (spec §4). Check `typeof userQuery === 'string'` before calling `.trim()`: Q3 calls
   `getAnswer(undefined)` and expects `invalid`, not a crash. Run `npm test`: Q1–Q5 and A1–A6 go green.
4. Run `npm run demo` and check every sample shows the expected record.
5. Run `npm start`, open http://localhost:4500 and try a question, a no-match question and Cancel.

## Expected output
`npm test` → 21 passed, 0 failed. `npm run demo` → every line ✓.

## Acceptance criteria
1. Every test in `tests/` passes, unchanged.
2. Only these two files change: `utilityService.js` and `queryService.js`. Under 120 changed lines in all.
3. No new dependencies. No network calls. No LLM call.
4. No answer text is ever built or edited in code: answers come from the record, cut to 500 characters at most.

## In scope
The four functions in `utilityService.js` and `getAnswer` in `queryService.js`.

## Out of scope
The data, the tests, the server, the UI, the CLI, new endpoints, databases, embeddings, LLMs, styling.

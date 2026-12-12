# 4 · Decisions

| # | Decision | Why | Rejected |
| --- | --- | --- | --- |
| D-1 | Answers come only from `data/answers.json` | Grounded: every answer has a source a person can check | Letting an LLM write answers (plausible, not grounded) |
| D-2 | Keyword scoring (2 per keyword, 1 per question word), lowest id on a tie | Simple, explainable, deterministic, easy to test | Plain substring match (too many false hits); embeddings (see the `final` branch) |
| D-3 | No match returns a fixed message, never a guess | A wrong answer costs more than "ask care" | Returning the closest record anyway |
| D-4 | Two services: `queryService` (validation and shape) and `utilityService` (data access) | One responsibility each; the data store can change without touching the API | All logic in the route handler |
| D-5 | Plain Node 22, no dependencies, `node:test` | Nothing to install in the lab, nothing to break | Express, Jest |
| D-6 | `GET /api/answer?q=` | The question is short (≤100 chars) and the call is safe and repeatable | `POST` with a JSON body |
| D-7 | Tests and data are read-only for the agent (`.claude/settings.json`) | The agent must meet the spec, not change the exam | Trusting the prompt alone |

## Added on the `final` branch

| # | Decision | Why | Rejected |
| --- | --- | --- | --- |
| D-8 | Hybrid retrieval: vectors + exact catalogue signals + keyword score | Vectors find meaning; exact signals keep ₹299 apart from ₹399 | Vectors alone (blur exact values); keywords alone (miss "travelling", places) |
| D-9 | Catalogue answers rendered only from fields, each cited `id · field · v` | Every value checkable against a versioned record | Letting a model phrase the answer |
| D-10 | Threshold 0.3 chosen by `npm run sweep`, recorded in `docs/threshold.md` | Evidence, not feel; a margin above the last unsafe point | 0.7 "because it sounds safe" (drops answers for no gain) |
| D-11 | Local deterministic embedder behind a port | Lab runs offline with no key; a real model can swap in | Calling an embedding API in class |
| D-12 | Scope guard and unknown-name check run before retrieval | Some questions no record can answer, however close one looks | Trusting the nearest record |
| D-13 | One vector per chunk, not per record; answers still rendered from the whole record | A chunk says one thing, so the question meets the part that answers it | One vector per record (blurred); answering from chunk text (loses citations) |
| D-14 | Fail closed to a supervisor queue: approve by name, against a real record | A wrong answer costs more than a wait; a person owns the judgement | Showing the best guess with a warning; free-hand supervisor answers |
| D-15 | A verifier checks every answer against its cited record before it's shown | Rendering is code and code changes; the check still holds | Trusting `render()` |
| D-16 | A PreToolUse hook blocks edits outside the current task | Scope enforced while the agent works, not only checked after | `npm run scope` alone |

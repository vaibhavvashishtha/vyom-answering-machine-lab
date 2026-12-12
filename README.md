# vyom-answering-machine-lab

upGrad AI-Native Full-Stack · **Lab: Vyom's Answering Machine**: from problem statement to a working, grounded app by
handing a well-written task to a coding agent.

A Vyom Telecom customer types a question; the app answers from Vyom's own records (`data/answers.json`) with the
category and the record id, or says it has no answer. No LLM writes the answers: they are grounded in the data.

```
ui/index.html  ──GET /api/answer?q=──►  backend/server.js
cli/ask.js  ─────────────────────────►  queryService.getAnswer()      validate · shape the response
                                          └─► utilityService.backendConnectToJSON()   normalise · score · best record
                                                └─► data/answers.json   (the golden source)
```

Start with **[`EXERCISE.md`](EXERCISE.md)**. You're on the **`final`** branch: read [`docs/06-final.md`](docs/06-final.md) for what it adds (Session 7's catalogue, vectors, citations, a measured threshold, task scope checks).

## Commands (Node 22+, nothing to install)

| Command | Does |
| --- | --- |
| `npm run doctor` | Checks Node, the data and port 4500 |
| `npm test` | 33 tests on `final` (21 on `main`) |
| `npm run demo` | 14 sample questions and the record each should hit |
| `npm start` | UI and API on http://localhost:4500 |
| `npm run ask -- "How do I pay my bill?"` | The CLI (no argument: type questions, empty line quits) |
| `npm run check` | doctor + tests + demo + validate |
| `npm run validate` / `npm run sweep` | 45 questions scored; the threshold sweep (final) |
| `npm run task -- 05-task` (or `T-801`..`T-806`) / `npm run scope` | Set a task boundary; check changes stay inside it |
| `npm run chunks -- PLAN-POST-599` / `npm run context -- T-804` | See a record's chunks; a task's context budget (final) |

## The documents, in the order you write them

| File | Answers |
| --- | --- |
| [`docs/01-problem-statement.md`](docs/01-problem-statement.md) | What's wrong today? |
| [`docs/02-brief.md`](docs/02-brief.md) | What are we building, for whom, and what is success? |
| [`CLAUDE.md`](CLAUDE.md), [`.claude/settings.json`](.claude/settings.json), the service `.md` files | The context and guardrails the agent works inside |
| [`docs/03-spec.md`](docs/03-spec.md) | Exactly how it behaves, with the tests for each rule |
| [`docs/04-decisions.md`](docs/04-decisions.md) | What we chose, why, and what we rejected |
| [`docs/05-task.md`](docs/05-task.md) | The task you hand to the agent: goal, context, input, steps, output, acceptance, scope |

## Branches

- `main`: the starter. Docs, data, UI, server and CLI are done; the two services are TODO (15 of 21 tests red).
- `solution`: the reference services (21 / 21).
- `final`: the full version: Session 7's plan catalogue, tasks with scope checks, vector search with a measured
  confidence threshold, and citations. See `docs/06-final.md` on that branch.

In a fresh clone the other branches are under `origin/`: `git switch -c mine origin/solution`.

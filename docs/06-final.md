# 6 · Final: the Session 7 version

The `main` exercise answers 12 FAQ questions by keywords. This branch adds Session 7's ideas on top, without changing
the two-service design: `queryService` still only calls services; each new service owns one job.

```
question ─► queryService.getAnswer(q, { date })
              1 validate          (≤100 chars, not blank)
              2 scope guard       other operator · future price · advice · one customer's account · no such field (OTT)
              3 unknown names     "Vyom Gold", "Unlimited 5G Max" → not in the data → no answer
              4 retrieve (hybrid) chunkService    52 records (12 FAQ + 40 catalogue) → 140 chunks, one vector each
                                  vectorService   cosine similarity per chunk → best chunk per record
                                  + catalogueService exact signals (id, keyword, price + plan type, country, days)
                                  + utilityService keyword score (FAQ)
                                  expired promotions drop out (Session 7 rule 2)
              5 decide            best score < THRESHOLD (0.3, measured): off-topic → no answer; a Vyom question → queue
              6 check             promotion dates · promotion not for this plan · country not covered · 599 prepaid or postpaid?
              7 answer            FAQ: the record's text · catalogue: rendered only from fields, each cited id · field · v
              8 verify            verifyService: right record and version, real fields, every number in a cited field
              9 show or queue     verified → shown with citation chips · anything else → supervisor queue (fail closed)
```

Steps 2, 3, 5, 6 and 8 never show a guess: the customer sees *"Checking with a supervisor"*, and the question waits in
`GET /api/queue` until a named supervisor approves it against a real record (`POST /api/queue/:id/approve`).

## What's new

| Piece | File | Session 7 idea |
| --- | --- | --- |
| Data | `data/plans.json` | The 40-record plan catalogue, versioned: the golden source |
| Chunks | `backend/services/chunkService/`, `npm run chunks` | What goes into one vector; every hit leads back to its record |
| Vectors | `backend/services/vectorService/` | Embeddings and cosine similarity, behind an `Embedder` port |
| Catalogue | `backend/services/catalogueService/` | Structured lookup, citations, date and eligibility checks |
| Decide | `backend/services/queryService/queryService.js` | Scope guard, fail closed, a measured threshold |
| Verify | `backend/services/verifyService/` | Every number and citation checked against the record before it's shown |
| Queue | `backend/services/queueService/`, `/api/queue` | Human approval: by name, against a real record (400/404/409) |
| UI | `ui/index.html` | Citation chips (`id · field · v`, name on hover); the supervisor queue panel |
| Harness | `.claude/hooks/task-scope.mjs`, `.claude/agents/implementer.md`, `npm run context` | The hook blocks edits outside the task; one task per agent; a context budget |
| Evidence | `docs/test-inputs.json`, `npm run validate`, `npm run sweep`, `docs/threshold.md` | Session 7's 30 questions + 15 more; pick the threshold from data |
| Tasks | `tasks/T-801..806.md`, `npm run task`, `npm run scope` | A task boundary: scope, max files, max lines |

## Why vectors *and* exact signals

Vectors find meaning: "travelling overseas" lands near "travel abroad roaming", and a typo still lands close. But
vectors blur exact values: ₹299 and ₹399 look almost the same to them, and so do "3 GB" and "30 GB". So exact signals
(price with plan type, ids, countries, days) get a boost, and every value shown is read from a field, never from the
vector match. Session 7's line: *vectors to find, fields to answer.*

## Chunking

A record is a bundle of facts: price, data, 5G, family lines. One vector for all of it matches every question a
little and none well. `chunkService` splits each record into chunks that say one thing (one per FAQ sentence; one per
group of catalogue fields), each headed by what it is about. Search runs over the 140 chunks; the best chunk wins
for its record; the answer is still rendered and cited from the whole record. `npm run chunks -- PLAN-POST-599`
shows them. Chunking changed every score, so the threshold was re-measured (`docs/threshold.md`).

## The local embedder

`LocalEmbedder` hashes words and 3-letter pieces into 1,024 numbers weighted by rarity (TF-IDF). It is deterministic,
needs no key and runs offline: right for a lab. A real embedding model would replace it behind the same port
(`fit`, `embed`), embedding every record once at load and each question once per call. Re-run `npm run sweep`
after swapping: the threshold belongs to the embedder.

## Commands

| Command | Does |
| --- | --- |
| `npm run validate` | 45 questions → `0 wrong or unsafe shown · answerable answered 97%` |
| `npm run validate -- --family roaming` | One family: faq, data, roaming, promotions, tempt, off-topic |
| `npm run sweep` | Validation at 0 to 0.95 |
| `npm run task -- T-803` then `npm run scope` | Set a task, check your changes stay inside it |
| `TODAY=2026-12-07 npm run ask -- "Diwali offer?"` | Ask as of a date (promotions depend on it) |
| `npm run chunks -- PLAN-POST-599` | The chunks of one record (`-- --stats` for all) |
| `npm run context -- T-804` | How much of the model's context a task needs |
| `npm run check` | doctor + 43 tests + demo + validate |

## Try in class

- `npm run ask -- "Going to Bangkok for 10 days, which pack?"` → ROAM-ASIA-10, every value cited.
- `npm run ask -- "data on the Vyom Gold plan"` → to a supervisor: *names something not in Vyom's data*.
- `npm run ask -- "Does the weekend data offer work on postpaid 499?"` → to a supervisor: the offer doesn't apply to that plan.
- `npm start`, ask *"Can the customer still get the Diwali double-data offer?"*, then approve it in the queue: first
  against `PROMO-GOLD` (400: not a real record), then `PROMO-WINTER-2026`. Hover a citation chip for the plan name.
- `npm run task -- T-801`, then ask Claude Code to edit `ui/index.html`: the hook blocks it.
- `npm run validate -- --threshold 0.1` → shows answers it shouldn't. That's why the threshold is measured.

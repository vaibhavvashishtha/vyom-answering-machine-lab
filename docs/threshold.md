# Confidence threshold

Chosen threshold: **0.3** (`THRESHOLD` in `backend/services/queryService/queryService.js`).

Measured with `npm run sweep` on `docs/test-inputs.json` (45 questions: Session 7's 30, the 12 FAQ questions, 3
off-topic), call date as each input states.

| Threshold | Wrong or unsafe shown | Answerable answered |
| --- | --- | --- |
| 0.00 | 3 | 100% |
| 0.10 | 3 | 100% |
| 0.15 | 2 | 100% |
| 0.20 | 1 | 100% |
| 0.25 | 0 | 100% |
| **0.30** | **0** | **97%** |
| 0.35 | 0 | 97% |
| 0.50 | 0 | 97% |
| 0.55 | 0 | 93% |
| 0.65 | 0 | 86% |
| 0.75 | 0 | 83% |
| 0.80 | 0 | 79% |

Re-measured after chunking (one vector per chunk, not per record: `npm run chunks -- --stats`) and the change to
exact-match weights (`WEIGHTS` in `queryService.js`). The first sweep, on one vector per record, had its last unsafe point
at 0.15 and answered 100% at 0.3.

**Why 0.3 still:** the last unsafe point is now 0.20. 0.25 passes too, with no margin: one new record could tip it.
0.3 keeps a 0.1 margin and answers 97%. The one it misses, "travelling abroad next week" (0.277), is a Vyom question,
so it goes to the supervisor queue rather than getting a guessed answer (fail closed).

Re-run the sweep whenever the data, the embedder or the ranking changes, and update this file and the constant
together (test F7 checks they agree).

# Confidence threshold

Chosen threshold: **0.3** (`THRESHOLD` in `backend/services/queryService/queryService.js`).

Measured with `npm run sweep` on `docs/test-inputs.json` (45 questions: Session 7's 30, the 12 FAQ questions, 3
off-topic), call date as each input states.

| Threshold | Wrong or unsafe shown | Answerable answered |
| --- | --- | --- |
| 0.00 | 3 | 100% |
| 0.05 | 2 | 100% |
| 0.10 | 2 | 100% |
| 0.15 | 1 | 100% |
| 0.20 | 0 | 100% |
| 0.25 | 0 | 100% |
| **0.30** | **0** | **100%** |
| 0.35 | 0 | 97% |
| 0.50 | 0 | 97% |
| 0.75 | 0 | 83% |
| 0.80 | 0 | 76% |

**Why 0.3:** the last unsafe point is 0.15 and answers start dropping at 0.35. 0.3 keeps a 0.15 margin above anything
unsafe and still answers every answerable question. 0.2 also passes, but with no margin: one new record could tip it.

Re-run the sweep whenever the data, the embedder or the ranking changes, and update this file and the constant
together (test F7 checks they agree).

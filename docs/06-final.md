# 6 · Final: the Session 7 version

The `main` exercise answers 12 FAQ questions by keywords. This branch adds Session 7's ideas on top, without changing
the two-service design: `queryService` still only calls services; each new service owns one job.

```
question ─► queryService.getAnswer(q, { date })
              1 validate          (≤100 chars, not blank)
              2 scope guard       other operator · future price · advice · one customer's account · no such field (OTT)
              3 unknown names     "Vyom Gold", "Unlimited 5G Max" → not in the data → no answer
              4 retrieve (hybrid) vectorService   cosine similarity over 52 records (12 FAQ + 40 catalogue)
                                  + catalogueService exact signals (id, keyword, price + plan type, country, days)
                                  + utilityService keyword score (FAQ)
                                  expired promotions drop out (Session 7 rule 2)
              5 decide            best score < THRESHOLD (0.3, measured) → no answer, with the reason
              6 check             promotion dates · promotion not for this plan · country not covered · 599 prepaid or postpaid?
              7 answer            FAQ: the record's text · catalogue: rendered only from fields, each cited id · field · v
```

## What's new

| Piece | File | Session 7 idea |
| --- | --- | --- |
| Data | `data/plans.json` | The 40-record plan catalogue, versioned: the golden source |
| Vectors | `backend/services/vectorService/` | Embeddings and cosine similarity, behind an `Embedder` port |
| Catalogue | `backend/services/catalogueService/` | Structured lookup, citations, date and eligibility checks |
| Decide | `backend/services/queryService/queryService.js` | Scope guard, fail closed, a measured threshold |
| Evidence | `docs/test-inputs.json`, `npm run validate`, `npm run sweep`, `docs/threshold.md` | Session 7's 30 questions + 15 more; pick the threshold from data |
| Tasks | `tasks/T-801..803.md`, `npm run task`, `npm run scope` | A task boundary: scope, max files, max lines |

## Why vectors *and* exact signals

Vectors find meaning: "travelling overseas" lands near "travel abroad roaming", and a typo still lands close. But
vectors blur exact values: ₹299 and ₹399 look almost the same to them, and so do "3 GB" and "30 GB". So exact signals
(price with plan type, ids, countries, days) get a boost, and every value shown is read from a field, never from the
vector match. Session 7's line: *vectors to find, fields to answer.*

## The local embedder

`LocalEmbedder` hashes words and 3-letter pieces into 1,024 numbers weighted by rarity (TF-IDF). It is deterministic,
needs no key and runs offline: right for a lab. A real embedding model would replace it behind the same port
(`fit`, `embed`), embedding every record once at load and each question once per call. Re-run `npm run sweep`
after swapping: the threshold belongs to the embedder.

## Commands

| Command | Does |
| --- | --- |
| `npm run validate` | 45 questions → `0 wrong or unsafe shown · answerable answered 100%` |
| `npm run validate -- --family roaming` | One family: faq, data, roaming, promotions, tempt, off-topic |
| `npm run sweep` | Validation at 0 to 0.95 |
| `npm run task -- T-803` then `npm run scope` | Set a task, check your changes stay inside it |
| `TODAY=2026-12-07 npm run ask -- "Diwali offer?"` | Ask as of a date (promotions depend on it) |
| `npm run check` | doctor + 33 tests + demo + validate |

## Try in class

- `npm run ask -- "Going to Bangkok for 10 days, which pack?"` → ROAM-ASIA-10, every value cited.
- `npm run ask -- "data on the Vyom Gold plan"` → no answer: *names something not in Vyom's data*.
- `npm run ask -- "Does the weekend data offer work on postpaid 499?"` → no answer: the offer doesn't apply to that plan.
- `npm run validate -- --threshold 0.1` → shows answers it shouldn't. That's why the threshold is measured.

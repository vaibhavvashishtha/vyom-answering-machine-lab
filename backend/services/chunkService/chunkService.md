# chunkService

**Responsibility:** decide what goes into one vector. Splits every record into chunks that each say one thing, and
maps chunk hits back to whole records. Knows nothing about thresholds, answers or HTTP.

| Export | Does |
| --- | --- |
| `splitText(text, maxWords = 30, overlap = 5)` | Sentences; a sentence over 30 words becomes overlapping windows (5 words repeated) |
| `chunkFaq(record)` | One chunk per sentence of the answer, each headed by the question and keywords |
| `chunkPlan(record)` | One chunk per group of fields: price, data, benefits, coverage, allowance, offer, eligibility |
| `allChunks()` | All 140 chunks of the 52 records (`npm run chunks -- --stats`) |
| `toRecords(chunkHits)` | Chunk hits → one hit per record, scored by its best chunk, with that chunk's id |

**Why chunk:** one vector for a whole record is "a bit about everything" (price, data, 5G, family lines), so a
question about one of them matches it weakly. A chunk says one thing, so "monthly data on postpaid 599" meets the
`#data` chunk. **Why a header on every chunk:** a chunk alone ("Packs cover the UAE, Asia…") loses what it is about.

**Rules:** every chunk keeps its `recordId`; answers are always rendered and cited from the whole record, never from
the chunk text. Changing chunk size or headers changes every score: re-run `npm run sweep`.

**See it:** `npm run chunks -- PLAN-POST-599`, `npm run chunks -- ANS-006`.

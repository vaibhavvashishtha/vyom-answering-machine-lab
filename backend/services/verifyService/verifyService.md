# verifyService

**Responsibility:** the last gate before an answer is shown. Checks a draft against the record it cites. Pure
function: no data loading, no HTTP.

| Export | Does |
| --- | --- |
| `verify(draft, record, { isFaq })` | Reasons the draft is unsafe; `[]` = verified |
| `fieldValue(record, 'data.perDayGB')` | A field by dotted path |

**Checks:** it cites something · every citation is this record, at this version, on a field the record has · every
number in the text is held by a cited field (catalogue) · or the text is the record's own answer (FAQ).

**On failure:** `queryService` sends the question to the supervisor queue with `verifier: …` reasons. The customer
never sees a draft the verifier rejected.

**Why, when answers are rendered from fields anyway:** rendering is code, and code changes. The verifier is the
check that still holds after someone edits `render()` or swaps in a model to phrase answers.

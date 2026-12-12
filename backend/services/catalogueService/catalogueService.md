# catalogueService

**Responsibility:** the only code that reads `data/plans.json` (Session 7's catalogue). It reads exact facts from a
question, links them to records, renders grounded answers with citations, and checks a record against the question.

| Export | Does |
| --- | --- |
| `loadCatalogue()` | The 40 records, read once |
| `readQuestion(q)` | Numbers, prepaid/postpaid, countries (places such as Dubai → UAE), days ("a week" → 7) |
| `structuredMatch(facts, r)` | Id, keyword, price with plan type, or roaming country |
| `describe(r)` | The text a record is embedded as |
| `render(r)` | `{ answer, category, citations }`: every value from a field, each cited `id · field · version` |
| `check(r, facts, date)` | Reasons not to answer: promotion out of dates or not for the named plan; country not covered; ambiguous price |

**Never:** state a value that isn't a field of the record; answer a promotion outside its window.

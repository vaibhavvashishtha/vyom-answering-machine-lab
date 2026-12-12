# utilityService

**Responsibility:** the only code that reads `data/answers.json`. It turns text into comparable words and finds the
best record. It knows nothing about HTTP, the UI or response shapes.

| Function | Does | Spec |
| --- | --- | --- |
| `loadRecords()` | Reads the JSON once and caches it (given) | §1 |
| `normalise(text)` | Lowercase, punctuation → space, single spaces, trim | §3.1 |
| `tokens(text)` | normalise, drop `STOP_WORDS`, strip one trailing `s` from words over 3 letters | §3.2 |
| `score(queryWords, record)` | +2 per keyword hit, +1 per question-word hit | §3.3 |
| `backendConnectToJSON(input, records?)` | Best record, lowest id on a tie, `null` when the best score is 0 | §3.4 |

**Never:** edit or create a record, call the network, or return part of a record's answer.

**Swappable:** callers only use `backendConnectToJSON`. Replace the JSON with a database or a vector index behind the
same function and `queryService` doesn't change (the `final` branch does exactly that).

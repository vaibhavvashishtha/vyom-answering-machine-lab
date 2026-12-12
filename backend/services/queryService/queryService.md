# queryService

**Responsibility:** take the user's question, validate it, ask `utilityService` for a record, and shape the response
the API and CLI return. It never reads the JSON itself.

`getAnswer(userQuery)` (spec §4):

| Input | Returns |
| --- | --- |
| not a string (`undefined`, `null`, a number), or blank | `{ status: 'invalid', error }`: check the type before `.trim()` |
| over 100 characters after trimming | `{ status: 'invalid', error }` |
| no record | `{ status: 'no_match', answer: NO_MATCH_ANSWER, category: null, sourceId: null }` |
| record | `{ status: 'ok', answer, category, sourceId }` (answer cut to 500) |

Pass the **trimmed** question on. The constants `MAX_QUERY`, `MAX_ANSWER` and `NO_MATCH_ANSWER` are given.

**Never:** write, rephrase or join answers; the record's text is the answer.

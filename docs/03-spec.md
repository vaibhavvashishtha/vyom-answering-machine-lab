# 3 · Specification

Numbers in brackets are the tests that check each rule (`npm test`).

## 1. Data (`data/answers.json`) [D1–D3]

An array of records, sorted by id:

```json
{ "id": "ANS-005", "category": "billing", "question": "How do I pay my bill?",
  "keywords": ["pay", "payment", "upi", "autopay", "due"], "answer": "Pay in the Vyom app with UPI, ..." }
```

`id` is `ANS-` and three digits, unique. `category` is one of plans, billing, roaming, network, account, support.
`answer` is 1–500 characters. The data is the golden source: code never edits it and never adds to an answer.

## 2. Project structure

```
data/answers.json
ui/index.html                                   query (≤100 chars), answer (≤500 chars), Submit, Cancel
backend/server.js                               HTTP only: routes and status codes
backend/services/queryService/queryService.js   getAnswer(userQuery)
backend/services/utilityService/utilityService.js   backendConnectToJSON(input) and helpers
cli/ask.js                                      npm run ask -- "question"
```

## 3. utilityService

### 3.1 `normalise(text)` [U1]
Lowercase; every character that is not a letter, digit or whitespace becomes a space; runs of whitespace become one
space; trim. `"  How do I PAY my bill?? "` → `"how do i pay my bill"`.

### 3.2 `tokens(text)` [U2]
Split `normalise(text)` on spaces; drop words in `STOP_WORDS` (given in the file); then remove one trailing `s` from
words longer than 3 letters (`plans` → `plan`, `sms` stays). Empty input → `[]`.

### 3.3 `score(queryWords, record)` [U3]
`queryWords` is a Set of tokens. For each query word: **+2** if it is among the tokens of the record's keywords,
**+1** if it is among the tokens of the record's question (both can apply).

### 3.4 `backendConnectToJSON(input, records = loadRecords())` [U4–U7]
Score every record for `new Set(tokens(input))`. Return the record with the highest score; on a tie, the lowest id.
If the best score is 0, or the input has no tokens, return `null`. Never build or change a record.

## 4. queryService · `getAnswer(userQuery)` [Q1–Q5]

| Input | Returns |
| --- | --- |
| Not a string (`undefined`, `null`, a number), or blank after trimming | `{ status: 'invalid', error }`: check the type **before** calling `.trim()` |
| Longer than `MAX_QUERY` (100) after trimming | `{ status: 'invalid', error }` |
| No record found | `{ status: 'no_match', answer: NO_MATCH_ANSWER, category: null, sourceId: null }` |
| Record found | `{ status: 'ok', answer, category, sourceId }`, answer cut to `MAX_ANSWER` (500) |

The constants are given in the file. Pass the **trimmed** question to `backendConnectToJSON`.

## 5. API (`backend/server.js`, given) [A1–A6]

| Request | Response |
| --- | --- |
| `GET /api/health` | 200 `{ ok: true }` |
| `GET /api/answer?q=...` | 200 with `ok` or `no_match`; 400 with `invalid` |
| any other method on `/api/answer` | 405 |
| `GET /` | the UI |
| anything else | 404 |

## 6. UI (`ui/index.html`, given)
Query text field (max 100, live counter), Submit, Cancel (aborts a request in flight and clears both fields), read-only
answer field (max 500), and a status line with category and source, "No matching record", or the error.

## 7. Done means
`npm test` all green, `npm run demo` shows the expected record for every sample, and the UI answers in the browser.

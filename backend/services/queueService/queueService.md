# queueService

**Responsibility:** the supervisor approval queue (in memory for the lab; a table in production). Fail closed:
anything the machine can't answer safely waits here.

| Export | Does |
| --- | --- |
| `new ApprovalQueue(isRecord, answerFor)` | `isRecord(id)` checks a record exists; `answerFor(id)` renders its grounded answer |
| `add({ question, draft, confidence, reasons })` | New `waiting` item `Q-0001`…; the draft is for the supervisor only |
| `list(status?)`, `get(id)`, `clear()` | Read the queue |
| `approve(id, { reviewer, checkedRecordId })` | Approve by name against a real record; the answer is rendered from it |
| `QueueError(statusCode, message)` | 400 no name or not a real record · 404 no such item · 409 already approved |

**API:** `GET /api/queue[?status=waiting]` · `POST /api/queue/:id/approve` with `{ "reviewer": "Meera",
"checkedRecordId": "PROMO-WINTER-2026" }`. The UI shows the queue under the answer box.

**What goes in:** out-of-scope questions, unknown names, failed checks (expired promotion, wrong plan, country not
covered, prepaid or postpaid?), verifier rejections, and Vyom questions below the threshold. Off-topic questions
("weather") get the fixed no-answer message instead.

**Never:** let a supervisor type a free-hand answer, or approve without a name and a real record.

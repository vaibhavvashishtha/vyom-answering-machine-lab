# 2 · Brief

**For:** Vyom Telecom customers and care agents. **Owner:** the Vyom care platform team.

## What it does

1. **Prepare data.** Vyom's answers live in one JSON file, `data/answers.json`: one record per known question, each
   with an id, a category, the question, keywords and the answer.
2. **Take the user's question.** From a web page (a text field of up to 100 characters, Submit and Cancel) or from the
   command line.
3. **A method takes the question.** The backend exposes it over HTTP: `GET /api/answer?q=<question>`.
4. **Search the data.** Find the record that best matches the question.
5. **Respond with what was found,** categorised (plans, billing, roaming, network, account, support), with the
   record id as the source. Nothing found → a fixed "I don't have an answer" message. Never a made-up answer.

## Why services

The backend is split into two services, each with one job:

| Service | Responsibility |
| --- | --- |
| `queryService` | Takes the user's question, validates it, calls the utility service, shapes the response |
| `utilityService` | The only code that touches the JSON: normalises text and finds the best record |

This keeps each part readable and testable on its own, and lets each one change or scale separately: tomorrow the
JSON can become a database or a vector index (see the `final` branch) without touching `queryService`.

## Success

A customer asking any of the 12 known questions in their own words gets the right record; anything else gets the
no-answer message; the tests in `tests/` pass.

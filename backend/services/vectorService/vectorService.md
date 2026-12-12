# vectorService

**Responsibility:** turn text into vectors and find the nearest records by cosine similarity. Knows nothing about
plans, answers or HTTP.

| Export | Does |
| --- | --- |
| `features(text)` | Words (weight 1) and 3-letter pieces of 4+ letter words (weight 0.3) |
| `LocalEmbedder` | `fit(texts)` learns IDF; `embed(text)` → 1,024 numbers, unit length |
| `cosine(a, b)` | 1 = same direction, 0 = nothing in common |
| `buildIndex(items, embedder?)` | Embeds `{ id, text }` once; `search(query, k)` → `[{ id, score }]` |

**Port:** any embedder with `name`, `dims`, `fit(texts)`, `embed(text)` (unit vector) can replace `LocalEmbedder`.
After swapping, re-run `npm run sweep`: the threshold depends on the embedder.

**Never:** call the network, or decide whether an answer is shown (that's `queryService`).

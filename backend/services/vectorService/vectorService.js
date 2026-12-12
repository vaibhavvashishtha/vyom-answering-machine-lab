// vectorService: turns text into vectors and finds the closest records by cosine similarity. See vectorService.md.
//
// Embedder port: anything with { name, dims, fit(texts), embed(text) → number[] (unit length) }.
// LocalEmbedder is a deterministic stand-in for an embedding model (no key, no network): hashed TF-IDF over words
// and character trigrams. A real embedding model would sit behind the same port, embedding records once at load
// and each question once per call.
import { tokens } from '../utilityService/utilityService.js';

const DIMS = 1024;

function hash(s) {
  let h = 2166136261; // FNV-1a
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) % DIMS;
}

/** Features of a text: each word (weight 1) and each 3-letter piece of longer words (weight 0.3). */
export function features(text) {
  const out = new Map();
  const add = (f, w) => out.set(f, (out.get(f) ?? 0) + w);
  for (const w of tokens(text)) {
    add(`w:${w}`, 1);
    if (w.length >= 4) { const p = `^${w}$`; for (let i = 0; i + 3 <= p.length; i++) add(`c:${p.slice(i, i + 3)}`, 0.3); }
  }
  return out;
}

export class LocalEmbedder {
  name = 'local-hashed-tfidf';
  dims = DIMS;
  idf = new Map();

  /** Learn how rare each feature is across the records (rare words count more). */
  fit(texts) {
    const df = new Map();
    for (const t of texts) for (const f of features(t).keys()) df.set(f, (df.get(f) ?? 0) + 1);
    for (const [f, n] of df) this.idf.set(f, Math.log((1 + texts.length) / (1 + n)) + 1);
    return this;
  }

  embed(text) {
    const v = new Array(DIMS).fill(0);
    for (const [f, w] of features(text)) v[hash(f)] += w * (this.idf.get(f) ?? 0);
    const norm = Math.hypot(...v);
    return norm ? v.map((x) => x / norm) : v;
  }
}

/** Cosine similarity of two unit vectors: 1 = same direction, 0 = nothing in common. */
export function cosine(a, b) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

/** An index of { id, text } items: embedded once, searched per question. */
export function buildIndex(items, embedder = new LocalEmbedder()) {
  embedder.fit(items.map((i) => i.text));
  const vectors = items.map((i) => ({ id: i.id, vector: embedder.embed(i.text) }));
  return {
    embedder,
    size: vectors.length,
    search(query, k = 3) {
      const q = embedder.embed(query);
      return vectors
        .map((v) => ({ id: v.id, score: cosine(q, v.vector) }))
        .sort((a, b) => b.score - a.score || (a.id < b.id ? -1 : 1))
        .slice(0, k);
    },
  };
}

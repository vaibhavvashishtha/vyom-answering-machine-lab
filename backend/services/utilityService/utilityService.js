// utilityService: the only code that reads data/answers.json. See utilityService.md.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const DATA_FILE = fileURLToPath(new URL('../../../data/answers.json', import.meta.url));

export const STOP_WORDS = new Set([
  'a', 'an', 'the', 'is', 'are', 'am', 'was', 'i', 'me', 'my', 'you', 'your', 'we', 'our', 'it', 'its',
  'what', 'how', 'why', 'when', 'where', 'which', 'who', 'do', 'does', 'did', 'can', 'could', 'should',
  'will', 'would', 'to', 'of', 'in', 'on', 'for', 'with', 'at', 'by', 'from', 'and', 'or', 'there', 'any',
  'have', 'has', 'get', 'please', 'tell', 'about', 'vyom', 'this', 'that', 'be',
]);

let cache = null;

/** All records from data/answers.json, read once. */
export function loadRecords() {
  if (!cache) cache = JSON.parse(readFileSync(DATA_FILE, 'utf8'));
  return cache;
}

/** Lowercase, punctuation to spaces, single spaces, trimmed. */
export function normalise(text) {
  return String(text).toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
}

/** Meaningful words: normalised, stop words dropped, a trailing "s" removed from words over 3 letters. */
export function tokens(text) {
  const n = normalise(text);
  if (!n) return [];
  return n
    .split(' ')
    .filter((w) => !STOP_WORDS.has(w))
    .map((w) => (w.length > 3 && w.endsWith('s') ? w.slice(0, -1) : w));
}

/** Score of one record for a set of query words: 2 per keyword hit, 1 per question-word hit. */
export function score(queryWords, record) {
  const keywordWords = new Set(record.keywords.flatMap(tokens));
  const questionWords = new Set(tokens(record.question));
  let s = 0;
  for (const w of queryWords) {
    if (keywordWords.has(w)) s += 2;
    if (questionWords.has(w)) s += 1;
  }
  return s;
}

/**
 * The best-matching record for the input, or null when nothing scores above 0.
 * Ties go to the lowest id. Never invents a record.
 */
export function backendConnectToJSON(input, records = loadRecords()) {
  const queryWords = new Set(tokens(input));
  if (queryWords.size === 0) return null;
  let best = null;
  let bestScore = 0;
  for (const record of records) {
    const s = score(queryWords, record);
    if (s > bestScore || (s === bestScore && s > 0 && record.id < best.id)) {
      best = record;
      bestScore = s;
    }
  }
  return best;
}

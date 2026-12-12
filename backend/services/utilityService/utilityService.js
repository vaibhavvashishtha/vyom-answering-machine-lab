// utilityService: the only code that reads data/answers.json. See utilityService.md.
// TODO (docs/05-task.md): implement normalise, tokens, score and backendConnectToJSON to the spec.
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

/** All records from data/answers.json, read once. (Given: you don't need to change this.) */
export function loadRecords() {
  if (!cache) cache = JSON.parse(readFileSync(DATA_FILE, 'utf8'));
  return cache;
}

/** Lowercase, punctuation to spaces, single spaces, trimmed. */
export function normalise(text) {
  throw new Error('TODO: normalise is not implemented yet (spec §3.1)');
}

/** Meaningful words: normalised, stop words dropped, a trailing "s" removed from words over 3 letters. */
export function tokens(text) {
  throw new Error('TODO: tokens is not implemented yet (spec §3.2)');
}

/** Score of one record for a set of query words: 2 per keyword hit, 1 per question-word hit. */
export function score(queryWords, record) {
  throw new Error('TODO: score is not implemented yet (spec §3.3)');
}

/**
 * The best-matching record for the input, or null when nothing scores above 0.
 * Ties go to the lowest id. Never invents a record.
 */
export function backendConnectToJSON(input, records = loadRecords()) {
  throw new Error('TODO: backendConnectToJSON is not implemented yet (spec §3.4)');
}

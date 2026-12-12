// queryService: validates the user's question and shapes the answer. See queryService.md.
// TODO (docs/05-task.md): implement getAnswer to the spec.
import { backendConnectToJSON } from '../utilityService/utilityService.js';

export const MAX_QUERY = 100;
export const MAX_ANSWER = 500;
export const NO_MATCH_ANSWER = "Sorry, I don't have an answer for that yet. Please contact Vyom care on 198.";

/**
 * getAnswer(userQuery) → one of
 *   { status: 'ok', answer, category, sourceId }
 *   { status: 'no_match', answer: NO_MATCH_ANSWER, category: null, sourceId: null }
 *   { status: 'invalid', error }
 */
export function getAnswer(userQuery) {
  throw new Error('TODO: getAnswer is not implemented yet (spec §4)');
}

// Keeps the import used until getAnswer is written.
void backendConnectToJSON;

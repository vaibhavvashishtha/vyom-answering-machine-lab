// queryService: validates the user's question and shapes the answer. See queryService.md.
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
  if (typeof userQuery !== 'string' || userQuery.trim() === '') {
    return { status: 'invalid', error: 'Type a question first.' };
  }
  const query = userQuery.trim();
  if (query.length > MAX_QUERY) {
    return { status: 'invalid', error: `Keep your question to ${MAX_QUERY} characters.` };
  }
  const record = backendConnectToJSON(query);
  if (!record) {
    return { status: 'no_match', answer: NO_MATCH_ANSWER, category: null, sourceId: null };
  }
  return {
    status: 'ok',
    answer: record.answer.slice(0, MAX_ANSWER),
    category: record.category,
    sourceId: record.id,
  };
}

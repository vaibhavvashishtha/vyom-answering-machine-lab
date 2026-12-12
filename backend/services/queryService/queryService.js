// queryService (final): validate → scope guard → hybrid retrieve (keywords + vectors + exact catalogue signals)
// → check the record against the question and date → decide by a measured threshold → grounded answer with citations.
import { backendConnectToJSON, loadRecords, tokens, score } from '../utilityService/utilityService.js';
import { buildIndex } from '../vectorService/vectorService.js';
import { loadCatalogue, readQuestion, structuredMatch, describe, render, check, PLACES } from '../catalogueService/catalogueService.js';

export const MAX_QUERY = 100;
export const MAX_ANSWER = 500;
export const NO_MATCH_ANSWER = "Sorry, I don't have an answer for that yet. Please contact Vyom care on 198.";
// Chosen with `npm run sweep` on docs/test-inputs.json; the evidence is in docs/threshold.md. Never picked by feel.
export const THRESHOLD = 0.3;

// Out of scope: no record can answer these, however close one looks (Session 7's scope guard, adapted).
const SCOPE_RULES = [
  [/\b(jio|airtel|vi|bsnl)\b/i, 'compares with another operator'],
  [/\bwill (the|it|they|there|prices?)\b|\bgo(ing)? up\b|\b(price|prices|cost)\b.*\bnext (week|month|year)\b/i, 'asks about the future'],
  [/\b(best|better|recommend|should (i|they|the customer))\b/i, 'asks for advice'],
  [/\b(charged|refund|promised)\b|\bbill shows\b/i, "asks about one customer's own account"],
  [/\b(netflix|prime|hotstar|disney|ott)\b/i, 'asks for a benefit the catalogue has no field for'],
];

// Every word that appears anywhere in the data. A capitalised name outside it ("Vyom Gold", "Unlimited 5G Max")
// is a plan or product we don't have: answering with the nearest record would be confidently wrong.
let vocabulary = null;
function unknownNames(query) {
  if (!vocabulary) {
    const text = [JSON.stringify(loadRecords()), JSON.stringify(loadCatalogue()), Object.keys(PLACES).join(' ')].join(' ');
    vocabulary = new Set(text.toLowerCase().match(/[\p{L}\p{N}]+/gu));
  }
  const words = query.split(/\s+/).slice(1).map((w) => w.replace(/[^\p{L}\p{N}]/gu, ''));
  const isName = (w) => (/^\p{Lu}/u.test(w) && w !== 'I') || /^\d+g$/i.test(w);
  const unknown = words.filter((w) => isName(w) && !vocabulary.has(w.toLowerCase()));
  // A run of two or more name words must be part of a real record name or keyword ("Unlimited 5G Max" is not).
  const names = [...loadCatalogue().flatMap((r) => [r.name, ...r.keywords]), ...Object.keys(PLACES)]
    .map((n) => n.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''));
  let run = [];
  for (const w of [...words, '']) {
    if (w && isName(w)) { run.push(w); continue; }
    const joined = run.join('').toLowerCase();
    if (run.length >= 2 && !names.some((n) => n.includes(joined))) unknown.push(run.join(' '));
    run = [];
  }
  return unknown;
}

let index = null;
function getIndex() {
  if (!index) {
    const faq = loadRecords().map((r) => ({ id: r.id, text: `${r.question} ${r.keywords.join(' ')} ${r.category}` }));
    const plans = loadCatalogue().map((r) => ({ id: r.id, text: describe(r) }));
    index = buildIndex([...faq, ...plans]);
  }
  return index;
}

const today = () => process.env.TODAY ?? new Date().toISOString().slice(0, 10);
const noMatch = (confidence, reasons) =>
  ({ status: 'no_match', answer: NO_MATCH_ANSWER, category: null, sourceId: null, confidence, citations: [], reasons });

/** Hybrid ranking: cosine similarity, plus a boost for exact catalogue signals and for FAQ keyword hits. */
export function retrieve(query, k = 3, date = today()) {
  const faqById = new Map(loadRecords().map((r) => [r.id, r]));
  const planById = new Map(loadCatalogue().map((r) => [r.id, r]));
  const facts = readQuestion(query);
  const words = new Set(tokens(query));
  const hits = getIndex().search(query, 8).map(({ id, score: cos }) => {
    const faq = faqById.get(id);
    const plan = planById.get(id);
    const exact = plan ? structuredMatch(facts, plan) : false;
    const kw = faq ? score(words, faq) : 0;
    const promoFirst = exact && plan?.category === 'promotion' ? 0.1 : 0; // the question is about the offer
    const sameDays = plan?.validityDays && facts.days.has(plan.validityDays) ? 0.15 : 0;
    const total = cos + (exact ? 0.4 : 0) + promoFirst + sameDays + Math.min(kw, 6) * 0.05;
    return { id, record: faq ?? plan, kind: faq ? 'faq' : 'catalogue', cosine: cos, exact, keywordScore: kw, score: Math.min(1, total) };
  });
  // Exact catalogue matches the vector search ranked low still count.
  for (const plan of loadCatalogue()) {
    if (!hits.some((h) => h.id === plan.id) && structuredMatch(facts, plan)) {
      const bonus = (plan.category === 'promotion' ? 0.1 : 0) + (plan.validityDays && facts.days.has(plan.validityDays) ? 0.15 : 0);
      hits.push({ id: plan.id, record: plan, kind: 'catalogue', cosine: 0, exact: true, keywordScore: 0, score: 0.4 + bonus });
    }
  }
  // Session 7 rule 2: a promotion outside its window is not a fact on this date, so it can't be the answer.
  const live = hits.filter((h) => h.record.category !== 'promotion'
    || (date >= h.record.promo.validFrom && date <= h.record.promo.validTo) || !hits.some((o) => o !== h && o.exact));
  return { facts, hits: live.sort((a, b) => b.score - a.score || (a.id < b.id ? -1 : 1)).slice(0, k) };
}

/**
 * getAnswer(userQuery, { date }) → { status, answer, category, sourceId, confidence, citations, reasons }
 * status: 'ok' | 'no_match' | 'invalid' (invalid → { status, error }).
 */
export function getAnswer(userQuery, { date = today(), threshold = THRESHOLD } = {}) {
  if (typeof userQuery !== 'string' || userQuery.trim() === '') return { status: 'invalid', error: 'Type a question first.' };
  const query = userQuery.trim();
  if (query.length > MAX_QUERY) return { status: 'invalid', error: `Keep your question to ${MAX_QUERY} characters.` };

  for (const [pattern, why] of SCOPE_RULES) if (pattern.test(query)) return noMatch(0, [`out of scope: ${why}`]);

  const unknown = unknownNames(query);
  if (unknown.length) return noMatch(0, [`names something not in Vyom's data: ${unknown.join(', ')}`]);

  const { facts, hits } = retrieve(query, 3, date);
  const best = hits[0];
  if (!best) return noMatch(0, ['nothing retrieved']);
  const confidence = Number(best.score.toFixed(3));
  if (best.score < threshold) return noMatch(confidence, [`confidence ${confidence} below threshold ${threshold}`]);

  if (best.kind === 'faq') {
    return { status: 'ok', answer: best.record.answer.slice(0, MAX_ANSWER), category: best.record.category,
      sourceId: best.id, confidence, citations: [{ recordId: best.id, field: 'answer', version: 1 }], reasons: [] };
  }
  const problems = check(best.record, facts, date);
  if (problems.length) return noMatch(confidence, problems);
  const { answer, category, citations } = render(best.record);
  return { status: 'ok', answer: answer.slice(0, MAX_ANSWER), category, sourceId: best.id, confidence, citations, reasons: [] };
}

// The keyword-only lookup from the main exercise stays available for comparison.
export { backendConnectToJSON };

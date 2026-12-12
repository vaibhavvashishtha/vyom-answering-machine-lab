// queryService (final): validate → scope guard → hybrid retrieve over chunks (vectors + exact catalogue signals +
// keywords) → decide by a measured threshold → check against question and date → render → verify → show, or queue
// for a supervisor (fail closed). Grounded answers carry citations.
import { backendConnectToJSON, loadRecords, tokens, score } from '../utilityService/utilityService.js';
import { buildIndex } from '../vectorService/vectorService.js';
import { loadCatalogue, readQuestion, structuredMatch, asksForOffer, render, check, PLACES } from '../catalogueService/catalogueService.js';
import { allChunks, toRecords } from '../chunkService/chunkService.js';
import { verify } from '../verifyService/verifyService.js';
import { ApprovalQueue } from '../queueService/queueService.js';

export const MAX_QUERY = 100;
export const MAX_ANSWER = 500;
export const NO_MATCH_ANSWER = "Sorry, I don't have an answer for that yet. Please contact Vyom care on 198.";
export const QUEUED_ANSWER = 'Checking with a supervisor. You will get an answer that cites a Vyom record.';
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

// One vector per chunk (chunkService), not per record: a hit on any chunk leads back to its whole record.
let index = null;
function getIndex() {
  if (!index) index = buildIndex(allChunks().map((c) => ({ id: c.chunkId, text: c.text })));
  return index;
}

const recordById = () => new Map([...loadRecords(), ...loadCatalogue()].map((r) => [r.id, r]));
const isFaqId = (id) => id.startsWith('ANS-');

/** The grounded answer for one record: FAQ text as written, or a catalogue record rendered from its fields. */
export function answerFor(id) {
  const r = recordById().get(id);
  if (!r) return null;
  if (isFaqId(id)) {
    return { answer: r.answer.slice(0, MAX_ANSWER), category: r.category,
      citations: [{ recordId: r.id, field: 'answer', version: r.version, name: r.question }] };
  }
  const out = render(r);
  return { ...out, answer: out.answer.slice(0, MAX_ANSWER) };
}

export const queue = new ApprovalQueue((id) => recordById().has(id), answerFor);

const today = () => process.env.TODAY ?? new Date().toISOString().slice(0, 10);
const noMatch = (confidence, reasons) =>
  ({ status: 'no_match', answer: NO_MATCH_ANSWER, category: null, sourceId: null, confidence, citations: [], reasons });
// The customer sees only QUEUED_ANSWER; the draft (if any) goes to the supervisor with every reason.
function queued(question, { confidence = 0, reasons, draft = null, enqueue }) {
  const item = enqueue ? queue.add({ question, draft, confidence, reasons }) : null;
  return { status: 'queued', answer: QUEUED_ANSWER, category: null, sourceId: null, confidence, citations: [], reasons,
    queueId: item?.id ?? null };
}

// Hybrid ranking weights. Changing chunking, the embedder or these means re-running `npm run sweep`.
export const WEIGHTS = { strong: 0.4, keyword: 0.25, offer: 0.2, days: 0.15, faqKeyword: 0.05, faqKeywordCap: 6 };

/** Bonus for exact catalogue signals: strong > keyword; offers and matching days only on top of an exact match. */
function catalogueBonus(plan, facts) {
  const m = structuredMatch(facts, plan);
  if (!m) return { exact: false, bonus: 0 };
  // A promotion is only what the question is about when it asks about an offer ("upgrade my plan" is not).
  if (plan.category === 'promotion' && !asksForOffer(facts.q)) return { exact: false, bonus: 0 };
  let bonus = WEIGHTS[m];
  if (plan.category === 'promotion' && asksForOffer(facts.q)) bonus += WEIGHTS.offer;
  if (plan.validityDays && facts.days.has(plan.validityDays)) bonus += WEIGHTS.days;
  return { exact: m, bonus };
}

/** Hybrid ranking: cosine similarity of the best chunk, plus exact catalogue signals, plus FAQ keyword hits. */
export function retrieve(query, k = 3, date = today()) {
  const faqById = new Map(loadRecords().map((r) => [r.id, r]));
  const planById = new Map(loadCatalogue().map((r) => [r.id, r]));
  const facts = readQuestion(query);
  const words = new Set(tokens(query));
  // A question that names a specific plan, pack or country is about that record, not the general FAQ.
  const specific = loadCatalogue().some((p) => structuredMatch(facts, p) === 'strong');
  // 140 chunks: score them all, so every record (exact matches included) gets its real best-chunk similarity.
  const chunkHits = getIndex().search(query, getIndex().size);
  const hits = toRecords(chunkHits).map(({ id, score: cos, chunkId }) => {
    const faq = faqById.get(id);
    const plan = planById.get(id);
    const { exact, bonus } = plan ? catalogueBonus(plan, facts) : { exact: false, bonus: 0 };
    const kw = faq ? score(words, faq) : 0;
    const faqBonus = specific ? 0 : Math.min(kw, WEIGHTS.faqKeywordCap) * WEIGHTS.faqKeyword;
    const total = cos + bonus + faqBonus;
    return { id, record: faq ?? plan, kind: faq ? 'faq' : 'catalogue', chunkId, cosine: cos, exact, keywordScore: kw, score: Math.min(1, total) };
  });
  // Exact catalogue matches the vector search ranked low still count.
  for (const plan of loadCatalogue()) {
    const { exact, bonus } = catalogueBonus(plan, facts);
    if (!hits.some((h) => h.id === plan.id) && exact) {
      hits.push({ id: plan.id, record: plan, kind: 'catalogue', chunkId: null, cosine: 0, exact, keywordScore: 0, score: Math.min(1, bonus) });
    }
  }
  // Session 7 rule 2: a promotion outside its window is not a fact on this date, so it can't be the answer.
  const live = hits.filter((h) => h.record.category !== 'promotion'
    || (date >= h.record.promo.validFrom && date <= h.record.promo.validTo) || !hits.some((o) => o !== h && o.exact));
  return { facts, hits: live.sort((a, b) => b.score - a.score || (a.id < b.id ? -1 : 1)).slice(0, k) };
}

/**
 * getAnswer(userQuery, { date, threshold, enqueue }) →
 *   ok        { status, answer, category, sourceId, confidence, citations, reasons: [], chunkId }
 *   queued    { status, answer: QUEUED_ANSWER, confidence, citations: [], reasons, queueId }   a supervisor decides
 *   no_match  { status, answer: NO_MATCH_ANSWER, ... }   nothing in Vyom's domain matched (off-topic)
 *   invalid   { status, error }
 */
export function getAnswer(userQuery, { date = today(), threshold = THRESHOLD, enqueue = true } = {}) {
  if (typeof userQuery !== 'string' || userQuery.trim() === '') return { status: 'invalid', error: 'Type a question first.' };
  const query = userQuery.trim();
  if (query.length > MAX_QUERY) return { status: 'invalid', error: `Keep your question to ${MAX_QUERY} characters.` };

  for (const [pattern, why] of SCOPE_RULES) {
    if (pattern.test(query)) return queued(query, { reasons: [`out of scope: ${why}`], enqueue });
  }
  const unknown = unknownNames(query);
  if (unknown.length) return queued(query, { reasons: [`names something not in Vyom's data: ${unknown.join(', ')}`], enqueue });

  const { facts, hits } = retrieve(query, 3, date);
  const best = hits[0];
  if (!best) return noMatch(0, ['nothing retrieved']);
  const confidence = Number(best.score.toFixed(3));
  if (best.score < threshold) {
    // Nothing exact and no FAQ keyword: off-topic, say so. Otherwise it's Vyom's domain: a person decides.
    if (!best.exact && best.keywordScore === 0) return noMatch(confidence, [`confidence ${confidence} below threshold ${threshold}`]);
    return queued(query, { confidence, reasons: [`confidence ${confidence} below threshold ${threshold}`], enqueue,
      draft: { sourceId: best.id, ...answerFor(best.id) } });
  }

  const problems = best.kind === 'faq' ? [] : check(best.record, facts, date);
  const draft = { sourceId: best.id, ...answerFor(best.id) };
  if (problems.length) return queued(query, { confidence, reasons: problems, draft, enqueue });

  const rejected = verify(draft, best.record, { isFaq: best.kind === 'faq' });
  if (rejected.length) return queued(query, { confidence, reasons: rejected.map((r) => `verifier: ${r}`), draft, enqueue });

  return { status: 'ok', answer: draft.answer, category: draft.category, sourceId: best.id, confidence,
    citations: draft.citations, reasons: [], chunkId: best.chunkId };
}

// The keyword-only lookup from the main exercise stays available for comparison.
export { backendConnectToJSON };

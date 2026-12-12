// verifyService: the last gate before an answer is shown. See verifyService.md.
// Checks a draft against the record it cites: right record and version, real fields, and every number in the text
// held by a cited field. Anything it rejects goes to the supervisor queue, never to the customer.

/** A field's value by dotted path ("data.perDayGB"), or undefined. */
export function fieldValue(record, path) {
  return path.split('.').reduce((v, k) => (v == null ? undefined : v[k]), record);
}

const numbers = (text) => (String(text).replace(/\b5G\b/g, '').replace(/(\d),(\d)/g, '$1$2').match(/\d+(\.\d+)?/g) ?? []);

/**
 * verify({ answer, citations }, record) → reasons (empty = verified).
 * `record` is the record retrieval returned; `isFaq` says the answer must be the record's own text.
 */
export function verify(draft, record, { isFaq = false } = {}) {
  const reasons = [];
  if (!record) return ['cites a record that is not in the data'];
  if (!draft.citations?.length) reasons.push('cites nothing');
  for (const c of draft.citations ?? []) {
    if (c.recordId !== record.id) reasons.push(`cites ${c.recordId}, which retrieval did not return`);
    else if (c.version !== record.version) reasons.push(`cites ${c.recordId} v${c.version}; the record is v${record.version}`);
    else if (fieldValue(record, c.field) === undefined) reasons.push(`cites ${c.recordId} · ${c.field}, a field the record doesn't have`);
  }
  if (isFaq) {
    if (draft.answer !== record.answer.slice(0, draft.answer.length) || draft.answer.length === 0) {
      reasons.push(`the answer is not ${record.id}'s own text`);
    }
    return reasons;
  }
  const cited = (draft.citations ?? []).map((c) => JSON.stringify(fieldValue(record, c.field) ?? '')).join(' ').replace(/(\d),(\d)/g, '$1$2');
  for (const n of numbers(draft.answer)) {
    if (!new RegExp(`(^|[^\\d.])${n.replace('.', '\\.')}([^\\d]|$)`).test(cited)) reasons.push(`states ${n}, which no cited field holds`);
  }
  return reasons;
}

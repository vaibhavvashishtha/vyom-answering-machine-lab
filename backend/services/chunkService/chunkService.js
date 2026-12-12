// chunkService: decides what goes into one vector. See chunkService.md.
//
// One vector per whole record blurs it: a record about price, data, 5G and family lines is "a bit about everything".
// Smaller chunks each say one thing, so a question matches the part that answers it. Every chunk keeps its
// recordId, so a hit always leads back to the full, versioned record the answer is rendered and cited from.
import { loadRecords } from '../utilityService/utilityService.js';
import { loadCatalogue } from '../catalogueService/catalogueService.js';

export const MAX_WORDS = 30; // longest chunk body, in words
export const OVERLAP = 5; // words repeated between windows of a long sentence, so no fact is cut in half

/** Sentences of a text. A sentence longer than maxWords becomes overlapping windows. */
export function splitText(text, maxWords = MAX_WORDS, overlap = OVERLAP) {
  const sentences = text.split(/(?<=[.!?])\s+(?=[A-Z₹0-9])/).map((s) => s.trim()).filter(Boolean);
  const out = [];
  for (const s of sentences) {
    const words = s.split(/\s+/);
    if (words.length <= maxWords) { out.push(s); continue; }
    for (let start = 0; start < words.length; start += maxWords - overlap) {
      out.push(words.slice(start, start + maxWords).join(' '));
      if (start + maxWords >= words.length) break;
    }
  }
  return out;
}

/** FAQ record → one chunk per sentence of its answer, each headed by the question and keywords (its context). */
export function chunkFaq(r) {
  const header = `${r.question} ${r.keywords.join(' ')} ${r.category}`;
  return splitText(r.answer).map((body, i) => ({
    chunkId: `${r.id}#${i + 1}`, recordId: r.id, kind: 'faq', part: `sentence ${i + 1}`, text: `${header} ${body}`,
  }));
}

/** Catalogue record → one chunk per group of fields, each headed by the record's name and type. */
export function chunkPlan(r) {
  const head = `${r.name} ${r.category} ${r.keywords.join(' ')}`;
  const parts = [];
  const add = (part, text) => parts.push({ chunkId: `${r.id}#${part}`, recordId: r.id, kind: 'catalogue', part, text: `${head} ${text}` });
  if (r.priceINR !== undefined) add('price', `${r.priceINR} rupees price cost ${r.validityDays ? `${r.validityDays} days validity` : ''}`);
  if (r.data) {
    add('data', [r.data.perDayGB && `${r.data.perDayGB} gb per day daily data`, r.data.monthlyGB && `${r.data.monthlyGB} gb monthly data`,
      r.data.rolloverGB && `rollover ${r.data.rolloverGB} gb`, r.data.totalGB && `${r.data.totalGB} gb total data annual`,
      r.data.after && `after the data ${r.data.after} speed`].filter(Boolean).join(' '));
  }
  if (r.category === 'prepaid' || r.category === 'postpaid') {
    add('benefits', `${r.calls ?? ''} calls ${r.smsPerDay ? `${r.smsPerDay} sms per day` : ''} ${r.smsTotal ? `${r.smsTotal} sms total` : ''} ${r.fiveG ? '5g included' : 'no 5g'} ${r.familyAddOns ? `${r.familyAddOns} family add-on lines` : ''}`);
  }
  if (r.roaming) {
    add('coverage', `roaming pack international travel abroad covers ${r.roaming.countries.join(' ')}`);
    add('allowance', `roaming ${r.roaming.dataGB} gb data ${r.roaming.incomingMinutes} incoming ${r.roaming.outgoingMinutes} outgoing minutes`);
  }
  if (r.promo) {
    add('offer', `offer promotion bonus ${r.promo.extraGB ? `${r.promo.extraGB} gb extra data` : ''} ${r.promo.cashbackINR ? `${r.promo.cashbackINR} cashback` : ''} ${r.promo.rule ?? ''}`);
    add('eligibility', `offer for ${r.promo.eligibility} on plans ${r.promo.basePlanIds.join(' ')} valid ${r.promo.validFrom} to ${r.promo.validTo}`);
  }
  return parts;
}

let cache = null;
/** Every chunk of every record (12 FAQ + 40 catalogue records). */
export function allChunks() {
  if (!cache) cache = [...loadRecords().flatMap(chunkFaq), ...loadCatalogue().flatMap(chunkPlan)];
  return cache;
}

/** Chunk hits → one hit per record, scored by its best chunk (and which chunk that was). */
export function toRecords(chunkHits) {
  const byRecord = new Map();
  for (const h of chunkHits) {
    const c = allChunks().find((x) => x.chunkId === h.id);
    const prev = byRecord.get(c.recordId);
    if (!prev || h.score > prev.score) byRecord.set(c.recordId, { id: c.recordId, score: h.score, chunkId: c.chunkId });
  }
  return [...byRecord.values()].sort((a, b) => b.score - a.score || (a.id < b.id ? -1 : 1));
}

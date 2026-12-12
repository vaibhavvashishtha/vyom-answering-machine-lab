// catalogueService: Session 7's plan catalogue (data/plans.json). Reads records, describes them for the vector index,
// renders grounded answers with citations, and checks a record against the question. See catalogueService.md.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const DATA_FILE = fileURLToPath(new URL('../../../data/plans.json', import.meta.url));

// Places customers mention, mapped to the country names in the roaming records (Session 7's list).
export const PLACES = {
  dubai: 'UAE', 'abu dhabi': 'UAE', bangkok: 'Thailand', phuket: 'Thailand', bali: 'Indonesia', london: 'United Kingdom',
  'new york': 'USA', riyadh: 'Saudi Arabia', jeddah: 'Saudi Arabia', paris: 'France', zurich: 'Switzerland',
  tokyo: 'Japan', japan: 'Japan', australia: 'Australia', canada: 'Canada',
};

const CATEGORY = { prepaid: 'plans', postpaid: 'plans', roaming: 'roaming', promotion: 'promotions' };

let cache = null;
export function loadCatalogue() {
  if (!cache) cache = JSON.parse(readFileSync(DATA_FILE, 'utf8')).plans;
  return cache;
}

const inr = (n) => `₹${n.toLocaleString('en-IN')}`;
const has = (text, phrase) =>
  new RegExp(`(^|[^\\p{L}\\p{N}])${phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^\\p{L}\\p{N}])`, 'u').test(text);

/** What the question states, read deterministically: numbers, plan type, ids and countries. */
export function readQuestion(question) {
  const q = question.toLowerCase();
  const numbers = new Set((q.replace(/(\d),(\d)/g, '$1$2').match(/\d+/g) ?? []).map(Number));
  const planType = has(q, 'prepaid') ? 'prepaid' : has(q, 'postpaid') ? 'postpaid' : null;
  const countries = new Set();
  for (const [place, country] of Object.entries(PLACES)) if (has(q, place)) countries.add(country);
  for (const r of loadCatalogue()) {
    if (r.category === 'roaming') for (const c of r.roaming.countries) if (has(q, c.toLowerCase())) countries.add(c);
  }
  const days = new Set();
  for (const m of q.matchAll(/(\d+)[\s-]*days?\b/g)) days.add(Number(m[1]));
  if (has(q, 'week') || has(q, 'a week')) days.add(7);
  if (has(q, 'month')) days.add(30);
  return { q, numbers, planType, countries, days };
}

/**
 * Exact signals linking the question to a record (Session 7's structured lookup):
 * 'strong' = its id, its price with a matching plan type, or a country it covers; 'keyword' = one of its keywords.
 */
export function structuredMatch(facts, r) {
  const { q, numbers, planType, countries } = facts;
  if (q.includes(r.id.toLowerCase())) return 'strong';
  if ((r.category === 'prepaid' || r.category === 'postpaid') && numbers.has(r.priceINR) && (!planType || r.category === planType)) return 'strong';
  if (r.category === 'roaming' && r.roaming.countries.some((c) => countries.has(c))) return 'strong';
  if (r.keywords.some((k) => has(q, k))) return 'keyword';
  return false;
}

/** The question asks about an offer, so a matching promotion should outrank a plan. */
export const asksForOffer = (q) => /\b(offer|promo|promotion|bonus|deal|cashback|discount)\b/i.test(q);

/** The text a record is embedded as: its name, type, values and words a customer might use. */
export function describe(r) {
  const parts = [r.name, r.category, ...r.keywords];
  if (r.priceINR) parts.push(`${r.priceINR} rupees price cost`);
  if (r.validityDays) parts.push(`${r.validityDays} days validity`);
  if (r.data?.perDayGB) parts.push(`${r.data.perDayGB} gb per day daily data`);
  if (r.data?.monthlyGB) parts.push(`${r.data.monthlyGB} gb monthly data rollover`);
  if (r.data?.totalGB) parts.push(`${r.data.totalGB} gb total data annual`);
  if (r.fiveG) parts.push('5g');
  if (r.familyAddOns) parts.push('family add-on lines');
  if (r.roaming) parts.push('roaming pack international travel abroad', ...r.roaming.countries, 'data minutes incoming outgoing');
  if (r.promo) parts.push('offer promotion bonus extra data', r.promo.eligibility, r.promo.rule ?? '', r.promo.cashbackINR ? 'cashback' : '');
  return parts.join(' ');
}

/** A grounded answer: every value comes from a field, and each field is cited as id · field · version. */
export function render(r) {
  const cite = (field) => ({ recordId: r.id, field, version: r.version, name: r.name });
  const citations = [];
  const use = (field, text) => { citations.push(cite(field)); return text; };
  let answer;
  if (r.category === 'prepaid') {
    const data = r.data.perDayGB !== undefined
      ? use('data.perDayGB', `${r.data.perDayGB} GB/day`)
      : use('data.totalGB', `${r.data.totalGB} GB in total`);
    answer = `${r.name} costs ${use('priceINR', inr(r.priceINR))} for ${use('validityDays', `${r.validityDays} days`)}: ${data}, then ${use('data.after', r.data.after)}; ${use('calls', `${r.calls} calls`)}; ${r.smsPerDay ? use('smsPerDay', `${r.smsPerDay} SMS a day`) : use('smsTotal', `${r.smsTotal} SMS in total`)}; ${use('fiveG', r.fiveG ? '5G included' : 'no 5G')}.`;
  } else if (r.category === 'postpaid') {
    answer = `${r.name} costs ${use('priceINR', inr(r.priceINR))} a month: ${use('data.monthlyGB', `${r.data.monthlyGB} GB`)}, rollover up to ${use('data.rolloverGB', `${r.data.rolloverGB} GB`)}, then ${use('data.after', r.data.after)}; ${use('fiveG', r.fiveG ? '5G included' : 'no 5G')}; ${use('familyAddOns', `${r.familyAddOns} family add-on${r.familyAddOns === 1 ? '' : 's'}`)}.`;
  } else if (r.category === 'roaming') {
    const x = r.roaming;
    answer = `${r.name}: ${use('priceINR', inr(r.priceINR))} for ${use('validityDays', `${r.validityDays} days`)}, covering ${use('roaming.countries', x.countries.join(', '))}; ${use('roaming.dataGB', `${x.dataGB} GB data`)}, ${use('roaming.incomingMinutes', `${x.incomingMinutes} incoming`)} and ${use('roaming.outgoingMinutes', `${x.outgoingMinutes} outgoing minutes`)}.`;
  } else {
    const p = r.promo;
    const what = p.extraGB !== undefined ? use('promo.extraGB', `${p.extraGB} GB extra data`)
      : p.cashbackINR !== undefined ? use('promo.cashbackINR', `${inr(p.cashbackINR)} cashback`)
      : use('promo.rule', p.rule);
    answer = `${r.name}: ${what} on ${use('promo.basePlanIds', p.basePlanIds.join(', '))}, for ${use('promo.eligibility', p.eligibility)}, valid ${use('promo.validFrom', p.validFrom)} to ${use('promo.validTo', p.validTo)}.`;
  }
  return { answer, category: CATEGORY[r.category], citations };
}

/** Reasons this record can't answer this question on this date (empty = fine). */
export function check(r, facts, date) {
  const reasons = [];
  if (r.category === 'promotion') {
    if (date < r.promo.validFrom || date > r.promo.validTo) {
      reasons.push(`${r.id} is not valid on ${date} (${r.promo.validFrom} to ${r.promo.validTo})`);
    }
    const named = loadCatalogue().filter((p) => (p.category === 'prepaid' || p.category === 'postpaid')
      && facts.numbers.has(p.priceINR) && (!facts.planType || p.category === facts.planType));
    if (named.length && !named.some((p) => r.promo.basePlanIds.includes(p.id))) {
      reasons.push(`${r.id} does not apply to ${named.map((p) => p.id).join(' or ')}`);
    }
  }
  if (r.category === 'roaming') {
    const missing = [...facts.countries].filter((c) => !r.roaming.countries.includes(c));
    if (missing.length) reasons.push(`${r.id} does not cover ${missing.join(', ')}`);
  }
  if (r.category === 'prepaid' || r.category === 'postpaid') {
    const same = loadCatalogue().filter((p) => (p.category === 'prepaid' || p.category === 'postpaid') && facts.numbers.has(p.priceINR));
    if (!facts.planType && new Set(same.map((p) => p.category)).size > 1) {
      reasons.push(`${r.priceINR} matches both a prepaid and a postpaid plan: ask which`);
    }
  }
  return reasons;
}

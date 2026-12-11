// Structured lookup over data/plans.json. No model calls, no embeddings.
// Matches by: plan ID in question, price+category, roaming country/city, keywords.
import type { Plan } from '../../shared/plans.js';

const CITY_TO_COUNTRY: Record<string, string> = {
  dubai: 'UAE', 'abu dhabi': 'UAE',
  london: 'United Kingdom', england: 'United Kingdom',
  paris: 'France', berlin: 'Germany', rome: 'Italy', madrid: 'Spain',
  amsterdam: 'Netherlands', zurich: 'Switzerland', geneva: 'Switzerland',
  vienna: 'Austria', brussels: 'Belgium', lisbon: 'Portugal', athens: 'Greece',
};

export function retrieve(question: string, plans: Plan[]): Plan[] {
  const q = question.toLowerCase();
  const added = new Set<string>();
  const results: Plan[] = [];
  const add = (p: Plan) => { if (!added.has(p.id)) { added.add(p.id); results.push(p); } };

  // Collect countries referenced in the question (city map + direct country names)
  const countries = new Set<string>();
  for (const [city, country] of Object.entries(CITY_TO_COUNTRY)) {
    if (q.includes(city)) countries.add(country);
  }
  if (/\buk\b/.test(q)) countries.add('United Kingdom');
  for (const p of plans) {
    if (p.category !== 'roaming') continue;
    for (const c of ((p as unknown as { roaming?: { countries?: string[] } }).roaming?.countries ?? [])) {
      if (q.includes(c.toLowerCase())) countries.add(c);
    }
  }

  // 3-4 digit numbers that could be plan prices
  const prices = new Set((q.match(/\b\d{3,4}\b/g) ?? []).map(Number));
  const wantPrepaid = q.includes('prepaid');
  const wantPostpaid = q.includes('postpaid');

  // 1. Exact plan ID mentioned in the question
  for (const p of plans) {
    if (q.includes(p.id.toLowerCase())) add(p);
  }

  // 2. Prepaid / postpaid by price
  for (const p of plans) {
    if (p.category !== 'prepaid' && p.category !== 'postpaid') continue;
    if (!p.priceINR || !prices.has(p.priceINR)) continue;
    if (wantPrepaid && p.category !== 'prepaid') continue;
    if (wantPostpaid && p.category !== 'postpaid') continue;
    add(p);
  }

  // 3. Roaming packs by country
  for (const p of plans) {
    if (p.category !== 'roaming') continue;
    const pCountries = (p as unknown as { roaming?: { countries?: string[] } }).roaming?.countries ?? [];
    if ([...countries].some((c) => pCountries.includes(c))) add(p);
  }

  // 4. Keyword match
  for (const p of plans) {
    for (const kw of p.keywords) {
      if (q.includes(kw.toLowerCase())) { add(p); break; }
    }
  }

  return results;
}

// Scope guard: some questions can't be answered from plan data however good the citation looks
// (competitors, future prices, advice, a customer's own bill). T-705 fills this in.

export interface ScopeCheck {
  ok: boolean;
  reason?: string;
}

const COMPETITORS = /\b(jio|airtel|vi|vodafone|bsnl|idea|tata|reliance)\b/i;
const FUTURE_PRICE = /\b(will|going to|next (month|year|quarter)|in january|in february|in march|price (go|rise|increase|change))\b/i;
const ADVICE = /\b(best|better for|should i|recommend|which.*plan|which plan)\b/i;
const ACCOUNT = /\b(my (bill|account|usage|charges?|balance)|your (bill|account)|the customer'?s? (bill|account|usage)|bill shows|charged|why (am i|was i|is my))\b/i;

export function checkScope(question: string): ScopeCheck {
  if (COMPETITORS.test(question)) return { ok: false, reason: 'Competitor comparison: not in Vyom\'s plan data' };
  if (FUTURE_PRICE.test(question)) return { ok: false, reason: 'Future pricing: not in the plan data' };
  if (ADVICE.test(question)) return { ok: false, reason: 'Advice, not a fact from the plan data' };
  if (ACCOUNT.test(question)) return { ok: false, reason: 'Account-specific: needs the billing system, not plan data' };
  return { ok: true };
}

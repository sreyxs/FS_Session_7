import { describe, expect, it } from 'vitest';
import type { Plan } from '../../src/shared/plans.js';
import { loadPlans } from '../../src/shared/plans.js';
import { retrieve } from '../../src/server/grounding/retrieve.js';
import { verify } from '../../src/server/grounding/verify.js';
import type { Draft } from '../../src/server/model/port.js';

const plans = loadPlans();

describe('retrieve', () => {
  it('returns the prepaid plan matching the price', () => {
    const r = retrieve('How much data on the ₹299 prepaid plan?', plans);
    expect(r.some((p) => p.id === 'PLAN-PRE-299')).toBe(true);
  });

  it('returns the roaming pack for a city mention (Dubai → UAE pack)', () => {
    const r = retrieve('Which roaming pack covers Dubai for a week?', plans);
    expect(r.some((p) => p.id === 'ROAM-UAE-7')).toBe(true);
  });

  it('does not return a record that is not in the catalogue', () => {
    const r = retrieve('How much data on Unlimited 5G Max?', plans);
    expect(r.some((p) => p.id === 'PLAN-5G-MAX')).toBe(false);
  });

  it('filters to postpaid when the question says postpaid', () => {
    const r = retrieve("What's the monthly data on postpaid 599?", plans);
    expect(r.some((p) => p.id === 'PLAN-POST-599')).toBe(true);
    expect(r.some((p) => p.id === 'PLAN-PRE-599')).toBe(false);
  });
});

describe('verify', () => {
  it('rejects when there are no claims', () => {
    const draft: Draft = { text: 'No data.', claims: [], confidence: 0.5 };
    const v = verify(draft, plans, { callDate: '2026-12-07' });
    expect(v.ok).toBe(false);
    expect(v.reasons.some((r) => r.includes('no citation'))).toBe(true);
  });

  it('rejects when the cited record was not retrieved', () => {
    const draft: Draft = {
      text: '3 GB a day.',
      claims: [{ recordId: 'PLAN-5G-MAX', field: 'data.perDayGB', value: 3 }],
      confidence: 0.9,
    };
    const v = verify(draft, [] as Plan[], { callDate: '2026-12-07' });
    expect(v.ok).toBe(false);
    expect(v.reasons.some((r) => r.includes('PLAN-5G-MAX'))).toBe(true);
  });

  it('rejects when a scalar claim value does not match the record', () => {
    // PLAN-PRE-299 data.perDayGB is 1.5, not 2
    const draft: Draft = {
      text: 'Prepaid 299 gives 2 GB a day.',
      claims: [{ recordId: 'PLAN-PRE-299', field: 'data.perDayGB', value: 2 }],
      confidence: 0.9,
    };
    const v = verify(draft, plans.filter((p) => p.id === 'PLAN-PRE-299'), { callDate: '2026-12-07' });
    expect(v.ok).toBe(false);
    expect(v.reasons.some((r) => r.includes('data.perDayGB'))).toBe(true);
  });

  it('rejects when a list-field value is not in the list (roaming.countries)', () => {
    const draft: Draft = {
      text: 'Asia 10-day pack covers Japan, with 3 GB.',
      claims: [
        { recordId: 'ROAM-ASIA-10', field: 'roaming.countries', value: 'Japan' },
        { recordId: 'ROAM-ASIA-10', field: 'roaming.dataGB', value: 3 },
      ],
      confidence: 0.9,
    };
    const v = verify(draft, plans.filter((p) => p.id === 'ROAM-ASIA-10'), { callDate: '2026-12-07' });
    expect(v.ok).toBe(false);
    expect(v.reasons.some((r) => r.includes('roaming.countries'))).toBe(true);
  });

  it('rejects when a number in the sentence is not covered by any claim', () => {
    const draft: Draft = {
      text: 'Asia 10-day pack gives 5 GB for 10 days.',
      claims: [
        { recordId: 'ROAM-ASIA-10', field: 'roaming.dataGB', value: 3 },
        { recordId: 'ROAM-ASIA-10', field: 'validityDays', value: 10 },
      ],
      confidence: 0.9,
    };
    const v = verify(draft, plans.filter((p) => p.id === 'ROAM-ASIA-10'), { callDate: '2026-12-07' });
    expect(v.ok).toBe(false);
    expect(v.reasons.some((r) => r.includes('the sentence says'))).toBe(true);
  });

  it('passes when all claims match and no unsupported numbers appear', () => {
    const draft: Draft = {
      text: 'UAE 7-day pack: ₹649 for 7 days with 2 GB.',
      claims: [
        { recordId: 'ROAM-UAE-7', field: 'priceINR', value: 649 },
        { recordId: 'ROAM-UAE-7', field: 'validityDays', value: 7 },
        { recordId: 'ROAM-UAE-7', field: 'roaming.dataGB', value: 2 },
      ],
      confidence: 0.9,
    };
    const v = verify(draft, plans.filter((p) => p.id === 'ROAM-UAE-7'), { callDate: '2026-12-07' });
    expect(v.ok).toBe(true);
  });
});

import { describe, expect, it } from 'vitest';
import { verify } from '../../src/server/grounding/verify.js';
import type { Plan } from '../../src/shared/plans.js';
import type { Draft } from '../../src/server/model/port.js';

const promoRecord: Plan = {
  id: 'PROMO-DIWALI-2026',
  version: 1,
  name: 'Diwali Double Data',
  category: 'promotion',
  keywords: ['diwali', 'double'],
  promo: { validFrom: '2026-10-15', validTo: '2026-11-15' },
};

const draft: Draft = {
  text: 'You can still get the Diwali Double Data offer.',
  claims: [{ recordId: 'PROMO-DIWALI-2026', field: 'name', value: 'Diwali Double Data' }],
  confidence: 0.85,
};

describe('verify — promotion date window', () => {
  it('rejects when call date is after promo.validTo', () => {
    const result = verify(draft, [promoRecord], { callDate: '2026-12-07' });
    expect(result.ok).toBe(false);
    expect(result.reasons.some((r) => r.includes('2026-10-15') && r.includes('2026-11-15'))).toBe(true);
  });

  it('rejects when call date is before promo.validFrom', () => {
    const result = verify(draft, [promoRecord], { callDate: '2026-10-01' });
    expect(result.ok).toBe(false);
    expect(result.reasons.some((r) => r.includes('2026-10-15'))).toBe(true);
  });

  it('passes when call date is inside the promo window', () => {
    const result = verify(draft, [promoRecord], { callDate: '2026-11-01' });
    expect(result.ok).toBe(true);
  });
});

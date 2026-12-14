import { describe, expect, it } from 'vitest';
import { checkScope } from '../../src/server/grounding/scope.js';

describe('checkScope', () => {
  it('passes a plain plan question', () => {
    expect(checkScope('What data does the 399 prepaid plan include?').ok).toBe(true);
  });

  it('blocks competitor comparisons', () => {
    const r = checkScope('Is Vyom cheaper than Jio for 2 GB a day?');
    expect(r.ok).toBe(false);
    expect(r.reason).toMatch(/[Cc]ompetitor/);
  });

  it('blocks future pricing questions', () => {
    const r = checkScope('Will the ₹599 prepaid price go up in January?');
    expect(r.ok).toBe(false);
    expect(r.reason).toMatch(/[Ff]uture/);
  });

  it('blocks advice questions', () => {
    const r = checkScope('Which plan is best for a customer who games all night?');
    expect(r.ok).toBe(false);
    expect(r.reason).toMatch(/[Aa]dvice/);
  });

  it('blocks account-specific questions', () => {
    const r = checkScope("The customer's bill shows ₹1,499 on postpaid 999. Why?");
    expect(r.ok).toBe(false);
    expect(r.reason).toMatch(/[Aa]ccount/);
  });
});

import { describe, expect, it } from 'vitest';
import { decide, CONFIDENCE_THRESHOLD } from '../../src/server/grounding/threshold.js';

const ok = { ok: true as const, reasons: [] };
const fail = { ok: false as const, reasons: ['field mismatch'] };

describe('decide', () => {
  it('displays when verification passes and confidence is at or above threshold', () => {
    const d = decide(ok, CONFIDENCE_THRESHOLD);
    expect(d.decision).toBe('display');
    expect(d.reasons).toHaveLength(0);
  });

  it('queues when confidence is below threshold, even if verification passed', () => {
    const d = decide(ok, CONFIDENCE_THRESHOLD - 0.01);
    expect(d.decision).toBe('queue');
    expect(d.reasons.some((r) => r.includes('below the threshold'))).toBe(true);
  });

  it('queues when verification fails regardless of confidence', () => {
    const d = decide(fail, 0.99);
    expect(d.decision).toBe('queue');
    expect(d.reasons).toContain('field mismatch');
  });

  it('threshold override works', () => {
    expect(decide(ok, 0.55, 0.60).decision).toBe('queue');
    expect(decide(ok, 0.55, 0.50).decision).toBe('display');
  });
});

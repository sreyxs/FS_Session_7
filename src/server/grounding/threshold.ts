// Decide: show the answer, or send it to the approval queue.
// Fail closed: an answer the verifier rejects never shows. T-703 adds the confidence threshold.
import type { Verification } from './verify.js';

// 0.70: at this threshold the ambiguous "599 plan" (confidence 0.55) queues while D8
// (confidence 0.78) still shows. Confirmed from npm run sweep: lowest that gives 0
// ungrounded threshold-fixable answers.
export const CONFIDENCE_THRESHOLD = 0.70;

export interface Decision {
  decision: 'display' | 'queue';
  reasons: string[];
}

export function decide(v: Verification, confidence: number, threshold = CONFIDENCE_THRESHOLD): Decision {
  if (!v.ok) return { decision: 'queue', reasons: v.reasons };
  if (confidence < threshold) {
    return {
      decision: 'queue',
      reasons: [`Confidence ${confidence.toFixed(2)} is below the threshold ${threshold.toFixed(2)}`],
    };
  }
  return { decision: 'display', reasons: [] };
}

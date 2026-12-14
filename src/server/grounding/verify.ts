// Deterministic checks of the model's draft against the records retrieval returned.
// T-704 adds promotion date validity (ctx.callDate).
import { fieldValue, type Plan } from '../../shared/plans.js';
import type { Draft } from '../model/port.js';

export interface Verification {
  ok: boolean;
  reasons: string[]; // one line per failed check, shown in the approval queue
}

export function verify(draft: Draft, records: Plan[], ctx: { callDate: string }): Verification {
  const reasons: string[] = [];
  if (draft.claims.length === 0) return { ok: false, reasons: ['no citation'] };

  const byId = new Map(records.map((r) => [r.id, r]));
  for (const claim of draft.claims) {
    const record = byId.get(claim.recordId);
    if (!record) { reasons.push(`${claim.recordId} was not retrieved`); continue; }
    const actual = fieldValue(record, claim.field);
    if (actual === undefined) { reasons.push(`${claim.recordId} ${claim.field} does not exist`); continue; }
    const mismatch = Array.isArray(actual) ? !(actual as unknown[]).includes(claim.value) : actual !== claim.value;
    if (mismatch) reasons.push(`${claim.recordId} ${claim.field} is not ${JSON.stringify(claim.value)}`);
  }

  // Reject citations to promotions whose validity window doesn't include the call date.
  for (const claim of draft.claims) {
    const record = byId.get(claim.recordId);
    if (!record) continue;
    const promo = record.promo as { validFrom: string; validTo: string } | undefined;
    if (promo) {
      if (ctx.callDate < promo.validFrom || ctx.callDate > promo.validTo) {
        reasons.push(
          `${claim.recordId} promo is valid ${promo.validFrom} to ${promo.validTo}, but call date is ${ctx.callDate}`,
        );
      }
    }
  }

  // Every number in the answer text must be supported by a claim.
  // Strip plan names, IDs and string claim values before scanning.
  let rest = draft.text;
  const strings = draft.claims.filter((c) => typeof c.value === 'string').map((c) => String(c.value));
  const citedPlans = draft.claims.map((c) => byId.get(c.recordId)).filter((r): r is Plan => r !== undefined);
  for (const s of [...strings, ...citedPlans.flatMap((r) => [r.name, r.id])].sort((a, b) => b.length - a.length)) {
    rest = rest.split(s).join(' ');
  }
  rest = rest.replace(/\b[2-5]G\b/g, ' ');
  const claimNums = draft.claims.filter((c) => typeof c.value === 'number').map((c) => c.value as number);
  for (const n of rest.replace(/(\d),(\d)/g, '$1$2').match(/\d+(\.\d+)?/g) ?? []) {
    if (!claimNums.includes(Number(n))) reasons.push(`the sentence says ${n}, which no claim supports`);
  }

  return reasons.length === 0 ? { ok: true, reasons: [] } : { ok: false, reasons };
}

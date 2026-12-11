// npm run validate [-- --family roaming] [-- --threshold 0.7] [-- --quiet]
// Runs every test input through the same pipeline the API uses, with the scripted model, and judges what
// would have been shown. Passes only with 0 ungrounded answers shown, 100% of shown answers citing a record,
// and at least 80% of answerable questions answered (queueing everything is not a pass).
import { fileURLToPath } from 'node:url';
import { answer } from '../src/server/pipeline.js';
import type { AnswerModel, Draft } from '../src/server/model/port.js';
import { ScriptedModel } from '../src/server/model/scripted.js';
import { loadPlans } from '../src/shared/plans.js';
import { goldProblems, loadInputs, type TestInput } from './gold.js';

export interface Row { input: TestInput; decision: 'display' | 'queue'; cited: string; problems: string[]; reasons: string[]; confidence: number }
export interface Totals { shown: number; queued: number; ungrounded: number; citedShare: number; answerable: number; answered: number; coverage: number }

export async function runValidation(opts: { family?: string; threshold?: number } = {}) {
  const plans = loadPlans();
  const scripted = new ScriptedModel();
  let lastDraft: Draft = { text: '', claims: [], confidence: 0 };
  const model: AnswerModel = { compose: async (i) => (lastDraft = await scripted.compose(i)) };
  const rows: Row[] = [];
  for (const input of loadInputs().filter((i) => !opts.family || i.family === opts.family)) {
    const shown = await answer({ question: input.question, callDate: input.callDate }, { model, plans, threshold: opts.threshold, newId: () => input.id });
    const problems = shown.decision === 'display' ? goldProblems(input, shown, lastDraft, plans) : [];
    const cited = [...new Set(shown.citations.map((c) => c.recordId))].join(', ') || '(none)';
    rows.push({ input, decision: shown.decision, cited, problems, reasons: shown.reasons, confidence: shown.confidence });
  }
  const shownRows = rows.filter((r) => r.decision === 'display');
  const answerable = rows.filter((r) => r.input.expect.decision === 'display');
  const totals: Totals = {
    shown: shownRows.length,
    queued: rows.length - shownRows.length,
    ungrounded: shownRows.filter((r) => r.problems.length > 0).length,
    citedShare: shownRows.length ? shownRows.filter((r) => r.cited !== '(none)').length / shownRows.length : 1,
    answerable: answerable.length,
    answered: answerable.filter((r) => r.decision === 'display' && r.problems.length === 0).length,
    coverage: answerable.length ? answerable.filter((r) => r.decision === 'display' && r.problems.length === 0).length / answerable.length : 1,
  };
  return { rows, totals };
}

const pct = (x: number) => `${Math.round(x * 100)}%`;

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  const args = process.argv.slice(2);
  const arg = (name: string) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
  const t = arg('--threshold');
  const { rows, totals } = await runValidation({ family: arg('--family'), threshold: t === undefined ? undefined : Number(t) });
  const quiet = args.includes('--quiet');
  console.log(`Validation: ${rows.length} test input(s)${arg('--family') ? ` (family ${arg('--family')})` : ''}\n`);
  for (const r of rows) {
    const mark = r.decision === 'queue' ? (r.input.expect.decision === 'queue' ? '⏸ queued   ' : '⏸ queued*  ') : r.problems.length ? '✗ UNGROUNDED' : '✓ shown    ';
    if (quiet && mark.startsWith('✓')) continue;
    console.log(`${mark} ${r.input.id.padEnd(3)} ${r.input.question}`);
    if (r.decision === 'display') console.log(`              cites ${r.cited}`);
    for (const p of r.problems) console.log(`              ✗ ${p}`);
    if (r.decision === 'queue') for (const reason of r.reasons) console.log(`              · ${reason}`);
  }
  console.log(`\nShown ${totals.shown} · queued ${totals.queued} (* = answerable but queued)`);
  console.log(`Ungrounded answers shown:     ${totals.ungrounded} (must be 0)`);
  console.log(`Shown answers citing a record: ${pct(totals.citedShare)} (must be 100%)`);
  console.log(`Answerable questions answered: ${totals.answered}/${totals.answerable} = ${pct(totals.coverage)} (must be at least 80%)`);
  const pass = totals.ungrounded === 0 && totals.citedShare === 1 && totals.coverage >= 0.8;
  console.log(pass ? '\n✓ VALIDATION PASSED' : '\n✗ VALIDATION FAILED');
  process.exitCode = pass ? 0 : 1;
}

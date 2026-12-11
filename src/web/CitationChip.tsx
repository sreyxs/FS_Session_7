// The inline citation an agent reads in three seconds. T-701 builds it from docs/s7/spec.md, section 5.
import type { Citation } from '../shared/contract.js';

export function CitationChip({ citation }: { citation: Citation }) {
  if (citation.version === null) {
    return (
      <span
        role="note"
        className="citation-chip citation-warning"
        aria-label={`${citation.recordId} not in catalogue`}
      >
        ⚠ {citation.recordId} not in catalogue
      </span>
    );
  }
  const label = `${citation.recordId}, field ${citation.field}, version ${citation.version}`;
  return (
    <span
      role="note"
      className="citation-chip"
      aria-label={label}
      title={citation.planName}
    >
      {citation.recordId} · {citation.field} · v{citation.version}
    </span>
  );
}

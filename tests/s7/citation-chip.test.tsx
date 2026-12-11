// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { Citation } from '../../src/shared/contract.js';
import { CitationChip } from '../../src/web/CitationChip.js';

afterEach(cleanup);

const normalCitation: Citation = {
  recordId: 'PLAN-POST-599',
  field: 'data.monthlyGB',
  version: 4,
  planName: 'Postpaid 599',
};

const missingCitation: Citation = {
  recordId: 'PLAN-5G-MAX',
  field: 'data.perDayGB',
  version: null,
  planName: '(no such record)',
};

describe('CitationChip', () => {
  it('renders recordId · field · vN for a known record', () => {
    render(<CitationChip citation={normalCitation} />);
    expect(screen.getByRole('note').textContent).toBe('PLAN-POST-599 · data.monthlyGB · v4');
  });

  it('renders a warning when version is null', () => {
    render(<CitationChip citation={missingCitation} />);
    const chip = screen.getByRole('note');
    expect(chip.textContent).toContain('PLAN-5G-MAX not in catalogue');
  });
});

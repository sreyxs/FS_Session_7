// @vitest-environment jsdom
import { cleanup, render, screen, fireEvent } from '@testing-library/react';
import { afterEach } from 'vitest';
import { describe, expect, it, vi } from 'vitest';

afterEach(cleanup);
import { QueueView } from '../../src/web/QueueView.js';
import type { QueueItem } from '../../src/shared/contract.js';

function makeItem(overrides: Partial<QueueItem['answer']> = {}): QueueItem {
  return {
    answer: {
      id: 'ans-1',
      question: 'What is the roaming rate?',
      decision: 'queue',
      text: 'The roaming rate is $5/day.',
      citations: [],
      confidence: 0.55,
      reasons: ['Low confidence'],
      ...overrides,
    },
    status: 'waiting',
    queuedAt: '2026-12-14T10:00:00Z',
  };
}

describe('QueueView', () => {
  it('shows "No answers waiting" when queue is empty', () => {
    render(<QueueView items={[]} />);
    expect(screen.getByText('No answers waiting.')).toBeTruthy();
  });

  it('renders queued item with question, draft and confidence', () => {
    render(<QueueView items={[makeItem()]} />);
    expect(screen.getByText(/What is the roaming rate/)).toBeTruthy();
    expect(screen.getByText(/The roaming rate is/)).toBeTruthy();
    expect(screen.getByText(/55%/)).toBeTruthy();
  });

  it('shows reasons', () => {
    render(<QueueView items={[makeItem()]} />);
    expect(screen.getByText('Low confidence')).toBeTruthy();
  });

  it('approve button is disabled until reviewer name and record ID are both filled', () => {
    render(<QueueView items={[makeItem()]} onApprove={vi.fn()} />);
    const btn = screen.getByRole('button', { name: /Approve/i }) as HTMLButtonElement;
    expect(btn.disabled).toBe(true);

    fireEvent.change(screen.getByLabelText('Reviewer name'), { target: { value: 'Alice' } });
    expect(btn.disabled).toBe(true);

    fireEvent.change(screen.getByLabelText('Record checked'), { target: { value: 'PLAN-POST-599' } });
    expect(btn.disabled).toBe(false);
  });

  it('calls onApprove with id, reviewer and recordId on submit', () => {
    const onApprove = vi.fn();
    render(<QueueView items={[makeItem()]} onApprove={onApprove} />);

    fireEvent.change(screen.getByLabelText('Reviewer name'), { target: { value: 'Alice' } });
    fireEvent.change(screen.getByLabelText('Record checked'), { target: { value: 'PLAN-POST-599' } });
    fireEvent.click(screen.getByRole('button', { name: /Approve/i }));

    expect(onApprove).toHaveBeenCalledWith('ans-1', 'Alice', 'PLAN-POST-599');
  });
});

// The supervisor's view of answers waiting for approval. T-703 adds the approve action.
import { useState } from 'react';
import type { QueueItem } from '../shared/contract.js';

export function QueueView({
  items,
  onApprove,
}: {
  items: QueueItem[];
  onApprove?: (id: string, reviewer: string, recordId: string) => void;
}) {
  if (items.length === 0) return <p>No answers waiting.</p>;
  return (
    <ul aria-label="Approval queue">
      {items.map((item) => (
        <QueueEntry key={item.answer.id} item={item} onApprove={onApprove} />
      ))}
    </ul>
  );
}

function QueueEntry({
  item,
  onApprove,
}: {
  item: QueueItem;
  onApprove?: (id: string, reviewer: string, recordId: string) => void;
}) {
  const [reviewer, setReviewer] = useState('');
  const [recordId, setRecordId] = useState('');
  const canApprove = reviewer.trim().length > 0 && recordId.trim().length > 0;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onApprove?.(item.answer.id, reviewer, recordId);
  }

  return (
    <li>
      <p>
        <strong>Question:</strong> {item.answer.question}
      </p>
      <p>
        <strong>Draft:</strong> {item.answer.text}
      </p>
      <p>
        <strong>Confidence:</strong> {(item.answer.confidence * 100).toFixed(0)}%
      </p>
      {item.answer.reasons.length > 0 && (
        <ul aria-label="Reasons">
          {item.answer.reasons.map((r, i) => (
            <li key={i}>{r}</li>
          ))}
        </ul>
      )}
      <p>
        <strong>Status:</strong> {item.status}
      </p>
      {item.status === 'waiting' && onApprove && (
        <form onSubmit={handleSubmit} aria-label="Approve">
          <label>
            Reviewer name
            <input
              aria-label="Reviewer name"
              value={reviewer}
              onChange={(e) => setReviewer(e.target.value)}
            />
          </label>
          <label>
            Record checked
            <input
              aria-label="Record checked"
              value={recordId}
              onChange={(e) => setRecordId(e.target.value)}
            />
          </label>
          <button type="submit" disabled={!canApprove}>
            Approve
          </button>
        </form>
      )}
    </li>
  );
}

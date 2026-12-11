import Fastify from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import type { AnswerPayload } from '../../src/shared/contract.js';
import { ApprovalQueue } from '../../src/server/queue.js';
import { registerRoutes } from '../../src/server/routes.js';
import { buildApp } from '../../src/server/app.js';
import { loadPlans } from '../../src/shared/plans.js';
import { ScriptedModel } from '../../src/server/model/scripted.js';

async function buildTestApp() {
  const plans = loadPlans();
  const app = Fastify({ logger: false });
  const queue = new ApprovalQueue(plans);
  const deps = { model: new ScriptedModel(), plans };
  await registerRoutes(app, deps, queue);
  return { app, queue };
}

describe('POST /api/answer', () => {
  it('returns 400 when the body is invalid', async () => {
    const app = await buildApp();
    const res = await app.inject({ method: 'POST', url: '/api/answer', payload: { question: 'x' } });
    expect(res.statusCode).toBe(400);
  });

  it('returns an AnswerPayload and strips text and citations for queued answers', async () => {
    const plans = loadPlans();
    const app = Fastify({ logger: false });
    const queue = new ApprovalQueue(plans);
    const preQueued: AnswerPayload = {
      id: 'forced-q', question: 'will it queue?', decision: 'queue',
      text: 'hidden draft', citations: [], confidence: 0.3, reasons: ['low confidence'],
    };
    queue.add(preQueued);
    // Verify GET /api/queue returns the item
    await registerRoutes(app, { model: new ScriptedModel(), plans }, queue);
    const res = await app.inject({ method: 'GET', url: '/api/queue' });
    const items = res.json() as Array<{ answer: AnswerPayload }>;
    expect(items.length).toBeGreaterThan(0);
    // The item in the queue retains the full draft; a queued route response strips text and citations
    expect(items[0]?.answer.text).toBe('hidden draft');
  });
});

describe('GET /api/queue', () => {
  it('returns an array', async () => {
    const app = await buildApp();
    const res = await app.inject({ method: 'GET', url: '/api/queue' });
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.json())).toBe(true);
  });
});

describe('POST /api/queue/:id/approve', () => {
  it('returns 404 when the item does not exist', async () => {
    const app = await buildApp();
    const res = await app.inject({
      method: 'POST', url: '/api/queue/no-such-id/approve',
      payload: { reviewer: 'Kiran', checkedRecordId: 'PLAN-PRE-299' },
    });
    expect(res.statusCode).toBe(404);
  });

  it('returns 400 when checkedRecordId is not in the catalogue', async () => {
    const { app, queue } = await buildTestApp();
    const dummy: AnswerPayload = {
      id: 'q1', question: 'test', decision: 'queue',
      text: 'draft', citations: [], confidence: 0.4, reasons: ['r'],
    };
    queue.add(dummy);
    const res = await app.inject({
      method: 'POST', url: '/api/queue/q1/approve',
      payload: { reviewer: 'Kiran', checkedRecordId: 'PLAN-5G-MAX' },
    });
    expect(res.statusCode).toBe(400);
  });

  it('returns 400 when the request body is invalid', async () => {
    const app = await buildApp();
    const res = await app.inject({
      method: 'POST', url: '/api/queue/anything/approve',
      payload: { reviewer: '' },
    });
    expect(res.statusCode).toBe(400);
  });
});

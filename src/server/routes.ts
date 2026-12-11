// HTTP routes for the panel. T-701 generates them from docs/s7/spec.md, section 4.
import type { FastifyInstance } from 'fastify';
import { AnswerRequest, ApproveRequest } from '../shared/contract.js';
import { answer } from './pipeline.js';
import { QueueError } from './queue.js';
import type { PipelineDeps } from './pipeline.js';
import type { ApprovalQueue } from './queue.js';

export async function registerRoutes(app: FastifyInstance, deps: PipelineDeps, queue: ApprovalQueue): Promise<void> {
  app.post('/api/answer', async (req, reply) => {
    const parsed = AnswerRequest.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: parsed.error.message });
    }
    const payload = await answer(parsed.data, deps);
    if (payload.decision === 'queue') {
      queue.add(payload);
      return { ...payload, text: '', citations: [] };
    }
    return payload;
  });

  app.get('/api/queue', async () => {
    return queue.list();
  });

  app.post('/api/queue/:id/approve', async (req, reply) => {
    const parsed = ApproveRequest.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: parsed.error.message });
    }
    const { id } = req.params as { id: string };
    try {
      return queue.approve(id, parsed.data.reviewer, parsed.data.checkedRecordId);
    } catch (e) {
      if (e instanceof QueueError) {
        return reply.code(e.statusCode).send({ error: e.message });
      }
      throw e;
    }
  });
}

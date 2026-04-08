import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth, requireRole } from '../middleware/auth';
import { parseStringArray, serializeStringArray } from '../utils/json-array';

const challengeSchema = z.object({
  title: z.string().min(3),
  problemStatement: z.string().min(10),
  difficulty: z.enum(['Easy', 'Medium', 'Hard']),
  tags: z.array(z.string()).default([]),
});

const submissionSchema = z.object({
  challengeId: z.string().min(1),
  code: z.string().min(10),
  score: z.number().int().min(0).max(100),
});

export const challengeRouter = Router();

challengeRouter.get('/', async (_req, res) => {
  const challenges = await prisma.challenge.findMany({
    orderBy: { createdAt: 'desc' },
  });
  return res.json(
    challenges.map((challenge) => ({
      ...challenge,
      tags: parseStringArray(challenge.tags),
    })),
  );
});

challengeRouter.post('/', requireAuth, requireRole(['ADMIN', 'EMPLOYER']), async (req, res) => {
  const parsed = challengeSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json(parsed.error.flatten());
  }

  const challenge = await prisma.challenge.create({
    data: {
      ...parsed.data,
      tags: serializeStringArray(parsed.data.tags),
    },
  });
  return res.status(201).json({
    ...challenge,
    tags: parseStringArray(challenge.tags),
  });
});

challengeRouter.post('/submit', requireAuth, requireRole(['CANDIDATE']), async (req, res) => {
  const parsed = submissionSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json(parsed.error.flatten());
  }

  const submission = await prisma.challengeSubmission.create({
    data: {
      challengeId: parsed.data.challengeId,
      candidateId: req.auth!.userId,
      code: parsed.data.code,
      score: parsed.data.score,
    },
  });

  return res.status(201).json(submission);
});

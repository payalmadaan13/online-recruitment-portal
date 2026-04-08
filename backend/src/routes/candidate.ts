import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth, requireRole } from '../middleware/auth';
import { parseStringArray, serializeStringArray } from '../utils/json-array';

const profileSchema = z.object({
  bio: z.string().optional(),
  yearsExperience: z.number().int().min(0).optional(),
  skills: z.array(z.string()).default([]),
  achievements: z.array(z.string()).default([]),
});

export const candidateRouter = Router();

candidateRouter.use(requireAuth, requireRole(['CANDIDATE']));

candidateRouter.get('/profile', async (req, res) => {
  const profile = await prisma.candidateProfile.findUnique({
    where: { userId: req.auth!.userId },
    include: {
      badges: { include: { badge: true } },
      certifications: true,
    },
  });
  if (!profile) {
    return res.status(404).json({ message: 'Candidate profile not found' });
  }

  return res.json({
    ...profile,
    skills: parseStringArray(profile.skills),
    achievements: parseStringArray(profile.achievements),
  });
});

candidateRouter.put('/profile', async (req, res) => {
  const parsed = profileSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json(parsed.error.flatten());
  }

  const profile = await prisma.candidateProfile.update({
    where: { userId: req.auth!.userId },
    data: {
      ...parsed.data,
      skills: serializeStringArray(parsed.data.skills),
      achievements: serializeStringArray(parsed.data.achievements),
    },
  });

  return res.json({
    ...profile,
    skills: parseStringArray(profile.skills),
    achievements: parseStringArray(profile.achievements),
  });
});

candidateRouter.get('/assessments', async (req, res) => {
  const assessments = await prisma.assessment.findMany({
    where: { candidateId: req.auth!.userId },
    include: {
      challenge: true,
      job: true,
    },
    orderBy: { assignedAt: 'desc' },
  });

  return res.json(assessments);
});

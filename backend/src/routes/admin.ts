import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth, requireRole } from '../middleware/auth';

const badgeSchema = z.object({
  candidateUserId: z.string().min(1),
  badgeName: z.string().min(2),
  description: z.string().min(3),
});

const certificationSchema = z.object({
  candidateUserId: z.string().min(1),
  title: z.string().min(2),
  issuer: z.string().min(2),
});

export const adminRouter = Router();

adminRouter.use(requireAuth, requireRole(['ADMIN']));

adminRouter.get('/accounts', async (_req, res) => {
  const users = await prisma.user.findMany({
    select: { id: true, email: true, fullName: true, role: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
  });
  return res.json(users);
});

adminRouter.get('/jobs/pending', async (_req, res) => {
  const jobs = await prisma.job.findMany({
    where: { status: 'PENDING' },
    orderBy: { createdAt: 'desc' },
  });
  return res.json(jobs);
});

adminRouter.patch('/jobs/:jobId/moderate', async (req, res) => {
  const status = z.enum(['APPROVED', 'REJECTED']).safeParse(req.body.status);
  if (!status.success) {
    return res.status(400).json({ message: 'Status must be APPROVED or REJECTED' });
  }

  const updated = await prisma.job.update({
    where: { id: req.params.jobId },
    data: { status: status.data },
  });

  return res.json(updated);
});

adminRouter.post('/badges/award', async (req, res) => {
  const parsed = badgeSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json(parsed.error.flatten());
  }

  const profile = await prisma.candidateProfile.findUnique({
    where: { userId: parsed.data.candidateUserId },
  });

  if (!profile) {
    return res.status(404).json({ message: 'Candidate profile not found' });
  }

  const badge = await prisma.badge.upsert({
    where: { name: parsed.data.badgeName },
    update: { description: parsed.data.description },
    create: {
      name: parsed.data.badgeName,
      description: parsed.data.description,
    },
  });

  const awarded = await prisma.candidateBadge.upsert({
    where: {
      candidateId_badgeId: {
        candidateId: profile.id,
        badgeId: badge.id,
      },
    },
    update: {},
    create: {
      candidateId: profile.id,
      badgeId: badge.id,
    },
  });

  return res.status(201).json({ badge, awarded });
});

adminRouter.post('/certifications/issue', async (req, res) => {
  const parsed = certificationSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json(parsed.error.flatten());
  }

  const profile = await prisma.candidateProfile.findUnique({
    where: { userId: parsed.data.candidateUserId },
  });

  if (!profile) {
    return res.status(404).json({ message: 'Candidate profile not found' });
  }

  const cert = await prisma.certification.create({
    data: {
      candidateId: profile.id,
      title: parsed.data.title,
      issuer: parsed.data.issuer,
    },
  });

  return res.status(201).json(cert);
});

adminRouter.get('/analytics', async (_req, res) => {
  const [users, jobs, challenges, submissions, assessments] = await Promise.all([
    prisma.user.groupBy({ by: ['role'], _count: { _all: true } }),
    prisma.job.groupBy({ by: ['status'], _count: { _all: true } }),
    prisma.challenge.count(),
    prisma.challengeSubmission.count(),
    prisma.assessment.count(),
  ]);

  return res.json({
    users,
    jobs,
    challenges,
    submissions,
    assessments,
  });
});

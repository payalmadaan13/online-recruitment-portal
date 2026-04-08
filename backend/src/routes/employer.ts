import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth, requireRole } from '../middleware/auth';
import { calculateSkillMatch } from '../utils/matching';
import { parseStringArray, serializeStringArray } from '../utils/json-array';

const jobSchema = z.object({
  title: z.string().min(3),
  description: z.string().min(10),
  requiredSkills: z.array(z.string()).min(1),
});

const assessmentSchema = z.object({
  candidateId: z.string().min(1),
  jobId: z.string().min(1),
  challengeId: z.string().min(1),
});

export const employerRouter = Router();

employerRouter.use(requireAuth, requireRole(['EMPLOYER']));

employerRouter.post('/jobs', async (req, res) => {
  const parsed = jobSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json(parsed.error.flatten());
  }

  const job = await prisma.job.create({
    data: {
      employerId: req.auth!.userId,
      title: parsed.data.title,
      description: parsed.data.description,
      requiredSkills: serializeStringArray(parsed.data.requiredSkills),
    },
  });

  return res.status(201).json({
    ...job,
    requiredSkills: parseStringArray(job.requiredSkills),
  });
});

employerRouter.get('/jobs', async (req, res) => {
  const jobs = await prisma.job.findMany({
    where: { employerId: req.auth!.userId },
    orderBy: { createdAt: 'desc' },
  });

  return res.json(
    jobs.map((job) => ({
      ...job,
      requiredSkills: parseStringArray(job.requiredSkills),
    })),
  );
});

employerRouter.patch('/jobs/:jobId/status', async (req, res) => {
  const status = z.enum(['PENDING', 'APPROVED', 'REJECTED', 'CLOSED']).safeParse(req.body.status);
  if (!status.success) {
    return res.status(400).json({ message: 'Invalid status value' });
  }

  const updated = await prisma.job.update({
    where: { id: req.params.jobId },
    data: { status: status.data },
  });

  return res.json(updated);
});

employerRouter.get('/jobs/:jobId/matches', async (req, res) => {
  const job = await prisma.job.findFirst({
    where: {
      id: req.params.jobId,
      employerId: req.auth!.userId,
    },
  });

  if (!job) {
    return res.status(404).json({ message: 'Job not found' });
  }

  const candidates = await prisma.candidateProfile.findMany({
    include: { user: true, badges: { include: { badge: true } }, certifications: true },
  });

  const ranked = candidates
    .map((candidate: any) => ({
      candidateId: candidate.userId,
      name: candidate.user.fullName,
      email: candidate.user.email,
      matchScore: calculateSkillMatch(
        parseStringArray(job.requiredSkills),
        parseStringArray(candidate.skills),
      ),
      skills: parseStringArray(candidate.skills),
      badges: candidate.badges.map((b: any) => b.badge.name),
      certifications: candidate.certifications.map((c: any) => c.title),
    }))
    .sort((a: any, b: any) => b.matchScore - a.matchScore);

  return res.json({
    jobId: job.id,
    title: job.title,
    requiredSkills: parseStringArray(job.requiredSkills),
    candidates: ranked,
  });
});

employerRouter.post('/assessments', async (req, res) => {
  const parsed = assessmentSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json(parsed.error.flatten());
  }

  const assessment = await prisma.assessment.create({
    data: {
      ...parsed.data,
      employerId: req.auth!.userId,
      status: 'ASSIGNED',
    },
  });

  return res.status(201).json(assessment);
});

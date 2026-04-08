import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { serializeStringArray } from '../src/utils/json-array';

const prisma = new PrismaClient();

async function main() {
  const adminEmail = 'admin@portal.local';
  const employerEmail = 'employer@portal.local';
  const candidateEmail = 'candidate@portal.local';
  const existing = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (!existing) {
    await prisma.user.create({
      data: {
        email: adminEmail,
        passwordHash: await bcrypt.hash('Admin@12345', 10),
        fullName: 'Platform Admin',
        role: 'ADMIN',
      },
    });
  }

  const employerExists = await prisma.user.findUnique({ where: { email: employerEmail } });
  if (!employerExists) {
    await prisma.user.create({
      data: {
        email: employerEmail,
        passwordHash: await bcrypt.hash('Employer@123', 10),
        fullName: 'Demo Employer',
        role: 'EMPLOYER',
        employerProfile: {
          create: {
            companyName: 'Talent Forge',
            website: 'https://talent-forge.local',
            description: 'Demo employer account for local testing.',
          },
        },
      },
    });
  }

  const candidateExists = await prisma.user.findUnique({ where: { email: candidateEmail } });
  if (!candidateExists) {
    await prisma.user.create({
      data: {
        email: candidateEmail,
        passwordHash: await bcrypt.hash('Candidate@123', 10),
        fullName: 'Demo Candidate',
        role: 'CANDIDATE',
        candidateProfile: {
          create: {
            bio: 'Frontend-focused engineer with strong TypeScript and React foundations.',
            yearsExperience: 4,
            skills: serializeStringArray(['React', 'TypeScript', 'Testing', 'Node.js']),
            achievements: serializeStringArray(['Solved 120 coding problems', 'Built design system']),
          },
        },
      },
    });
  }

  const challengeCount = await prisma.challenge.count();
  if (challengeCount === 0) {
    await prisma.challenge.createMany({
      data: [
        {
          title: 'Two Sum',
          problemStatement: 'Find indices of two numbers that add up to target.',
          difficulty: 'Easy',
          tags: serializeStringArray(['array', 'hash-map']),
        },
        {
          title: 'LRU Cache',
          problemStatement: 'Implement an LRU cache with O(1) get and put.',
          difficulty: 'Hard',
          tags: serializeStringArray(['design', 'data-structures']),
        },
      ],
    });
  }

  console.log('Seed complete');
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

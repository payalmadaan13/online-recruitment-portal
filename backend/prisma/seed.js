"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const prisma = new client_1.PrismaClient();
async function main() {
    const adminEmail = 'admin@portal.local';
    const existing = await prisma.user.findUnique({ where: { email: adminEmail } });
    if (!existing) {
        await prisma.user.create({
            data: {
                email: adminEmail,
                passwordHash: await bcryptjs_1.default.hash('Admin@12345', 10),
                fullName: 'Platform Admin',
                role: 'ADMIN',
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
                    tags: ['array', 'hash-map'],
                },
                {
                    title: 'LRU Cache',
                    problemStatement: 'Implement an LRU cache with O(1) get and put.',
                    difficulty: 'Hard',
                    tags: ['design', 'data-structures'],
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

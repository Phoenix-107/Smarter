import { PrismaClient } from '@prisma/client';
import { seedDatabase } from '../src/prisma/seed-data';

const prisma = new PrismaClient();
seedDatabase(prisma)
  .then(() => {
    console.log('Seed completed.');
  })
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

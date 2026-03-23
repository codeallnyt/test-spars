import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function cleanupDuplicates() {
  const branches = await prisma.branch.findMany({ 
    where: { isActive: true, deletedAt: null },
    select: { id: true, name: true, code: true, programId: true }
  });
  
  const mapped: Record<string, string[]> = {};
  for (const b of branches) {
    const key = b.programId + "_" + b.code;
    if (!mapped[key]) mapped[key] = [];
    mapped[key].push(b.id);
  }

  const idsToSoftDelete: string[] = [];
  for (const key in mapped) {
    if (mapped[key].length > 1) {
      // Keep the first one, delete the rest
      const duplicates = mapped[key].slice(1);
      idsToSoftDelete.push(...duplicates);
    }
  }

  if (idsToSoftDelete.length > 0) {
    const res = await prisma.branch.updateMany({
      where: { id: { in: idsToSoftDelete } },
      data: { isActive: false, deletedAt: new Date() }
    });
    console.log(`Soft-deleted ${res.count} duplicate branches.`);
  } else {
    console.log("No duplicates found to delete.");
  }
}

cleanupDuplicates().catch(console.error).finally(() => prisma.$disconnect());

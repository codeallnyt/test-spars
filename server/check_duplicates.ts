import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkDuplicates() {
  const duplicates = await prisma.$queryRaw`
    SELECT code, name, "program_id" as programId, COUNT(*) 
    FROM "branches" 
    GROUP BY code, name, "program_id" 
    HAVING COUNT(*) > 1;
  `;
  console.log(duplicates);

  const branches = await prisma.branch.findMany({ select: { id: true, name: true, code: true, isActive: true, deletedAt: true }});
  const mapped = branches.reduce((acc, curr) => {
    const key = curr.code + curr.name;
    if(!acc[key]) acc[key] = [];
    acc[key].push(curr);
    return acc;
  }, {});
  for(const k in mapped){
    if(mapped[k].length > 1){
        console.log("Duplicate codes found for: " + k, mapped[k]);
    }
  }
}

checkDuplicates().catch(console.error).finally(() => prisma.$disconnect());

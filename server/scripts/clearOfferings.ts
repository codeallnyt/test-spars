import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log("Cleaning up extra course offerings...");
  
  // Find the CSE branch ID (or any 1 branch to keep)
  const cseBranch = await prisma.branch.findFirst({
    where: { code: 'CSE' }
  });

  if (!cseBranch) {
    console.log("CSE branch not found, aborting offering cleanup.");
    return;
  }

  // Find offerings that are NOT for CSE
  const offeringsToDelete = await prisma.courseOffering.findMany({
    where: {
      branchId: { not: cseBranch.id }
    }
  });

  const offeringIds = offeringsToDelete.map(o => o.id);

  if (offeringIds.length === 0) {
    console.log("No extra offerings to delete.");
    return;
  }

  // Find all ExamSetups to delete ExamQuestions and StudentMarks
  const setups = await prisma.examSetup.findMany({
    where: { courseOfferingId: { in: offeringIds } }
  });
  const setupIds = setups.map(s => s.id);

  console.log(`Deleting ${offeringIds.length} extra offerings across other branches...`);

  await prisma.$transaction([
    prisma.studentMark.deleteMany({ where: { examQuestion: { examSetupId: { in: setupIds } } } }),
    prisma.examQuestion.deleteMany({ where: { examSetupId: { in: setupIds } } }),
    prisma.examSetup.deleteMany({ where: { courseOfferingId: { in: offeringIds } } }),
    prisma.attendanceEntry.deleteMany({ where: { courseOfferingId: { in: offeringIds } } }),
    prisma.coDefinition.deleteMany({ where: { courseOfferingId: { in: offeringIds } } }),
    prisma.studentEnrollment.deleteMany({ where: { courseOfferingId: { in: offeringIds } } }),
    prisma.facultyAssignment.deleteMany({ where: { courseOfferingId: { in: offeringIds } } }),
    prisma.backlogRecord.deleteMany({ where: { OR: [ { originalOfferingId: { in: offeringIds } }, { clearedOfferingId: { in: offeringIds } } ] } }),
    prisma.courseOffering.deleteMany({ where: { id: { in: offeringIds } } })
  ]);

  console.log("Cleanup complete! Only CSE offerings remain.");
}

main().catch(console.error).finally(() => prisma.$disconnect());

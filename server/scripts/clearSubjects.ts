import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Find all THEORY subjects
  const theorySubjects = await prisma.subject.findMany({
    where: { type: 'THEORY' },
    take: 3,
    orderBy: { code: 'asc' }
  });

  const keepIds = theorySubjects.map(s => s.id);

  console.log(`Keeping subjects: ${theorySubjects.map(s => s.code).join(', ')}`);

  // Find all subjects NOT in the keep list
  const subjectsToDelete = await prisma.subject.findMany({
    where: {
      id: { notIn: keepIds }
    }
  });

  const deleteIds = subjectsToDelete.map(s => s.id);

  if (deleteIds.length === 0) {
    console.log("No subjects to delete.");
    return;
  }

  // Find all course offerings for the deleted subjects
  const offerings = await prisma.courseOffering.findMany({
    where: { subjectId: { in: deleteIds } }
  });
  const offeringIds = offerings.map(o => o.id);

  // Find all ExamSetups to delete ExamQuestions and StudentMarks
  const setups = await prisma.examSetup.findMany({
    where: { courseOfferingId: { in: offeringIds } }
  });
  const setupIds = setups.map(s => s.id);

  // Proceed with deletion
  console.log(`Deleting ${deleteIds.length} subjects and ${offeringIds.length} associated offerings...`);

  await prisma.$transaction([
    prisma.studentMark.deleteMany({ where: { examQuestion: { examSetupId: { in: setupIds } } } }),
    prisma.examQuestion.deleteMany({ where: { examSetupId: { in: setupIds } } }),
    prisma.examSetup.deleteMany({ where: { courseOfferingId: { in: offeringIds } } }),
    prisma.attendanceEntry.deleteMany({ where: { courseOfferingId: { in: offeringIds } } }),
    prisma.coDefinition.deleteMany({ where: { courseOfferingId: { in: offeringIds } } }),
    prisma.studentEnrollment.deleteMany({ where: { courseOfferingId: { in: offeringIds } } }),
    prisma.facultyAssignment.deleteMany({ where: { courseOfferingId: { in: offeringIds } } }),
    prisma.backlogRecord.deleteMany({ where: { OR: [ { originalOfferingId: { in: offeringIds } }, { clearedOfferingId: { in: offeringIds } } ] } }),
    prisma.courseOffering.deleteMany({ where: { subjectId: { in: deleteIds } } }),
    prisma.subject.deleteMany({ where: { id: { in: deleteIds } } })
  ]);

  console.log("Cleanup complete!");
}

main().catch(console.error).finally(() => prisma.$disconnect());

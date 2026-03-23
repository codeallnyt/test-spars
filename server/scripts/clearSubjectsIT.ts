import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

const KEEP_CODES = ['IT1101', 'IT1102', 'IT1103', 'IT1104', 'IT1105', 'IT1106'];

async function main() {
  console.log('Cleaning up subjects — keeping only IT Sem 1 subjects...');

  const toDelete = await prisma.subject.findMany({
    where: { code: { notIn: KEEP_CODES } },
    select: { id: true, code: true, name: true },
  });

  console.log(`Deleting ${toDelete.length} subjects:`, toDelete.map(s => s.code).join(', '));

  if (toDelete.length === 0) {
    console.log('Nothing to delete.');
    return;
  }

  const ids = toDelete.map(s => s.id);

  await prisma.$transaction([
    prisma.coDefinition.deleteMany({ where: { courseOffering: { subjectId: { in: ids } } } }),
    prisma.studentMark.deleteMany({ where: { examQuestion: { examSetup: { courseOffering: { subjectId: { in: ids } } } } } }),
    prisma.examQuestion.deleteMany({ where: { examSetup: { courseOffering: { subjectId: { in: ids } } } } }),
    prisma.examSetup.deleteMany({ where: { courseOffering: { subjectId: { in: ids } } } }),
    prisma.attendanceEntry.deleteMany({ where: { courseOffering: { subjectId: { in: ids } } } }),
    prisma.studentEnrollment.deleteMany({ where: { courseOffering: { subjectId: { in: ids } } } }),
    prisma.facultyAssignment.deleteMany({ where: { courseOffering: { subjectId: { in: ids } } } }),
    prisma.courseOffering.deleteMany({ where: { subjectId: { in: ids } } }),
    prisma.subject.deleteMany({ where: { id: { in: ids } } }),
  ]);

  console.log('Done! Only IT Sem 1 subjects remain.');
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (err) => { console.error(err); await prisma.$disconnect(); process.exit(1); });

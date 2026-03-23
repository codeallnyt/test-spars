import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log("Clearing all students...")
  // We must delete dependent tables first due to foreign key constraints
  await prisma.studentMark.deleteMany()
  await prisma.attendanceEntry.deleteMany()
  await prisma.backlogRecord.deleteMany()
  await prisma.studentEnrollment.deleteMany()
  await prisma.student.deleteMany()
  console.log("✅ Successfully cleared all students from the database!")
}

main().catch(e => {
  console.error(e)
  process.exit(1)
}).finally(() => {
  prisma.$disconnect()
})

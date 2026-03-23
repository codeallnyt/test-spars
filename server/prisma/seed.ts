import bcrypt from "bcrypt";
import {
  Grade,
  Prisma,
  ProgramType,
  Role,
  StudentStatus,
  SubjectType,
} from "@prisma/client";

import { prisma } from "../src/utils/prisma.js";

const PROGRAM_IDS = {
  "B.Tech": "11111111-1111-1111-1111-111111111111",
  "B.Arch": "22222222-2222-2222-2222-222222222222",
  MCA: "33333333-3333-3333-3333-333333333333",
  "M.Tech": "44444444-4444-4444-4444-444444444444",
  "M.Sc": "55555555-5555-5555-5555-555555555555",
  MBA: "66666666-6666-6666-6666-666666666666",
} as const;

const decimal = (value: number) => new Prisma.Decimal(value.toString());

const parseLtp = (ltp: string) => {
  const [lectureHours, tutorialHours, practicalHours] = ltp
    .split("-")
    .map((part) => Number(part));

  if ([lectureHours, tutorialHours, practicalHours].some(Number.isNaN)) {
    throw new Error(`Invalid LTP format: ${ltp}`);
  }

  return { lectureHours, tutorialHours, practicalHours };
};

async function upsertProgramSeed(input: {
  id: string;
  name: string;
  type: ProgramType;
  totalSemesters: number;
}) {
  const existing = await prisma.program.findFirst({
    where: {
      name: input.name,
    },
    orderBy: {
      createdAt: "asc",
    },
  });

  if (existing) {
    return prisma.program.update({
      where: { id: existing.id },
      data: {
        name: input.name,
        type: input.type,
        totalSemesters: input.totalSemesters,
        isActive: true,
        deletedAt: null,
      },
    });
  }

  return prisma.program.create({
    data: {
      id: input.id,
      name: input.name,
      type: input.type,
      totalSemesters: input.totalSemesters,
      isActive: true,
    },
  });
}

async function upsertCourseOfferingSeed(input: {
  subjectId: string;
  branchId: string;
  semesterNumber: number;
  academicYearId: string;
  section: string | null;
}) {
  const existing = await prisma.courseOffering.findFirst({
    where: {
      subjectId: input.subjectId,
      branchId: input.branchId,
      semesterNumber: input.semesterNumber,
      academicYearId: input.academicYearId,
      section: input.section,
    },
    orderBy: {
      createdAt: "asc",
    },
  });

  if (existing) {
    return prisma.courseOffering.update({
      where: { id: existing.id },
      data: {
        isMarksLocked: false,
        isSetupLocked: false,
        deletedAt: null,
      },
    });
  }

  return prisma.courseOffering.create({
    data: input,
  });
}

async function main() {
  console.log("Starting SPARS seed");

  console.log("1. Seeding users");
  const userSeeds = [
    {
      email: "superadmin@spars.local",
      password: "SuperAdmin@1234",
      role: Role.SUPER_ADMIN,
    },
    {
      email: "admin@spars.local",
      password: "Admin@1234",
      role: Role.ADMIN,
    },
    {
      email: "teacher@spars.local",
      password: "Teacher@1234",
      role: Role.FACULTY,
    },
  ] as const;

  const usersByEmail = new Map<string, { id: string; email: string }>();

  for (const userSeed of userSeeds) {
    const passwordHash = await bcrypt.hash(userSeed.password, 12);

    const user = await prisma.user.upsert({
      where: { email: userSeed.email },
      update: {
        passwordHash,
        role: userSeed.role,
        isActive: true,
        deletedAt: null,
      },
      create: {
        email: userSeed.email,
        passwordHash,
        role: userSeed.role,
        isActive: true,
      },
    });

    usersByEmail.set(user.email, user);
  }

  console.log("2. Seeding grade configs");
  const gradeConfigSeeds = [
    {
      grade: Grade.O,
      qualification: "Outstanding",
      minScore: 91,
      maxScore: 100,
      gradePoint: 10,
      isAdminOnly: false,
    },
    {
      grade: Grade.A,
      qualification: "Excellent",
      minScore: 81,
      maxScore: 90,
      gradePoint: 9,
      isAdminOnly: false,
    },
    {
      grade: Grade.B,
      qualification: "Very Good",
      minScore: 71,
      maxScore: 80,
      gradePoint: 8,
      isAdminOnly: false,
    },
    {
      grade: Grade.C,
      qualification: "Good",
      minScore: 61,
      maxScore: 70,
      gradePoint: 7,
      isAdminOnly: false,
    },
    {
      grade: Grade.D,
      qualification: "Average",
      minScore: 51,
      maxScore: 60,
      gradePoint: 6,
      isAdminOnly: false,
    },
    {
      grade: Grade.P,
      qualification: "Pass",
      minScore: 35,
      maxScore: 50,
      gradePoint: 5,
      isAdminOnly: false,
    },
    {
      grade: Grade.F,
      qualification: "Fail",
      minScore: 0,
      maxScore: 34,
      gradePoint: 2,
      isAdminOnly: false,
    },
    {
      grade: Grade.M,
      qualification: "Medical",
      minScore: null,
      maxScore: null,
      gradePoint: 0,
      isAdminOnly: true,
    },
    {
      grade: Grade.S,
      qualification: "Satisfactory",
      minScore: null,
      maxScore: null,
      gradePoint: 0,
      isAdminOnly: true,
    },
    {
      grade: Grade.T,
      qualification: "Transferred",
      minScore: null,
      maxScore: null,
      gradePoint: 0,
      isAdminOnly: true,
    },
    {
      grade: Grade.R,
      qualification: "Re-registered",
      minScore: null,
      maxScore: null,
      gradePoint: 0,
      isAdminOnly: true,
    },
  ] as const;

  for (const gradeConfigSeed of gradeConfigSeeds) {
    await prisma.gradeConfig.upsert({
      where: { grade: gradeConfigSeed.grade },
      update: {
        qualification: gradeConfigSeed.qualification,
        minScore: gradeConfigSeed.minScore,
        maxScore: gradeConfigSeed.maxScore,
        gradePoint: gradeConfigSeed.gradePoint,
        isAdminOnly: gradeConfigSeed.isAdminOnly,
      },
      create: gradeConfigSeed,
    });
  }

  console.log("3. Seeding attainment configs");
  const attainmentConfigSeeds = [
    {
      level: 1,
      studentPercentageThreshold: 60,
      scorePercentageThreshold: 50,
    },
    {
      level: 2,
      studentPercentageThreshold: 65,
      scorePercentageThreshold: 50,
    },
    {
      level: 3,
      studentPercentageThreshold: 70,
      scorePercentageThreshold: 50,
    },
  ] as const;

  for (const attainmentConfigSeed of attainmentConfigSeeds) {
    await prisma.attainmentConfig.upsert({
      where: { level: attainmentConfigSeed.level },
      update: {
        studentPercentageThreshold:
          attainmentConfigSeed.studentPercentageThreshold,
        scorePercentageThreshold: attainmentConfigSeed.scorePercentageThreshold,
      },
      create: attainmentConfigSeed,
    });
  }

  console.log("4. Seeding programs");
  const programSeeds = [
    {
      id: PROGRAM_IDS["B.Tech"],
      name: "B.Tech",
      type: ProgramType.UG,
      totalSemesters: 8,
    },
    {
      id: PROGRAM_IDS["B.Arch"],
      name: "B.Arch",
      type: ProgramType.UG,
      totalSemesters: 10,
    },
    {
      id: PROGRAM_IDS.MCA,
      name: "MCA",
      type: ProgramType.PG,
      totalSemesters: 4,
    },
    {
      id: PROGRAM_IDS["M.Tech"],
      name: "M.Tech",
      type: ProgramType.PG,
      totalSemesters: 4,
    },
    {
      id: PROGRAM_IDS["M.Sc"],
      name: "M.Sc",
      type: ProgramType.PG,
      totalSemesters: 4,
    },
    {
      id: PROGRAM_IDS.MBA,
      name: "MBA",
      type: ProgramType.PG,
      totalSemesters: 4,
    },
  ] as const;

  const programsByName = new Map<string, { id: string }>();

  for (const programSeed of programSeeds) {
    const program = await upsertProgramSeed(programSeed);

    programsByName.set(program.name, program);
  }

  console.log("5. Seeding branches");
  const bTechProgram = programsByName.get("B.Tech");

  if (!bTechProgram) {
    throw new Error("B.Tech program was not created");
  }

  const branchSeeds = [
    { code: "CSE", name: "Computer Science & Engineering" },
    { code: "CSE-AI", name: "CSE (Artificial Intelligence & Machine Learning)" },
    { code: "IT", name: "Information Technology" },
    { code: "EE", name: "Electrical Engineering" },
    { code: "ECE", name: "Electronics & Communication Engineering" },
    { code: "CIVIL", name: "Civil Engineering" },
    { code: "MECH", name: "Mechanical Engineering" },
    { code: "TEXT", name: "Textile Engineering" },
    { code: "BT", name: "Biotechnology" },
    { code: "RAI", name: "Robotics & Artificial Intelligence" },
  ] as const;

  const branchesByCode = new Map<string, { id: string }>();

  for (const branchSeed of branchSeeds) {
    const branch = await prisma.branch.upsert({
      where: {
        programId_code: {
          programId: bTechProgram.id,
          code: branchSeed.code,
        },
      },
      update: {
        name: branchSeed.name,
        isActive: true,
        deletedAt: null,
      },
      create: {
        programId: bTechProgram.id,
        name: branchSeed.name,
        code: branchSeed.code,
        isActive: true,
      },
    });

    branchesByCode.set(branch.code, branch);
  }

  console.log("5b. Seeding M.Tech branches");
  const mTechProgram = programsByName.get("M.Tech");

  if (!mTechProgram) {
    throw new Error("M.Tech program was not created");
  }

  const mTechBranchSeeds = [
    { code: "CSE", name: "Computer Science & Engineering" },
    { code: "EE", name: "Electrical Engineering" },
    { code: "ECE", name: "Electronics & Communication" },
    { code: "MECH", name: "Mechanical Engineering" },
  ] as const;

  for (const branchSeed of mTechBranchSeeds) {
    await prisma.branch.upsert({
      where: {
        programId_code: {
          programId: mTechProgram.id,
          code: branchSeed.code,
        },
      },
      update: {
        name: branchSeed.name,
        isActive: true,
        deletedAt: null,
      },
      create: {
        programId: mTechProgram.id,
        name: branchSeed.name,
        code: branchSeed.code,
        isActive: true,
      },
    });
  }

  console.log("6. Seeding academic year");
  const academicYear = await prisma.academicYear.upsert({
    where: { label: "2024-25" },
    update: {
      startYear: 2024,
      endYear: 2025,
    },
    create: {
      label: "2024-25",
      startYear: 2024,
      endYear: 2025,
    },
  });

  console.log("7. Seeding subjects");
  const subjectSeeds = [
    {
      code: "IT1101",
      name: "Mathematics I",
      ltp: "3-1-0",
      credits: 4,
      type: SubjectType.THEORY,
    },
    {
      code: "IT1102",
      name: "Physics",
      ltp: "3-1-0",
      credits: 4,
      type: SubjectType.THEORY,
    },
    {
      code: "IT1103",
      name: "Introduction to Computing",
      ltp: "3-0-0",
      credits: 3,
      type: SubjectType.THEORY,
    },
    {
      code: "IT1104",
      name: "Engineering Mechanics",
      ltp: "3-1-0",
      credits: 4,
      type: SubjectType.THEORY,
    },
    {
      code: "IT1105",
      name: "Basic Electrical & Electronics Engineering",
      ltp: "3-0-0",
      credits: 3,
      type: SubjectType.THEORY,
    },
    {
      code: "IT1106",
      name: "Communication Skills",
      ltp: "2-0-0",
      credits: 2,
      type: SubjectType.THEORY,
    },
  ] as const;

  const subjectsByCode = new Map<string, { id: string }>();

  for (const subjectSeed of subjectSeeds) {
    const { lectureHours, tutorialHours, practicalHours } = parseLtp(
      subjectSeed.ltp,
    );

    const subject = await prisma.subject.upsert({
      where: { code: subjectSeed.code },
      update: {
        name: subjectSeed.name,
        type: subjectSeed.type,
        lectureHours,
        tutorialHours,
        practicalHours,
        credits: decimal(subjectSeed.credits),
        deletedAt: null,
      },
      create: {
        code: subjectSeed.code,
        name: subjectSeed.name,
        type: subjectSeed.type,
        lectureHours,
        tutorialHours,
        practicalHours,
        credits: decimal(subjectSeed.credits),
      },
    });

    subjectsByCode.set(subject.code, subject);
  }

  console.log("8. Seeding course offerings");
  const itBranch = branchesByCode.get("IT");
  const teacherUser = usersByEmail.get("teacher@spars.local");

  if (!itBranch) {
    throw new Error("IT branch was not created");
  }

  if (!teacherUser) {
    throw new Error("Teacher user was not created");
  }

  const courseOfferingSeeds = [
    "IT1101",
    "IT1102",
    "IT1103",
    "IT1104",
    "IT1105",
    "IT1106",
  ] as const;

  const offeringsBySubjectCode = new Map<string, { id: string }>();

  for (const subjectCode of courseOfferingSeeds) {
    const subject = subjectsByCode.get(subjectCode);

    if (!subject) {
      throw new Error(`Subject ${subjectCode} was not created`);
    }

    const offering = await upsertCourseOfferingSeed({
      subjectId: subject.id,
      branchId: itBranch.id,
      semesterNumber: 1,
      academicYearId: academicYear.id,
      section: null,
    });

    offeringsBySubjectCode.set(subjectCode, offering);

    await prisma.facultyAssignment.upsert({
      where: {
        courseOfferingId_userId: {
          courseOfferingId: offering.id,
          userId: teacherUser.id,
        },
      },
      update: {},
      create: {
        courseOfferingId: offering.id,
        userId: teacherUser.id,
      },
    });
  }

  console.log("9. Skipped seeding default students per request");

  console.log("10. Seeding CO definitions");
  const it1101Offering = offeringsBySubjectCode.get("IT1101");

  if (!it1101Offering) {
    throw new Error("IT1101 offering was not created");
  }

  const coDefinitionSeeds = [
    {
      coNumber: 1,
      label: "CO1",
      description: "Apply fundamental principles of data analytics",
    },
    {
      coNumber: 2,
      label: "CO2",
      description: "Use statistical methods for analysis",
    },
    {
      coNumber: 3,
      label: "CO3",
      description: "Implement machine learning models",
    },
    {
      coNumber: 4,
      label: "CO4",
      description: "Evaluate model performance using metrics",
    },
    {
      coNumber: 5,
      label: "CO5",
      description: "Apply deep learning to unstructured data",
    },
  ] as const;

  for (const coDefinitionSeed of coDefinitionSeeds) {
    await prisma.coDefinition.upsert({
      where: {
        courseOfferingId_coNumber: {
          courseOfferingId: it1101Offering.id,
          coNumber: coDefinitionSeed.coNumber,
        },
      },
      update: {
        label: coDefinitionSeed.label,
        description: coDefinitionSeed.description,
      },
      create: {
        courseOfferingId: it1101Offering.id,
        coNumber: coDefinitionSeed.coNumber,
        label: coDefinitionSeed.label,
        description: coDefinitionSeed.description,
      },
    });
  }

  console.log("Seed complete");
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });

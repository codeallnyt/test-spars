import { Request, Response } from "express";
import { prisma } from "../utils/prisma.js";
import { ExamComponent } from "@prisma/client";

// ── helpers ────────────────────────────────────────────────────────────────

const COMP_MAP: Record<string, ExamComponent> = {
  mid: "MID_SEM",
  end: "END_SEM",
  quiz: "QUIZ",
  asn: "ASSIGNMENT",
  att: "ATTENDANCE",
};

function compEnum(s: string): ExamComponent | null {
  return COMP_MAP[s] ?? null;
}

// ── GET /offerings/:id/setup/:comp ─────────────────────────────────────────

export async function getSetup(req: Request, res: Response) {
  const { id, comp } = req.params;

  const component = compEnum(comp);
  if (!component) return res.status(400).json({ error: "INVALID_COMPONENT" });

  const offering = await prisma.courseOffering.findUnique({
    where: { id },
    include: {
      subject: { select: { code: true, name: true, type: true } },
      branch: { select: { code: true } },
    },
  });
  if (!offering) return res.status(404).json({ error: "OFFERING_NOT_FOUND" });

  // Lab / Activity subjects have no question setup
  if (offering.subject.type === "LAB" || offering.subject.type === "ACTIVITY") {
    return res.json({
      requiresSetup: false,
      type: offering.subject.type,
      message: "Lab subjects use direct marks entry",
    });
  }

  // Attendance has no question setup
  if (component === "ATTENDANCE") {
    const cos = await prisma.coDefinition.findMany({
      where: { courseOfferingId: id },
      orderBy: { coNumber: "asc" },
    });
    return res.json({
      isStructureLocked: false,
      requiresSetup: false,
      cos: cos.map((c) => ({ id: c.id, label: c.label, desc: c.description ?? "" })),
      questions: [],
      offering: {
        courseCode: offering.subject.code,
        branch: offering.branch.code,
        sem: offering.semesterNumber,
      },
    });
  }

  // Find or create ExamSetup
  let setup = await prisma.examSetup.findUnique({
    where: { courseOfferingId_component: { courseOfferingId: id, component } },
    include: {
      questions: {
        include: { coDefinition: { select: { id: true, label: true } } },
        orderBy: { questionOrder: "asc" },
      },
    },
  });

  const cos = await prisma.coDefinition.findMany({
    where: { courseOfferingId: id },
    orderBy: { coNumber: "asc" },
  });

  if (!setup) {
    setup = await prisma.examSetup.create({
      data: { courseOfferingId: id, component },
      include: {
        questions: {
          include: { coDefinition: { select: { id: true, label: true } } },
          orderBy: { questionOrder: "asc" },
        },
      },
    });
  }

  return res.json({
    isStructureLocked: setup.isStructureLocked,
    cos: cos.map((c) => ({ id: c.id, label: c.label, desc: c.description ?? "" })),
    questions: setup.questions.map((q) => ({
      id: q.id,
      label: q.label,
      maxMarks: Number(q.maxMarks),
      coId: q.coDefinitionId,
      section: q.section,
      groupNumber: q.groupNumber,
    })),
    offering: {
      courseCode: offering.subject.code,
      branch: offering.branch.code,
      sem: offering.semesterNumber,
    },
  });
}

// ── POST /offerings/:id/setup/:comp ───────────────────────────────────────

export async function saveSetup(req: Request, res: Response) {
  const { id, comp } = req.params;
  const { questions } = req.body as {
    questions: Array<{
      label: string;
      maxMarks: number;
      coId: string;
      section?: string | null;
      groupNumber?: number | null;
    }>;
  };

  const component = compEnum(comp);
  if (!component) return res.status(400).json({ error: "INVALID_COMPONENT" });
  if (component === "ATTENDANCE") return res.status(400).json({ error: "ATT_NO_SETUP_REQUIRED" });

  const offering = await prisma.courseOffering.findUnique({
    where: { id },
    include: { subject: { select: { type: true } } },
  });
  if (!offering) return res.status(404).json({ error: "OFFERING_NOT_FOUND" });
  if (offering.subject.type === "LAB" || offering.subject.type === "ACTIVITY") {
    return res.status(400).json({ error: "LAB_NO_SETUP_REQUIRED" });
  }

  // Find or create the ExamSetup
  let setup = await prisma.examSetup.findUnique({
    where: { courseOfferingId_component: { courseOfferingId: id, component } },
  });

  if (setup?.isStructureLocked) {
    return res.status(423).json({ error: "STRUCTURE_LOCKED", message: "Marks already entered — structure is locked" });
  }

  if (!setup) {
    setup = await prisma.examSetup.create({ data: { courseOfferingId: id, component } });
  }

  // Replace all questions in a transaction
  await prisma.$transaction(async (tx) => {
    await tx.examQuestion.deleteMany({ where: { examSetupId: setup!.id } });
    await tx.examQuestion.createMany({
      data: questions.map((q, i) => ({
        examSetupId: setup!.id,
        coDefinitionId: q.coId,
        label: q.label,
        maxMarks: q.maxMarks,
        section: (q.section === "A" ? "A" : q.section === "B" ? "B" : null) as any,
        groupNumber: q.groupNumber ?? null,
        questionOrder: i,
      })),
    });
  });

  return res.json({ success: true });
}

// ── POST /offerings/:id/setup/:comp/unlock ─────────────────────────────────

export async function unlockSetup(req: Request, res: Response) {
  const { id, comp } = req.params;
  const component = compEnum(comp);
  if (!component) return res.status(400).json({ error: "INVALID_COMPONENT" });

  const setup = await prisma.examSetup.findUnique({
    where: { courseOfferingId_component: { courseOfferingId: id, component } },
  });
  if (!setup) return res.status(404).json({ error: "SETUP_NOT_FOUND" });

  await prisma.examSetup.update({ where: { id: setup.id }, data: { isStructureLocked: false } });
  return res.json({ success: true });
}

// ── GET /offerings/:id/enrolled ────────────────────────────────────────────

export async function getEnrolledStudents(req: Request, res: Response) {
  const { id } = req.params;
  const enrollments = await prisma.studentEnrollment.findMany({
    where: { courseOfferingId: id },
    include: { student: { select: { id: true, registrationNumber: true, name: true } } },
    orderBy: { student: { registrationNumber: "asc" } },
  });
  return res.json({ students: enrollments.map((e) => e.student) });
}

// ── GET /offerings/:id/marks/:comp ─────────────────────────────────────────

export async function getMarks(req: Request, res: Response) {
  const { id, comp } = req.params;
  const component = compEnum(comp);
  if (!component) return res.status(400).json({ error: "INVALID_COMPONENT" });

  // Attendance special case
  if (component === "ATTENDANCE") {
    const entries = await prisma.attendanceEntry.findMany({
      where: { courseOfferingId: id },
    });
    const marks: Record<string, { score: number }> = {};
    for (const e of entries) {
      marks[e.studentId] = { score: Number(e.score) };
    }
    return res.json({ marks });
  }

  const setup = await prisma.examSetup.findUnique({
    where: { courseOfferingId_component: { courseOfferingId: id, component } },
    include: { questions: { select: { id: true } } },
  });

  if (!setup || setup.questions.length === 0) return res.json({ marks: {} });

  const questionIds = setup.questions.map((q) => q.id);

  // Get all enrollments for this offering
  const enrollments = await prisma.studentEnrollment.findMany({
    where: { courseOfferingId: id },
    select: { studentId: true },
  });
  const studentIds = enrollments.map((e) => e.studentId);

  const allMarks = await prisma.studentMark.findMany({
    where: { examQuestionId: { in: questionIds }, studentId: { in: studentIds } },
  });

  // Build matrix: { [studentId]: { [questionId]: number | null } }
  const matrix: Record<string, Record<string, number | null>> = {};
  for (const sid of studentIds) {
    matrix[sid] = {};
    for (const qid of questionIds) matrix[sid][qid] = null;
  }
  for (const m of allMarks) {
    matrix[m.studentId][m.examQuestionId] = m.marksObtained !== null ? Number(m.marksObtained) : null;
  }

  return res.json({ marks: matrix });
}

// ── GET /offerings/:id/marks/:comp/student/:sid ────────────────────────────

export async function getStudentMarks(req: Request, res: Response) {
  const { id, comp, sid } = req.params;
  const component = compEnum(comp);
  if (!component) return res.status(400).json({ error: "INVALID_COMPONENT" });

  if (component === "ATTENDANCE") {
    const entry = await prisma.attendanceEntry.findUnique({
      where: { studentId_courseOfferingId: { studentId: sid, courseOfferingId: id } },
    });
    return res.json({ marks: { score: entry ? Number(entry.score) : null } });
  }

  const setup = await prisma.examSetup.findUnique({
    where: { courseOfferingId_component: { courseOfferingId: id, component } },
    include: { questions: { select: { id: true } } },
  });

  if (!setup) return res.json({ marks: {} });

  const marksRows = await prisma.studentMark.findMany({
    where: { studentId: sid, examQuestionId: { in: setup.questions.map((q) => q.id) } },
  });

  const marks: Record<string, number | null> = {};
  for (const q of setup.questions) marks[q.id] = null;
  for (const m of marksRows) {
    marks[m.examQuestionId] = m.marksObtained !== null ? Number(m.marksObtained) : null;
  }

  return res.json({ marks });
}

// ── PUT /offerings/:id/marks/:comp/student/:sid ────────────────────────────

export async function saveStudentMarks(req: Request, res: Response) {
  const { id, comp, sid } = req.params;
  const component = compEnum(comp);
  if (!component) return res.status(400).json({ error: "INVALID_COMPONENT" });

  // Check if offering is marks-locked
  const offering = await prisma.courseOffering.findUnique({
    where: { id },
    select: { isMarksLocked: true },
  });
  if (!offering) return res.status(404).json({ error: "OFFERING_NOT_FOUND" });
  if (offering.isMarksLocked) return res.status(403).json({ error: "MARKS_LOCKED" });

  // ATTENDANCE special case
  if (component === "ATTENDANCE") {
    const { attendanceScore } = req.body as { attendanceScore: number };
    if (typeof attendanceScore !== "number") {
      return res.status(400).json({ error: "INVALID_ATTENDANCE_SCORE" });
    }
    await prisma.attendanceEntry.upsert({
      where: { studentId_courseOfferingId: { studentId: sid, courseOfferingId: id } },
      update: { score: attendanceScore },
      create: { studentId: sid, courseOfferingId: id, score: attendanceScore },
    });
    return res.json({ success: true });
  }

  const { marks } = req.body as { marks: Record<string, number | null> };
  if (!marks || typeof marks !== "object") {
    return res.status(400).json({ error: "INVALID_MARKS_PAYLOAD" });
  }

  const setup = await prisma.examSetup.findUnique({
    where: { courseOfferingId_component: { courseOfferingId: id, component } },
  });
  if (!setup) return res.status(404).json({ error: "SETUP_NOT_FOUND" });

  // Upsert each mark
  await prisma.$transaction(
    Object.entries(marks).map(([questionId, value]) =>
      prisma.studentMark.upsert({
        where: { studentId_examQuestionId: { studentId: sid, examQuestionId: questionId } },
        update: { marksObtained: value },
        create: { studentId: sid, examQuestionId: questionId, marksObtained: value },
      }),
    ),
  );

  // Auto-lock structure after first mark entry
  if (!setup.isStructureLocked) {
    const anyMark = await prisma.studentMark.findFirst({
      where: { examQuestion: { examSetupId: setup.id } },
    });
    if (anyMark) {
      await prisma.examSetup.update({ where: { id: setup.id }, data: { isStructureLocked: true } });
    }
  }

  return res.json({ success: true });
}

// ── PUT /offerings/:id/marks/:comp/question/:qid ───────────────────────────

export async function saveQuestionMarks(req: Request, res: Response) {
  const { id, comp, qid } = req.params;
  const component = compEnum(comp);
  if (!component) return res.status(400).json({ error: "INVALID_COMPONENT" });

  const offering = await prisma.courseOffering.findUnique({
    where: { id },
    select: { isMarksLocked: true },
  });
  if (!offering) return res.status(404).json({ error: "OFFERING_NOT_FOUND" });
  if (offering.isMarksLocked) return res.status(403).json({ error: "MARKS_LOCKED" });

  const { marks } = req.body as { marks: Record<string, number | null> };

  const setup = await prisma.examSetup.findUnique({
    where: { courseOfferingId_component: { courseOfferingId: id, component } },
  });
  if (!setup) return res.status(404).json({ error: "SETUP_NOT_FOUND" });

  await prisma.$transaction(
    Object.entries(marks).map(([sid, value]) =>
      prisma.studentMark.upsert({
        where: { studentId_examQuestionId: { studentId: sid, examQuestionId: qid } },
        update: { marksObtained: value },
        create: { studentId: sid, examQuestionId: qid, marksObtained: value },
      }),
    ),
  );

  if (!setup.isStructureLocked) {
    const anyMark = await prisma.studentMark.findFirst({
      where: { examQuestion: { examSetupId: setup.id } },
    });
    if (anyMark) {
      await prisma.examSetup.update({ where: { id: setup.id }, data: { isStructureLocked: true } });
    }
  }

  return res.json({ success: true });
}

import { Request, Response } from "express";
import * as XLSX from "xlsx";
import { prisma } from "../utils/prisma.js";
import { ExamComponent } from "@prisma/client";

const COMP_MAP: Record<string, ExamComponent> = {
  mid: "MID_SEM",
  end: "END_SEM",
  quiz: "QUIZ",
  asn: "ASSIGNMENT",
  att: "ATTENDANCE",
};

const COMP_LABEL: Record<string, string> = {
  MID_SEM: "MID SEMESTER",
  END_SEM: "END SEM",
  QUIZ: "QUIZ TEST",
  ASSIGNMENT: "ASSIGNMENT",
  ATTENDANCE: "ATTENDANCE",
};

// ── Build a single component sheet ─────────────────────────────────────────

async function buildComponentSheet(
  offeringId: string,
  component: ExamComponent,
  attainmentThresholds: { level: number; studentPercentageThreshold: number }[],
) {
  const offering = await prisma.courseOffering.findUnique({
    where: { id: offeringId },
    include: {
      subject: { select: { code: true, name: true } },
      branch: { select: { code: true } },
      academicYear: { select: { label: true } },
    },
  });
  if (!offering) throw new Error("Offering not found");

  // Get enrolled students
  const enrollments = await prisma.studentEnrollment.findMany({
    where: { courseOfferingId: offeringId },
    include: { student: { select: { id: true, registrationNumber: true, name: true } } },
    orderBy: { student: { registrationNumber: "asc" } },
  });
  const students = enrollments.map((e) => e.student);

  // Get CO definitions
  const coDefinitions = await prisma.coDefinition.findMany({
    where: { courseOfferingId: offeringId },
    orderBy: { coNumber: "asc" },
  });

  // ----- ATTENDANCE special case -----
  if (component === "ATTENDANCE") {
    const attendanceEntries = await prisma.attendanceEntry.findMany({
      where: { courseOfferingId: offeringId },
    });
    const attMap: Record<string, number> = {};
    for (const e of attendanceEntries) attMap[e.studentId] = Number(e.score);

    const coLabels = coDefinitions.map((c) => c.label);
    const wsData: any[][] = [];
    // Header
    wsData.push(["RegNo", "SubjectCode", "Attendance(5)", ...coLabels, "Total"]);
    for (const s of students) {
      const score = attMap[s.id] ?? null;
      wsData.push([s.registrationNumber, offering.subject.code, score, ...coLabels.map(() => ""), score]);
    }
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    return ws;
  }

  // ----- Regular components -----
  const setup = await prisma.examSetup.findUnique({
    where: { courseOfferingId_component: { courseOfferingId: offeringId, component } },
    include: {
      questions: {
        include: { coDefinition: { select: { id: true, label: true } } },
        orderBy: { questionOrder: "asc" },
      },
    },
  });

  const questions = setup?.questions ?? [];
  const coLabels = coDefinitions.map((c) => c.label);
  const qIds = questions.map((q) => q.id);

  // Load all marks
  const marksRows = await prisma.studentMark.findMany({
    where: { examQuestionId: { in: qIds }, studentId: { in: students.map((s) => s.id) } },
  });
  // Build matrix
  const marksMatrix: Record<string, Record<string, number | null>> = {};
  for (const s of students) {
    marksMatrix[s.id] = {};
    for (const q of questions) marksMatrix[s.id][q.id] = null;
  }
  for (const m of marksRows) {
    marksMatrix[m.studentId][m.examQuestionId] = m.marksObtained !== null ? Number(m.marksObtained) : null;
  }

  // CO max marks per CO label
  const coMaxMap: Record<string, number> = {};
  for (const co of coDefinitions) coMaxMap[co.label] = 0;
  for (const q of questions) {
    const coLabel = q.coDefinition.label;
    coMaxMap[coLabel] = (coMaxMap[coLabel] ?? 0) + Number(q.maxMarks);
  }
  const totalMax = questions.reduce((a, q) => a + Number(q.maxMarks), 0);

  // Build AOA (array of arrays) for the sheet ---
  const aoa: any[][] = [];

  // Rows 1-5: attainment legend block
  aoa.push(["", "", "Attainment Level", "Description"]);
  aoa.push(["", "", 1, "60% Students Scored more than 50%"]);
  aoa.push(["", "", 2, "65% Students Scored more than 50%"]);
  aoa.push(["", "", 3, "70% Students Scored more than 50%"]);
  aoa.push(["all questions are compulsory"]);

  // Row 6: QNo header
  aoa.push(["RegNo", "SubjectCode", "QNo", ...questions.map((q) => q.label), "Mark Analysis", ...coLabels, "Total"]);

  // Row 7: CO mapping row
  aoa.push(["", "", "CO", ...questions.map((q) => q.coDefinition.label), "", ...coLabels.map(() => ""), ""]);

  // Row 8: Max marks row
  aoa.push([
    "",
    "",
    `Mark(${totalMax})`,
    ...questions.map((q) => Number(q.maxMarks)),
    "",
    ...coLabels.map((co) => coMaxMap[co] ?? 0),
    totalMax,
  ]);

  // Student data rows
  const coTotalsPerStudent: Record<string, Record<string, number>> = {};
  for (const s of students) {
    const sm = marksMatrix[s.id];
    const coTotals: Record<string, number> = {};
    for (const co of coDefinitions) coTotals[co.label] = 0;
    for (const q of questions) {
      const v = sm[q.id];
      if (v !== null && v !== undefined) coTotals[q.coDefinition.label] += v;
    }
    coTotalsPerStudent[s.id] = coTotals;
    const rowTotal = Object.values(coTotals).reduce((a, b) => a + b, 0);
    aoa.push([
      s.registrationNumber,
      offering.subject.code,
      s.name,
      ...questions.map((q) => {
        const v = sm[q.id];
        return v === null || v === undefined ? undefined : v; // blank for null
      }),
      "",
      ...coLabels.map((co) => coTotals[co] ?? 0),
      rowTotal,
    ]);
  }

  // Bottom 3 rows: attainment
  const n = students.length;
  const L3 = attainmentThresholds.find((t) => t.level === 3)?.studentPercentageThreshold ?? 70;
  const L2 = attainmentThresholds.find((t) => t.level === 2)?.studentPercentageThreshold ?? 65;
  const L1 = attainmentThresholds.find((t) => t.level === 1)?.studentPercentageThreshold ?? 60;

  const countRow: any[] = ["No of Students Scored more than 50% in relevant CO", "", ""];
  const pctRow: any[] = ["Percentage of Students Scored more than 50% in relevant CO", "", ""];
  const levelRow: any[] = ["Level achieved", "", ""];

  // Fill question columns first (empty)
  for (let i = 0; i < questions.length + 1; i++) {
    countRow.push("");
    pctRow.push("");
    levelRow.push("");
  }

  for (const coLabel of coLabels) {
    const coMax = coMaxMap[coLabel] ?? 0;
    const threshold = coMax * 0.5;
    const above = students.filter((s) => (coTotalsPerStudent[s.id]?.[coLabel] ?? 0) > threshold).length;
    const pct = n > 0 ? (above / n) * 100 : 0;
    const level = pct >= L3 ? 3 : pct >= L2 ? 2 : pct >= L1 ? 1 : 0;
    countRow.push(above);
    pctRow.push(Math.round(pct * 1000) / 1000); // 3 decimal places
    levelRow.push(level);
  }
  countRow.push("");
  pctRow.push("");
  levelRow.push("");

  aoa.push(countRow);
  aoa.push(pctRow);
  aoa.push(levelRow);

  const ws = XLSX.utils.aoa_to_sheet(aoa);

  // Apply column widths
  ws["!cols"] = [
    { wch: 14 }, // RegNo
    { wch: 12 }, // SubjectCode
    { wch: 16 }, // Name / QNo
    ...questions.map(() => ({ wch: 7 })),
    { wch: 14 }, // Mark Analysis
    ...coLabels.map(() => ({ wch: 9 })),
    { wch: 8 }, // Total
  ];

  return ws;
}

// ── GET /offerings/:id/export ──────────────────────────────────────────────

export async function exportOffering(req: Request, res: Response) {
  const { id } = req.params;

  const offering = await prisma.courseOffering.findUnique({
    where: { id },
    include: {
      subject: { select: { code: true, name: true } },
      branch: { select: { code: true } },
      academicYear: { select: { label: true } },
    },
  });
  if (!offering) return res.status(404).json({ error: "OFFERING_NOT_FOUND" });

  const attainmentThresholds = await prisma.attainmentConfig.findMany({ orderBy: { level: "asc" } });

  const wb = XLSX.utils.book_new();
  const components: [string, ExamComponent][] = [
    ["MID SEMESTER", "MID_SEM"],
    ["QUIZ TEST", "QUIZ"],
    ["ASSIGNMENT", "ASSIGNMENT"],
    ["ATTENDANCE", "ATTENDANCE"],
    ["END SEM", "END_SEM"],
  ];

  for (const [sheetName, component] of components) {
    const ws = await buildComponentSheet(id, component, attainmentThresholds);
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
  }

  const subjectName = offering.subject.name.replace(/\s+/g, "-");
  const branchCode = offering.branch.code;
  const year = offering.academicYear?.label ?? "AY";
  const filename = `${subjectName}_${branchCode}__CO-PO Attainment_${year}.xlsx`;

  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  return res.send(buf);
}

// ── GET /offerings/:id/export/:comp ───────────────────────────────────────

export async function exportComponent(req: Request, res: Response) {
  const { id, comp } = req.params;

  const component = COMP_MAP[comp];
  if (!component) return res.status(400).json({ error: "INVALID_COMPONENT" });

  const offering = await prisma.courseOffering.findUnique({
    where: { id },
    include: {
      subject: { select: { code: true, name: true } },
      branch: { select: { code: true } },
      academicYear: { select: { label: true } },
    },
  });
  if (!offering) return res.status(404).json({ error: "OFFERING_NOT_FOUND" });

  const attainmentThresholds = await prisma.attainmentConfig.findMany({ orderBy: { level: "asc" } });
  const ws = await buildComponentSheet(id, component, attainmentThresholds);

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, COMP_LABEL[component] ?? comp.toUpperCase());

  const subjectName = offering.subject.name.replace(/\s+/g, "-");
  const compLabel = (COMP_LABEL[component] ?? comp).replace(/\s+/g, "_");
  const filename = `${subjectName}_${offering.branch.code}_${compLabel}.xlsx`;

  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  return res.send(buf);
}

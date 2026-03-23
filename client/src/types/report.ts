import type { GradeCode } from './marks';

export interface SemesterResult {
  semesterNumber: number;
  sgpa: number;
  credits: number;
  subjects: SubjectResult[];
}

export interface SubjectResult {
  subjectCode: string;
  subjectName: string;
  marksObtained: number;
  totalMax: number;
  grade: GradeCode;
  gradePoint: number;
  credits: number;
}

export interface StudentReport {
  studentId: string;
  cgpa: number | null;
  totalCredits: number;
  completedSemesters: number;
  backlogs: number;
  semesters: SemesterResult[];
}

export interface StudentPerformance {
  studentId: string;
  cgpa: number | null;
  sgpaTrend: Array<{ semester: number; sgpa: number }>;
  backlogs: number;
}

export interface SemesterRankEntry {
  rank: number;
  studentId: string;
  registrationNumber: string;
  name: string;
  sgpa: number;
  grade: GradeCode;
  totalCredits: number;
  isPassed: boolean;
}

export interface SemesterRankingReport {
  branchId: string;
  semesterNumber: number;
  academicYear: string;
  entries: SemesterRankEntry[];
}

export interface BranchReport {
  branchId: string;
  semesters: Array<{
    semesterNumber: number;
    passRate: number;
    avgSGPA: number;
    gradeDistribution: Record<GradeCode, number>;
  }>;
}

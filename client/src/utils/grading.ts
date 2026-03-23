import type { GradeCode } from '../types/marks';

export const GRADE_POINTS: Record<GradeCode, number> = {
  O: 10, A: 9, B: 8, C: 7, D: 6, P: 5,
  F: 2,  M: 0, S: 0, T: 0, R: 0,
};

export function gradeFromScore(total: number): GradeCode {
  if (total >= 91) return 'O';
  if (total >= 81) return 'A';
  if (total >= 71) return 'B';
  if (total >= 61) return 'C';
  if (total >= 51) return 'D';
  if (total >= 35) return 'P';
  return 'F';
}

export function gradePoint(grade: GradeCode): number {
  return GRADE_POINTS[grade] ?? 0;
}

/**
 * Calculate SGPA.
 * @param subjects Array of { gradeCode, credits }
 */
export function calcSGPA(subjects: Array<{ gradeCode: GradeCode; credits: number }>): number {
  let totalPoints = 0;
  let totalCredits = 0;
  for (const { gradeCode, credits } of subjects) {
    totalPoints += gradePoint(gradeCode) * credits;
    totalCredits += credits;
  }
  return totalCredits === 0 ? 0 : parseFloat((totalPoints / totalCredits).toFixed(2));
}

/**
 * Calculate CGPA from all completed semesters.
 * @param semesters Array of { sgpa, credits }
 */
export function calcCGPA(semesters: Array<{ sgpa: number; credits: number }>): number {
  let totalPoints = 0;
  let totalCredits = 0;
  for (const { sgpa, credits } of semesters) {
    totalPoints += sgpa * credits;
    totalCredits += credits;
  }
  return totalCredits === 0 ? 0 : parseFloat((totalPoints / totalCredits).toFixed(2));
}

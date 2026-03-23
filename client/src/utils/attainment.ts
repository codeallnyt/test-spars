import type { ExamQuestion, StudentMark } from '../types/marks';
import type { AttainmentLevel } from '../types/attainment';

/**
 * Compute per-CO totals from a student's marks set.
 * null marksObtained counts as 0 for CO total purposes (per spec).
 */
export function calcCOTotals(
  questions: ExamQuestion[],
  marks: StudentMark[],
): Record<string, number> {
  const totals: Record<string, number> = {};
  for (const q of questions) {
    const m = marks.find((mk) => mk.questionId === q.id);
    const val = m?.marksObtained ?? 0;
    totals[q.coId] = (totals[q.coId] ?? 0) + val;
  }
  return totals;
}

/**
 * Determine attainment level (0-3) from a percentage.
 * Thresholds should come from GET /settings/attainment — defaults used as fallback.
 */
export function attainmentLevel(
  pct: number,
  thresholds = { level1: 60, level2: 65, level3: 70 },
): AttainmentLevel {
  if (pct >= thresholds.level3) return 3;
  if (pct >= thresholds.level2) return 2;
  if (pct >= thresholds.level1) return 1;
  return 0;
}

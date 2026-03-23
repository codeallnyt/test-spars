export type Component = 'MID_SEM' | 'QUIZ' | 'ASSIGNMENT' | 'ATTENDANCE' | 'END_SEM';
export type GradeCode = 'O' | 'A' | 'B' | 'C' | 'D' | 'P' | 'F' | 'M' | 'S' | 'T' | 'R';

// CRITICAL: null = not entered / unattempted (Sec B skip)
//           0    = valid zero score
// NEVER treat null as 0 in calculations.
export interface StudentMark {
  studentId: string;
  questionId: string;
  marksObtained: number | null;
}

export interface ExamQuestion {
  id: string;
  label: string;        // "1(a)", "2(b)" — bracket notation
  coId: string;
  maxMarks: number;
  sectionType: 'SEC_A' | 'SEC_B' | 'FLEX';
  groupNumber: number | null; // for End Sem Sec B groups
  orderIndex: number;
}

export interface ExamSetup {
  offeringId: string;
  component: Component;
  totalMax: number;
  isStructureLocked: boolean;
  questions: ExamQuestion[];
}

export interface SaveStudentMarksDto {
  marks: Array<{ questionId: string; marksObtained: number | null }>;
}

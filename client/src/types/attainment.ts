export type AttainmentLevel = 0 | 1 | 2 | 3;

export interface COAttainmentResult {
  offeringId: string;
  co1Level: AttainmentLevel;
  co2Level: AttainmentLevel;
  co3Level: AttainmentLevel;
  co4Level: AttainmentLevel;
  co5Level: AttainmentLevel;
  overallLevel: AttainmentLevel;
}

export interface BranchAttainmentSummary {
  offeringId: string;
  subjectCode: string;
  subjectName: string;
  branchId: string;
  semesterNumber: number;
  co1Level: AttainmentLevel;
  co2Level: AttainmentLevel;
  co3Level: AttainmentLevel;
  co4Level: AttainmentLevel;
  co5Level: AttainmentLevel;
  overallLevel: AttainmentLevel;
}

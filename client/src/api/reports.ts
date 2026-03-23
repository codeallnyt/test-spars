import api from './client';
import type { StudentReport, SemesterRankingReport, BranchReport } from '../types/report';

export const reportsApi = {
  getStudentReport: (studentId: string) =>
    api.get<StudentReport>(`/reports/student/${studentId}`),

  getSemesterRanking: (branchId: string, semNo: number) =>
    api.get<SemesterRankingReport>(`/reports/semester/${branchId}/${semNo}`),

  getBranchReport: (branchId: string) =>
    api.get<BranchReport>(`/reports/branch/${branchId}`),
};

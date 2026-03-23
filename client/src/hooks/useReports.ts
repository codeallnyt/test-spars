import { useQuery } from '@tanstack/react-query';
import { reportsApi } from '../api/reports';

export function useStudentReport(studentId: string) {
  return useQuery({
    queryKey: ['reports', 'student', studentId],
    queryFn: () => reportsApi.getStudentReport(studentId).then((r) => r.data),
    enabled: !!studentId,
  });
}

export function useSemesterRanking(branchId: string, semNo: number) {
  return useQuery({
    queryKey: ['reports', 'semester', branchId, semNo],
    queryFn: () => reportsApi.getSemesterRanking(branchId, semNo).then((r) => r.data),
    enabled: !!branchId && !!semNo,
  });
}

export function useBranchReport(branchId: string) {
  return useQuery({
    queryKey: ['reports', 'branch', branchId],
    queryFn: () => reportsApi.getBranchReport(branchId).then((r) => r.data),
    enabled: !!branchId,
  });
}

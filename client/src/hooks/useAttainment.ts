import { useQuery } from '@tanstack/react-query';
import { attainmentApi } from '../api/attainment';

export function useAttainment(offeringId: string) {
  return useQuery({
    queryKey: ['attainment', offeringId],
    queryFn: () => attainmentApi.getByOffering(offeringId).then((r) => r.data),
    enabled: !!offeringId,
  });
}

export function useBranchAttainment(branchId: string, semNumber: number) {
  return useQuery({
    queryKey: ['attainment', 'branch', branchId, semNumber],
    queryFn: () =>
      attainmentApi.getByBranchSemester(branchId, semNumber).then((r) => r.data),
    enabled: !!branchId && !!semNumber,
  });
}

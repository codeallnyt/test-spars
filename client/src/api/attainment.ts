import api from './client';
import type { COAttainmentResult, BranchAttainmentSummary } from '../types/attainment';

export const attainmentApi = {
  getByOffering: (offeringId: string) =>
    api.get<COAttainmentResult>(`/attainment/offering/${offeringId}`),

  getByBranchSemester: (branchId: string, semNumber: number) =>
    api.get<BranchAttainmentSummary[]>(
      `/attainment/branch/${branchId}/semester/${semNumber}`,
    ),
};

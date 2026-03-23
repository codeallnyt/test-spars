import api from './client';
import type {
  AssignOfferingFacultyResponse,
  CourseOffering,
  CreateOfferingDto,
  CreateOfferingResponse,
  DeleteOfferingResponse,
  OfferingQueryParams,
  UpdateOfferingLockResponse,
} from '../types/offering';
import type { PaginatedResponse } from '../types/shared';

export const offeringsApi = {
  list: (params?: OfferingQueryParams) =>
    api.get<PaginatedResponse<CourseOffering>>('/offerings', { params }),

  listMine: (params?: OfferingQueryParams) =>
    api.get<PaginatedResponse<CourseOffering>>('/offerings/my', { params }),

  get: (id: string) =>
    api.get<CourseOffering>(`/offerings/${id}`),

  create: (body: CreateOfferingDto) =>
    api.post<CreateOfferingResponse>('/offerings', body),

  assignFaculty: (id: string, userId: string) =>
    api.post<AssignOfferingFacultyResponse>(`/offerings/${id}/assign-faculty`, { userId }),

  setLock: (id: string, isMarksLocked: boolean) =>
    api.patch<UpdateOfferingLockResponse>(`/offerings/${id}/lock`, { isMarksLocked }),

  remove: (id: string) =>
    api.delete<DeleteOfferingResponse>(`/offerings/${id}`),
};

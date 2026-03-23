import client from './client';
import type { UploadResult } from './admin';

export interface Student {
  id: string;
  reg: string;
  name: string;
  email?: string;
  phone?: string;
  program: string;
  branch: string;
  sem: number;
  section?: string;
  batch: number;
  cgpa: number;
  backlogs: number;
  status: 'ACTIVE' | 'GRADUATED' | 'DROPPED_OUT' | 'INACTIVE';
  graduationYear?: number | null;
  graduationDate?: string | null;
  active: boolean;
}

export interface StudentListMeta {
  total: number;
  active: number;
  backlogs: number;
  inactive: number;
}

export interface StudentListResponse {
  data: Student[];
  meta: StudentListMeta;
}

export interface BulkPromotePayload {
  studentIds: string[];
  toSemester: number;
}

export interface BulkPromoteResult {
  promoted: number;
  enrolled: number;
}

export interface BulkGraduatePayload {
  studentIds: string[];
}

export interface BulkGraduateSkippedRow {
  id: string;
  name: string;
  reason: string;
}

export interface BulkGraduateResult {
  graduated: number;
  skipped: BulkGraduateSkippedRow[];
}

export interface BulkStatusPayload {
  studentIds: string[];
  status: 'ACTIVE' | 'INACTIVE' | 'DROPPED_OUT';
}

export interface BulkStatusResult {
  updated: number;
}

export interface BulkDeactivatePayload {
  studentIds: string[];
}

export interface BulkDeactivateResult {
  deactivated: number;
}

export interface GetStudentsQuery {
  search?: string;
  program?: string;
  branch?: string;
  semester?: string;
  section?: string;
  batch?: string;
  status?: 'ACTIVE' | 'GRADUATED' | 'DROPPED_OUT' | 'INACTIVE' | 'ALL';
  hasBacklog?: boolean;
  page?: number;
  limit?: number;
}

export interface AddStudentPayload {
  reg: string;
  name: string;
  email: string;
  phone: string;
  program: string;
  branch: string;
  semester: number;
  section?: string;
}

export const studentApi = {
  getStudents: (params: GetStudentsQuery) =>
    client.get<StudentListResponse>('/students', { params }),

  get: (id: string) =>
    client.get<Student>(`/students/${id}`),

  update: (id: string, data: Partial<Student>) =>
    client.patch<Student>(`/students/${id}`, data),

  addStudent: (data: AddStudentPayload) =>
    client.post<Student>('/students', data),

  bulkPromote: (data: BulkPromotePayload) =>
    client.post<BulkPromoteResult>('/students/bulk-promote', data),

  bulkGraduate: (data: BulkGraduatePayload) =>
    client.post<BulkGraduateResult>('/students/bulk-graduate', data),

  bulkStatus: (data: BulkStatusPayload) =>
    client.post<BulkStatusResult>('/students/bulk-status', data),

  bulkDeactivate: (data: BulkDeactivatePayload) =>
    client.delete<BulkDeactivateResult>('/students/bulk', { data }),

  bulkUpload: (formData: FormData) =>
    client.post<UploadResult>('/students/bulk-upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
};

import api from './client';

export interface Program {
  id: string;
  name: string;
  code: string;
  totalSemesters?: number;
  type?: 'UG' | 'PG';
  isActive?: boolean;
}

export interface Branch {
  id: string;
  name: string;
  code: string;
  programId: string;
  programCode?: string;
  totalSemesters: number;
  isActive?: boolean;
}

export interface Subject {
  id: string;
  code: string;
  name: string;
  type: 'THEORY' | 'LAB' | 'HONS_MINOR' | 'ELECTIVE' | 'ACTIVITY';
  lectureHours: number;
  tutorialHours: number;
  practicalHours: number;
  credits: number;
  branches?: Branch[];
}

export interface UploadErrorRow {
  row: number;
  identifier?: string;
  reason: string;
}

export interface UploadResult {
  success: true;
  saved: number;
  errors: UploadErrorRow[];
}

export interface UploadHistoryEntry {
  id: string;
  filename: string;
  rowCount: number;
  successCount: number;
  errorCount: number;
  uploadedAt: string;
  uploadedBy: string;
  type: 'STUDENTS' | 'SUBJECTS';
  status: 'DONE' | string;
}

export interface FacultyUser {
  id: string;
  name: string;
  email: string;
  department: string | null;
  isActive: boolean;
}

export interface GradeScale {
  grade: string;
  minScore: number;
  maxScore: number;
  points: number;
}

export interface AttainmentThresholds {
  level1: number;
  level2: number;
  level3: number;
}

export const programsApi = {
  list: () => api.get<Program[]>('/programs'),
  create: (body: Omit<Program, 'id'>) => api.post<Program>('/programs', body),
  patchProgram: (id: string, body: { isActive: boolean }) => api.patch<Program>(`/programs/${id}`, body),
  updateProgram: (id: string, body: Partial<Program>) => api.put<Program>(`/programs/${id}`, body),
  deleteProgram: (id: string) => api.delete<{ success: boolean }>(`/programs/${id}`),
  listBranches: (params?: { programId?: string; programCode?: string }) =>
    api.get<Branch[]>('/branches', { params }),
  createBranch: (body: Omit<Branch, 'id'>) => api.post<Branch>('/branches', body),
  updateBranch: (id: string, body: Partial<Branch>) =>
    api.put<Branch>(`/branches/${id}`, body),
  getBranchStats: (id: string) => api.get<{studentCount: number; offeringCount: number}>(`/branches/${id}/stats`),
  deleteBranch: (id: string) => api.delete<{success: boolean}>(`/branches/${id}`),
  patchBranch: (id: string, body: { isActive: boolean }) => api.patch<Branch>(`/branches/${id}`, body),
};

export const subjectsApi = {
  list: (params?: Record<string, unknown>) => api.get<Subject[]>('/subjects', { params }),
  create: (body: Omit<Subject, 'id' | 'branches'> & { branchCodes?: string[]; semester?: number }) => api.post<Subject>('/subjects', body),
  update: (id: string, body: Partial<Subject>) => api.put<Subject>(`/subjects/${id}`, body),
  patch: (id: string, body: Partial<Subject>) => api.patch<Subject>(`/subjects/${id}`, body),
  delete: (id: string) => api.delete<{success: boolean}>(`/subjects/${id}`),
  bulkUpload: (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return api.post<UploadResult>('/subjects/bulk-upload', form);
  },
};

export const uploadsApi = {
  listHistory: (type: 'STUDENTS' | 'SUBJECTS') =>
    api.get<UploadHistoryEntry[]>('/uploads/history', { params: { type } }),
};

export const usersApi = {
  list: (params?: Record<string, unknown>) => api.get<FacultyUser[]>('/users', { params }),
  create: (body: { name: string; email: string; department: string; designation?: string; phone?: string; role: 'FACULTY'; }) =>
    api.post<FacultyUser>('/users', body),
  update: (id: string, body: Partial<FacultyUser>) =>
    api.patch<FacultyUser>(`/users/${id}`, body),
  resetPassword: (id: string, body: { newPassword: string }) =>
    api.patch(`/users/${id}/password`, body),
  delete: (id: string) => api.delete(`/users/${id}`),
};

export const settingsApi = {
  getGrades: () => api.get<GradeScale[]>('/settings/grades'),
  saveGrades: (body: GradeScale[]) => api.put('/settings/grades', body),
  getAttainment: () => api.get<AttainmentThresholds>('/settings/attainment'),
  saveAttainment: (body: AttainmentThresholds) => api.put('/settings/attainment', body),
};

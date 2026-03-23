export interface Student {
  id: string;
  registrationNumber: string; // 8-digit string
  name: string;
  email: string | null;
  programId: string;
  branchId: string;
  admissionYear: number;
  currentSemester: number;
  section: string | null;
  status: 'ACTIVE' | 'GRADUATED' | 'DROPPED_OUT' | 'INACTIVE';
  graduationYear: number | null;
  graduationDate: string | null;
  backlogs: number;       // computed on server
  cgpa: number | null;    // computed on server
}

export interface StudentQueryParams {
  search?: string;
  branchId?: string;
  programId?: string;
  semester?: number;
  status?: 'ACTIVE' | 'GRADUATED' | 'DROPPED_OUT' | 'INACTIVE' | 'ALL';
  page?: number;
  pageSize?: number;
}

export interface CreateStudentDto {
  registrationNumber: string;
  name: string;
  email?: string;
  programId: string;
  branchId: string;
  admissionYear: number;
  currentSemester: number;
  section?: string;
}

export type UpdateStudentDto = Partial<CreateStudentDto> & {
  status?: 'ACTIVE' | 'GRADUATED' | 'DROPPED_OUT' | 'INACTIVE';
  graduationYear?: number | null;
  graduationDate?: string | null;
};

export interface CourseOffering {
  id: string;
  semesterNumber: number;
  academicYear: {
    label: string;
  };
  subject: {
    id: string;
    code: string;
    name: string;
    type: string;
    credits: number;
    lectureHours: number;
    tutorialHours: number;
    practicalHours: number;
  };
  branch: {
    id: string;
    code: string;
    name: string;
  };
  facultyAssignments: Array<{
    user: {
      id: string;
      name: string;
      email: string;
      department: string;
    };
  }>;
  _count: {
    studentEnrollments: number;
  };
  marksProgress?: {
    mid: number;
    quiz: number;
    asn: number;
    att: number;
    end: number;
  };
  isStructureLocked: boolean;
  isMarksLocked: boolean;
}

export interface OfferingQueryParams {
  programCode?: string;
  branchCode?: string;
  semester?: number;
  academicYear?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateOfferingDto {
  subjectId: string;
  branchId: string;
  semesterNumber: number;
  academicYear: string;
}

export interface CreateOfferingResponse {
  id: string;
  subjectId: string;
  branchId: string;
  semesterNumber: number;
  academicYear: string;
  facultyId: string | null;
  isMarksLocked: boolean;
  autoEnrolledCount: number;
}

export interface AssignOfferingFacultyResponse {
  offeringId: string;
  user: {
    id: string;
    name: string;
    email: string;
    department: string;
  };
}

export interface UpdateOfferingLockResponse {
  id: string;
  isMarksLocked: boolean;
}

export interface DeleteOfferingResponse {
  id: string;
  deleted: boolean;
}

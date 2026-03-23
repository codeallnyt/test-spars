import client from './client';

export interface StudentMarks {
  studentId: string;
  marks: Record<string, number | null>; // questionId (UUID) → marksObtained
}

export const marksApi = {
  // GET marks for one student for a component
  getStudentMarks: (offeringId: string, component: string, studentId: string) =>
    client.get<{ marks: Record<string, number | null> }>(
      `/offerings/${offeringId}/marks/${component}/student/${studentId}`
    ),

  // PUT marks for one student (all questions in one body)
  // For attendance: body is { attendanceScore: number }
  saveStudentMarks: (
    offeringId: string,
    component: string,
    studentId: string,
    marks: Record<string, number | null>,
  ) =>
    client.put(`/offerings/${offeringId}/marks/${component}/student/${studentId}`, { marks }),

  // GET all marks for a component → matrix { [studentId]: { [questionId]: number|null } }
  getAllMarks: (offeringId: string, component: string) =>
    client.get<{ marks: Record<string, Record<string, number | null>> }>(
      `/offerings/${offeringId}/marks/${component}`
    ),

  // PUT marks for one question across multiple students (question-first mode)
  saveQuestionMarks: (
    offeringId: string,
    component: string,
    questionId: string,
    marks: Record<string, number | null>,
  ) =>
    client.put(`/offerings/${offeringId}/marks/${component}/question/${questionId}`, { marks }),
};

import api from './client';
import type { StudentPerformance } from '../types/report';

export const performanceApi = {
  getStudentCGPA: (studentId: string) =>
    api.get<StudentPerformance>(`/performance/student/${studentId}/cgpa`),
};

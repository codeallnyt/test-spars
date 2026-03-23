import client from './client';

export interface COTotal {
  co: string;
  max: number;
  avg: number;
  above: number;
  pct: number;
  level: number;
  desc: string;
}

export interface COAttainmentResponse {
  offering: {
    id: number;
    courseCode: string;
    courseName: string;
    branch: string;
    semester: number;
    academicYear: string;
  };
  totalStudents: number;
  overallScore: number;
  avgAbove50Pct: number;
  avgPct: number;
  cos: COTotal[];
}

export const getCOAttainment = async (offeringId: string | number): Promise<COAttainmentResponse> => {
  const { data } = await client.get(`/attainment/offering/${offeringId}`);
  return data;
};

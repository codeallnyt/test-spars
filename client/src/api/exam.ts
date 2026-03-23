import client from './client';

export interface CODefinition {
  id: string;     // The PK in DB
  label: string;  // e.g. 'CO1', 'CO2'
  desc: string;   // The description text
}

export interface ExamQuestion {
  id?: string;
  label: string;
  maxMarks: number;
  coId: string;
  section?: 'A' | 'B' | string | null;
  groupNumber?: number | null;
}

// Full response for GET /offerings/:id/setup/:component
export interface ExamSetupResponse {
  isStructureLocked: boolean;
  cos: CODefinition[];
  questions: ExamQuestion[];
  offering: {
    courseCode: string;
    branch: string;
    sem: number;
  };
}

export interface SaveSetupPayload {
  questions: ExamQuestion[];
}

export const examApi = {
  getSetup: (offeringId: string, component: string) =>
    client.get<ExamSetupResponse>(`/offerings/${offeringId}/setup/${component}`),

  saveSetup: (offeringId: string, component: string, payload: SaveSetupPayload) =>
    client.post(`/offerings/${offeringId}/setup/${component}`, payload),

  unlockSetup: (offeringId: string, component: string) =>
    client.post(`/offerings/${offeringId}/setup/${component}/unlock`),

  addCO: (offeringId: string, desc: string) =>
    client.post(`/offerings/${offeringId}/cos`, { desc }),

  removeCO: (offeringId: string, coId: string) =>
    client.delete(`/offerings/${offeringId}/cos/${coId}`),
};

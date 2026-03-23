import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { examApi } from '../api/exam';
import { marksApi } from '../api/marks';
import type { Component, ExamSetup, SaveStudentMarksDto } from '../types/marks';

function toComponentParam(component: Component) {
  switch (component) {
    case 'MID_SEM':
      return 'mid';
    case 'QUIZ':
      return 'quiz';
    case 'ASSIGNMENT':
      return 'asn';
    case 'ATTENDANCE':
      return 'att';
    case 'END_SEM':
      return 'end';
    default:
      return String(component).toLowerCase();
  }
}

function toMarksRecord(body: SaveStudentMarksDto) {
  return Object.fromEntries(
    body.marks.map((mark) => [mark.questionId, mark.marksObtained]),
  );
}

// ----- Setup -----------------------------------------------------------------
export function useExamSetup(offeringId: string, component: Component) {
  const componentParam = toComponentParam(component);
  return useQuery({
    queryKey: ['offerings', offeringId, 'setup', component],
    queryFn: () => examApi.getSetup(offeringId, componentParam).then((r) => r.data),
    enabled: !!offeringId,
  });
}

export function useSaveExamSetup(offeringId: string, component: Component) {
  const qc = useQueryClient();
  const componentParam = toComponentParam(component);
  return useMutation({
    mutationFn: (body: ExamSetup) =>
      examApi.saveSetup(offeringId, componentParam, {
        questions: body.questions.map((question) => ({
          id: question.id,
          label: question.label,
          maxMarks: question.maxMarks,
          coId: question.coId,
          section: question.sectionType === 'SEC_A' ? 'A' : question.sectionType === 'SEC_B' ? 'B' : undefined,
          groupNumber: question.groupNumber,
        })),
      }),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ['offerings', offeringId, 'setup', component] }),
  });
}

// ----- Marks -----------------------------------------------------------------
export function useMarks(offeringId: string, component: Component) {
  const componentParam = toComponentParam(component);
  return useQuery({
    queryKey: ['offerings', offeringId, 'marks', component],
    queryFn: () => marksApi.getAllMarks(offeringId, componentParam).then((r) => r.data),
    enabled: !!offeringId,
    staleTime: 60_000,
  });
}

export function useSaveStudentMarks(offeringId: string, component: Component) {
  const qc = useQueryClient();
  const componentParam = toComponentParam(component);
  return useMutation({
    mutationFn: ({ studentId, body }: { studentId: string; body: SaveStudentMarksDto }) =>
      marksApi.saveStudentMarks(offeringId, componentParam, studentId, toMarksRecord(body)),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ['offerings', offeringId, 'marks', component] }),
  });
}

export function useSaveQuestionMarks(offeringId: string, component: Component) {
  const qc = useQueryClient();
  const componentParam = toComponentParam(component);
  return useMutation({
    mutationFn: ({ questionId, body }: { questionId: string; body: SaveStudentMarksDto }) =>
      marksApi.saveQuestionMarks(offeringId, componentParam, questionId, toMarksRecord(body)),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ['offerings', offeringId, 'marks', component] }),
  });
}

export const COMP_KEYS = ['mid', 'quiz', 'asn', 'att', 'end'] as const;
export type SubjectComponent = typeof COMP_KEYS[number];
export type CompKey = typeof COMP_KEYS[number];

export const COMP_LABELS: Record<CompKey, string> = {
  mid: 'MID SEM',
  quiz: 'QUIZ',
  asn: 'ASSIGN',
  att: 'ATTEND',
  end: 'END SEM',
};

export const COMP_MAX: Record<CompKey, number> = {
  mid: 20, quiz: 5, asn: 10, att: 5, end: 60,
};

export const CO_COLORS: Record<string, string> = {
  CO1: '#005bc1', CO2: '#0077b6', CO3: '#0096c7',
  CO4: '#00b4d8', CO5: '#48cae4', CO6: '#586064',
};

export const GRADE_THRESHOLDS: [number, string, string][] = [
  [18.2, 'O', '#005bc1'],
  [16.2, 'A', '#0077b6'],
  [14.2, 'B', '#0096c7'],
  [12.2, 'C', '#586064'],
  [10.2, 'D', '#737c7f'],
  [7,    'P', '#d97706'],
  [0,    'F', '#9f403d'],
];
export const gradeOf = (total: number) => 
  GRADE_THRESHOLDS.find(g => total >= g[0]) ?? GRADE_THRESHOLDS[6];

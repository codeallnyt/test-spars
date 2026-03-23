const SETUPS_KEY = 'spars.mock.examSetups';
const MARKS_KEY = 'spars.mock.marks';

interface MockCODefinition {
  id: string;
  label: string;
  desc: string;
}

interface MockExamQuestion {
  id?: string;
  label: string;
  maxMarks: number;
  coId: string;
  section?: 'A' | 'B' | string | null;
  groupNumber?: number | null;
}

interface MockExamSetupResponse {
  isStructureLocked: boolean;
  cos: MockCODefinition[];
  questions: MockExamQuestion[];
  offering: {
    courseCode: string;
    branch: string;
    sem: number;
  };
}

type MockSetupStore = Record<string, MockExamSetupResponse>;
type MockMarksStore = Record<string, Record<string, Record<string, number | null>>>;

const MOCK_STUDENTS = ['1', '2', '3', '4'];

const BASE_COS: MockCODefinition[] = [
  { id: 'CO1', label: 'CO1', desc: 'Understand core concepts' },
  { id: 'CO2', label: 'CO2', desc: 'Apply problem-solving techniques' },
  { id: 'CO3', label: 'CO3', desc: 'Interpret outcomes and communicate findings' },
];

function canUseStorage() {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function readJson<T>(key: string, fallback: T): T {
  if (!canUseStorage()) {
    return fallback;
  }

  const raw = window.localStorage.getItem(key);
  if (!raw) {
    return fallback;
  }

  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T) {
  if (!canUseStorage()) {
    return;
  }
  window.localStorage.setItem(key, JSON.stringify(value));
}

function setupStoreKey(offeringId: string, component: string) {
  return `${offeringId}:${component}`;
}

function marksStoreKey(offeringId: string, component: string) {
  return `${offeringId}:${component}`;
}

function defaultQuestions(component: string): MockExamQuestion[] {
  switch (component) {
    case 'mid':
      return [
        { id: 'mid-q1', label: '1(a)', maxMarks: 2, coId: 'CO1', section: 'A' },
        { id: 'mid-q2', label: '1(b)', maxMarks: 3, coId: 'CO1', section: 'A' },
        { id: 'mid-q3', label: '2(a)', maxMarks: 5, coId: 'CO2', section: 'B', groupNumber: 2 },
        { id: 'mid-q4', label: '2(b)', maxMarks: 5, coId: 'CO2', section: 'B', groupNumber: 2 },
        { id: 'mid-q5', label: '3(a)', maxMarks: 5, coId: 'CO3', section: 'B', groupNumber: 3 },
      ];
    case 'quiz':
      return [{ id: 'quiz-q1', label: 'Q1', maxMarks: 5, coId: 'CO1' }];
    case 'asn':
      return [
        { id: 'asn-q1', label: 'T1', maxMarks: 5, coId: 'CO1' },
        { id: 'asn-q2', label: 'T2', maxMarks: 5, coId: 'CO2' },
      ];
    case 'end':
      return [
        { id: 'end-q1', label: '1(a)', maxMarks: 5, coId: 'CO1', section: 'A' },
        { id: 'end-q2', label: '1(b)', maxMarks: 5, coId: 'CO2', section: 'A' },
        { id: 'end-q3', label: '2(a)', maxMarks: 10, coId: 'CO1', section: 'B', groupNumber: 2 },
        { id: 'end-q4', label: '2(b)', maxMarks: 10, coId: 'CO2', section: 'B', groupNumber: 2 },
        { id: 'end-q5', label: '3(a)', maxMarks: 15, coId: 'CO3', section: 'B', groupNumber: 3 },
        { id: 'end-q6', label: '3(b)', maxMarks: 15, coId: 'CO3', section: 'B', groupNumber: 3 },
      ];
    default:
      return [{ id: `${component}-q1`, label: 'A1', maxMarks: 5, coId: 'CO1' }];
  }
}

function createDefaultSetup(offeringId: string, component: string): MockExamSetupResponse {
  return {
    isStructureLocked: component === 'att',
    cos: BASE_COS,
    questions: defaultQuestions(component),
    offering: {
      courseCode: offeringId === 'demo' ? 'CS2104' : 'CS2104',
      branch: 'CSE',
      sem: 5,
    },
  };
}

function normalizeQuestions(component: string, questions: MockExamQuestion[]): MockExamQuestion[] {
  return questions.map((question, index) => ({
    ...question,
    id: question.id || `${component}-q${index + 1}`,
  }));
}

function readSetupStore() {
  return readJson<MockSetupStore>(SETUPS_KEY, {});
}

function writeSetupStore(store: MockSetupStore) {
  writeJson(SETUPS_KEY, store);
}

function readMarksStore() {
  return readJson<MockMarksStore>(MARKS_KEY, {});
}

function writeMarksStore(store: MockMarksStore) {
  writeJson(MARKS_KEY, store);
}

function ensureMarksForSetup(
  offeringId: string,
  component: string,
  setup: MockExamSetupResponse
): Record<string, Record<string, number | null>> {
  const store = readMarksStore();
  const key = marksStoreKey(offeringId, component);
  const existing = store[key] || {};

  const normalized: Record<string, Record<string, number | null>> = {};
  for (const studentId of MOCK_STUDENTS) {
    const current = existing[studentId] || {};
    normalized[studentId] = {};
    for (const question of setup.questions) {
      const qid = question.id || question.label;
      normalized[studentId][qid] = current[qid] ?? null;
    }
  }

  store[key] = normalized;
  writeMarksStore(store);
  return normalized;
}

export function getMockExamSetup(offeringId: string, component: string): MockExamSetupResponse {
  const store = readSetupStore();
  const key = setupStoreKey(offeringId, component);
  if (!store[key]) {
    store[key] = createDefaultSetup(offeringId, component);
    writeSetupStore(store);
  }

  const setup = {
    ...store[key],
    questions: normalizeQuestions(component, store[key].questions),
  };
  store[key] = setup;
  writeSetupStore(store);
  ensureMarksForSetup(offeringId, component, setup);
  return setup;
}

export function saveMockExamSetup(offeringId: string, component: string, questions: MockExamQuestion[]) {
  const store = readSetupStore();
  const key = setupStoreKey(offeringId, component);
  const current = getMockExamSetup(offeringId, component);
  store[key] = {
    ...current,
    isStructureLocked: true,
    questions: normalizeQuestions(component, questions),
  };
  writeSetupStore(store);
  ensureMarksForSetup(offeringId, component, store[key]);
  return store[key];
}

export function unlockMockExamSetup(offeringId: string, component: string) {
  const store = readSetupStore();
  const key = setupStoreKey(offeringId, component);
  const current = getMockExamSetup(offeringId, component);
  store[key] = { ...current, isStructureLocked: false };
  writeSetupStore(store);
  return store[key];
}

export function addMockCO(offeringId: string, component: string, desc: string) {
  const store = readSetupStore();
  const key = setupStoreKey(offeringId, component);
  const current = getMockExamSetup(offeringId, component);
  const nextIndex = current.cos.length + 1;
  const co = {
    id: `CO${nextIndex}`,
    label: `CO${nextIndex}`,
    desc: desc.trim() || `Course outcome ${nextIndex}`,
  };
  store[key] = { ...current, cos: [...current.cos, co] };
  writeSetupStore(store);
  return co;
}

export function removeMockCO(offeringId: string, component: string, coId: string) {
  const store = readSetupStore();
  const key = setupStoreKey(offeringId, component);
  const current = getMockExamSetup(offeringId, component);
  const inUse = current.questions.some((question) => question.coId === coId);
  if (inUse) {
    throw new Error('Cannot remove CO mapped to existing questions');
  }
  store[key] = { ...current, cos: current.cos.filter((co) => co.id !== coId) };
  writeSetupStore(store);
}

export function getMockAllMarks(offeringId: string, component: string) {
  const setup = getMockExamSetup(offeringId, component);
  return { marks: ensureMarksForSetup(offeringId, component, setup) };
}

export function getMockStudentMarks(offeringId: string, component: string, studentId: string) {
  const allMarks = getMockAllMarks(offeringId, component).marks;
  return { marks: allMarks[studentId] || {} };
}

export function saveMockStudentMarks(
  offeringId: string,
  component: string,
  studentId: string,
  marks: Record<string, number | null>
) {
  const allMarks = getMockAllMarks(offeringId, component).marks;
  const store = readMarksStore();
  const key = marksStoreKey(offeringId, component);
  store[key] = {
    ...allMarks,
    [studentId]: {
      ...(allMarks[studentId] || {}),
      ...marks,
    },
  };
  writeMarksStore(store);
}

export function saveMockQuestionMarks(
  offeringId: string,
  component: string,
  questionId: string,
  marks: Record<string, number | null>
) {
  const allMarks = getMockAllMarks(offeringId, component).marks;
  const store = readMarksStore();
  const key = marksStoreKey(offeringId, component);
  const nextMarks = { ...allMarks };

  for (const studentId of Object.keys(marks)) {
    nextMarks[studentId] = {
      ...(nextMarks[studentId] || {}),
      [questionId]: marks[studentId],
    };
  }

  store[key] = nextMarks;
  writeMarksStore(store);
}

import client from './client';

export interface BranchPerformance {
  id: string;
  code: string;
  name: string;
  students: number;
  cgpa: number;
  pass: number;
  backlogs: number;
  trend: 'up' | 'down' | 'stable';
}

export interface GradeDistribution {
  g: string;
  pct: number;
  col: string;
}

export interface ActivityItem {
  icon: string;
  color?: string;
  col?: string;
  text: string;
  time: string;
}

export interface MarksProgress {
  label: string;
  filled: number;
  total: number;
  col: string;
}

export interface PassRate {
  sem: number;
  rate: number;
}

export interface AdminDashboardData {
  totalStudents: number;
  facultyCount: number;
  activeOfferings: number;
  programsCount: number;
  pendingMarks: number;
  branchPerformance: BranchPerformance[];
  gradeDistribution: GradeDistribution[];
  recentActivity: ActivityItem[];
  marksProgress: MarksProgress[];
  passRates: PassRate[];
}

export interface SubjectComponent {
  filled: number;
  total: number;
}

export interface TeacherSubject {
  code: string;
  name: string;
  branch: string;
  sem: number;
  students: number;
  accent: string;
  components: {
    mid: SubjectComponent;
    quiz: SubjectComponent;
    asn: SubjectComponent;
    att: SubjectComponent;
    end: SubjectComponent;
  };
  co: Array<{ co: string; level: number }>;
  passRate: number;
}

export interface TeacherDashboardData {
  subjects: TeacherSubject[];
  passRate: number;
  passedStudents: number;
  failedStudents: number;
  totalStudents: number;
  activity: ActivityItem[];
  pendingComponents: number;
}

export const dashboardApi = {
  getAdminDashboard: () => client.get<AdminDashboardData>('/dashboard/admin'),
  getTeacherDashboard: () => client.get<TeacherDashboardData>('/dashboard/faculty'),
};

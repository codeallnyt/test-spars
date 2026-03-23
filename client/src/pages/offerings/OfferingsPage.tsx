import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { programsApi, type FacultyUser, usersApi } from '../../api/admin';
import { offeringsApi } from '../../api/offerings';
import EmptyState from '../../components/ui/EmptyState';
import Modal from '../../components/ui/Modal';
import { useToast } from '../../components/ui/Toast';
import { useAuthStore } from '../../store/authStore';
import type { CourseOffering } from '../../types/offering';

type ProgressKey = 'mid' | 'quiz' | 'asn' | 'att' | 'end';
type OfferingProgress = Record<ProgressKey, number>;
type OfferingStatus = 'PENDING SETUP' | 'IN PROGRESS' | 'COMPLETE' | 'LOCKED';
type ProgramCode = 'BTECH' | 'BARCH' | 'MCA' | 'MTECH' | 'MSC' | 'MBA';
type OfferingRow = {
  id: string;
  code: string;
  subjectName: string;
  subjectType: string;
  branchCode: string;
  branchName: string;
  semesterNumber: number;
  academicYear: string;
  faculty: CourseOffering['facultyAssignments'][number]['user'] | null;
  students: number;
  progress: OfferingProgress;
  progressPct: number;
  isMarksLocked: boolean;
  status: OfferingStatus;
};

const EMPTY_PROGRESS: OfferingProgress = { mid: 0, quiz: 0, asn: 0, att: 0, end: 0 };
const FALLBACK_PROGRESS: Record<string, OfferingProgress> = {
  'off-cs2104-cse-5-2024': { mid: 100, quiz: 100, asn: 95, att: 100, end: 38 },
  'off-cs3106-cse-5-2024': { mid: 100, quiz: 91, asn: 84, att: 100, end: 0 },
  'off-it2204-it-5-2024': { mid: 100, quiz: 93, asn: 83, att: 100, end: 0 },
  'off-cs3208-cse-6-2024': { mid: 100, quiz: 96, asn: 100, att: 100, end: 0 },
  'off-ee2101-ee-5-2024': { mid: 100, quiz: 100, asn: 100, att: 100, end: 100 },
  'off-bh1441-cse-1-2024': { mid: 100, quiz: 100, asn: 100, att: 100, end: 100 },
  'off-cs5001-cse-7-2024': { mid: 0, quiz: 0, asn: 0, att: 0, end: 0 },
  'off-ece2201-ece-5-2024': { mid: 100, quiz: 88, asn: 76, att: 100, end: 0 },
};
const STATUS_STYLES: Record<OfferingStatus, { bg: string; fg: string; bd: string }> = {
  'PENDING SETUP': { bg: '#fff8f0', fg: '#c55a11', bd: 'rgba(217,119,6,.2)' },
  'IN PROGRESS': { bg: '#dbeafe', fg: '#005bc1', bd: 'rgba(0,91,193,.2)' },
  COMPLETE: { bg: '#dcfce7', fg: '#16a34a', bd: 'rgba(22,163,74,.2)' },
  LOCKED: { bg: '#1e2329', fg: '#fff', bd: 'rgba(30,35,41,.2)' },
};
const DEPT_COLORS: Record<string, string> = {
  CSE: '#005bc1',
  IT: '#0077b6',
  ECE: '#00b4d8',
  EE: '#0096c7',
  CIVIL: '#6b7280',
  MECH: '#586064',
};
const BRANCH_PILL_COLORS: Record<string, { bg: string; fg: string }> = {
  CSE: { bg: '#dbeafe', fg: '#005bc1' },
  IT: { bg: '#e0f2fe', fg: '#0077b6' },
  EE: { bg: '#f0f4f8', fg: '#586064' },
  ECE: { bg: '#ecfeff', fg: '#00b4d8' },
  CIVIL: { bg: '#f1f4f6', fg: '#586064' },
  MECH: { bg: '#f1f4f6', fg: '#586064' },
};
const HEADER_LABEL = {
  fontFamily: "'Space Grotesk', sans-serif",
  fontSize: 9,
  fontWeight: 700,
  textTransform: 'uppercase' as const,
  letterSpacing: '.12em',
  color: '#737c7f',
};
const DEFAULT_ACADEMIC_YEAR = '2024-25';
const UUID_PARAM_PATTERN = /^[0-9a-f]{8}-/i;
const PROGRAM_OPTIONS: Array<{ code: ProgramCode; label: string }> = [
  { code: 'BTECH', label: 'B.Tech' },
  { code: 'BARCH', label: 'B.Arch' },
  { code: 'MCA', label: 'MCA' },
  { code: 'MTECH', label: 'M.Tech' },
  { code: 'MSC', label: 'M.Sc' },
  { code: 'MBA', label: 'MBA' },
];
const PROGRAM_SEMESTERS: Record<ProgramCode, number> = {
  BTECH: 8,
  BARCH: 10,
  MCA: 4,
  MTECH: 4,
  MSC: 4,
  MBA: 4,
};
const VALID_STATUS_FILTERS = new Set(['ALL', 'PENDING_SETUP', 'IN_PROGRESS', 'LOCKED']);

function isProgramCode(value: string): value is ProgramCode {
  return PROGRAM_OPTIONS.some((program) => program.code === value);
}

function avg(values: number[]) {
  return values.length ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length) : 0;
}

function getProgress(offering: CourseOffering) {
  return offering.marksProgress ?? FALLBACK_PROGRESS[offering.id] ?? EMPTY_PROGRESS;
}

function getStatus(progress: OfferingProgress, isLocked: boolean): OfferingStatus {
  if (isLocked) return 'LOCKED';
  if (Object.values(progress).every((value) => value === 100)) return 'COMPLETE';
  if (Object.values(progress).some((value) => value > 0)) return 'IN PROGRESS';
  return 'PENDING SETUP';
}

function initials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function deptColor(department?: string | null) {
  const value = (department ?? '').toUpperCase();
  const match = Object.keys(DEPT_COLORS).find((key) => value.includes(key));
  return match ? DEPT_COLORS[match] : '#586064';
}

function swatchColor(value: number) {
  if (value >= 100) return '#16a34a';
  if (value > 0) return '#005bc1';
  return '#f1f4f6';
}

function countLabel(value: number) {
  return `${value} offering${value === 1 ? '' : 's'}`;
}

function subjectTypeBadge(type: string) {
  if (type === 'LAB') {
    return { bg: '#f0f4ff', fg: '#005bc1' };
  }

  if (type === 'THEORY') {
    return { bg: '#f1f4f6', fg: '#586064' };
  }

  return { bg: '#f1f4f6', fg: '#586064' };
}

function branchPill(code: string) {
  return BRANCH_PILL_COLORS[code] ?? { bg: '#f1f4f6', fg: '#586064' };
}

export default function OfferingsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const { success, error } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [menuOfferingId, setMenuOfferingId] = useState<string | null>(null);
  const [detailsOffering, setDetailsOffering] = useState<OfferingRow | null>(null);
  const [deleteOffering, setDeleteOffering] = useState<OfferingRow | null>(null);
  const [facultyModalOffering, setFacultyModalOffering] = useState<OfferingRow | null>(null);
  const [facultySearch, setFacultySearch] = useState('');
  const [selectedFacultyId, setSelectedFacultyId] = useState('');

  const role = user?.role ?? 'FACULTY';
  const isAdmin = role === 'ADMIN' || role === 'SUPER_ADMIN';
  const isTeacher = role === 'FACULTY';
  const searchParamsKey = searchParams.toString();
  const academicYear = searchParams.get('year') ?? DEFAULT_ACADEMIC_YEAR;
  const programFilter = isAdmin ? (searchParams.get('program') ?? '').toUpperCase() : '';
  const branchFilter = (searchParams.get('branch') ?? '').toUpperCase();
  const semesterFilter = searchParams.get('semester') ?? '';
  const statusValue = (searchParams.get('status') ?? 'ALL').toUpperCase();
  const statusFilter = VALID_STATUS_FILTERS.has(statusValue) ? statusValue : 'ALL';

  const params = useMemo(
    () => ({
      programCode: isAdmin && isProgramCode(programFilter) ? programFilter : undefined,
      branchCode: branchFilter || undefined,
      semester: semesterFilter ? Number(semesterFilter) : undefined,
      academicYear: academicYear || undefined,
      page: 1,
      pageSize: 50,
    }),
    [academicYear, branchFilter, isAdmin, programFilter, semesterFilter],
  );

  const offeringsQuery = useQuery({
    queryKey: ['offerings-table', role, params],
    queryFn: () =>
      (isTeacher ? offeringsApi.listMine(params) : offeringsApi.list(params)).then((response) => response.data),
    staleTime: 30_000,
  });

  const facultyQuery = useQuery({
    queryKey: ['faculty-users', 'active'],
    queryFn: () => usersApi.list({ role: 'FACULTY', active: 'true' }).then((response) => response.data),
    enabled: isAdmin && !!facultyModalOffering,
    staleTime: 30_000,
  });

  const branchesQuery = useQuery({
    queryKey: ['offering-branches', isAdmin && isProgramCode(programFilter) ? programFilter : 'ALL'],
    queryFn: () =>
      programsApi
        .listBranches(isAdmin && isProgramCode(programFilter) ? { programCode: programFilter } : undefined)
        .then((response) => response.data),
    enabled: isAdmin,
    staleTime: 30_000,
  });

  const assignFacultyMutation = useMutation({
    mutationFn: ({ offeringId, userId }: { offeringId: string; userId: string }) =>
      offeringsApi.assignFaculty(offeringId, userId).then((response) => response.data),
    onSuccess: () => {
      success('Faculty assignment updated');
      setFacultyModalOffering(null);
      setFacultySearch('');
      setSelectedFacultyId('');
      queryClient.invalidateQueries({ queryKey: ['offerings-table'] });
      queryClient.invalidateQueries({ queryKey: ['offerings'] });
    },
    onError: (mutationError: any) => error(mutationError?.response?.data?.message ?? 'Unable to assign faculty'),
  });

  const lockMutation = useMutation({
    mutationFn: ({ offeringId, isMarksLocked }: { offeringId: string; isMarksLocked: boolean }) =>
      offeringsApi.setLock(offeringId, isMarksLocked).then((response) => response.data),
    onSuccess: (_, vars) => {
      success(vars.isMarksLocked ? 'Offering locked' : 'Offering unlocked');
      queryClient.invalidateQueries({ queryKey: ['offerings-table'] });
      queryClient.invalidateQueries({ queryKey: ['offerings'] });
    },
    onError: (mutationError: any) => error(mutationError?.response?.data?.message ?? 'Unable to update lock status'),
  });

  const deleteMutation = useMutation({
    mutationFn: (offeringId: string) => offeringsApi.remove(offeringId).then((response) => response.data),
    onSuccess: () => {
      success('Offering deleted');
      setDeleteOffering(null);
      queryClient.invalidateQueries({ queryKey: ['offerings-table'] });
      queryClient.invalidateQueries({ queryKey: ['offerings'] });
    },
    onError: (mutationError: any) => error(mutationError?.response?.data?.message ?? 'Unable to delete offering'),
  });

  const allRows = useMemo<OfferingRow[]>(() => {
    const items: CourseOffering[] = offeringsQuery.data?.data ?? [];
    return items.map((offering) => {
      const progress = getProgress(offering);
      return {
        id: offering.id,
        code: offering.subject.code,
        subjectName: offering.subject.name,
        subjectType: offering.subject.type,
        branchCode: offering.branch.code,
        branchName: offering.branch.name,
        semesterNumber: offering.semesterNumber,
        academicYear: offering.academicYear.label,
        faculty: offering.facultyAssignments[0]?.user ?? null,
        students: offering._count.studentEnrollments,
        progress,
        progressPct: avg(Object.values(progress)),
        isMarksLocked: offering.isMarksLocked,
        status: getStatus(progress, offering.isMarksLocked),
      };
    });
  }, [offeringsQuery.data?.data]);

  const academicYearOptions = useMemo(() => {
    const options = new Set(['2024-25', '2025-26', '2023-24']);
    allRows.forEach((row) => options.add(row.academicYear));
    return Array.from(options).sort((a, b) => b.localeCompare(a));
  }, [allRows]);

  const branchOptions = useMemo(() => {
    const fetchedBranchCodes = (branchesQuery.data ?? [])
      .map((branch) => branch.code.toUpperCase())
      .filter(Boolean);

    if (isAdmin && fetchedBranchCodes.length > 0) {
      return Array.from(new Set(fetchedBranchCodes)).sort();
    }

    return Array.from(new Set(allRows.map((row) => row.branchCode.toUpperCase()))).filter(Boolean).sort();
  }, [allRows, branchesQuery.data, isAdmin]);

  const semesterOptions = useMemo(() => {
    const totalSemesters = isAdmin && isProgramCode(programFilter) ? PROGRAM_SEMESTERS[programFilter] : 10;
    return Array.from({ length: totalSemesters }, (_, index) => String(index + 1));
  }, [isAdmin, programFilter]);

  const branchDisabled = isAdmin && (programFilter === 'MCA' || (!!programFilter && branchOptions.length <= 1));

  const rows = useMemo(
    () =>
      allRows.filter((row) => {
        if (statusFilter === 'PENDING_SETUP') return row.status === 'PENDING SETUP';
        if (statusFilter === 'IN_PROGRESS') return row.status === 'IN PROGRESS';
        if (statusFilter === 'LOCKED') return row.status === 'LOCKED';
        return true;
      }),
    [allRows, statusFilter],
  );

  const summary = useMemo(() => {
    const total = rows.length;
    const assigned = rows.filter((row) => row.faculty).length;
    const pendingSetup = rows.filter((row) => row.status === 'PENDING SETUP').length;
    const locked = rows.filter((row) => row.status === 'LOCKED').length;
    const inProgress = rows.filter((row) => row.status === 'IN PROGRESS').length;
    const complete = rows.filter((row) => row.status === 'COMPLETE').length;
    return isAdmin
      ? [
          { label: 'TOTAL', value: total },
          { label: 'ASSIGNED', value: assigned },
          { label: 'PENDING SETUP', value: pendingSetup },
          { label: 'LOCKED', value: locked },
        ]
      : [
          { label: 'TOTAL', value: total },
          { label: 'IN PROGRESS', value: inProgress },
          { label: 'COMPLETE', value: complete },
          { label: 'LOCKED', value: locked },
        ];
  }, [isAdmin, rows]);

  const filteredFaculty = useMemo(() => {
    const q = facultySearch.trim().toLowerCase();
    return (facultyQuery.data ?? []).filter((member: FacultyUser) => {
      if (!q) return true;
      return (
        member.name.toLowerCase().includes(q) ||
        member.email.toLowerCase().includes(q) ||
        (member.department ?? '').toLowerCase().includes(q)
      );
    });
  }, [facultyQuery.data, facultySearch]);

  useEffect(() => {
    const hasUuidParam = Array.from(searchParams.values()).some((value) => UUID_PARAM_PATTERN.test(value));
    if (hasUuidParam) {
      setSearchParams(new URLSearchParams(), { replace: true });
      return;
    }

    const normalizedProgram = isAdmin && isProgramCode(programFilter) ? programFilter : '';
    const semesterNumber = Number(semesterFilter);
    const maxSemester = normalizedProgram ? PROGRAM_SEMESTERS[normalizedProgram] : 10;
    const normalizedSemester =
      semesterFilter &&
      Number.isInteger(semesterNumber) &&
      semesterNumber >= 1 &&
      semesterNumber <= maxSemester
        ? semesterFilter
        : '';
    const normalized = new URLSearchParams();

    if (academicYear !== DEFAULT_ACADEMIC_YEAR) normalized.set('year', academicYear);
    if (normalizedProgram) normalized.set('program', normalizedProgram);
    if (branchFilter) normalized.set('branch', branchFilter);
    if (normalizedSemester) normalized.set('semester', normalizedSemester);
    if (statusFilter !== 'ALL') normalized.set('status', statusFilter);

    if (normalized.toString() !== searchParamsKey) {
      setSearchParams(normalized, { replace: true });
    }
  }, [
    academicYear,
    branchFilter,
    isAdmin,
    programFilter,
    searchParams,
    searchParamsKey,
    semesterFilter,
    setSearchParams,
    statusFilter,
  ]);

  const updateFilters = (updates: Partial<Record<'year' | 'program' | 'branch' | 'semester' | 'status', string>>) => {
    const nextYear = 'year' in updates ? (updates.year ?? DEFAULT_ACADEMIC_YEAR) : academicYear;
    const nextProgram = 'program' in updates ? (updates.program ?? '') : programFilter;
    const nextBranch = 'branch' in updates ? (updates.branch ?? '') : branchFilter;
    const nextSemester = 'semester' in updates ? (updates.semester ?? '') : semesterFilter;
    const nextStatus = 'status' in updates ? (updates.status ?? 'ALL') : statusFilter;
    const normalized = new URLSearchParams();

    if (nextYear !== DEFAULT_ACADEMIC_YEAR) normalized.set('year', nextYear);
    if (isAdmin && nextProgram) normalized.set('program', nextProgram.toUpperCase());
    if (nextBranch) normalized.set('branch', nextBranch.toUpperCase());
    if (nextSemester) normalized.set('semester', nextSemester);
    if (nextStatus !== 'ALL') normalized.set('status', nextStatus.toUpperCase());

    setSearchParams(normalized, { replace: true });
  };

  const openFacultyModal = (row: OfferingRow) => {
    setFacultyModalOffering(row);
    setFacultySearch('');
    setSelectedFacultyId(row.faculty?.id ?? '');
    setMenuOfferingId(null);
  };

  if (offeringsQuery.isLoading) {
    return (
      <div style={{ padding: 24, fontFamily: "'Space Grotesk', sans-serif", fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f' }}>
        Loading offerings...
      </div>
    );
  }

  if (offeringsQuery.isError) {
    return (
      <EmptyState
        icon="error"
        label="Offerings Unavailable"
        description="The offerings table could not be loaded from the server."
        style={{ marginTop: 60 }}
      />
    );
  }

  return (
    <div
      style={{
        flex: 1,
        overflow: 'auto',
        padding: 24,
      }}
      onClick={() => menuOfferingId && setMenuOfferingId(null)}
    >
      <style>{`
        .offerings-table { width: 100%; border-collapse: collapse; min-width: 1120px; }
        .offerings-table th { padding: 10px 14px; text-align: left; background: #fff; border-bottom: 1px solid rgba(171,183,183,.2); position: sticky; top: 0; z-index: 2; }
        .offerings-table td { padding: 10px 14px; border-bottom: 1px solid rgba(171,183,183,.1); vertical-align: middle; }
        .offerings-row { height: 52px; transition: background .12s ease; }
        .offerings-row:hover { background: #f0f4ff; }
        .row-menu-trigger { opacity: 0; transition: opacity .12s ease; }
        .offerings-row:hover .row-menu-trigger, .row-menu-trigger.active { opacity: 1; }
        .filter-select, .faculty-search {
          background: #fff; border: 1px solid rgba(171,183,183,.3); outline: none;
        }
        .filter-select {
          padding: 7px 10px; border-radius: .125rem; cursor: pointer; color: #586064;
          font-family: 'Space Grotesk', sans-serif; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .12em;
        }
        .faculty-search {
          width: 100%; padding: 10px 12px; font-family: 'Inter', sans-serif; font-size: 12px; color: #2b3437;
        }
        .subject-name-ellipsis {
          max-width: 200px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          display: block;
        }
      `}</style>

      <div style={{ maxWidth: 1380, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ background: '#fff', border: '1px solid rgba(171,183,183,.2)', padding: '16px 18px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap' }}>
            <div>
              <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.15em', color: '#737c7f', marginBottom: 4 }}>
                {isAdmin ? '[ COURSE OFFERING MANAGEMENT ]' : '[ MY OFFERINGS ]'}
              </div>
              <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 24, fontWeight: 800, color: '#2b3437', letterSpacing: '-.03em' }}>
                {isAdmin ? `All Offerings · ${academicYear}` : `My Offerings · ${academicYear}`}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <select className="filter-select" value={academicYear} onChange={(event) => updateFilters({ year: event.target.value })}>
                {academicYearOptions.map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
              {isAdmin ? (
                <button
                  onClick={() => navigate('/admin/offerings')}
                  style={{ padding: '8px 14px', background: '#0c0f10', color: '#f7f7ff', border: 'none', borderRadius: '.125rem', cursor: 'pointer', fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, fontWeight: 700, letterSpacing: '.15em', textTransform: 'uppercase' }}
                >
                  + New Offering
                </button>
              ) : null}
            </div>
          </div>
        </div>

        <div style={{ background: '#fff', border: '1px solid rgba(171,183,183,.2)', padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {isAdmin ? (
            <select
              className="filter-select"
              value={programFilter}
              onChange={(event) =>
                updateFilters({ program: event.target.value.toUpperCase(), branch: '', semester: '' })
              }
            >
              <option value="">All Programs</option>
              {PROGRAM_OPTIONS.map((program) => (
                <option key={program.code} value={program.code}>{program.label}</option>
              ))}
            </select>
          ) : null}
          <select
            className="filter-select"
            value={branchFilter}
            onChange={(event) => updateFilters({ branch: event.target.value.toUpperCase() })}
            disabled={branchDisabled}
          >
            <option value="">Branch</option>
            {branchOptions.map((option) => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
          <select className="filter-select" value={semesterFilter} onChange={(event) => updateFilters({ semester: event.target.value })}>
            <option value="">Semester</option>
            {semesterOptions.map((option) => (
              <option key={option} value={option}>Semester {option}</option>
            ))}
          </select>
          <select className="filter-select" value={statusFilter} onChange={(event) => updateFilters({ status: event.target.value })}>
            <option value="ALL">All</option>
            <option value="PENDING_SETUP">Pending Setup</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="LOCKED">Locked</option>
          </select>
          <div style={{ marginLeft: 'auto', fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f' }}>
            {countLabel(rows.length)}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 10 }}>
          {summary.map((chip) => (
            <div key={chip.label} style={{ background: '#f1f4f6', border: '1px solid rgba(171,183,183,.2)', padding: '10px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.12em', color: '#586064' }}>[ {chip.label}: ]</span>
              <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 16, fontWeight: 700, color: '#2b3437' }}>{chip.value}</span>
            </div>
          ))}
        </div>

        <div style={{ background: '#fff', border: '1px solid rgba(171,183,183,.2)', overflow: 'hidden' }}>
          {rows.length === 0 ? (
            <div style={{ padding: '56px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              <span className="msf" style={{ fontSize: 40, color: '#dbe4e7', fontFamily: "'Material Symbols Outlined'" }}>
                school
              </span>
              <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.12em', color: '#abb3b7' }}>
                [ NO OFFERINGS FOUND ]
              </div>
              <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 12, color: '#abb3b7' }}>
                Try adjusting the branch or semester filter
              </div>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="offerings-table">
                <thead>
                  <tr>
                    <th><span style={HEADER_LABEL}>Subject</span></th>
                    <th><span style={HEADER_LABEL}>Branch · Sem</span></th>
                    {!isTeacher && <th><span style={HEADER_LABEL}>Faculty</span></th>}
                    <th><span style={HEADER_LABEL}>Students</span></th>
                    <th><span style={HEADER_LABEL}>Marks Progress</span></th>
                    <th><span style={HEADER_LABEL}>Lock</span></th>
                    <th><span style={HEADER_LABEL}>Status</span></th>
                    <th style={{ width: isTeacher ? 220 : 56 }}><span style={HEADER_LABEL}>{isTeacher ? 'Actions' : ''}</span></th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, index) => {
                    const style = STATUS_STYLES[row.status];
                    const typeStyle = subjectTypeBadge(row.subjectType);
                    const branchStyle = branchPill(row.branchCode);
                    const isMenuOpen = menuOfferingId === row.id;
                    const lockLoading = lockMutation.isPending && lockMutation.variables?.offeringId === row.id;
                    return (
                      <tr key={row.id} className="offerings-row" style={{ background: index % 2 === 0 ? '#fff' : '#fafbfc' }}>
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                              <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, fontWeight: 700, color: '#005bc1' }}>{row.code}</span>
                              <span style={{ display: 'inline-flex', alignItems: 'center', padding: '2px 6px', background: typeStyle.bg, color: typeStyle.fg, fontFamily: "'Space Grotesk', sans-serif", fontSize: 7, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em', borderRadius: '.125rem' }}>
                                {row.subjectType}
                              </span>
                            </div>
                            <span className="subject-name-ellipsis" style={{ fontFamily: "'Inter', sans-serif", fontSize: 12, color: '#2b3437', lineHeight: 1.2 }}>
                              {row.subjectName}
                            </span>
                          </div>
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            <span style={{ padding: '3px 8px', borderRadius: '.125rem', background: branchStyle.bg, fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em', color: branchStyle.fg }}>{row.branchCode}</span>
                            <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, fontWeight: 700, color: '#586064' }}>Sem {row.semesterNumber}</span>
                          </div>
                        </td>
                        {!isTeacher && (
                          <td>
                            {isAdmin ? (
                              row.faculty ? (
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                  <div style={{ width: 22, height: 22, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: `${deptColor(row.faculty.department)}18`, border: `1px solid ${deptColor(row.faculty.department)}30`, color: deptColor(row.faculty.department), fontFamily: "'JetBrains Mono', monospace", fontSize: 10, fontWeight: 700 }}>
                                    {initials(row.faculty.name)}
                                  </div>
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                                    <span style={{ fontFamily: "'Inter', sans-serif", fontSize: 12, color: '#2b3437' }}>{row.faculty.name}</span>
                                    <button onClick={(event) => { event.stopPropagation(); openFacultyModal(row); }} style={{ padding: 0, border: 'none', background: 'transparent', color: '#005bc1', cursor: 'pointer', fontFamily: "'Space Grotesk', sans-serif", fontSize: 8, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.1em', textAlign: 'left' }}>
                                      Change
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <button onClick={(event) => { event.stopPropagation(); openFacultyModal(row); }} style={{ padding: '6px 8px', background: 'transparent', border: '1px solid rgba(217,119,6,.3)', color: '#d97706', borderRadius: '.125rem', cursor: 'pointer', fontFamily: "'Space Grotesk', sans-serif", fontSize: 8, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.1em' }}>
                                  + Assign Faculty
                                </button>
                              )
                            ) : (
                              <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 12, color: '#2b3437' }}>{row.faculty?.name ?? 'Unassigned'}</div>
                            )}
                          </td>
                        )}
                        <td><span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 13, fontWeight: 700, color: '#2b3437' }}>{row.students}</span></td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                              <div style={{ display: 'flex', gap: 4 }}>
                                {(['mid', 'quiz', 'asn', 'att', 'end'] as ProgressKey[]).map((key) => (
                                  <span key={key} title={`${key.toUpperCase()} ${row.progress[key]}%`} style={{ width: 14, height: 14, background: swatchColor(row.progress[key]), border: '1px solid rgba(171,183,183,.22)', display: 'inline-block' }} />
                                ))}
                              </div>
                              <div style={{ display: 'flex', gap: 4 }}>
                                {(['MID', 'QZ', 'ASN', 'ATT', 'END'] as const).map((label) => (
                                  <span key={label} style={{ width: 14, textAlign: 'center', fontFamily: "'Space Grotesk', sans-serif", fontSize: 7, fontWeight: 700, letterSpacing: '.08em', color: '#737c7f' }}>{label}</span>
                                ))}
                              </div>
                            </div>
                            <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12, fontWeight: 700, color: row.status === 'COMPLETE' ? '#16a34a' : '#2b3437' }}>{row.progressPct}%</span>
                          </div>
                        </td>
                        <td>
                          {isAdmin ? (
                            <button
                              disabled={lockLoading}
                              onClick={(event) => {
                                event.stopPropagation();
                                lockMutation.mutate({ offeringId: row.id, isMarksLocked: !row.isMarksLocked });
                              }}
                              style={{
                                display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 9px',
                                background: row.isMarksLocked ? '#0c0f10' : '#fff',
                                color: row.isMarksLocked ? '#f7f7ff' : '#586064',
                                border: row.isMarksLocked ? '1px solid #0c0f10' : '1px solid rgba(171,183,183,.3)',
                                borderRadius: '.125rem', cursor: lockLoading ? 'wait' : 'pointer',
                                fontFamily: "'Space Grotesk', sans-serif", fontSize: 8, fontWeight: 700,
                                letterSpacing: '.1em', textTransform: 'uppercase', opacity: lockLoading ? 0.7 : 1,
                              }}
                            >
                              <span className="msf" style={{ fontSize: 14 }}>{row.isMarksLocked ? 'lock' : 'lock_open'}</span>
                              {row.isMarksLocked ? 'Locked' : 'Unlock'}
                            </button>
                          ) : (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 9px', border: '1px solid rgba(171,183,183,.25)', background: '#fff', color: '#586064', fontFamily: "'Space Grotesk', sans-serif", fontSize: 8, fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase' }}>
                              <span className="msf" style={{ fontSize: 14 }}>{row.isMarksLocked ? 'lock' : 'lock_open'}</span>
                              {row.isMarksLocked ? 'Locked' : 'Open'}
                            </span>
                          )}
                        </td>
                        <td>
                          <span style={{ display: 'inline-flex', alignItems: 'center', padding: '6px 8px', background: style.bg, color: style.fg, border: `1px solid ${style.bd}`, fontFamily: "'Space Grotesk', sans-serif", fontSize: 8, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.11em', borderRadius: '.125rem', whiteSpace: 'nowrap' }}>
                            {row.status}
                          </span>
                        </td>
                        <td onClick={(event) => event.stopPropagation()}>
                          {isTeacher ? (
                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                              {teacherActionButton('assignment', 'Setup', () => navigate(`/offerings/${row.id}/setup/mid`))}
                              {teacherActionButton('edit_note', 'Marks', () => navigate(`/offerings/${row.id}/marks/mid`))}
                              {teacherActionButton('table_view', 'Sheet', () => navigate(`/offerings/${row.id}/spreadsheet`))}
                              {teacherActionButton('insights', 'CO View', () => navigate(`/analysis/co-attainment/${row.id}`))}
                            </div>
                          ) : (
                            <div style={{ position: 'relative', display: 'flex', justifyContent: 'flex-end' }}>
                              <button
                                className={`row-menu-trigger${isMenuOpen ? ' active' : ''}`}
                                onClick={() => setMenuOfferingId((current) => current === row.id ? null : row.id)}
                                style={{ width: 28, height: 28, border: '1px solid rgba(171,183,183,.25)', background: '#fff', cursor: 'pointer', color: '#586064', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                              >
                                <span className="msf" style={{ fontSize: 16 }}>more_vert</span>
                              </button>
                              {isMenuOpen ? (
                                <div style={{ position: 'absolute', top: 34, right: 0, background: '#fff', border: '1px solid rgba(171,183,183,.2)', boxShadow: '0 12px 28px rgba(12,15,16,.12)', minWidth: 160, zIndex: 5 }}>
                                  <button onClick={() => { setDetailsOffering(row); setMenuOfferingId(null); }} style={{ width: '100%', padding: '10px 12px', border: 'none', background: '#fff', cursor: 'pointer', textAlign: 'left', fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.12em', color: '#2b3437' }}>View Details</button>
                                  <button onClick={() => { setDeleteOffering(row); setMenuOfferingId(null); }} style={{ width: '100%', padding: '10px 12px', border: 'none', background: '#fff', cursor: 'pointer', textAlign: 'left', fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.12em', color: '#9f403d' }}>Delete Offering</button>
                                </div>
                              ) : null}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <Modal
        isOpen={!!facultyModalOffering}
        onClose={() => { setFacultyModalOffering(null); setFacultySearch(''); setSelectedFacultyId(''); }}
        title={facultyModalOffering ? `${facultyModalOffering.code} · ${facultyModalOffering.branchCode} Sem ${facultyModalOffering.semesterNumber}` : 'Offering Faculty'}
        subtitle="[ ASSIGN FACULTY ]"
        width={560}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <input className="faculty-search" value={facultySearch} onChange={(event) => setFacultySearch(event.target.value)} placeholder="Search faculty by name, email, or department" />
          <div style={{ border: '1px solid rgba(171,183,183,.2)', maxHeight: 240, overflowY: 'auto' }}>
            {facultyQuery.isLoading ? (
              <div style={{ padding: '16px 12px', fontFamily: "'Inter', sans-serif", fontSize: 12, color: '#586064' }}>Loading faculty...</div>
            ) : filteredFaculty.length === 0 ? (
              <div style={{ padding: '16px 12px', fontFamily: "'Inter', sans-serif", fontSize: 12, color: '#586064' }}>No active faculty matched this search.</div>
            ) : (
              filteredFaculty.map((member: FacultyUser) => {
                const tint = deptColor(member.department);
                const selected = selectedFacultyId === member.id;
                return (
                  <button key={member.id} onClick={() => setSelectedFacultyId(member.id)} style={{ width: '100%', padding: '10px 12px', display: 'flex', alignItems: 'center', gap: 10, background: selected ? '#f0f4ff' : '#fff', border: 'none', borderBottom: '1px solid rgba(171,183,183,.12)', cursor: 'pointer', textAlign: 'left' }}>
                    <div style={{ width: 24, height: 24, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: `${tint}18`, border: `1px solid ${tint}30`, color: tint, fontFamily: "'JetBrains Mono', monospace", fontSize: 10, fontWeight: 700 }}>
                      {initials(member.name)}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <span style={{ fontFamily: "'Inter', sans-serif", fontSize: 12, color: '#2b3437' }}>{member.name}</span>
                      <span style={{ fontFamily: "'Inter', sans-serif", fontSize: 11, color: '#737c7f' }}>{member.email}{member.department ? ` · ${member.department}` : ''}</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
          <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 12, color: '#586064' }}>Faculty will have access to exam setup and marks entry.</div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
            <button onClick={() => { setFacultyModalOffering(null); setFacultySearch(''); setSelectedFacultyId(''); }} style={{ padding: '8px 14px', border: '1px solid rgba(171,183,183,.3)', background: '#fff', color: '#586064', cursor: 'pointer', borderRadius: '.125rem', fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.12em' }}>Cancel</button>
            <button
              disabled={!facultyModalOffering || !selectedFacultyId || assignFacultyMutation.isPending}
              onClick={() => facultyModalOffering && selectedFacultyId && assignFacultyMutation.mutate({ offeringId: facultyModalOffering.id, userId: selectedFacultyId })}
              style={{ padding: '8px 14px', border: 'none', background: '#0c0f10', color: '#f7f7ff', cursor: 'pointer', borderRadius: '.125rem', fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.12em', opacity: !facultyModalOffering || !selectedFacultyId || assignFacultyMutation.isPending ? 0.6 : 1 }}
            >
              {assignFacultyMutation.isPending ? 'Assigning...' : 'Assign'}
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={!!detailsOffering}
        onClose={() => setDetailsOffering(null)}
        title={detailsOffering ? `${detailsOffering.code} · ${detailsOffering.subjectName}` : 'Offering Details'}
        subtitle="[ OFFERING DETAILS ]"
        width={520}
      >
        {detailsOffering ? (
          <div style={{ display: 'grid', gap: 12 }}>
            {[
              ['Branch', `${detailsOffering.branchName} (${detailsOffering.branchCode})`],
              ['Semester', `Sem ${detailsOffering.semesterNumber}`],
              ['Academic Year', detailsOffering.academicYear],
              ['Faculty', detailsOffering.faculty?.name ?? 'Unassigned'],
              ['Students', String(detailsOffering.students)],
              ['Status', detailsOffering.status],
            ].map(([label, value]) => (
              <div key={label} style={{ display: 'grid', gridTemplateColumns: '120px 1fr', gap: 10 }}>
                <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f' }}>{label}</div>
                <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 13, color: '#2b3437' }}>{value}</div>
              </div>
            ))}
          </div>
        ) : null}
      </Modal>

      <Modal
        isOpen={!!deleteOffering}
        onClose={() => setDeleteOffering(null)}
        title={deleteOffering ? `Delete ${deleteOffering.code}?` : 'Delete Offering'}
        subtitle="[ DELETE OFFERING ]"
        width={500}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 13, color: '#586064', lineHeight: 1.5 }}>
            This will remove the offering from the active list. Use Manage Offerings if you need to recreate it later.
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button onClick={() => setDeleteOffering(null)} style={{ padding: '8px 14px', border: '1px solid rgba(171,183,183,.3)', background: '#fff', color: '#586064', cursor: 'pointer', borderRadius: '.125rem', fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.12em' }}>Cancel</button>
            <button
              disabled={!deleteOffering || deleteMutation.isPending}
              onClick={() => deleteOffering && deleteMutation.mutate(deleteOffering.id)}
              style={{ padding: '8px 14px', border: 'none', background: '#9f403d', color: '#f7f7ff', cursor: 'pointer', borderRadius: '.125rem', fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.12em', opacity: !deleteOffering || deleteMutation.isPending ? 0.6 : 1 }}
            >
              {deleteMutation.isPending ? 'Deleting...' : 'Delete'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function teacherActionButton(icon: string, label: string, onClick: () => void) {
  return (
    <button
      key={label}
      onClick={onClick}
      style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '6px 8px', border: '1px solid rgba(171,183,183,.22)', background: '#fff', cursor: 'pointer', color: '#2b3437', fontFamily: "'Space Grotesk', sans-serif", fontSize: 8, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.1em' }}
    >
      <span className="msf" style={{ fontSize: 13 }}>{icon}</span>
      {label}
    </button>
  );
}

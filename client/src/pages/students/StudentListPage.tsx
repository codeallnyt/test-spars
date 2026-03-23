import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useStudents, useAddStudent } from '../../hooks/useStudents';
import { useToast } from '../../components/ui/Toast';
import { useAuthStore } from '../../store/authStore';
import { studentApi, type Student } from '../../api/students';
import Modal from '../../components/ui/Modal';
import Button from '../../components/ui/Button';

const BRANCHES_COL: Record<string, string> = {
  CSE: '#005bc1', IT: '#0077b6', EE: '#0096c7', ECE: '#00b4d8',
  CIVIL: '#586064', MECH: '#737c7f', TEXT: '#48cae4', BT: '#0096c7',
  'CSE-AI': '#005bc1', RAI: '#0077b6',
};

const STATUS_FILTERS = ['ALL', 'ACTIVE', 'GRADUATED', 'INACTIVE', 'DROPPED_OUT'] as const;
type StatusFilter = (typeof STATUS_FILTERS)[number];
type BulkModal = 'promote' | 'graduate' | 'inactive' | 'deactivate' | null;

const selectStyle: React.CSSProperties = { padding: '6px 10px', background: '#fff', border: '1px solid rgba(171,183,183,.3)', fontFamily: "'Space Grotesk', sans-serif", fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.1em', color: '#586064', borderRadius: '.125rem', cursor: 'pointer', outline: 'none' };
const statsLabelStyle: React.CSSProperties = { fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f' };
const emptyStateCell: React.CSSProperties = { padding: 48, textAlign: 'center', fontFamily: "'Space Grotesk', sans-serif", fontSize: 11, textTransform: 'uppercase', letterSpacing: '.12em', color: '#abb3b7' };
const iconBtnStyle: React.CSSProperties = { width: 26, height: 26, background: 'transparent', border: '1px solid rgba(171,183,183,.3)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '.125rem' };
const iconStyle: React.CSSProperties = { fontSize: 14, color: '#586064', fontFamily: "'Material Symbols Outlined'" };
const fieldLabelStyle: React.CSSProperties = { display: 'block', fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f', marginBottom: 5 };
const fieldInputStyle: React.CSSProperties = { width: '100%', padding: '9px 12px', background: '#fff', border: '1px solid rgba(171,183,183,.3)', fontFamily: "'Inter', sans-serif", fontSize: 12, color: '#2b3437', borderRadius: '.125rem', outline: 'none' };

const yearOptions = (() => {
  const year = new Date().getFullYear();
  return Array.from({ length: 5 }, (_, index) => {
    const start = year - 3 + index;
    return `${start}-${String((start + 1) % 100).padStart(2, '0')}`;
  });
})();

const cgpaColor = (value: number) => {
  if (value >= 8) return { col: '#005bc1', bg: '#dbeafe' };
  if (value >= 7) return { col: '#0077b6', bg: '#e0f2fe' };
  if (value >= 6) return { col: '#586064', bg: '#f1f4f6' };
  return { col: '#9f403d', bg: '#fee2e2' };
};

function extractPayload<T>(response: any): T {
  return (response?.data?.data ?? response?.data) as T;
}

function statusLabel(status: string) {
  return status.replace('_', ' ');
}

function renderStudentRow(
  student: Student,
  index: number,
  status: StatusFilter,
  selectedIds: Set<string>,
  setSelectedIds: React.Dispatch<React.SetStateAction<Set<string>>>,
  isAdmin: boolean,
) {
  const branchColor = BRANCHES_COL[student.branch] || '#586064';
  const cgpaTone = cgpaColor(student.cgpa);
  const initials = student.name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase();
  const graduatedRow = status === 'GRADUATED' || student.status === 'GRADUATED';
  const selected = selectedIds.has(student.id);
  const rowBackground = selected ? '#f0f4ff' : graduatedRow ? '#fafbfc' : index % 2 === 0 ? '#fff' : '#fcfdfe';
  const hasCgpa = student.cgpa != null && student.cgpa > 0;

  return (
    <tr key={student.id} className={graduatedRow ? 'row-graduated' : ''} style={{ background: rowBackground }}>
      <td style={{ padding: '0 14px' }}>
        <input
          type="checkbox"
          checked={selected}
          onChange={() => setSelectedIds((previous) => {
            const next = new Set(previous);
            if (next.has(student.id)) next.delete(student.id);
            else next.add(student.id);
            return next;
          })}
          style={{ cursor: 'pointer', accentColor: '#005bc1' }}
        />
      </td>
      <td><span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12, fontWeight: 600, color: '#005bc1' }}>{student.reg}</span></td>
      <td>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ width: 24, height: 24, borderRadius: '.125rem', background: branchColor, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, fontWeight: 700, color: '#fff' }}>{initials}</span>
          </div>
          <span style={{ fontFamily: "'Inter', sans-serif", fontSize: 12, fontWeight: 500, color: '#2b3437' }}>{student.name}</span>
        </div>
      </td>
      <td><div style={{ display: 'flex', gap: 6, alignItems: 'center' }}><span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, color: '#586064' }}>{student.program}</span><span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, fontWeight: 700, padding: '1px 6px', background: `${branchColor}15`, color: branchColor }}>{student.branch}</span></div></td>
      <td style={{ textAlign: 'center' }}><span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12, fontWeight: 600, color: '#2b3437' }}>{student.sem}</span></td>
      <td style={{ textAlign: 'center' }}><span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: '#586064' }}>{student.batch}</span></td>
      <td style={{ textAlign: 'center' }}>
        {hasCgpa ? (
          <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', padding: '2px 8px', fontFamily: "'JetBrains Mono', monospace", fontSize: 11, fontWeight: 700, border: '1px solid', borderRadius: '.125rem', background: cgpaTone.bg, borderColor: `${cgpaTone.col}30`, color: cgpaTone.col }}>{student.cgpa}</span>
        ) : (
          <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minWidth: 28, padding: '2px 8px', fontFamily: "'JetBrains Mono', monospace", fontSize: 11, fontWeight: 700, borderRadius: '.125rem', background: '#f1f4f6', color: '#abb3b7' }}>—</span>
        )}
      </td>
      <td style={{ textAlign: 'center' }}>{student.backlogs > 0 ? <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 20, height: 20, fontFamily: "'JetBrains Mono', monospace", fontSize: 10, fontWeight: 900, background: '#fee2e2', color: '#9f403d', borderRadius: '.125rem' }}>{student.backlogs}</span> : <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: '#abb3b7' }}>—</span>}</td>
      <td style={{ textAlign: 'center' }}>
        {student.status === 'GRADUATED' ? (
          <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', padding: '2px 8px', background: '#f1f4f6', color: '#586064', fontFamily: "'Space Grotesk', sans-serif", fontSize: 8, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em', border: '1px solid rgba(171,183,183,.2)' }}>Graduated</span>
        ) : (
          <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.08em', color: student.status === 'ACTIVE' ? '#16a34a' : student.status === 'INACTIVE' ? '#9f403d' : '#d97706' }}>{statusLabel(student.status)}</span>
        )}
      </td>
      <td>{graduatedRow ? null : <div className="row-actions"><button style={iconBtnStyle}><span className="msf" style={iconStyle}>visibility</span></button>{isAdmin && <button style={iconBtnStyle}><span className="msf" style={iconStyle}>edit</span></button>}</div>}</td>
    </tr>
  );
}

export default function StudentListPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { toast, success, error } = useToast();
  const user = useAuthStore((state) => state.user);
  const headerCheckboxRef = useRef<HTMLInputElement>(null);

  const [searchText, setSearchText] = useState(searchParams.get('search') || '');
  const [showAddModal, setShowAddModal] = useState(false);
  const [bulkModal, setBulkModal] = useState<BulkModal>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [graduationYear, setGraduationYear] = useState(yearOptions[2] ?? '2024-25');
  const [addPayload, setAddPayload] = useState({ reg: '', name: '', email: '', phone: '', program: 'B.Tech', branch: 'CSE', semester: '1', section: '' });

  const search = searchParams.get('search') || '';
  const program = searchParams.get('program') || '';
  const branch = searchParams.get('branch') || '';
  const semester = searchParams.get('semester') || '';
  const section = searchParams.get('section') || '';
  const batch = searchParams.get('batch') || '';
  const rawStatus = searchParams.get('status') || 'ACTIVE';
  const status = STATUS_FILTERS.includes(rawStatus as StatusFilter) ? rawStatus as StatusFilter : 'ACTIVE';
  const hasBacklog = searchParams.get('hasBacklog') === 'true';
  const page = Number.parseInt(searchParams.get('page') || '1', 10);
  const limit = Number.parseInt(searchParams.get('limit') || '20', 10);
  const isAddStudentRoute = location.pathname === '/students/new';
  const isAdmin = user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN';

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (searchText !== search) {
        const next = new URLSearchParams(searchParams);
        if (searchText) next.set('search', searchText);
        else next.delete('search');
        next.set('page', '1');
        setSearchParams(next);
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchText, search, searchParams, setSearchParams]);

  useEffect(() => {
    setShowAddModal(isAddStudentRoute);
  }, [isAddStudentRoute]);

  const { data, isLoading, isError } = useStudents({
    search,
    program,
    branch,
    semester,
    section,
    batch,
    status,
    hasBacklog: hasBacklog ? true : undefined,
    page,
    limit,
  });

  const students = data?.data.data || [];
  const meta = data?.data.meta || { total: 0, active: 0, backlogs: 0, inactive: 0 };
  const totalPages = Math.max(1, Math.ceil(meta.total / limit));

  useEffect(() => {
    setSelectedIds((previous) => {
      const visible = new Set(students.map((student) => student.id));
      return new Set(Array.from(previous).filter((id) => visible.has(id)));
    });
  }, [students]);

  const selectedStudents = students.filter((student) => selectedIds.has(student.id));
  const allVisibleSelected = students.length > 0 && students.every((student) => selectedIds.has(student.id));
  const someVisibleSelected = students.some((student) => selectedIds.has(student.id)) && !allVisibleSelected;

  useEffect(() => {
    if (headerCheckboxRef.current) {
      headerCheckboxRef.current.indeterminate = someVisibleSelected;
    }
  }, [someVisibleSelected]);

  const selectedSemesters = Array.from(new Set(selectedStudents.map((student) => student.sem)));
  const promoteTargetSemester = selectedStudents.length > 0 && selectedSemesters.length === 1 && selectedStudents.every((student) => student.status === 'ACTIVE') && selectedStudents[0]!.sem < 8
    ? selectedStudents[0]!.sem + 1
    : null;
  const canGraduate = selectedStudents.length > 0 && selectedStudents.every((student) => student.sem === 8 && student.status === 'ACTIVE');

  const addMutation = useAddStudent();
  const promoteMutation = useMutation({
    mutationFn: async () => extractPayload<{ promoted: number; enrolled: number }>(await studentApi.bulkPromote({ studentIds: selectedStudents.map((student) => student.id), toSemester: promoteTargetSemester! })),
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({ queryKey: ['students'] });
      success(`${result.promoted} students promoted to Sem ${promoteTargetSemester}`, 'PROMOTION');
      setSelectedIds(new Set());
      setBulkModal(null);
    },
    onError: (mutationError: any) => error(mutationError.response?.data?.error?.message || 'Failed to promote students.', 'PROMOTION'),
  });
  const graduateMutation = useMutation({
    mutationFn: async () => extractPayload<{ graduated: number }>(await studentApi.bulkGraduate({ studentIds: selectedStudents.map((student) => student.id) })),
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({ queryKey: ['students'] });
      success(`${result.graduated} students graduated · Class of ${graduationYear}`, 'GRADUATION');
      setSelectedIds(new Set());
      setBulkModal(null);
    },
    onError: (mutationError: any) => error(mutationError.response?.data?.error?.message || 'Failed to graduate students.', 'GRADUATION'),
  });
  const inactiveMutation = useMutation({
    mutationFn: async () => extractPayload<{ updated: number }>(await studentApi.bulkStatus({ studentIds: selectedStudents.map((student) => student.id), status: 'INACTIVE' })),
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({ queryKey: ['students'] });
      success(`${result.updated} students marked inactive.`, 'STATUS');
      setSelectedIds(new Set());
      setBulkModal(null);
    },
    onError: (mutationError: any) => error(mutationError.response?.data?.error?.message || 'Failed to update student status.', 'STATUS'),
  });
  const deactivateMutation = useMutation({
    mutationFn: async () => extractPayload<{ deactivated: number }>(await studentApi.bulkDeactivate({ studentIds: selectedStudents.map((student) => student.id) })),
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({ queryKey: ['students'] });
      success(`${result.deactivated} students deactivated.`, 'DEACTIVATE');
      setSelectedIds(new Set());
      setBulkModal(null);
    },
    onError: (mutationError: any) => error(mutationError.response?.data?.error?.message || 'Failed to deactivate students.', 'DEACTIVATE'),
  });

  const handleFilterChange = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value && !(key === 'status' && value === 'ACTIVE')) next.set(key, value);
    else next.delete(key);
    next.set('page', '1');
    setSearchParams(next);
  };

  const clearAllFilters = () => {
    setSearchParams(new URLSearchParams());
    setSearchText('');
  };

  const hasAnyFilter = Boolean(search || program || branch || semester || section || batch || status !== 'ACTIVE' || hasBacklog);
  const pages = useMemo(() => {
    if (totalPages <= 7) return Array.from({ length: totalPages }, (_, index) => index + 1);
    const items: Array<number | string> = [1];
    if (page > 3) items.push('...');
    for (let value = Math.max(2, page - 1); value <= Math.min(totalPages - 1, page + 1); value += 1) items.push(value);
    if (page < totalPages - 2) items.push('...');
    items.push(totalPages);
    return items;
  }, [page, totalPages]);

  const handleAddSubmit = () => {
    if (!addPayload.reg || !addPayload.name) {
      toast('Registration number and name required', 'STUDENTS');
      return;
    }
    addMutation.mutate({ ...addPayload, semester: Number.parseInt(addPayload.semester, 10) }, { onSuccess: () => closeAddModal() });
  };

  const closeAddModal = () => {
    setShowAddModal(false);
    if (isAddStudentRoute) navigate('/students');
  };

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <style>{`
        .search-input{width:100%;background:#fff;border:1px solid rgba(171,183,183,.3);padding:10px 10px 10px 38px;font-family:'Inter',sans-serif;font-size:13px;color:#2b3437;border-radius:.125rem;outline:none}
        .search-input:focus{border-color:#005bc1;box-shadow:0 0 0 3px rgba(0,91,193,.07)}
        .filter-pill{display:flex;align-items:center;gap:5px;padding:6px 12px;background:#fff;border:1px solid rgba(171,183,183,.3);font-family:'Space Grotesk',sans-serif;font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:.1em;color:#586064;cursor:pointer;border-radius:.125rem}
        .filter-pill.active{background:#005bc1;color:#fff;border-color:#005bc1}
        .tbl{width:100%;border-collapse:collapse}.tbl th{padding:8px 14px;text-align:left;border-bottom:1px solid rgba(171,183,183,.2);position:sticky;top:0;background:#fff;z-index:2}.tbl td{padding:0 14px;border-bottom:1px solid rgba(171,183,183,.1)}
        .tbl tbody tr{height:48px;transition:background .12s}.tbl tbody tr:hover{background:#f0f4ff}.tbl tbody tr.row-graduated:hover{background:#fafbfc}
        .row-actions{opacity:0;transition:opacity .12s;display:flex;align-items:center;gap:4px;justify-content:flex-end}.tbl tbody tr:hover .row-actions{opacity:1}
        .bulk-toolbar{background:#1e2329;height:44px;padding:0 14px;display:flex;align-items:center;justify-content:space-between;gap:12px;animation:toolbar-in .12s ease both}
        .bulk-btn{display:inline-flex;align-items:center;justify-content:center;padding:7px 12px;background:transparent;border:1px solid rgba(255,255,255,.2);color:#fff;border-radius:.125rem;font-family:'Space Grotesk',sans-serif;font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.12em;cursor:pointer}
        .bulk-btn:disabled{opacity:.35;cursor:not-allowed}.bulk-btn.soft{color:#fca5a5}.bulk-btn.danger{background:#9f403d;border-color:#9f403d}
        .bulk-close{width:26px;height:26px;display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);color:#fff;cursor:pointer;border-radius:.125rem}
        @keyframes toolbar-in{from{opacity:0;transform:translateY(-3px)}to{opacity:1;transform:none}}
      `}</style>

      <div style={{ flexShrink: 0, background: 'rgba(255,255,255,.92)', backdropFilter: 'blur(12px)', borderBottom: '1px solid rgba(171,183,183,.18)', padding: '0 24px', height: 52, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.15em', color: '#737c7f' }}>[ STUDENT RECORDS ]</div>
          <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 13, fontWeight: 700, color: '#2b3437', marginTop: 1 }}>{meta.total} students across all programs</div>
        </div>
        {isAdmin && (
          <div style={{ display: 'flex', gap: 8 }}>
            <Button variant="ghost" icon="upload_file" onClick={() => navigate('/admin/uploads')}>Bulk Upload</Button>
            <Button variant="primary" icon="person_add" onClick={() => navigate('/students/new')}>Add Student</Button>
          </div>
        )}
      </div>

      <div style={{ flexShrink: 0, background: '#fff', borderBottom: '1px solid rgba(171,183,183,.15)', padding: '12px 24px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ position: 'relative' }}>
          <span className="msf" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', fontSize: 18, color: '#abb3b7', fontFamily: "'Material Symbols Outlined'" }}>search</span>
          <input className="search-input" placeholder="[ SEARCH BY NAME OR REGISTRATION NUMBER ]" value={searchText} onChange={(event) => setSearchText(event.target.value)} />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <div className={`filter-pill ${!hasAnyFilter ? 'active' : ''}`} onClick={clearAllFilters}>ALL ({meta.total})</div>
          <select value={program} onChange={(event) => handleFilterChange('program', event.target.value)} style={selectStyle}><option value="">PROGRAM</option><option value="B.Tech">B.TECH</option><option value="B.Arch">B.ARCH</option><option value="MCA">MCA</option><option value="M.Tech">M.TECH</option></select>
          <select value={branch} onChange={(event) => handleFilterChange('branch', event.target.value)} style={selectStyle}><option value="">BRANCH</option><option value="CSE">CSE</option><option value="IT">IT</option><option value="EE">EE</option><option value="ECE">ECE</option><option value="CIVIL">CIVIL</option><option value="MECH">MECH</option></select>
          <select value={semester} onChange={(event) => handleFilterChange('semester', event.target.value)} style={selectStyle}><option value="">SEMESTER</option>{[1,2,3,4,5,6,7,8].map((value) => <option key={value} value={String(value)}>SEM {value}</option>)}</select>
          <select value={section} onChange={(event) => handleFilterChange('section', event.target.value)} style={selectStyle}><option value="">All</option><option value="A">A</option><option value="B">B</option></select>
          <select value={batch} onChange={(event) => handleFilterChange('batch', event.target.value)} style={selectStyle}><option value="">BATCH</option>{[2021,2022,2023,2024].map((value) => <option key={value} value={String(value)}>BATCH {value}</option>)}</select>
          <select value={status} onChange={(event) => handleFilterChange('status', event.target.value)} style={selectStyle}><option value="ALL">ALL</option><option value="ACTIVE">ACTIVE</option><option value="GRADUATED">GRADUATED</option><option value="INACTIVE">INACTIVE</option><option value="DROPPED_OUT">DROPPED OUT</option></select>
          <div className={`filter-pill ${hasBacklog ? 'active' : ''}`} onClick={() => handleFilterChange('hasBacklog', hasBacklog ? '' : 'true')}>HAS BACKLOG</div>
          {hasAnyFilter && <Button variant="danger" onClick={clearAllFilters}>Clear All</Button>}
        </div>

        {selectedIds.size > 0 ? (
          <div className="bulk-toolbar">
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <button className="bulk-close" onClick={() => setSelectedIds(new Set())}><span className="msf" style={{ fontFamily: "'Material Symbols Outlined'", fontSize: 14 }}>close</span></button>
              <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.12em', color: '#fff' }}>{selectedIds.size} students selected</span>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button className="bulk-btn" disabled={!promoteTargetSemester} onClick={() => setBulkModal('promote')}>Promote Semester</button>
              <button className="bulk-btn" disabled={!canGraduate} onClick={() => setBulkModal('graduate')}>Mark Graduated</button>
              <button className="bulk-btn soft" onClick={() => setBulkModal('inactive')}>Set Inactive</button>
              <button className="bulk-btn danger" onClick={() => setBulkModal('deactivate')}>Deactivate</button>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            <span style={statsLabelStyle}>SHOWING {students.length > 0 ? (page - 1) * limit + 1 : 0}-{Math.min(page * limit, meta.total)} OF {meta.total}</span>
            <span style={statsLabelStyle}>ACTIVE: <span style={{ color: '#16a34a', fontWeight: 700 }}>{meta.active}</span></span>
            <span style={statsLabelStyle}>WITH BACKLOGS: <span style={{ color: '#d97706', fontWeight: 700 }}>{meta.backlogs}</span></span>
            <span style={statsLabelStyle}>INACTIVE: <span style={{ color: '#9f403d', fontWeight: 700 }}>{meta.inactive}</span></span>
          </div>
        )}
      </div>

      {status === 'GRADUATED' && (
        <div style={{ flexShrink: 0, padding: '12px 24px 0 24px', background: '#fff' }}>
          <div style={{ padding: '10px 14px', background: '#f1f4f6', border: '1px solid rgba(171,183,183,.2)', fontFamily: "'Inter', sans-serif", fontSize: 12, color: '#586064' }}>Showing graduated students - records are read-only</div>
        </div>
      )}

      <div style={{ flex: 1, overflow: 'auto', background: '#fff' }}>
        <table className="tbl">
          <thead>
            <tr>
              <th style={{ width: 140 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input ref={headerCheckboxRef} type="checkbox" checked={allVisibleSelected} onChange={() => setSelectedIds(allVisibleSelected ? new Set() : new Set(students.map((student) => student.id)))} style={{ cursor: 'pointer', accentColor: '#005bc1' }} />
                  <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.1em', color: selectedIds.size > 0 ? '#005bc1' : '#737c7f' }}>{selectedIds.size > 0 ? `${selectedIds.size} selected` : 'Select all'}</span>
                </div>
              </th>
              {['REG. NO', 'STUDENT NAME', 'PROGRAM · BRANCH', 'SEM', 'BATCH', 'CGPA', 'BACKLOGS', 'STATUS', ''].map((label, index) => (
                <th key={label || index} style={index >= 3 && index <= 7 ? { textAlign: 'center' } : index === 8 ? { width: 80 } : undefined}>{label ? <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f' }}>{label}</span> : null}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? <tr><td colSpan={10} style={emptyStateCell}>LOADING...</td></tr> : isError ? <tr><td colSpan={10} style={emptyStateCell}>ERROR LOADING STUDENTS</td></tr> : students.length === 0 ? <tr><td colSpan={10} style={emptyStateCell}>NO STUDENTS FOUND</td></tr> : students.map((student, index) => renderStudentRow(student, index, status, selectedIds, setSelectedIds, isAdmin))}
          </tbody>
        </table>
      </div>

      <div style={{ flexShrink: 0, background: '#fff', borderTop: '1px solid rgba(171,183,183,.15)', padding: '10px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={statsLabelStyle}>SHOWING {students.length > 0 ? (page - 1) * limit + 1 : 0}-{Math.min(page * limit, meta.total)} OF {meta.total}</span>
        <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
          <button className="pg-btn" disabled={page === 1} onClick={() => handleFilterChange('page', String(page - 1))}><span className="msf" style={iconStyle}>chevron_left</span></button>
          {pages.map((value, index) => value === '...' ? <span key={`${value}-${index}`} style={{ padding: '0 4px', fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: '#abb3b7' }}>...</span> : <button key={`${value}-${index}`} className={`pg-btn ${value === page ? 'active' : ''}`} onClick={() => handleFilterChange('page', String(value))}>{value}</button>)}
          <button className="pg-btn" disabled={page === totalPages} onClick={() => handleFilterChange('page', String(page + 1))}><span className="msf" style={iconStyle}>chevron_right</span></button>
        </div>
      </div>

      <Modal isOpen={showAddModal} onClose={closeAddModal} title="New Student Record" subtitle="[ ADD STUDENT ]" width={520}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          {[
            ['reg', 'REGISTRATION NUMBER'], ['name', 'FULL NAME'], ['email', 'EMAIL ADDRESS'], ['phone', 'PHONE NUMBER'],
          ].map(([key, label]) => (
            <div key={key} style={{ gridColumn: key === 'name' ? 'span 2' : undefined }}>
              <div style={fieldLabelStyle}>[ {label} ]</div>
              <input value={addPayload[key as keyof typeof addPayload]} onChange={(event) => setAddPayload((previous) => ({ ...previous, [key]: event.target.value }))} style={fieldInputStyle} />
            </div>
          ))}
          <div><div style={fieldLabelStyle}>[ PROGRAM ]</div><select value={addPayload.program} onChange={(event) => setAddPayload((previous) => ({ ...previous, program: event.target.value }))} style={fieldInputStyle}><option>B.Tech</option><option>B.Arch</option><option>MCA</option><option>M.Tech</option></select></div>
          <div><div style={fieldLabelStyle}>[ BRANCH ]</div><select value={addPayload.branch} onChange={(event) => setAddPayload((previous) => ({ ...previous, branch: event.target.value }))} style={fieldInputStyle}><option>CSE</option><option>IT</option><option>EE</option><option>ECE</option><option>CIVIL</option></select></div>
          <div><div style={fieldLabelStyle}>[ CURRENT SEMESTER ]</div><select value={addPayload.semester} onChange={(event) => setAddPayload((previous) => ({ ...previous, semester: event.target.value }))} style={fieldInputStyle}>{[1,2,3,4,5,6,7,8].map((value) => <option key={value} value={String(value)}>{value}</option>)}</select></div>
          <div><div style={fieldLabelStyle}>[ SECTION (OPTIONAL) ]</div><select value={addPayload.section} onChange={(event) => setAddPayload((previous) => ({ ...previous, section: event.target.value }))} style={fieldInputStyle}><option value="">None</option><option>A</option><option>B</option></select></div>
        </div>
        <div style={{ marginTop: 16, display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <Button variant="ghost" onClick={closeAddModal}>Cancel</Button>
          <Button variant="primary" onClick={handleAddSubmit} loading={addMutation.isPending}>Add Student</Button>
        </div>
      </Modal>

      <Modal isOpen={bulkModal === 'promote'} onClose={() => setBulkModal(null)} title="Promote Selected Students" subtitle="[ PROMOTE SEMESTER ]" footer={<><Button variant="ghost" onClick={() => setBulkModal(null)}>Cancel</Button><Button variant="primary" onClick={() => promoteMutation.mutate()} loading={promoteMutation.isPending} disabled={!promoteTargetSemester}>Promote {selectedStudents.length} Students</Button></>}>
        <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 12, color: '#586064', lineHeight: 1.6 }}>Promote {selectedStudents.length} students to Semester {promoteTargetSemester}? This will also auto-enroll them in the next semester&apos;s offerings.</div>
        <div style={{ marginTop: 14 }}><div style={fieldLabelStyle}>[ TARGET SEMESTER ]</div><div style={{ ...fieldInputStyle, background: '#f8fafb', fontFamily: "'JetBrains Mono', monospace" }}>{promoteTargetSemester ?? '--'}</div></div>
      </Modal>

      <Modal isOpen={bulkModal === 'graduate'} onClose={() => setBulkModal(null)} title="Graduate Selected Students" subtitle="[ MARK AS GRADUATED ]" footer={<><Button variant="ghost" onClick={() => setBulkModal(null)}>Cancel</Button><Button variant="primary" onClick={() => graduateMutation.mutate()} loading={graduateMutation.isPending} disabled={!canGraduate}>Graduate {selectedStudents.length} Students</Button></>}>
        <div style={{ padding: '10px 12px', background: '#fff8f0', border: '1px solid rgba(217,119,6,.2)', fontFamily: "'Inter', sans-serif", fontSize: 12, color: '#8a5a11', lineHeight: 1.5 }}>This action cannot be undone. Graduated students will no longer appear in active lists. Their academic records are permanently kept.</div>
        <div style={{ marginTop: 14, fontFamily: "'Inter', sans-serif", fontSize: 12, color: '#586064' }}>{selectedStudents.length} students from Sem 8 will be marked as graduated.</div>
        <div style={{ marginTop: 14 }}><div style={fieldLabelStyle}>[ ACADEMIC YEAR ]</div><select value={graduationYear} onChange={(event) => setGraduationYear(event.target.value)} style={fieldInputStyle}>{yearOptions.map((option) => <option key={option} value={option}>{option}</option>)}</select></div>
      </Modal>

      <Modal isOpen={bulkModal === 'inactive'} onClose={() => setBulkModal(null)} title="Set Selected Students Inactive" subtitle="[ SET INACTIVE ]" footer={<><Button variant="ghost" onClick={() => setBulkModal(null)}>Cancel</Button><Button variant="danger" onClick={() => inactiveMutation.mutate()} loading={inactiveMutation.isPending}>Set Inactive</Button></>}>
        <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 12, color: '#586064', lineHeight: 1.6 }}>Mark {selectedStudents.length} students as inactive? They will be hidden from active lists but all records are kept.</div>
      </Modal>

      <Modal isOpen={bulkModal === 'deactivate'} onClose={() => setBulkModal(null)} title="Deactivate Selected Students" subtitle="[ DEACTIVATE ]" footer={<><Button variant="ghost" onClick={() => setBulkModal(null)}>Cancel</Button><Button variant="primary" onClick={() => deactivateMutation.mutate()} loading={deactivateMutation.isPending} style={{ background: '#9f403d' }}>Deactivate</Button></>}>
        <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 12, color: '#586064', lineHeight: 1.6 }}>Deactivate {selectedStudents.length} students? This is a soft action that keeps all records but removes them from active lists.</div>
      </Modal>
    </div>
  );
}

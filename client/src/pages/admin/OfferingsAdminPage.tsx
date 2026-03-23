import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import client from '../../api/client';
import { useToast } from '../../components/ui/Toast';
import Modal from '../../components/ui/Modal';
import Button from '../../components/ui/Button';
import { PageContainer, PageHeader, PageFilterBar, PageContent } from '../../components/layout/PageLayout';

// ─── Types ─────────────────────────────────────────────────────────────────

type GridBranch = { id: string; code: string; name: string };
type GridProgress = { mid: number; quiz: number; asn: number; att: number; end: number };
type GridCell = {
  offeringId: string | null;
  faculty: { id: string; name: string } | null;
  isLocked: boolean;
  progress: GridProgress;
};
type GridRow = {
  subject: { id: string; code: string; name: string; isShared: boolean };
  cells: Record<string, GridCell>;
};
type GridData = { branches: GridBranch[]; rows: GridRow[] };

type FacultyUser = { id: string; name: string; email: string; department?: string };
type SubjectOption = { id: string; code: string; name: string };
type BranchOption = { id: string; code: string; name: string };

// ─── Helpers ───────────────────────────────────────────────────────────────

const PROGRAM_OPTIONS = [
  { code: 'BTECH', label: 'B.Tech', semesters: 8 },
  { code: 'BARCH', label: 'B.Arch', semesters: 10 },
  { code: 'MCA', label: 'MCA', semesters: 4 },
  { code: 'MTECH', label: 'M.Tech', semesters: 4 },
  { code: 'MSC', label: 'M.Sc', semesters: 4 },
  { code: 'MBA', label: 'MBA', semesters: 4 },
];
const AY_OPTIONS = ['2024-25', '2025-26', '2023-24'];

const HL = {
  font: "'Space Grotesk', sans-serif",
  size: 9,
  fw: 700,
  up: 'uppercase' as const,
  ls: '.12em',
  color: '#737c7f',
};
const MONO = "'JetBrains Mono', monospace";

function initials(name: string) {
  return name.split(' ').filter(Boolean).map(w => w[0]).join('').slice(0, 2).toUpperCase();
}

function swatchDot(v: number) {
  if (v >= 100) return '#16a34a';
  if (v > 0) return '#005bc1';
  return '#dbe4e7';
}

function ProgressDots({ p, tooltip }: { p: GridProgress; tooltip?: boolean }) {
  const keys: [keyof GridProgress, string][] = [['mid', 'MID'], ['quiz', 'QZ'], ['asn', 'ASN'], ['att', 'ATT'], ['end', 'END']];
  const tip = keys.map(([k, l]) => `${l}: ${p[k]}%`).join('\n');
  return (
    <div style={{ display: 'flex', gap: 2, marginTop: 4 }} title={tooltip ? tip : undefined}>
      {keys.map(([k]) => (
        <span key={k} style={{ width: 8, height: 8, borderRadius: '50%', background: swatchDot(p[k]), display: 'inline-block', border: '1px solid rgba(171,183,183,.2)' }} />
      ))}
    </div>
  );
}

function GridCellView({
  cell,
  branch,
  onAssign,
}: {
  cell: GridCell;
  branch: GridBranch;
  onAssign: () => void;
}) {
  const [hover, setHover] = useState(false);

  if (!cell.offeringId) {
    return (
      <td style={{ padding: '12px 10px', background: '#fafbfc', textAlign: 'center', minWidth: 120, borderRight: '1px solid rgba(171,183,183,.1)' }}>
        <span style={{ fontFamily: MONO, fontSize: 14, color: '#dbe4e7', letterSpacing: '.05em' }}>—</span>
      </td>
    );
  }

  if (cell.isLocked) {
    return (
      <td style={{ padding: '10px', background: '#f1f4f6', minWidth: 120, borderRight: '1px solid rgba(171,183,183,.1)' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <span className="msf" style={{ fontSize: 12, color: '#586064' }}>lock</span>
            <span style={{ fontFamily: "'Inter', sans-serif", fontSize: 11, color: '#586064' }}>{cell.faculty?.name ?? 'Unassigned'}</span>
          </div>
          {cell.faculty && <ProgressDots p={cell.progress} tooltip />}
        </div>
      </td>
    );
  }

  if (!cell.faculty) {
    return (
      <td style={{ padding: '10px', background: '#fff8f0', border: '1px solid rgba(217,119,6,.15)', minWidth: 120, borderRight: '1px solid rgba(171,183,183,.1)' }}>
        <button
          onClick={onAssign}
          className="flex items-center gap-1 px-2 py-1 bg-transparent border border-[#d97706]/40 text-[#d97706] cursor-pointer rounded-sm font-label text-2xs font-bold uppercase tracking-widest whitespace-nowrap"
        >
          <span className="msf text-base">person_add</span>+ ASSIGN
        </button>
      </td>
    );
  }

  return (
    <td
      className="p-2.5 bg-white min-w-[140px] border-r border-outline/10 cursor-pointer transition-colors relative"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <div className="flex items-center gap-2">
        <div className="w-6 h-6 bg-primary-bg border border-primary/20 text-primary flex items-center justify-center font-mono text-xs font-bold shrink-0">
          {initials(cell.faculty.name)}
        </div>
        <div className="min-w-0">
          <div className="font-sans text-xs font-medium text-on-surface whitespace-nowrap overflow-hidden text-ellipsis max-w-[110px]">{cell.faculty.name}</div>
          <ProgressDots p={cell.progress} tooltip />
        </div>
      </div>
      {hover && (
        <button
          onClick={onAssign}
          className="absolute top-1.5 right-1.5 px-1.5 py-0.5 bg-transparent border border-primary/30 text-primary cursor-pointer rounded-sm font-label text-[7px] font-bold uppercase tracking-widest"
        >
          Change
        </button>
      )}
    </td>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────────────

export default function OfferingsAdminPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // ── Filter state
  const [program, setProgram] = useState('');
  const [semester, setSemester] = useState('');
  const [ay, setAy] = useState('2024-25');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>(() => {
    return (localStorage.getItem('spars_offerings_view') as 'grid' | 'table') ?? 'grid';
  });

  // ── Modals
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [assignModal, setAssignModal] = useState<{
    offeringId: string;
    subjectId: string;
    subjectName: string;
    branchCode: string;
    isShared: boolean;
    allBranchOfferings: { branchCode: string; offeringId: string }[];
  } | null>(null);
  const [selectedFacultyId, setSelectedFacultyId] = useState('');
  const [bulkBranches, setBulkBranches] = useState<string[]>([]);

  // ── New offering form
  const [newOffering, setNewOffering] = useState({ subjectId: '', branchId: '', semesterNumber: '1', academicYear: '2024-25' });

  const programObj = PROGRAM_OPTIONS.find(p => p.code === program);
  const semesterOptions = programObj ? Array.from({ length: programObj.semesters }, (_, i) => i + 1) : [];

  const gridEnabled = !!program && !!semester && !!ay;

  // ── Queries
  const { data: gridData, isLoading: gridLoading } = useQuery<GridData>({
    queryKey: ['offerings_grid', program, semester, ay],
    queryFn: async () => {
      const r = await client.get('/offerings/grid', { params: { programCode: program, semester, academicYear: ay } });
      return r.data.data ?? r.data;
    },
    enabled: gridEnabled,
  });

  const { data: allOfferings = [], isLoading: tableLoading } = useQuery<any[]>({
    queryKey: ['admin_offerings'],
    queryFn: async () => {
      const r = await client.get('/offerings');
      return Array.isArray(r.data) ? r.data : Array.isArray(r.data?.data) ? r.data.data : [];
    },
    enabled: viewMode === 'table',
  });

  const { data: facultyUsers = [] } = useQuery<FacultyUser[]>({
    queryKey: ['faculty_users'],
    queryFn: async () => {
      const r = await client.get('/users', { params: { role: 'FACULTY' } });
      return Array.isArray(r.data?.data) ? r.data.data : Array.isArray(r.data) ? r.data : [];
    },
  });

  const { data: subjects = [] } = useQuery<SubjectOption[]>({
    queryKey: ['subjects', 'options'],
    queryFn: async () => { const r = await client.get('/subjects'); return Array.isArray(r.data) ? r.data : r.data?.data ?? []; },
  });

  const { data: branches = [] } = useQuery<BranchOption[]>({
    queryKey: ['branches', 'options'],
    queryFn: async () => { const r = await client.get('/branches'); return Array.isArray(r.data) ? r.data : r.data?.data ?? []; },
  });

  // ── Mutations
  const assignMutation = useMutation({
    mutationFn: async ({ offeringIds, userId }: { offeringIds: string[]; userId: string }) => {
      if (offeringIds.length === 1) {
        return client.post(`/offerings/${offeringIds[0]}/assign-faculty`, { userId });
      }
      return client.post('/offerings/bulk-assign-faculty', { userId, offeringIds });
    },
    onSuccess: () => {
      toast('Faculty assigned successfully', 'success');
      queryClient.invalidateQueries({ queryKey: ['offerings_grid'] });
      queryClient.invalidateQueries({ queryKey: ['admin_offerings'] });
      setAssignModal(null);
      setSelectedFacultyId('');
      setBulkBranches([]);
    },
    onError: (e: any) => toast(e?.response?.data?.error?.message ?? 'Failed to assign faculty', 'error'),
  });

  const EMPTY_OFFERING = { subjectId: '', branchId: '', semesterNumber: '1', academicYear: '2024-25' };

  function closeAddModal() {
    setAddModalOpen(false);
    setNewOffering(EMPTY_OFFERING);
  }

  const createMutation = useMutation({
    mutationFn: () => {
      if (!newOffering.subjectId || !newOffering.branchId || !newOffering.academicYear) {
        throw new Error('Subject, branch, and academic year are required.');
      }
      return client.post('/offerings', {
        subjectId: newOffering.subjectId,
        branchId: newOffering.branchId,
        semesterNumber: Number(newOffering.semesterNumber),
        academicYear: newOffering.academicYear,
      });
    },
    onSuccess: (r) => {
      const count = r.data?.autoEnrolledCount ?? r.data?.data?.autoEnrolledCount ?? 0;
      toast(`Offering created. ${count} students auto-enrolled.`, 'success');
      queryClient.invalidateQueries({ queryKey: ['offerings_grid'] });
      queryClient.invalidateQueries({ queryKey: ['admin_offerings'] });
      setAddModalOpen(false);
      setNewOffering(EMPTY_OFFERING);
    },
    onError: (e: any) => {
      const msg = e?.response?.data?.message ?? e?.message ?? 'Failed to create offering.';
      toast(msg, 'error');
    },
  });

  // ── Summary stats
  const summary = useMemo(() => {
    if (!gridData) return { total: 0, assigned: 0, unassigned: 0, locked: 0 };
    let total = 0, assigned = 0, unassigned = 0, locked = 0;
    for (const row of gridData.rows) {
      for (const b of gridData.branches) {
        const cell = row.cells[b.id];
        if (!cell?.offeringId) continue;
        total++;
        if (cell.isLocked) locked++;
        else if (cell.faculty) assigned++;
        else unassigned++;
      }
    }
    return { total, assigned, unassigned, locked };
  }, [gridData]);

  function openAssign(row: GridRow, branchId: string, cell: GridCell) {
    if (!cell.offeringId || cell.isLocked) return;
    const allBranchOfferings = gridData!.branches
      .map(b => ({ branchCode: b.code, offeringId: row.cells[b.id]?.offeringId ?? '' }))
      .filter(x => x.offeringId);
    setAssignModal({
      offeringId: cell.offeringId,
      subjectId: row.subject.id,
      subjectName: `${row.subject.code} ${row.subject.name}`,
      branchCode: gridData!.branches.find(b => b.id === branchId)?.code ?? '',
      isShared: row.subject.isShared,
      allBranchOfferings,
    });
    setBulkBranches([cell.offeringId]);
    setSelectedFacultyId('');
  }

  function switchView(mode: 'grid' | 'table') {
    setViewMode(mode);
    localStorage.setItem('spars_offerings_view', mode);
  }

  return (
    <PageContainer>
      <style>{`
        .og-select { padding: 7px 12px; background: #fff; border: 1px solid rgba(171,179,183,.3); font-family: 'Space Grotesk', sans-serif; font-size: 10px; font-weight: 600; text-transform: uppercase; letter-spacing: .1em; color: #2b3437; border-radius: .125rem; cursor: pointer; outline: none; appearance: none; padding-right: 24px; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M0 0l5 6 5-6z' fill='%23737c7f'/%3E%3C/svg%3E"); background-repeat: no-repeat; background-position: right 8px center; min-width: 140px; }
        .og-select:focus { border-color: #005bc1; }
        .og-tbl { border-collapse: collapse; width: 100%; }
        .og-tbl th { padding: 10px 14px; text-align: left; border-bottom: 2px solid rgba(171,183,183,.2); background: #fff; position: sticky; top: 0; z-index: 3; }
        .og-tbl td { padding: 0 14px; border-bottom: 1px solid rgba(171,183,183,.1); }
        .og-tbl tbody tr { height: 52px; }
        .og-tbl tbody tr:hover { background: #f0f4ff; }
        .grid-tbl { border-collapse: collapse; }
        .grid-tbl th { padding: 10px 14px; text-align: left; border-bottom: 2px solid rgba(171,183,183,.2); background: #fff; position: sticky; top: 0; z-index: 3; white-space: nowrap; }
        .grid-tbl td { vertical-align: middle; border-bottom: 1px solid rgba(171,183,183,.1); }
        .fi-field { width: 100%; padding: 9px 12px; background: #fff; border: 1px solid rgba(171,179,183,.3); font-family: 'Inter', sans-serif; font-size: 12px; color: #2b3437; border-radius: .125rem; outline: none; }
        .view-btn { padding: '6px 12px', border-radius: '.125rem', cursor: 'pointer' }
      `}</style>

      <PageHeader
        subtitle="[ COURSE OFFERING MANAGEMENT ]"
        title={`Faculty Assignment · ${ay}`}
        actions={
          <>
            <Button variant="ghost" onClick={() => navigate('/admin/subjects')} icon="menu_book">
              MANAGE SUBJECTS
            </Button>
            <Button variant="primary" onClick={() => setAddModalOpen(true)} icon="add">
              NEW OFFERING
            </Button>
          </>
        }
      >
        <p className="font-sans text-xs text-outline m-0 mt-1">Select a program and semester to assign faculty to course offerings.</p>
      </PageHeader>

      <PageFilterBar>
        <select className="og-select" value={program} onChange={(e) => { setProgram(e.target.value); setSemester(''); }}>
          <option value="">PROGRAM ▾</option>
          {PROGRAM_OPTIONS.map(p => <option key={p.code} value={p.code}>{p.label}</option>)}
        </select>
        <select className="og-select" value={semester} onChange={(e) => setSemester(e.target.value)} disabled={!program}>
          <option value="">SEMESTER ▾</option>
          {semesterOptions.map(s => <option key={s} value={s}>Semester {s}</option>)}
        </select>
        <select className="og-select" value={ay} onChange={(e) => setAy(e.target.value)}>
          {AY_OPTIONS.map(y => <option key={y} value={y}>{y}</option>)}
        </select>

        <div className="ml-auto flex gap-1.5">
          {/* View toggle */}
          <div className="flex border border-outline/30 rounded overflow-hidden">
            {(['grid', 'table'] as const).map(v => (
              <button
                key={v}
                onClick={() => switchView(v)}
                className={`px-3 py-1.5 border-none cursor-pointer font-label text-2xs font-bold uppercase tracking-widest flex items-center gap-1.5 ${viewMode === v ? 'bg-inverse-surface text-surface-white' : 'bg-surface-white text-on-surface-var'}`}
              >
                <span className="msf text-lg">{v === 'grid' ? 'grid_view' : 'view_list'}</span>
                {v === 'grid' ? '⊞ GRID' : '☰ TABLE'}
              </button>
            ))}
          </div>
        </div>
      </PageFilterBar>

      <PageContent noPadding>

        {/* ── GRID VIEW ── */}
        {viewMode === 'grid' && (
          <>
            {!gridEnabled ? (
              /* Empty state — prompt */
              <div className="flex flex-col items-center justify-center h-full gap-2.5 p-16">
                <span className="msf text-[48px] text-[#dbe4e7]">tune</span>
                <div className="font-label text-sm uppercase tracking-widest text-[#abb3b7]">[ SELECT PROGRAM AND SEMESTER ]</div>
                <div className="font-sans text-base text-[#abb3b7] text-center">Choose a program and semester above to see the offering grid.</div>
              </div>
            ) : gridLoading ? (
              <div className="p-12 text-center font-label text-sm uppercase tracking-widest text-[#abb3b7]">LOADING GRID...</div>
            ) : !gridData || gridData.rows.length === 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: 10, padding: 60 }}>
                <span className="msf text-[40px] text-[#dbe4e7]">inbox</span>
                <div className="font-label text-sm uppercase tracking-widest text-[#abb3b7]">[ NO OFFERINGS FOUND ]</div>
                <div className="font-sans text-base text-[#abb3b7]">No offerings for this program / semester / year combination.</div>
                <Button variant="primary" style={{ marginTop: 8 }} onClick={() => setAddModalOpen(true)} icon="add">ADD FIRST OFFERING</Button>
              </div>
            ) : (
              <>
                <div style={{ overflowX: 'auto', background: '#fff' }}>
                  <table className="grid-tbl" style={{ minWidth: 600 }}>
                    <thead>
                      <tr>
                        <th style={{ minWidth: 200, left: 0, zIndex: 4, background: '#fff' }}>
                          <span style={{ ...HL, fontFamily: HL.font, fontSize: HL.size }}>Subject</span>
                        </th>
                        {gridData.branches.map(b => (
                          <th key={b.id} style={{ minWidth: 140, textAlign: 'center' }}>
                            <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                              <span style={{ padding: '3px 8px', borderRadius: '.125rem', background: '#dbeafe', color: '#005bc1', fontFamily: HL.font, fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em' }}>{b.code}</span>
                              <span style={{ fontFamily: "'Inter', sans-serif", fontSize: 10, color: '#737c7f' }}>{b.name}</span>
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {gridData.rows.map(row => (
                        <tr key={row.subject.id}>
                          {/* Subject label */}
                          <td style={{ padding: '12px 14px', background: '#fff', position: 'sticky', left: 0, zIndex: 2, borderRight: '2px solid rgba(171,183,183,.15)', minWidth: 200 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                                  <span style={{ fontFamily: MONO, fontSize: 11, fontWeight: 700, color: '#005bc1' }}>{row.subject.code}</span>
                                  {row.subject.isShared && (
                                    <span title="Shared subject — appears in multiple branches" style={{ fontFamily: MONO, fontSize: 12, color: '#d97706' }}>⊕</span>
                                  )}
                                </div>
                                <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 11, color: '#586064', marginTop: 1, maxWidth: 180, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{row.subject.name}</div>
                              </div>
                            </div>
                          </td>
                          {/* Branch cells */}
                          {gridData.branches.map(b => (
                            <GridCellView
                              key={b.id}
                              cell={row.cells[b.id] ?? { offeringId: null, faculty: null, isLocked: false, progress: { mid: 0, quiz: 0, asn: 0, att: 0, end: 0 } }}
                              branch={b}
                              onAssign={() => openAssign(row, b.id, row.cells[b.id])}
                            />
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Summary strip */}
                <div style={{ borderTop: '1px solid rgba(171,183,183,.2)', background: '#fff', padding: '14px 24px', display: 'flex', gap: 24, alignItems: 'center' }}>
                  {[
                    { label: 'Total', value: summary.total, color: '#2b3437' },
                    { label: 'Assigned', value: summary.assigned, color: summary.assigned === summary.total && summary.total > 0 ? '#16a34a' : '#005bc1' },
                    { label: 'Unassigned', value: summary.unassigned, color: summary.unassigned > 0 ? '#d97706' : '#16a34a' },
                    { label: 'Locked', value: summary.locked, color: '#586064' },
                  ].map(chip => (
                    <div key={chip.label} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontFamily: HL.font, fontSize: 8, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f' }}>[ {chip.label.toUpperCase()}: ]</span>
                      <span style={{ fontFamily: MONO, fontSize: 16, fontWeight: 700, color: chip.color }}>{chip.value}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </>
        )}

        {/* ── TABLE VIEW (legacy) ── */}
        {viewMode === 'table' && (
          <div style={{ background: '#fff' }}>
            <table className="og-tbl">
              <thead>
                <tr>
                  {['Subject', 'Branch / Sem', 'AY', 'Faculty', 'Lock', 'Actions'].map(h => (
                    <th key={h}><span style={HL}>{h}</span></th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {tableLoading ? (
                  <tr><td colSpan={6} style={{ padding: 48, textAlign: 'center', fontFamily: HL.font, fontSize: 10, color: '#abb3b7' }}>LOADING...</td></tr>
                ) : allOfferings.length === 0 ? (
                  <tr><td colSpan={6} style={{ padding: 48, textAlign: 'center', fontFamily: HL.font, fontSize: 10, color: '#abb3b7' }}>NO OFFERINGS</td></tr>
                ) : allOfferings.map((o: any, i: number) => {
                  const code = o.subject?.code ?? o.code ?? String(o.id);
                  const name = o.subject?.name ?? o.name ?? '';
                  const branch = typeof o.branch === 'object' ? o.branch?.code : o.branch ?? '';
                  const sem = o.semesterNumber ?? o.sem ?? '--';
                  const ayLabel = typeof o.academicYear === 'object' ? o.academicYear?.label : o.academicYear ?? '';
                  const faculty = o.facultyAssignments?.[0]?.user?.name ?? o.facultyName ?? 'Unassigned';
                  const locked = o.isMarksLocked ?? false;
                  return (
                    <tr key={o.id} style={{ background: i % 2 === 0 ? '#fff' : '#fafbfc' }}>
                      <td style={{ padding: '10px 14px' }}>
                        <div style={{ fontFamily: MONO, fontSize: 11, fontWeight: 700, color: '#005bc1' }}>{code}</div>
                        <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 11, color: '#737c7f' }}>{name}</div>
                      </td>
                      <td><span style={{ fontFamily: HL.font, fontSize: 9, fontWeight: 700, color: '#2b3437' }}>{branch} · Sem {sem}</span></td>
                      <td><span style={{ fontFamily: MONO, fontSize: 10, color: '#586064' }}>{ayLabel}</span></td>
                      <td><span style={{ fontFamily: "'Inter', sans-serif", fontSize: 11, color: '#2b3437' }}>{faculty}</span></td>
                      <td><span style={{ fontFamily: HL.font, fontSize: 8, fontWeight: 700, color: locked ? '#111827' : '#16a34a', textTransform: 'uppercase' }}>{locked ? 'LOCKED' : 'OPEN'}</span></td>
                      <td>
                        <div style={{ display: 'inline-flex', gap: 6 }}>
                          <button onClick={() => { if(o.id) { setAssignModal({ offeringId: o.id, subjectId: o.subject?.id ?? '', subjectName: code, branchCode: branch, isShared: false, allBranchOfferings: [] }); setBulkBranches([o.id]); setSelectedFacultyId(''); } }} style={{ padding: '5px 8px', border: '1px solid rgba(171,183,183,.3)', background: '#fff', cursor: 'pointer', fontFamily: HL.font, fontSize: 8, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.1em', color: '#005bc1' }}>ASSIGN</button>
                          <button onClick={() => navigate(`/offerings/${o.id}/spreadsheet`)} style={{ padding: '5px 8px', border: '1px solid rgba(171,183,183,.3)', background: '#fff', cursor: 'pointer', fontFamily: HL.font, fontSize: 8, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.1em', color: '#586064' }}>SHEET</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </PageContent>

      {/* ── ASSIGN FACULTY MODAL ── */}
      {assignModal && (
        <Modal isOpen onClose={() => { setAssignModal(null); setSelectedFacultyId(''); setBulkBranches([]); }} title="Assign Faculty" subtitle="[ ASSIGN FACULTY ]" width={520} noPadding>
          <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={HL}>Offering</span>
              <span style={{ fontFamily: "'Inter', sans-serif", fontSize: 13, color: '#2b3437', fontWeight: 500 }}>{assignModal.subjectName} — {assignModal.branchCode}</span>
            </div>

            {/* Faculty picker */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span style={HL}>Faculty member</span>
              <select
                className="fi-field"
                value={selectedFacultyId}
                onChange={e => setSelectedFacultyId(e.target.value)}
              >
                <option value="">Select faculty…</option>
                {facultyUsers.map(f => (
                  <option key={f.id} value={f.id}>{f.name} {f.department ? `· ${f.department}` : ''}</option>
                ))}
              </select>
            </div>

            {/* Shared subject bulk apply */}
            {assignModal.isShared && assignModal.allBranchOfferings.length > 1 && (
              <div style={{ padding: '12px 14px', background: '#fffbf0', border: '1px solid rgba(217,119,6,.2)', borderRadius: '.125rem' }}>
                <div style={{ ...HL, color: '#d97706', marginBottom: 8 }}>⊕ Shared subject — apply to multiple branches?</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {assignModal.allBranchOfferings.map(bo => (
                    <label key={bo.offeringId} style={{ display: 'flex', alignItems: 'center', gap: 5, cursor: 'pointer', fontFamily: "'Inter', sans-serif", fontSize: 12, color: '#2b3437' }}>
                      <input
                        type="checkbox"
                        checked={bulkBranches.includes(bo.offeringId)}
                        onChange={e => {
                          if (e.target.checked) setBulkBranches(prev => [...prev, bo.offeringId]);
                          else setBulkBranches(prev => prev.filter(id => id !== bo.offeringId));
                        }}
                      />
                      {bo.branchCode}
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>
          <div style={{ padding: '14px 24px', borderTop: '1px solid rgba(171,183,183,.15)', display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <Button variant="ghost" onClick={() => { setAssignModal(null); setSelectedFacultyId(''); setBulkBranches([]); }}>CANCEL</Button>
            <Button
              variant="primary"
              disabled={!selectedFacultyId || assignMutation.isPending}
              onClick={() => {
                if (!selectedFacultyId) return;
                const ids = assignModal.isShared && bulkBranches.length > 0 ? bulkBranches : [assignModal.offeringId];
                assignMutation.mutate({ offeringIds: ids, userId: selectedFacultyId });
              }}
            >
              {assignMutation.isPending ? 'ASSIGNING...' : `ASSIGN${bulkBranches.length > 1 ? ` TO ${bulkBranches.length} BRANCHES` : ''}`}
            </Button>
          </div>
        </Modal>
      )}

      {/* ── ADD OFFERING MODAL ── */}
      {addModalOpen && (
        <Modal isOpen onClose={closeAddModal} title="Create Course Offering" subtitle="[ NEW OFFERING ]" width={500} noPadding>
          <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label style={{ fontFamily: HL.font, fontSize: 8, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.1em', color: '#737c7f' }}>Subject *</label>
              <select className="fi-field" value={newOffering.subjectId} onChange={e => setNewOffering(p => ({ ...p, subjectId: e.target.value }))}>
                <option value="">Select subject</option>
                {subjects.map(s => <option key={s.id} value={s.id}>{s.code} — {s.name}</option>)}
              </select>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label style={{ fontFamily: HL.font, fontSize: 8, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.1em', color: '#737c7f' }}>Branch *</label>
              <select className="fi-field" value={newOffering.branchId} onChange={e => setNewOffering(p => ({ ...p, branchId: e.target.value }))}>
                <option value="">Select branch</option>
                {branches.map(b => <option key={b.id} value={b.id}>{b.code} — {b.name}</option>)}
              </select>
            </div>
            <div style={{ display: 'flex', gap: 12 }}>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                <label style={{ fontFamily: HL.font, fontSize: 8, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.1em', color: '#737c7f' }}>Semester</label>
                <select className="fi-field" value={newOffering.semesterNumber} onChange={e => setNewOffering(p => ({ ...p, semesterNumber: e.target.value }))}>
                  {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Semester {s}</option>)}
                </select>
              </div>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                <label style={{ fontFamily: HL.font, fontSize: 8, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.1em', color: '#737c7f' }}>Academic Year *</label>
                <input type="text" className="fi-field" placeholder="e.g. 2024-25" value={newOffering.academicYear} onChange={e => setNewOffering(p => ({ ...p, academicYear: e.target.value }))} />
              </div>
            </div>
            {(!newOffering.subjectId || !newOffering.branchId || !newOffering.academicYear) && (
              <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 11, color: '#d97706', display: 'flex', alignItems: 'center', gap: 5 }}>
                <span className="material-symbols-outlined" style={{ fontSize: 14 }}>warning</span>
                All fields marked * are required.
              </div>
            )}
          </div>
          <div style={{ padding: '14px 24px', borderTop: '1px solid rgba(171,183,183,.15)', display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <Button variant="ghost" onClick={closeAddModal}>CANCEL</Button>
            <Button
              variant="primary"
              disabled={createMutation.isPending || !newOffering.subjectId || !newOffering.branchId || !newOffering.academicYear}
              onClick={() => createMutation.mutate()}
            >
              {createMutation.isPending ? 'CREATING...' : 'CREATE OFFERING'}
            </Button>
          </div>
        </Modal>
      )}
    </PageContainer>
  );
}

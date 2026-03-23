import { useEffect, useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { programsApi, type Branch, type Program } from '../../api/admin';
import { useToast } from '../../components/ui/Toast';
import EmptyState from '../../components/ui/EmptyState';
import Modal from '../../components/ui/Modal';
import Button from '../../components/ui/Button';

export default function ProgramsPage() {
  const { success, error, toast } = useToast();
  const [selectedProgramId, setSelectedProgramId] = useState('');
  const [showProgramModal, setShowProgramModal] = useState(false);
  const [showBranchModal, setShowBranchModal] = useState(false);

  const [progCode, setProgCode] = useState('');
  const [progName, setProgName] = useState('');
  const [progSemesters, setProgSemesters] = useState('8');
  const [progType, setProgType] = useState<'UG' | 'PG'>('UG');

  const [branchCode, setBranchCode] = useState('');
  const [branchName, setBranchName] = useState('');
  const [branchProgId, setBranchProgId] = useState('');

  const [editProgramData, setEditProgramData] = useState<Program | null>(null);
  const [editBranchData, setEditBranchData] = useState<Branch | null>(null);
  const [deleteProgramData, setDeleteProgramData] = useState<Program | null>(null);

  const [deleteBranchState, setDeleteBranchState] = useState<{ id: string; name: string; students: number; offerings: number } | null>(null);
  const [checkingDelete, setCheckingDelete] = useState<string | null>(null);

  const queryClient = useQueryClient();

  const createProgram = useMutation({
    mutationFn: programsApi.create,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['programs'] });
      setShowProgramModal(false);
      setProgCode('');
      setProgName('');
      success(`Program added · ${variables.name}`);
    },
    onError: (err: any) => {
      error(err.response?.data?.message ?? 'Failed to create program');
    }
  });

  const createBranch = useMutation({
    mutationFn: programsApi.createBranch,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['branches'] });
      queryClient.invalidateQueries({ queryKey: ['programs'] });
      setShowBranchModal(false);
      setBranchCode('');
      setBranchName('');
      success(`Branch added · ${variables.code}`);
    },
    onError: (err: any) => {
      error(err.response?.data?.message ?? 'Failed to create branch');
    }
  });

  const deleteBranch = useMutation({
    mutationFn: programsApi.deleteBranch,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['branches'] });
      queryClient.invalidateQueries({ queryKey: ['programs'] });
      setDeleteBranchState(null);
      success('Branch deleted');
    },
    onError: (err: any) => error(err.response?.data?.message ?? 'Deletion failed')
  });

  const deleteProgram = useMutation({
    mutationFn: programsApi.deleteProgram,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['programs'] });
      queryClient.invalidateQueries({ queryKey: ['branches'] });
      setDeleteProgramData(null);
      success('Program deleted');
    },
    onError: (err: any) => error(err.response?.data?.message ?? 'Deletion failed'),
  });

  const updateProgram = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Program> }) => programsApi.updateProgram(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['programs'] });
      setEditProgramData(null);
      success('Program updated');
    },
    onError: (err: any) => error(err.response?.data?.message ?? 'Program update failed')
  });

  const updateBranch = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Branch> }) => programsApi.updateBranch(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['branches'] });
      queryClient.invalidateQueries({ queryKey: ['programs'] });
      setEditBranchData(null);
      success('Branch updated');
    },
    onError: (err: any) => error(err.response?.data?.message ?? 'Branch update failed')
  });

  const patchBranch = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => programsApi.patchBranch(id, { isActive }),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['branches'] });
      setDeleteBranchState(null); 
      success(`Branch ${variables.isActive ? 'activated' : 'deactivated'}`);
    },
    onError: (err: any) => error(err.response?.data?.message ?? 'Update failed')
  });

  const patchProgram = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => programsApi.patchProgram(id, { isActive }),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['programs'] });
      success(`Program ${variables.isActive ? 'activated' : 'deactivated'}`);
    },
    onError: (err: any) => error(err.response?.data?.message ?? 'Update failed')
  });

  const checkBranchDelete = async (branchId: string, branchName: string) => {
    setCheckingDelete(branchId);
    try {
      const res = await programsApi.getBranchStats(branchId);
      setDeleteBranchState({
        id: branchId,
        name: branchName,
        students: res.data.studentCount,
        offerings: res.data.offeringCount
      });
    } catch (err: any) {
      error(err.response?.data?.message ?? 'Failed to check branch dependencies');
    } finally {
      setCheckingDelete(null);
    }
  };

  const {
    data: programs = [],
    isLoading: loadingPrograms,
    isError: programsError,
  } = useQuery<Program[]>({
    queryKey: ['programs'],
    queryFn: () => programsApi.list().then((response) => response.data),
  });

  const {
    data: branches = [],
    isLoading: loadingBranches,
    isError: branchesError,
  } = useQuery<Branch[]>({
    queryKey: ['branches'],
    queryFn: () => programsApi.listBranches().then((response) => response.data),
  });

  useEffect(() => {
    if (!selectedProgramId && programs.length > 0) {
      setSelectedProgramId(programs[0].id);
    }
  }, [programs, selectedProgramId]);

  const programCards = useMemo(() => {
    const enriched = programs.map((program) => {
      const scopedBranches = branches
        .filter((branch) => branch.programId === program.id)
        .sort((a, b) => {
          if (a.isActive === b.isActive) return a.code.localeCompare(b.code);
          return a.isActive === false ? 1 : -1;
        });
      const avgSemesters = scopedBranches.length
        ? Math.round(
            scopedBranches.reduce((sum, branch) => sum + branch.totalSemesters, 0) /
              scopedBranches.length,
          )
        : 0;

      return {
        ...program,
        branchCount: scopedBranches.length,
        avgSemesters,
        branches: scopedBranches,
      };
    });

    return enriched.sort((a, b) => {
      if (a.isActive === b.isActive) return a.code.localeCompare(b.code);
      return a.isActive === false ? 1 : -1;
    });
  }, [branches, programs]);

  const selectedProgram =
    programCards.find((program) => program.id === selectedProgramId) ?? programCards[0];

  if (loadingPrograms || loadingBranches) {
    return (
      <div
        style={{
          padding: 24,
          fontFamily: "'Space Grotesk', sans-serif",
          fontSize: 10,
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '.12em',
          color: '#737c7f',
        }}
      >
        Loading programs and branches...
      </div>
    );
  }

  if (programsError || branchesError) {
    return (
      <EmptyState
        icon="error"
        label="Program Data Unavailable"
        description="Programs and branches could not be loaded from the backend. Start the server modules or seed academic structure data first."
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
    >
      <style>{`
        .fi { animation: fi .18s ease both; }
        .s1 { animation-delay: .04s; }
        .s2 { animation-delay: .08s; }
        .s3 { animation-delay: .12s; }
        .cc { transition: transform .15s ease, box-shadow .15s ease, border-color .15s ease; }
        .cc:hover { transform: translateY(-2px); box-shadow: 0 8px 28px rgba(0, 91, 193, .08); }
        .fi-field {
          width: 100%;
          padding: 9px 12px;
          background: #fff;
          border: 1px solid rgba(171,179,183,.3);
          font-family: 'Inter', sans-serif;
          font-size: 12px;
          color: #2b3437;
          border-radius: .125rem;
          outline: none;
        }
        @keyframes fi { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
      `}</style>

      <div style={{ maxWidth: 1160, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="fi" style={{ background: '#fff', border: '1px solid rgba(171,183,183,.2)', padding: '18px 20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <div>
              <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.15em', color: '#737c7f', marginBottom: 4 }}>
                [ PROGRAMS & BRANCHES ]
              </div>
              <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 20, fontWeight: 800, color: '#2b3437', letterSpacing: '-.3px' }}>
                Academic structure control panel
              </div>
              <div style={{ marginTop: 6, fontFamily: "'Inter', sans-serif", fontSize: 13, color: '#737c7f' }}>
                Review academic programs, branch spread, and semester spans before subject and offering setup.
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <Button variant="ghost" icon="add" onClick={() => setShowBranchModal(true)}>
                Add branch
              </Button>
              <Button variant="primary" icon="account_tree" onClick={() => setShowProgramModal(true)}>
                Add program
              </Button>
            </div>
          </div>
        </div>

        <div className="fi s1" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
          {[
            { label: 'Programs', value: programs.length, color: '#2b3437' },
            { label: 'Branches', value: branches.length, color: '#005bc1' },
            {
              label: 'Largest footprint',
              value: `${Math.max(...programCards.map((program) => program.branchCount), 0)}`,
              color: '#16a34a',
            },
            {
              label: 'Max semester span',
              value: `${Math.max(...branches.map((branch) => branch.totalSemesters), 0)}`,
              color: '#d97706',
            },
          ].map((item) => (
            <div key={item.label} style={{ background: '#fff', border: '1px solid rgba(171,183,183,.2)', padding: '14px 16px' }}>
              <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 8, textTransform: 'uppercase', letterSpacing: '.14em', color: '#737c7f', marginBottom: 8 }}>
                [ {item.label} ]
              </div>
              <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 22, fontWeight: 700, color: item.color }}>
                {item.value}
              </div>
            </div>
          ))}
        </div>

        {programs.length > 0 ? (
          <div className="fi s2" style={{ display: 'grid', gridTemplateColumns: 'minmax(320px, 420px) minmax(0, 1fr)', gap: 16 }}>
            <div style={{ background: '#fff', border: '1px solid rgba(171,183,183,.2)', overflow: 'hidden' }}>
              <div style={{ padding: '12px 18px', background: '#f1f4f6', borderBottom: '1px solid rgba(171,183,183,.12)' }}>
                <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.14em', color: '#2b3437' }}>
                  [ Program map ]
                </span>
              </div>

              <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
                {programCards.map((program) => {
                  const active = selectedProgram?.id === program.id;
                  return (
                    <button
                      key={program.id}
                      onClick={() => setSelectedProgramId(program.id)}
                      className="cc"
                      style={{
                        width: '100%',
                        background: program.isActive === false ? '#f5f7f9' : (active ? '#f0f4ff' : '#fff'),
                        opacity: program.isActive === false ? 0.6 : 1,
                        filter: program.isActive === false ? 'grayscale(100%)' : 'none',
                        border: `1px solid ${active ? 'rgba(0,91,193,.25)' : 'rgba(171,183,183,.2)'}`,
                        padding: '14px 14px 12px',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start' }}>
                        <div>
                          <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12, fontWeight: 700, color: '#005bc1', marginBottom: 4 }}>
                            {program.code}
                          </div>
                          <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 14, fontWeight: 700, color: '#2b3437' }}>
                            {program.name}
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, fontWeight: 700, textTransform: 'uppercase', color: program.isActive !== false ? '#16a34a' : '#737c7f' }}>
                            <span className="msf" style={{ fontSize: 12 }}>{program.isActive !== false ? 'check_box' : 'check_box_outline_blank'}</span>
                            {program.isActive !== false ? 'ACTIVE' : 'HIDDEN'}
                          </span>
                          <div style={{ background: active ? '#dbeafe' : '#f1f4f6', border: '1px solid rgba(171,183,183,.18)', padding: '5px 8px' }}>
                            <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 16, fontWeight: 700, color: active ? '#005bc1' : '#586064', lineHeight: 1 }}>
                              {program.branchCount}
                            </div>
                            <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 7, textTransform: 'uppercase', letterSpacing: '.1em', color: '#737c7f', marginTop: 3 }}>
                              Branches
                            </div>
                          </div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditProgramData(program);
                            }}
                            className="cc"
                            style={{
                              background: '#fff',
                              border: '1px solid rgba(171,183,183,.3)',
                              padding: '6px',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                            title="Edit Program"
                          >
                            <span className="material-symbols-outlined" style={{ fontSize: 16, color: '#005bc1' }}>edit</span>
                          </button>
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 12 }}>
                        {program.branches.slice(0, 4).map((branch) => (
                          <span
                            key={branch.id}
                            style={{
                              fontFamily: "'Space Grotesk', sans-serif",
                              fontSize: 8,
                              fontWeight: 700,
                              textTransform: 'uppercase',
                              letterSpacing: '.08em',
                              padding: '3px 6px',
                              background: '#fff',
                              border: '1px solid rgba(171,183,183,.2)',
                              color: '#586064',
                            }}
                          >
                            {branch.code}
                          </span>
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ background: '#fff', border: '1px solid rgba(171,183,183,.2)', padding: '18px 20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'flex-start' }}>
                  <div>
                    <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.14em', color: '#737c7f', marginBottom: 4 }}>
                      [ Selected program ]
                    </div>
                    <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 18, fontWeight: 800, color: '#2b3437' }}>
                      {selectedProgram?.name ?? 'No program selected'}
                    </div>
                    <div style={{ marginTop: 5, fontFamily: "'JetBrains Mono', monospace", fontSize: 12, fontWeight: 700, color: '#005bc1' }}>
                      {selectedProgram?.code ?? '--'}
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(100px, 1fr))', gap: 10 }}>
                    <div>
                      <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 8, textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f', marginBottom: 4 }}>
                        [ Branch count ]
                      </div>
                      <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 18, fontWeight: 700, color: '#2b3437' }}>
                        {selectedProgram?.branchCount ?? 0}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 8, textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f', marginBottom: 4 }}>
                        [ Avg semesters ]
                      </div>
                      <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 18, fontWeight: 700, color: '#005bc1' }}>
                        {selectedProgram?.avgSemesters ?? 0}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div style={{ background: '#fff', border: '1px solid rgba(171,183,183,.2)', overflow: 'hidden' }}>
                <div style={{ padding: '12px 18px', background: '#f1f4f6', borderBottom: '1px solid rgba(171,183,183,.12)', display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.14em', color: '#2b3437' }}>
                    [ Branch structure ]
                  </span>
                  <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f' }}>
                    {selectedProgram?.branches.length ?? 0} branches
                  </span>
                </div>

                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ background: '#fff', borderBottom: '1px solid rgba(171,183,183,.15)' }}>
                        {['Code', 'Branch Name', 'Semesters', 'Program'].map((label) => (
                          <th key={label} style={{ padding: '10px 14px', textAlign: 'left' }}>
                            <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f' }}>
                              {label}
                            </span>
                          </th>
                        ))}
                        <th style={{ padding: '10px 14px', textAlign: 'right' }}>
                          <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f' }}>
                            STATUS / ACTIONS
                          </span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedProgram?.branches.map((branch, index) => (
                        <tr key={branch.id} style={{ 
                          background: branch.isActive === false ? '#f5f7f9' : (index % 2 === 0 ? '#fff' : '#fafbfc'),
                          opacity: branch.isActive === false ? 0.6 : 1,
                          filter: branch.isActive === false ? 'grayscale(100%)' : 'none',
                          borderBottom: '1px solid rgba(171,183,183,.1)' 
                        }}>
                          <td style={{ padding: '12px 14px' }}>
                            <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12, fontWeight: 700, color: '#005bc1' }}>
                              {branch.code}
                            </span>
                          </td>
                          <td style={{ padding: '12px 14px' }}>
                            <span style={{ fontFamily: "'Inter', sans-serif", fontSize: 13, color: '#2b3437' }}>
                              {branch.name}
                            </span>
                          </td>
                          <td style={{ padding: '12px 14px' }}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: '#f0f4ff', border: '1px solid rgba(0,91,193,.15)', padding: '4px 8px' }}>
                              <span className="msf" style={{ fontSize: 12, color: '#005bc1' }}>schedule</span>
                              <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 8, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.1em', color: '#005bc1' }}>
                                {branch.totalSemesters} semesters
                              </span>
                            </span>
                          </td>
                          <td style={{ padding: '12px 14px' }}>
                            <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.1em', color: '#737c7f' }}>
                              {selectedProgram?.code}
                            </span>
                          </td>
                          <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 12 }}>
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, fontWeight: 700, textTransform: 'uppercase', color: branch.isActive !== false ? '#16a34a' : '#737c7f' }}>
                                <span className="msf" style={{ fontSize: 12 }}>{branch.isActive !== false ? 'check_box' : 'check_box_outline_blank'}</span>
                                {branch.isActive !== false ? 'ACTIVE' : 'INACTIVE'}
                              </span>
                              <button
                                onClick={() => setEditBranchData(branch)}
                                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, color: '#005bc1' }}
                                title="Edit Branch"
                              >
                                <span className="material-symbols-outlined" style={{ fontSize: 16 }}>edit</span>
                              </button>
                              <button
                                onClick={() => checkBranchDelete(branch.id, branch.name)}
                                disabled={checkingDelete === branch.id}
                                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, color: '#9f403d', opacity: 0.8 }}
                                title="Delete Branch"
                              >
                                <span className="material-symbols-outlined" style={{ fontSize: 16 }}>{checkingDelete === branch.id ? 'hourglass_empty' : 'delete'}</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="fi s2">
            <EmptyState
              icon="account_tree"
              label="No Programs Found"
              description="Start by adding a program, then attach branches to it."
              action={
                <Button variant="primary" icon="account_tree" onClick={() => setShowProgramModal(true)}>
                  ADD YOUR FIRST PROGRAM
                </Button>
              }
              style={{ background: '#fff', border: '1px solid rgba(171,183,183,.2)', minHeight: 400, margin: 0 }}
            />
          </div>
        )}
      </div>

      <Modal
        isOpen={showProgramModal}
        onClose={() => setShowProgramModal(false)}
        title="Create Academic Program"
        subtitle="[ ADD PROGRAM ]"
        footer={
          <>
            <Button variant="ghost" onClick={() => setShowProgramModal(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              disabled={createProgram.isPending}
              onClick={() => {
                if (!progCode || !progName) return error('Code and Name are required');
                createProgram.mutate({ code: progCode, name: progName, totalSemesters: Number(progSemesters), type: progType });
              }}
            >
              {createProgram.isPending ? 'SAVING...' : 'Save Program'}
            </Button>
          </>
        }
      >
        <div style={{ display: 'grid', gap: 14 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label style={{ display: 'block', fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f', marginBottom: 6 }}>
                [ Program code ]
              </label>
              <input className="fi-field" placeholder="e.g. BTECH" value={progCode} onChange={e => setProgCode(e.target.value)} />
            </div>
            <div>
              <label style={{ display: 'block', fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f', marginBottom: 6 }}>
                [ Type ]
              </label>
              <select className="fi-field" value={progType} onChange={e => setProgType(e.target.value as 'UG' | 'PG')}>
                <option value="UG">Undergraduate (UG)</option>
                <option value="PG">Postgraduate (PG)</option>
              </select>
            </div>
          </div>
          <div>
            <label style={{ display: 'block', fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f', marginBottom: 6 }}>
              [ Program name ]
            </label>
            <input className="fi-field" placeholder="Bachelor of Technology" value={progName} onChange={e => setProgName(e.target.value)} />
          </div>
          <div>
            <label style={{ display: 'block', fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f', marginBottom: 6 }}>
              [ Total semesters ]
            </label>
            <input type="number" className="fi-field" placeholder="8" value={progSemesters} onChange={e => setProgSemesters(e.target.value)} />
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={showBranchModal}
        onClose={() => setShowBranchModal(false)}
        title="Attach Branch to Program"
        subtitle="[ ADD BRANCH ]"
        footer={
          <>
            <Button variant="ghost" onClick={() => setShowBranchModal(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              disabled={createBranch.isPending}
              onClick={() => {
                if (!branchCode || !branchName) return error('Code and Name are required');
                const pId = branchProgId || (selectedProgram?.id ?? '');
                if (!pId) return error('Please select a program');
                createBranch.mutate({ code: branchCode, name: branchName, programId: pId, totalSemesters: 8 });
              }}
            >
              {createBranch.isPending ? 'SAVING...' : 'Save Branch'}
            </Button>
          </>
        }
      >
        <div style={{ display: 'grid', gap: 14 }}>
          <div>
            <label style={{ display: 'block', fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f', marginBottom: 6 }}>
              [ Program ]
            </label>
            <select className="fi-field" value={branchProgId || selectedProgram?.id} onChange={e => setBranchProgId(e.target.value)}>
              {programs.map((program) => (
                <option key={program.id} value={program.id}>
                  {program.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f', marginBottom: 6 }}>
              [ Branch code ]
            </label>
            <input className="fi-field" placeholder="e.g. CSE" value={branchCode} onChange={e => setBranchCode(e.target.value)} />
          </div>
          <div>
            <label style={{ display: 'block', fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f', marginBottom: 6 }}>
              [ Branch name ]
            </label>
            <input className="fi-field" placeholder="Computer Science & Engineering" value={branchName} onChange={e => setBranchName(e.target.value)} />
          </div>
        </div>
      </Modal>

      <Modal 
        isOpen={!!deleteBranchState} 
        onClose={() => setDeleteBranchState(null)} 
        title="Delete Branch" 
        subtitle="[ DANGER ZONE ]" 
        width={460}
        noPadding
      >
        {deleteBranchState && (
          <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>
            {deleteBranchState.students > 0 || deleteBranchState.offerings > 0 ? (
              <>
                <div style={{ padding: 14, background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 4, fontFamily: "'Inter', sans-serif", fontSize: 13, color: '#991b1b', lineHeight: 1.5 }}>
                  Cannot delete <strong>{deleteBranchState.name}</strong> — {deleteBranchState.students} students are enrolled and {deleteBranchState.offerings} active offerings depend on it.
                  <br/><br/>
                  Deactivate instead to hide it from new offerings.
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
                  <Button variant="ghost" onClick={() => setDeleteBranchState(null)}>CANCEL</Button>
                  <Button variant="primary" onClick={() => patchBranch.mutate({ id: deleteBranchState.id, isActive: false })} disabled={patchBranch.isPending}>
                    {patchBranch.isPending ? 'DEACTIVATING...' : 'DEACTIVATE INSTEAD'}
                  </Button>
                </div>
              </>
            ) : (
              <>
                <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 13, color: '#2b3437', lineHeight: 1.5 }}>
                  Are you sure you want to permanently delete the <strong>{deleteBranchState.name}</strong> branch? This action cannot be undone.
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
                  <Button variant="ghost" onClick={() => setDeleteBranchState(null)}>CANCEL</Button>
                  <Button variant="primary" style={{ background: '#9f403d', borderColor: '#9f403d', color: '#fff' }} onClick={() => deleteBranch.mutate(deleteBranchState.id)} disabled={deleteBranch.isPending}>
                    {deleteBranch.isPending ? 'DELETING...' : 'YES, DELETE BRANCH'}
                  </Button>
                </div>
              </>
            )}
          </div>
        )}
      </Modal>

      <Modal
        isOpen={!!editProgramData}
        onClose={() => setEditProgramData(null)}
        title="Edit Academic Program"
        subtitle="[ EDIT PROGRAM ]"
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditProgramData(null)}>Cancel</Button>
            <Button
              variant="primary"
              disabled={updateProgram.isPending}
              onClick={() => {
                if (editProgramData) {
                  updateProgram.mutate({
                    id: editProgramData.id,
                    data: {
                      name: editProgramData.name,
                      code: editProgramData.code,
                      type: editProgramData.type,
                      totalSemesters: editProgramData.totalSemesters,
                    }
                  });
                }
              }}
            >
              {updateProgram.isPending ? 'SAVING...' : 'Save Changes'}
            </Button>
            <Button
              variant="ghost"
              disabled={patchProgram.isPending || !editProgramData}
              onClick={() => {
                if (!editProgramData) return;
                patchProgram.mutate({
                  id: editProgramData.id,
                  isActive: !(editProgramData.isActive !== false),
                });
                setEditProgramData({
                  ...editProgramData,
                  isActive: !(editProgramData.isActive !== false),
                });
              }}
            >
              {patchProgram.isPending
                ? 'UPDATING STATUS...'
                : editProgramData?.isActive !== false
                  ? 'SET INACTIVE'
                  : 'SET ACTIVE'}
            </Button>
            <Button
              variant="ghost"
              style={{ color: '#9f403d' }}
              onClick={() => {
                if (editProgramData) {
                  setDeleteProgramData(editProgramData);
                  setEditProgramData(null);
                }
              }}
            >
              Delete Program
            </Button>
          </>
        }
      >
        {editProgramData && (
          <div style={{ display: 'grid', gap: 14 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label style={{ display: 'block', fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f', marginBottom: 6 }}>[ Program code ]</label>
                <input className="fi-field" value={editProgramData.code} onChange={e => setEditProgramData({ ...editProgramData, code: e.target.value })} />
              </div>
              <div>
                <label style={{ display: 'block', fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f', marginBottom: 6 }}>[ Type ]</label>
                <select className="fi-field" value={editProgramData.type || 'UG'} onChange={e => setEditProgramData({ ...editProgramData, type: e.target.value as 'UG' | 'PG' })}>
                  <option value="UG">Undergraduate (UG)</option>
                  <option value="PG">Postgraduate (PG)</option>
                </select>
              </div>
            </div>
            <div>
              <label style={{ display: 'block', fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f', marginBottom: 6 }}>[ Program name ]</label>
              <input className="fi-field" value={editProgramData.name} onChange={e => setEditProgramData({ ...editProgramData, name: e.target.value })} />
            </div>
            <div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f', marginBottom: 6 }}>[ Active status ]</label>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontFamily: "'Inter', sans-serif", fontSize: 12, color: '#2b3437' }}>
                <input
                  type="checkbox"
                  checked={editProgramData.isActive !== false}
                  onChange={(e) => setEditProgramData({ ...editProgramData, isActive: e.target.checked })}
                />
                {editProgramData.isActive !== false ? 'Program is active' : 'Program is inactive'}
              </label>
            </div>
            <div>
              <label style={{ display: 'block', fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f', marginBottom: 6 }}>[ Total semesters ]</label>
              <input type="number" className="fi-field" value={editProgramData.totalSemesters} onChange={e => setEditProgramData({ ...editProgramData, totalSemesters: Number(e.target.value) })} />
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={!!editBranchData}
        onClose={() => setEditBranchData(null)}
        title="Edit Branch"
        subtitle="[ EDIT BRANCH ]"
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditBranchData(null)}>Cancel</Button>
            <Button
              variant="primary"
              disabled={updateBranch.isPending}
              onClick={() => {
                if (editBranchData) {
                  updateBranch.mutate({
                    id: editBranchData.id,
                    data: {
                      name: editBranchData.name,
                      code: editBranchData.code,
                    }
                  });
                }
              }}
            >
              {updateBranch.isPending ? 'SAVING...' : 'Save Changes'}
            </Button>
            <Button
              variant="ghost"
              disabled={patchBranch.isPending || !editBranchData}
              onClick={() => {
                if (!editBranchData) return;
                patchBranch.mutate({
                  id: editBranchData.id,
                  isActive: !(editBranchData.isActive !== false),
                });
                setEditBranchData({
                  ...editBranchData,
                  isActive: !(editBranchData.isActive !== false),
                });
              }}
            >
              {patchBranch.isPending
                ? 'UPDATING STATUS...'
                : editBranchData?.isActive !== false
                  ? 'SET INACTIVE'
                  : 'SET ACTIVE'}
            </Button>
          </>
        }
      >
        {editBranchData && (
          <div style={{ display: 'grid', gap: 14 }}>
            <div>
              <label style={{ display: 'block', fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f', marginBottom: 6 }}>[ Branch code ]</label>
              <input className="fi-field" value={editBranchData.code} onChange={e => setEditBranchData({ ...editBranchData, code: e.target.value })} />
            </div>
            <div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f', marginBottom: 6 }}>[ Active status ]</label>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontFamily: "'Inter', sans-serif", fontSize: 12, color: '#2b3437' }}>
                <input
                  type="checkbox"
                  checked={editBranchData.isActive !== false}
                  onChange={(e) => setEditBranchData({ ...editBranchData, isActive: e.target.checked })}
                />
                {editBranchData.isActive !== false ? 'Branch is active' : 'Branch is inactive'}
              </label>
            </div>
            <div>
              <label style={{ display: 'block', fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f', marginBottom: 6 }}>[ Branch name ]</label>
              <input className="fi-field" value={editBranchData.name} onChange={e => setEditBranchData({ ...editBranchData, name: e.target.value })} />
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={!!deleteProgramData}
        onClose={() => setDeleteProgramData(null)}
        title="Delete Program"
        subtitle="[ DANGER ZONE ]"
        width={460}
        noPadding
      >
        {deleteProgramData && (
          <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 13, color: '#2b3437', lineHeight: 1.5 }}>
              Delete <strong>{deleteProgramData.name}</strong> permanently? This is allowed only when it has no active
              branches or students.
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
              <Button variant="ghost" onClick={() => setDeleteProgramData(null)}>CANCEL</Button>
              <Button
                variant="primary"
                style={{ background: '#9f403d', borderColor: '#9f403d', color: '#fff' }}
                onClick={() => deleteProgram.mutate(deleteProgramData.id)}
                disabled={deleteProgram.isPending}
              >
                {deleteProgram.isPending ? 'DELETING...' : 'YES, DELETE PROGRAM'}
              </Button>
            </div>
          </div>
        )}
      </Modal>

    </div>
  );
}

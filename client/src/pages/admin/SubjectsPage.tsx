import { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { subjectsApi, type Subject } from '../../api/admin';
import { useToast } from '../../components/ui/Toast';
import EmptyState from '../../components/ui/EmptyState';
import Modal from '../../components/ui/Modal';
import Button from '../../components/ui/Button';
import { PageContainer, PageHeader, PageFilterBar, PageContent } from '../../components/layout/PageLayout';

const TYPE_COLORS: Record<string, string> = {
  THEORY: '#005bc1',
  LAB: '#0096c7',
  HONS_MINOR: '#0077b6',
  ELECTIVE: '#586064',
  ACTIVITY: '#16a34a',
};

export default function SubjectsPage() {
  const { toast, success, error } = useToast();
  const [searchQ, setSearchQ] = useState('');
  const [fType, setFType] = useState('');
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editSubjectData, setEditSubjectData] = useState<Subject | null>(null);
  const [deleteSubjectData, setDeleteSubjectData] = useState<Subject | null>(null);

  const [subCode, setSubCode] = useState('');
  const [subName, setSubName] = useState('');
  const [subType, setSubType] = useState<'THEORY' | 'LAB' | 'HONS_MINOR' | 'ELECTIVE' | 'ACTIVITY'>('THEORY');
  const [subL, setSubL] = useState('3');
  const [subT, setSubT] = useState('0');
  const [subP, setSubP] = useState('0');
  const [subCredits, setSubCredits] = useState('3');
  const [subBranches, setSubBranches] = useState('');
  const [subSemester, setSubSemester] = useState('1');

  const queryClient = useQueryClient();

  const createSubject = useMutation({
    mutationFn: subjectsApi.create,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['subjects'] });
      setAddModalOpen(false);
      setSubCode('');
      setSubName('');
      setSubBranches('');
      success(`Subject added · ${variables.code}`);
    },
    onError: (err: any) => {
      error(err.response?.data?.message ?? 'Failed to create subject');
    }
  });

  const updateSubject = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Subject> }) => subjectsApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subjects'] });
      setEditSubjectData(null);
      success('Subject updated successfully');
    },
    onError: (err: any) => error(err.response?.data?.message ?? 'Failed to update subject')
  });

  const deleteSubject = useMutation({
    mutationFn: (id: string) => subjectsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subjects'] });
      setDeleteSubjectData(null);
      success('Subject deleted successfully');
    },
    onError: (err: any) => error(err.response?.data?.message ?? 'Failed to delete subject')
  });

  const { data: subjects = [], isLoading, isError } = useQuery<Subject[]>({
    queryKey: ['subjects'],
    queryFn: () => subjectsApi.list().then((response) => response.data),
  });

  const filtered = useMemo(() => {
    return subjects.filter((subject) => {
      const q = searchQ.toLowerCase();
      const matchesSearch =
        !q ||
        subject.code.toLowerCase().includes(q) ||
        subject.name.toLowerCase().includes(q);
      const matchesType = !fType || subject.type === fType;
      return matchesSearch && matchesType;
    });
  }, [fType, searchQ, subjects]);

  if (isError) {
    return (
      <EmptyState
        icon="error"
        label="Subject Data Unavailable"
        description="This page now depends on the real subjects endpoint. No mock subject catalog is shown anymore."
        style={{ marginTop: 60 }}
      />
    );
  }

  if (!isLoading && subjects.length === 0) {
    return (
      <EmptyState
        icon="menu_book"
        label="No Subjects Found"
        description="The database does not have any subjects yet."
        action={
          <Button variant="primary" onClick={() => setAddModalOpen(true)}>
            ADD SUBJECT
          </Button>
        }
        style={{ marginTop: 60 }}
      />
    );
  }

  return (
    <PageContainer>
      <style>{`
        .search-input { width: 100%; background: #fff; border: 1px solid rgba(171,179,183,.3); padding: 9px 9px 9px 36px; font-family: "Inter", sans-serif; font-size: 12px; color: #2b3437; border-radius: .125rem; outline: none; transition: border-color .12s, box-shadow .12s; }
        .search-input:focus { border-color: #005bc1; box-shadow: 0 0 0 3px rgba(0,91,193,.07); }
        .tbl { width: 100%; border-collapse: collapse; }
        .tbl th { padding: 8px 14px; text-align: left; border-bottom: 1px solid rgba(171,183,183,.2); position: sticky; top: 0; background: #fff; z-index: 2; }
        .tbl td { padding: 0 14px; border-bottom: 1px solid rgba(171,183,183,.1); }
        .tbl tbody tr { height: 48px; transition: background .1s; }
        .tbl tbody tr:hover { background: #f0f4ff; }
        .fi-field { width: 100%; padding: 9px 12px; background: #fff; border: 1px solid rgba(171,179,183,.3); font-family: "Inter", sans-serif; font-size: 12px; color: #2b3437; border-radius: .125rem; outline: none; }
      `}</style>

      <PageHeader
        subtitle="[ SUBJECT MANAGEMENT ]"
        title={`${filtered.length} subjects in view`}
        actions={
          <Button variant="primary" onClick={() => setAddModalOpen(true)} icon="add">
            ADD SUBJECT
          </Button>
        }
      />

      <PageFilterBar>
        <div className="relative flex-1 max-w-[400px]">
          <span className="msf absolute left-2.5 top-1/2 -translate-y-1/2 text-lg text-outline-var">search</span>
          <input type="text" className="search-input" placeholder="[ SEARCH BY CODE OR NAME ]" value={searchQ} onChange={(event) => setSearchQ(event.target.value)} />
        </div>
        <select value={fType} onChange={(event) => setFType(event.target.value)} className="px-2.5 py-1.5 bg-surface-white border border-outline/30 font-label text-sm font-bold uppercase tracking-widest text-on-surface-var rounded-sm cursor-pointer outline-none">
          <option value="">TYPE</option>
          <option>THEORY</option>
          <option>LAB</option>
          <option value="HONS_MINOR">HONS MINOR</option>
          <option>ELECTIVE</option>
          <option>ACTIVITY</option>
        </select>
        <div className="ml-auto font-label text-xs uppercase tracking-widest text-[#737c7f]">
          REAL BACKEND DATA ONLY
        </div>
      </PageFilterBar>

      <PageContent noPadding>
        <table className="tbl">
          <thead>
            <tr>
              <th><span style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '9px', textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f' }}>Code</span></th>
              <th><span style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '9px', textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f' }}>Subject Name</span></th>
              <th style={{ textAlign: 'center' }}><span style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '9px', textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f' }}>Type</span></th>
              <th style={{ textAlign: 'center' }}><span style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '9px', textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f' }}>Credits</span></th>
              <th style={{ textAlign: 'right' }}><span style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '9px', textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f' }}>ACTIONS</span></th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={4} style={{ padding: '48px', textAlign: 'center' }}><span style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '.12em', color: '#abb3b7' }}>LOADING...</span></td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={4} style={{ padding: '48px', textAlign: 'center' }}><span style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '.12em', color: '#abb3b7' }}>NO MATCHING SUBJECTS FOUND</span></td></tr>
            ) : (
              filtered.map((subject, index) => {
                const color = TYPE_COLORS[subject.type] || '#586064';
                return (
                  <tr key={subject.id} style={{ background: index % 2 === 0 ? '#fff' : '#fafbfc' }}>
                    <td><span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: '12px', fontWeight: 700, color: '#005bc1' }}>{subject.code}</span></td>
                    <td><span style={{ fontFamily: '"Inter", sans-serif', fontSize: '12px', color: '#2b3437' }}>{subject.name}</span></td>
                    <td style={{ textAlign: 'center' }}><span style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '8px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em', color, background: `${color}15`, padding: '2px 7px' }}>{subject.type}</span></td>
                    <td style={{ textAlign: 'center' }}><span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: '11px', color: '#586064' }}>{subject.credits}</span></td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                        <button
                          onClick={() => setEditSubjectData(subject)}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px' }}
                          title="Edit Subject"
                        >
                          <span className="material-symbols-outlined" style={{ fontSize: '14px', color: '#005bc1' }}>edit</span>
                        </button>
                        <button
                          onClick={() => setDeleteSubjectData(subject)}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px' }}
                          title="Delete Subject"
                        >
                          <span className="material-symbols-outlined" style={{ fontSize: '14px', color: '#9f403d' }}>delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </PageContent>

      <Modal isOpen={addModalOpen} onClose={() => setAddModalOpen(false)} title="New Subject Record" subtitle="[ ADD SUBJECT ]" width={520} noPadding>
        <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(120px, 1fr) 2fr', gap: 12 }}>
            <input type="text" className="fi-field" placeholder="Subject code" value={subCode} onChange={e => setSubCode(e.target.value)} />
            <input type="text" className="fi-field" placeholder="Subject name" value={subName} onChange={e => setSubName(e.target.value)} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
             <select className="fi-field" value={subType} onChange={e => setSubType(e.target.value as any)}>
               <option value="THEORY">THEORY</option>
               <option value="LAB">LAB</option>
               <option value="HONS_MINOR">HONS MINOR</option>
               <option value="ELECTIVE">ELECTIVE</option>
               <option value="ACTIVITY">ACTIVITY</option>
             </select>
             <input type="number" className="fi-field" placeholder="Credits" value={subCredits} onChange={e => setSubCredits(e.target.value)} />
             <input type="number" className="fi-field" placeholder="Semester (1-8)" value={subSemester} onChange={e => setSubSemester(e.target.value)} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
             <input type="number" className="fi-field" placeholder="L Hours" value={subL} onChange={e => setSubL(e.target.value)} />
             <input type="number" className="fi-field" placeholder="T Hours" value={subT} onChange={e => setSubT(e.target.value)} />
             <input type="number" className="fi-field" placeholder="P Hours" value={subP} onChange={e => setSubP(e.target.value)} />
          </div>
          <input type="text" className="fi-field" placeholder="Branches (comma separated e.g. CSE, IT)" value={subBranches} onChange={e => setSubBranches(e.target.value)} />
        </div>
        <div style={{ padding: '16px 24px', borderTop: '1px solid rgba(171,183,183,.15)', display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <Button variant="ghost" onClick={() => setAddModalOpen(false)}>CANCEL</Button>
          <Button
            variant="primary"
            disabled={createSubject.isPending}
            onClick={() => {
              if (!subCode || !subName) return error('Code and Name are required');
              createSubject.mutate({
                code: subCode,
                name: subName,
                type: subType,
                lectureHours: Number(subL),
                tutorialHours: Number(subT),
                practicalHours: Number(subP),
                credits: Number(subCredits),
                semester: Number(subSemester),
                branchCodes: subBranches.split(',').map(b => b.trim()).filter(Boolean)
              });
            }}
          >
            {createSubject.isPending ? 'SAVING...' : 'ADD SUBJECT'}
          </Button>
        </div>
      </Modal>

      <Modal isOpen={!!editSubjectData} onClose={() => setEditSubjectData(null)} title="Edit Subject Details" subtitle="[ EDIT SUBJECT ]" width={520} noPadding>
        {editSubjectData && (
          <>
            <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(120px, 1fr) 2fr', gap: 12 }}>
                <input type="text" className="fi-field" value={editSubjectData.code} disabled style={{ background: '#f5f7f9', cursor: 'not-allowed' }} title="Code cannot be changed" />
                <input type="text" className="fi-field" placeholder="Subject name" value={editSubjectData.name} onChange={e => setEditSubjectData({ ...editSubjectData, name: e.target.value })} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <select className="fi-field" value={editSubjectData.type} onChange={e => setEditSubjectData({ ...editSubjectData, type: e.target.value as any })}>
                  <option value="THEORY">THEORY</option>
                  <option value="LAB">LAB</option>
                  <option value="HONS_MINOR">HONS MINOR</option>
                  <option value="ELECTIVE">ELECTIVE</option>
                  <option value="ACTIVITY">ACTIVITY</option>
                </select>
                <input type="number" className="fi-field" placeholder="Credits" value={editSubjectData.credits} onChange={e => setEditSubjectData({ ...editSubjectData, credits: Number(e.target.value) })} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f', marginBottom: 6 }}>[ L Hours ]</label>
                  <input type="number" className="fi-field" value={editSubjectData.lectureHours} onChange={e => setEditSubjectData({ ...editSubjectData, lectureHours: Number(e.target.value) })} />
                </div>
                <div>
                  <label style={{ display: 'block', fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f', marginBottom: 6 }}>[ T Hours ]</label>
                  <input type="number" className="fi-field" value={editSubjectData.tutorialHours} onChange={e => setEditSubjectData({ ...editSubjectData, tutorialHours: Number(e.target.value) })} />
                </div>
                <div>
                  <label style={{ display: 'block', fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f', marginBottom: 6 }}>[ P Hours ]</label>
                  <input type="number" className="fi-field" value={editSubjectData.practicalHours} onChange={e => setEditSubjectData({ ...editSubjectData, practicalHours: Number(e.target.value) })} />
                </div>
              </div>
            </div>
            <div style={{ padding: '16px 24px', borderTop: '1px solid rgba(171,183,183,.15)', display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <Button variant="ghost" onClick={() => setEditSubjectData(null)}>CANCEL</Button>
              <Button
                variant="primary"
                disabled={updateSubject.isPending}
                onClick={() => {
                  updateSubject.mutate({
                    id: String(editSubjectData.id),
                    data: {
                      name: editSubjectData.name,
                      type: editSubjectData.type as any,
                      credits: editSubjectData.credits,
                      lectureHours: editSubjectData.lectureHours,
                      tutorialHours: editSubjectData.tutorialHours,
                      practicalHours: editSubjectData.practicalHours,
                    }
                  });
                }}
              >
                {updateSubject.isPending ? 'SAVING...' : 'SAVE CHANGES'}
              </Button>
            </div>
          </>
        )}
      </Modal>

      <Modal isOpen={!!deleteSubjectData} onClose={() => setDeleteSubjectData(null)} title="Delete Subject" subtitle="[ DANGER ZONE ]" width={400} noPadding>
        <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ fontFamily: '"Inter", sans-serif', fontSize: '12px', color: '#586064', lineHeight: 1.5 }}>
            Are you sure you want to delete <strong>{deleteSubjectData?.code} - {deleteSubjectData?.name}</strong>? This action cannot be undone.
            <br/><br/>
            Note: Subjects with active course offerings cannot be deleted.
          </div>
        </div>
        <div style={{ padding: '16px 24px', borderTop: '1px solid rgba(171,183,183,.15)', display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <Button variant="ghost" onClick={() => setDeleteSubjectData(null)}>CANCEL</Button>
          <Button variant="primary" style={{ background: '#9f403d', borderColor: '#9f403d', color: '#fff' }} onClick={() => {
            if (deleteSubjectData) deleteSubject.mutate(String(deleteSubjectData.id));
          }} disabled={deleteSubject.isPending}>
            {deleteSubject.isPending ? 'DELETING...' : 'DELETE SUBJECT'}
          </Button>
        </div>
      </Modal>

    </PageContainer>
  );
}

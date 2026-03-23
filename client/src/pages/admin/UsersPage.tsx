import { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import client from '../../api/client';
import { usersApi, type FacultyUser } from '../../api/admin';
import { useToast } from '../../components/ui/Toast';
import EmptyState from '../../components/ui/EmptyState';
import Modal from '../../components/ui/Modal';
import Button from '../../components/ui/Button';

type FacultyRow = {
  id: string | number;
  name: string;
  email: string;
  dept?: string | null;
  department?: string | null;
  role?: string;
  offerings?: number;
  lastActive?: string;
  active?: boolean;
  isActive?: boolean;
};

const DEPT_COLS: Record<string, string> = {
  CSE: '#005bc1',
  IT: '#0077b6',
  EE: '#0096c7',
  ECE: '#00b4d8',
  CIVIL: '#586064',
  MECH: '#737c7f',
};

function getDept(user: FacultyRow) {
  return (user.dept ?? user.department ?? 'N/A').toUpperCase();
}

function isActiveUser(user: FacultyRow) {
  return user.active ?? user.isActive ?? true;
}

export default function UsersPage() {
  const { toast } = useToast();
  const [searchQ, setSearchQ] = useState('');
  const [fDept, setFDept] = useState('');
  const [fRole, setFRole] = useState('');
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addName, setAddName] = useState('');
  const [addEmail, setAddEmail] = useState('');
  const [addDepartment, setAddDepartment] = useState('');
  const [addDesignation, setAddDesignation] = useState('');
  const [addPhone, setAddPhone] = useState('');
  const [resetModalData, setResetModalData] = useState<{ id: string | number; name: string } | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [editModalData, setEditModalData] = useState<FacultyRow | null>(null);
  const [deleteModalData, setDeleteModalData] = useState<FacultyRow | null>(null);
  const queryClient = useQueryClient();

  const createFaculty = useMutation({
    mutationFn: usersApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin_users'] });
      queryClient.invalidateQueries({ queryKey: ['faculty'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setAddModalOpen(false);
      setAddName('');
      setAddEmail('');
      setAddDepartment('');
      setAddDesignation('');
      setAddPhone('');
      toast('Account created · Default password is 12345678 · Faculty must change it on first login.', 'success');
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message ?? 'Failed to create account';
      toast(msg, 'error');
    }
  });

  const resetPassword = useMutation({
    mutationFn: (variables: { id: string; pass: string }) => usersApi.resetPassword(variables.id, { newPassword: variables.pass }),
    onSuccess: () => {
      setResetModalData(null);
      setNewPassword('');
      toast('Password updated successfully', 'success');
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message ?? 'Failed to reset password';
      toast(msg, 'error');
    }
  });

  const updateFaculty = useMutation({
    mutationFn: (variables: { id: string; data: Partial<FacultyUser> }) => usersApi.update(variables.id, variables.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin_users'] });
      setEditModalData(null);
      toast('Faculty member updated', 'success');
    },
    onError: (err: any) => toast(err.response?.data?.message ?? 'Failed to update', 'error')
  });

  const deleteFaculty = useMutation({
    mutationFn: (id: string) => usersApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin_users'] });
      setDeleteModalData(null);
      toast('Faculty member deactivated/deleted', 'success');
    },
    onError: (err: any) => toast(err.response?.data?.message ?? 'Failed to delete', 'error')
  });

  const { data: faculty = [], isLoading, isError } = useQuery<FacultyRow[]>({
    queryKey: ['admin_users'],
    queryFn: async () => {
      const response = await client.get('/users');
      return Array.isArray(response.data) ? response.data : [];
    },
  });

  const filtered = useMemo(() => {
    return faculty.filter((member) => {
      const q = searchQ.toLowerCase();
      const dept = getDept(member);
      const role = (member.role ?? 'FACULTY').toUpperCase();
      const matchesSearch =
        !q ||
        member.name.toLowerCase().includes(q) ||
        member.email.toLowerCase().includes(q);
      const matchesDept = !fDept || dept === fDept;
      const matchesRole = !fRole || role === fRole;

      return matchesSearch && matchesDept && matchesRole;
    });
  }, [faculty, fDept, fRole, searchQ]);

  const initials = (name: string) =>
    name
      .split(' ')
      .map((part) => part[0])
      .join('')
      .slice(0, 2);

  const handleAddFaculty = () => {
    if (!addName || !addEmail || !addDepartment) return toast('Name, email, and department are required', 'error');
    createFaculty.mutate({ name: addName, email: addEmail, department: addDepartment, designation: addDesignation, phone: addPhone, role: 'FACULTY' });
  };

  if (isError) {
    return (
      <EmptyState
        icon="error"
        label="Faculty Data Unavailable"
        description="The backend did not return faculty users. This page now shows only real server data."
        style={{ marginTop: 60 }}
      />
    );
  }

  if (!isLoading && faculty.length === 0) {
    return (
      <>
        <EmptyState
          icon="group"
          label="No Faculty Found"
          description="No faculty accounts were returned from the database yet."
          action={
            <Button variant="primary" onClick={() => setAddModalOpen(true)}>
              ADD FACULTY
            </Button>
          }
          style={{ marginTop: 60 }}
        />
        <Modal isOpen={addModalOpen} onClose={() => setAddModalOpen(false)} title="New Faculty Account" subtitle="[ ADD FACULTY ]" width={480} noPadding>
          <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <input type="text" placeholder="Full name" style={{ width: '100%', padding: '9px 12px', border: '1px solid rgba(171,179,183,.3)' }} value={addName} onChange={e => setAddName(e.target.value)} />
            <input type="email" placeholder="Email address" style={{ width: '100%', padding: '9px 12px', border: '1px solid rgba(171,179,183,.3)' }} value={addEmail} onChange={e => setAddEmail(e.target.value)} />
            <input type="text" placeholder="Department (e.g., CSE)" style={{ width: '100%', padding: '9px 12px', border: '1px solid rgba(171,179,183,.3)' }} value={addDepartment} onChange={e => setAddDepartment(e.target.value)} />
            <input type="text" placeholder="Designation" style={{ width: '100%', padding: '9px 12px', border: '1px solid rgba(171,179,183,.3)' }} value={addDesignation} onChange={e => setAddDesignation(e.target.value)} />
            <input type="text" placeholder="Phone number" style={{ width: '100%', padding: '9px 12px', border: '1px solid rgba(171,179,183,.3)' }} value={addPhone} onChange={e => setAddPhone(e.target.value)} />
          </div>
          <div style={{ padding: '16px 24px', borderTop: '1px solid rgba(171,183,183,.15)', display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <Button variant="ghost" onClick={() => setAddModalOpen(false)}>CANCEL</Button>
            <Button variant="primary" onClick={handleAddFaculty} disabled={createFaculty.isPending}>
              {createFaculty.isPending ? 'CREATING...' : 'CREATE ACCOUNT'}
            </Button>
          </div>
        </Modal>
      </>
    );
  }

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <style>{`
        .search-input { width: 100%; background: #fff; border: 1px solid rgba(171,179,183,.3); padding: 9px 9px 9px 36px; font-family: "Inter", sans-serif; font-size: 12px; color: #2b3437; border-radius: .125rem; outline: none; transition: border-color .12s, box-shadow .12s; }
        .search-input:focus { border-color: #005bc1; box-shadow: 0 0 0 3px rgba(0,91,193,.07); }
        .search-input::placeholder { color: #abb3b7; }
        .tbl { width: 100%; border-collapse: collapse; }
        .tbl th { padding: 8px 14px; text-align: left; border-bottom: 1px solid rgba(171,183,183,.2); position: sticky; top: 0; background: #fff; z-index: 2; }
        .tbl td { padding: 0 14px; border-bottom: 1px solid rgba(171,183,183,.1); }
        .tbl tbody tr { height: 52px; transition: background .1s; }
        .tbl tbody tr:hover { background: #f0f4ff; }
        .fi-field { width: 100%; padding: 9px 12px; background: #fff; border: 1px solid rgba(171,179,183,.3); font-family: "Inter", sans-serif; font-size: 12px; color: #2b3437; border-radius: .125rem; outline: none; }
      `}</style>

      <div style={{ flexShrink: 0, background: 'rgba(255,255,255,.92)', backdropFilter: 'blur(12px)', borderBottom: '1px solid rgba(171,183,183,.18)', padding: '0 24px', height: '52px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', zIndex: 5 }}>
        <div>
          <div style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '9px', textTransform: 'uppercase', letterSpacing: '.15em', color: '#737c7f' }}>[ FACULTY MANAGEMENT ]</div>
          <div style={{ fontFamily: '"Inter", sans-serif', fontSize: '13px', fontWeight: 700, color: '#2b3437', marginTop: '1px' }}>{faculty.length} faculty members</div>
        </div>
        <button onClick={() => setAddModalOpen(true)} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '7px 14px', background: '#0c0f10', color: '#f7f7ff', border: 'none', cursor: 'pointer', borderRadius: '.125rem', fontFamily: '"Space Grotesk", sans-serif', fontSize: '9px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.15em' }}>
          <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>person_add</span>ADD FACULTY
        </button>
      </div>

      <div style={{ flexShrink: 0, background: '#fff', borderBottom: '1px solid rgba(171,183,183,.15)', padding: '12px 24px', display: 'flex', alignItems: 'center', gap: '10px' }}>
        <div style={{ position: 'relative', flex: 1, maxWidth: '400px' }}>
          <span className="material-symbols-outlined" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', fontSize: '18px', color: '#abb3b7' }}>search</span>
          <input type="text" className="search-input" placeholder="[ SEARCH BY NAME OR EMAIL ]" value={searchQ} onChange={(event) => setSearchQ(event.target.value)} />
        </div>
        <select value={fDept} onChange={(event) => setFDept(event.target.value)} style={{ padding: '6px 10px', background: '#fff', border: '1px solid rgba(171,179,183,.3)', fontFamily: '"Space Grotesk", sans-serif', fontSize: '10px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.1em', color: '#586064', borderRadius: '.125rem', cursor: 'pointer', outline: 'none' }}>
          <option value="">DEPARTMENT</option>
          <option>CSE</option>
          <option>IT</option>
          <option>EE</option>
          <option>ECE</option>
          <option>CIVIL</option>
          <option>MECH</option>
        </select>
        <select value={fRole} onChange={(event) => setFRole(event.target.value)} style={{ padding: '6px 10px', background: '#fff', border: '1px solid rgba(171,179,183,.3)', fontFamily: '"Space Grotesk", sans-serif', fontSize: '10px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.1em', color: '#586064', borderRadius: '.125rem', cursor: 'pointer', outline: 'none' }}>
          <option value="">ROLE</option>
          <option>ADMIN</option>
          <option>FACULTY</option>
          <option>SUPER_ADMIN</option>
        </select>
        <div style={{ marginLeft: 'auto', fontFamily: '"Space Grotesk", sans-serif', fontSize: '9px', textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f' }}>
          {filtered.length} FACULTY MEMBERS
        </div>
      </div>

      <div style={{ flex: 1, overflow: 'auto', background: '#fff' }}>
        <table className="tbl">
          <thead>
            <tr>
              <th><span style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '9px', textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f' }}>NAME</span></th>
              <th><span style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '9px', textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f' }}>EMAIL</span></th>
              <th style={{ textAlign: 'center' }}><span style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '9px', textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f' }}>DEPARTMENT</span></th>
              <th style={{ textAlign: 'center' }}><span style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '9px', textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f' }}>ROLE</span></th>
              <th style={{ textAlign: 'center' }}><span style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '9px', textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f' }}>STATUS</span></th>
              <th style={{ textAlign: 'right' }}><span style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '9px', textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f' }}>ACTIONS</span></th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={6} style={{ padding: '48px', textAlign: 'center' }}><span style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '.12em', color: '#abb3b7' }}>LOADING...</span></td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={6} style={{ padding: '48px', textAlign: 'center' }}><span style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '.12em', color: '#abb3b7' }}>NO MATCHING FACULTY FOUND</span></td></tr>
            ) : (
              filtered.map((member, index) => {
                const dept = getDept(member);
                const role = (member.role ?? 'FACULTY').toUpperCase();
                const active = isActiveUser(member);
                const dc = DEPT_COLS[dept] || '#586064';
                return (
                  <tr key={member.id} style={{ background: index % 2 === 0 ? '#fff' : '#fafbfc' }}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div style={{ width: '30px', height: '30px', background: `${dc}15`, border: `1px solid ${dc}25`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          <span style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '9px', fontWeight: 700, color: dc }}>{initials(member.name)}</span>
                        </div>
                        <div style={{ fontFamily: '"Inter", sans-serif', fontSize: '12px', fontWeight: 500, color: '#2b3437' }}>{member.name}</div>
                      </div>
                    </td>
                    <td><span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: '10px', color: '#586064' }}>{member.email}</span></td>
                    <td style={{ textAlign: 'center' }}><span style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '9px', fontWeight: 700, padding: '2px 7px', background: `${dc}15`, color: dc }}>{dept}</span></td>
                    <td style={{ textAlign: 'center' }}><span style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '8px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em', color: '#586064' }}>{role}</span></td>
                    <td style={{ textAlign: 'center' }}>
                      <span style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '9px', fontWeight: 700, textTransform: 'uppercase', color: active ? '#16a34a' : '#9f403d' }}>
                        {active ? 'ACTIVE' : 'INACTIVE'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                        <button 
                          onClick={() => setEditModalData(member)}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px' }}
                          title="Edit Faculty"
                        >
                          <span className="material-symbols-outlined" style={{ fontSize: '14px', color: '#005bc1' }}>edit</span>
                        </button>
                        <button 
                          onClick={() => setResetModalData({ id: member.id, name: member.name })}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px' }}
                          title="Reset Password"
                        >
                          <span className="material-symbols-outlined" style={{ fontSize: '14px', color: '#586064' }}>key</span>
                        </button>
                        <button
                          onClick={() => setDeleteModalData(member)}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px' }}
                          title="Delete/Deactivate"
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
      </div>

      <Modal isOpen={addModalOpen} onClose={() => setAddModalOpen(false)} title="New Faculty Account" subtitle="[ ADD FACULTY ]" width={480} noPadding>
        <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>
          <input type="text" className="fi-field" placeholder="Full name" value={addName} onChange={e => setAddName(e.target.value)} />
          <input type="email" className="fi-field" placeholder="Email address" value={addEmail} onChange={e => setAddEmail(e.target.value)} />
          <input type="text" className="fi-field" placeholder="Department (e.g., CSE)" value={addDepartment} onChange={e => setAddDepartment(e.target.value)} />
          <input type="text" className="fi-field" placeholder="Designation" value={addDesignation} onChange={e => setAddDesignation(e.target.value)} />
          <input type="text" className="fi-field" placeholder="Phone number" value={addPhone} onChange={e => setAddPhone(e.target.value)} />
        </div>
        <div style={{ padding: '16px 24px', borderTop: '1px solid rgba(171,183,183,.15)', display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <Button variant="ghost" onClick={() => setAddModalOpen(false)}>CANCEL</Button>
          <Button variant="primary" onClick={handleAddFaculty} disabled={createFaculty.isPending}>
            {createFaculty.isPending ? 'CREATING...' : 'CREATE ACCOUNT'}
          </Button>
        </div>
      </Modal>

      <Modal isOpen={!!resetModalData} onClose={() => setResetModalData(null)} title="Reset Password" subtitle="[ SECURITY ]" width={400} noPadding>
        <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ fontFamily: '"Inter", sans-serif', fontSize: '12px', color: '#586064' }}>
            Enter a new password for <strong>{resetModalData?.name}</strong>.
          </div>
          <input type="password" className="fi-field" placeholder="New Password (min 8 characters)" value={newPassword} onChange={e => setNewPassword(e.target.value)} />
        </div>
        <div style={{ padding: '16px 24px', borderTop: '1px solid rgba(171,183,183,.15)', display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <Button variant="ghost" onClick={() => setResetModalData(null)}>CANCEL</Button>
          <Button variant="primary" onClick={() => {
            if (!newPassword || newPassword.length < 8) return toast('Password must be at least 8 characters', 'error');
            if (resetModalData) resetPassword.mutate({ id: String(resetModalData.id), pass: newPassword });
          }} disabled={resetPassword.isPending}>
            {resetPassword.isPending ? 'UPDATING...' : 'UPDATE PASSWORD'}
          </Button>
        </div>
      </Modal>

      <Modal isOpen={!!editModalData} onClose={() => setEditModalData(null)} title="Edit Faculty Member" subtitle="[ EDIT FACULTY ]" width={480} noPadding>
        {editModalData && (
          <>
            <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>
              <input type="text" className="fi-field" value={editModalData.name} onChange={e => setEditModalData({ ...editModalData, name: e.target.value })} />
              <input type="email" className="fi-field" value={editModalData.email} onChange={e => setEditModalData({ ...editModalData, email: e.target.value })} />
              <input type="text" className="fi-field" value={editModalData.department || ''} placeholder="Department" onChange={e => setEditModalData({ ...editModalData, department: e.target.value })} />
            </div>
            <div style={{ padding: '16px 24px', borderTop: '1px solid rgba(171,183,183,.15)', display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <Button variant="ghost" onClick={() => setEditModalData(null)}>CANCEL</Button>
              <Button variant="primary" onClick={() => {
                updateFaculty.mutate({
                  id: String(editModalData.id),
                  data: {
                    name: editModalData.name,
                    email: editModalData.email,
                    department: editModalData.department || '',
                  }
                });
              }} disabled={updateFaculty.isPending}>
                {updateFaculty.isPending ? 'SAVING...' : 'SAVE CHANGES'}
              </Button>
            </div>
          </>
        )}
      </Modal>

      <Modal isOpen={!!deleteModalData} onClose={() => setDeleteModalData(null)} title="Deactivate Faculty" subtitle="[ DANGER ZONE ]" width={400} noPadding>
        <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ fontFamily: '"Inter", sans-serif', fontSize: '12px', color: '#586064' }}>
            Are you sure you want to deactivate and remove <strong>{deleteModalData?.name}</strong>? They will no longer be able to log in.
          </div>
        </div>
        <div style={{ padding: '16px 24px', borderTop: '1px solid rgba(171,183,183,.15)', display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <Button variant="ghost" onClick={() => setDeleteModalData(null)}>CANCEL</Button>
          <Button variant="primary" style={{ background: '#9f403d', borderColor: '#9f403d', color: '#fff' }} onClick={() => {
            if (deleteModalData) deleteFaculty.mutate(String(deleteModalData.id));
          }} disabled={deleteFaculty.isPending}>
            {deleteFaculty.isPending ? 'DEACTIVATING...' : 'DEACTIVATE ACCOUNT'}
          </Button>
        </div>
      </Modal>
    </div>
  );
}

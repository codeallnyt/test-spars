import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { studentApi, type Student } from '../../api/students';
import { useToast } from '../../components/ui/Toast';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import EmptyState from '../../components/ui/EmptyState';

export default function StudentEditPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { success, error } = useToast();
  const queryClient = useQueryClient();

  const [sName, setSName] = useState('');
  const [sEmail, setSEmail] = useState('');
  const [sPhone, setSPhone] = useState('');
  const [sSection, setSSection] = useState('');
  const [sSemester, setSSemester] = useState('1');
  const [sStatus, setSStatus] = useState<'ACTIVE' | 'INACTIVE' | 'DROPPED_OUT'>('ACTIVE');

  const [showDeactivateModal, setShowDeactivateModal] = useState(false);

  const { data: student, isLoading, isError } = useQuery<Student>({
    queryKey: ['students', id],
    queryFn: () => studentApi.get(id!).then((res) => res.data),
    enabled: !!id,
  });

  useEffect(() => {
    if (student) {
      setSName(student.name || '');
      setSEmail(student.email || '');
      setSPhone(student.phone || '');
      setSSection(student.section || '');
      setSSemester(String(student.sem || 1));
      setSStatus((student.status as 'ACTIVE' | 'INACTIVE' | 'DROPPED_OUT') || 'ACTIVE');
    }
  }, [student]);

  const updateStudent = useMutation({
    mutationFn: (data: Partial<Student>) => studentApi.update(id!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['students'] });
      queryClient.invalidateQueries({ queryKey: ['students', id] });
      success('Changes saved');
      navigate(`/students/${id}`);
    },
    onError: (err: any) => {
      error(err.response?.data?.message || 'Failed to update student');
    }
  });

  const deactivateStudent = useMutation({
    mutationFn: () => studentApi.update(id!, { status: 'INACTIVE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['students'] });
      setShowDeactivateModal(false);
      success('Student deactivated');
      navigate('/students');
    },
    onError: (err: any) => {
      error(err.response?.data?.message || 'Failed to deactivate student');
    }
  });

  if (isLoading) {
    return (
      <div style={{ padding: 24, fontFamily: "'Space Grotesk', sans-serif", fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f' }}>
        Loading student profile...
      </div>
    );
  }

  if (isError || !student) {
    return <EmptyState icon="error" label="Student Not Found" description="Could not load student data." style={{ marginTop: 60 }} />;
  }

  return (
    <div style={{ flex: 1, overflow: 'auto', background: '#f9fafb', padding: 24 }}>
      <style>{`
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
          transition: border-color .15s, box-shadow .15s;
        }
        .fi-field:focus {
          border-color: #005bc1;
          box-shadow: 0 0 0 3px rgba(0,91,193,.07);
        }
        .ro-label {
          font-family: 'Space Grotesk', sans-serif;
          font-size: 9px;
          text-transform: uppercase;
          letter-spacing: .12em;
          color: #737c7f;
          margin-bottom: 4px;
        }
        .ro-value {
          font-family: 'JetBrains Mono', monospace;
          font-size: 13px;
          font-weight: 700;
          color: #2b3437;
        }
      `}</style>
      <div style={{ maxWidth: 640, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 24 }}>
        
        {/* Header Breadcrumb */}
        <div>
          <Link to={`/students/${id}`} style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4, fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.1em', color: '#005bc1', marginBottom: 12 }}>
            <span className="material-symbols-outlined" style={{ fontSize: 12 }}>arrow_back</span>
            BACK TO PROFILE
          </Link>
          <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.15em', color: '#737c7f', marginBottom: 4 }}>
            [ EDIT STUDENT ]
          </div>
          <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 22, fontWeight: 800, color: '#2b3437', letterSpacing: '-.3px' }}>
            {student.name}
          </div>
        </div>

        {/* Read-Only Identity Fields */}
        <div style={{ background: '#fff', border: '1px solid rgba(171,183,183,.2)', padding: 20 }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 16 }}>
            <span className="material-symbols-outlined" style={{ fontSize: 16, color: '#737c7f' }}>badge</span>
            <span style={{ fontFamily: "'Inter', sans-serif", fontSize: 13, fontWeight: 600, color: '#2b3437' }}>Identity Information</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 16 }}>
            <div>
              <div className="ro-label">Registration Number</div>
              <div className="ro-value" style={{ color: '#005bc1' }}>{student.reg}</div>
            </div>
            <div>
              <div className="ro-label">Admission Year</div>
              <div className="ro-value">{student.batch}</div>
            </div>
            <div>
              <div className="ro-label">Program</div>
              <div className="ro-value">{student.program}</div>
            </div>
            <div>
              <div className="ro-label">Branch</div>
              <div className="ro-value">{student.branch}</div>
            </div>
          </div>
        </div>

        {/* Mutable Form Fields */}
        <div style={{ background: '#fff', border: '1px solid rgba(171,183,183,.2)', padding: 20 }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 16 }}>
            <span className="material-symbols-outlined" style={{ fontSize: 16, color: '#737c7f' }}>edit_document</span>
            <span style={{ fontFamily: "'Inter', sans-serif", fontSize: 13, fontWeight: 600, color: '#2b3437' }}>Editable Record</span>
          </div>
          
          <div style={{ display: 'grid', gap: 16 }}>
            <div>
              <label className="ro-label" style={{ display: 'block' }}>Full Name *</label>
              <input className="fi-field" value={sName} onChange={e => setSName(e.target.value)} />
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div>
                <label className="ro-label" style={{ display: 'block' }}>Email Address</label>
                <input type="email" className="fi-field" value={sEmail} onChange={e => setSEmail(e.target.value)} />
              </div>
              <div>
                <label className="ro-label" style={{ display: 'block' }}>Phone Number</label>
                <input type="tel" className="fi-field" value={sPhone} onChange={e => setSPhone(e.target.value)} />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div>
                <label className="ro-label" style={{ display: 'block' }}>Current Semester *</label>
                <input type="number" min={1} max={8} className="fi-field" value={sSemester} onChange={e => setSSemester(e.target.value)} />
              </div>
              <div>
                <label className="ro-label" style={{ display: 'block' }}>Section (A or B)</label>
                <input type="text" maxLength={1} className="fi-field" value={sSection} onChange={e => setSSection(e.target.value.toUpperCase())} />
              </div>
            </div>

            <div>
              <label className="ro-label" style={{ display: 'block' }}>Status</label>
              <select className="fi-field" value={sStatus} onChange={e => setSStatus(e.target.value as any)}>
                <option value="ACTIVE">ACTIVE</option>
                <option value="INACTIVE">INACTIVE</option>
                <option value="DROPPED_OUT">DROPPED_OUT</option>
              </select>
            </div>
          </div>

          <div style={{ marginTop: 24, paddingTop: 16, borderTop: '1px solid rgba(171,183,183,.15)', display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <Button variant="ghost" onClick={() => navigate(`/students/${id}`)}>Cancel</Button>
            <Button
              variant="primary"
              disabled={updateStudent.isPending}
              onClick={() => {
                if (!sName || !sSemester) return error('Name and Current Semester are required');
                updateStudent.mutate({
                  name: sName,
                  email: sEmail,
                  phone: sPhone,
                  section: sSection,
                  sem: Number(sSemester),
                  status: sStatus,
                });
              }}
            >
              {updateStudent.isPending ? 'SAVING...' : 'SAVE CHANGES'}
            </Button>
          </div>
        </div>

        {/* Danger Zone */}
        <div style={{ marginTop: 16, background: '#fff', border: '1px solid rgba(159,64,61,.2)', padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16 }}>
            <div>
              <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 13, fontWeight: 700, color: '#9f403d', marginBottom: 4 }}>
                Danger Zone
              </div>
              <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 12, color: '#737c7f' }}>
                Soft delete. Record is kept but student is hidden from active lists.
              </div>
            </div>
            <Button variant="danger" icon="person_off" onClick={() => setShowDeactivateModal(true)}>
              Deactivate Student
            </Button>
          </div>
        </div>
      </div>

      <Modal isOpen={showDeactivateModal} onClose={() => setShowDeactivateModal(false)} title="Confirm Deactivation" subtitle="[ WARNING ]" width={400}>
        <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 13, color: '#2b3437', marginBottom: 20 }}>
          Are you sure you want to deactivate <strong style={{color: '#9f403d'}}>{student.name}</strong> ({student.reg})? They will immediately lose access and be hidden from active lists.
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <Button variant="ghost" onClick={() => setShowDeactivateModal(false)}>CANCEL</Button>
          <Button
            variant="danger"
            disabled={deactivateStudent.isPending}
            onClick={() => deactivateStudent.mutate()}
          >
            {deactivateStudent.isPending ? 'DEACTIVATING...' : 'CONFIRM DEACTIVATE'}
          </Button>
        </div>
      </Modal>
    </div>
  );
}

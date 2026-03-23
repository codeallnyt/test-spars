import { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { reportsApi } from '../../api/reports';
import { useAuthStore } from '../../store/authStore';
import EmptyState from '../../components/ui/EmptyState';

export default function StudentProfilePage() {
  const navigate = useNavigate();
  const { id = '1' } = useParams<{ id: string }>();
  const { user } = useAuthStore();
  const isAdmin = user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN';

  const { data: report, isLoading, isError } = useQuery({
    queryKey: ['student-profile', id],
    queryFn: () => reportsApi.getStudentReport(id).then((response) => response.data),
  });

  const trend = useMemo(() => report?.semesters ?? [], [report?.semesters]);

  if (isError) {
    return (
      <EmptyState
        icon="error"
        label="Student Profile Unavailable"
        description="The backend did not return a student report for this record."
        style={{ marginTop: 60 }}
      />
    );
  }

  if (!isLoading && (!report || trend.length === 0)) {
    return (
      <EmptyState
        icon="school"
        label="No Student Data"
        description="No semester results are available for this student yet."
        style={{ marginTop: 60 }}
      />
    );
  }

  if (isLoading || !report) {
    return (
      <div style={{ padding: 24, fontFamily: "'Space Grotesk', sans-serif", fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f' }}>
        Loading student profile...
      </div>
    );
  }

  const latestSemester = trend[trend.length - 1];
  const bestSemester = trend.reduce((best, semester) => (semester.sgpa > best.sgpa ? semester : best), trend[0]);

  return (
    <div style={{ flex: 1, overflow: 'auto', padding: 24 }}>
      <div style={{ maxWidth: 1120, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ background: '#fff', border: '1px solid rgba(171,183,183,.2)', padding: '18px 20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'flex-start' }}>
            <div>
              <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.15em', color: '#737c7f', marginBottom: 4 }}>[ STUDENT PROFILE ]</div>
              <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 22, fontWeight: 800, color: '#2b3437', letterSpacing: '-.35px' }}>
                Student {report.studentId}
              </div>
              <div style={{ marginTop: 6, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
                <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 13, fontWeight: 700, color: '#005bc1' }}>
                  CGPA {report.cgpa?.toFixed(2) ?? '—'}
                </span>
                <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f' }}>
                  {report.completedSemesters} completed semesters
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button onClick={() => navigate('/students')} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 12px', background: '#fff', border: '1px solid rgba(171,183,183,.3)', cursor: 'pointer', fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.14em', color: '#586064' }}>
                <span className="msf" style={{ fontSize: 14 }}>arrow_back</span>
                Student list
              </button>
              <button onClick={() => navigate(`/reports/student/${report.studentId}`)} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 12px', background: '#fff', border: '1px solid rgba(0,91,193,.22)', cursor: 'pointer', fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.14em', color: '#005bc1' }}>
                <span className="msf" style={{ fontSize: 14 }}>description</span>
                Full report
              </button>
              {isAdmin ? (
                <button onClick={() => navigate(`/students/${report.studentId}/edit`)} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 14px', background: '#0c0f10', color: '#f7f7ff', border: 'none', cursor: 'pointer', fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.15em' }}>
                  <span className="msf" style={{ fontSize: 14 }}>edit</span>
                  Edit record
                </button>
              ) : null}
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
          <div style={{ background: '#fff', border: '1px solid rgba(171,183,183,.2)', padding: '14px 16px' }}>
            <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 8, textTransform: 'uppercase', letterSpacing: '.14em', color: '#737c7f', marginBottom: 8 }}>[ Total credits ]</div>
            <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 22, fontWeight: 700, color: '#2b3437' }}>{report.totalCredits}</div>
          </div>
          <div style={{ background: '#fff', border: '1px solid rgba(171,183,183,.2)', padding: '14px 16px' }}>
            <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 8, textTransform: 'uppercase', letterSpacing: '.14em', color: '#737c7f', marginBottom: 8 }}>[ Backlogs ]</div>
            <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 22, fontWeight: 700, color: report.backlogs > 0 ? '#d97706' : '#16a34a' }}>{report.backlogs}</div>
          </div>
          <div style={{ background: '#fff', border: '1px solid rgba(171,183,183,.2)', padding: '14px 16px' }}>
            <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 8, textTransform: 'uppercase', letterSpacing: '.14em', color: '#737c7f', marginBottom: 8 }}>[ Latest SGPA ]</div>
            <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 22, fontWeight: 700, color: '#005bc1' }}>{latestSemester.sgpa.toFixed(2)}</div>
          </div>
          <div style={{ background: '#fff', border: '1px solid rgba(171,183,183,.2)', padding: '14px 16px' }}>
            <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 8, textTransform: 'uppercase', letterSpacing: '.14em', color: '#737c7f', marginBottom: 8 }}>[ Best semester ]</div>
            <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 22, fontWeight: 700, color: '#2b3437' }}>S{bestSemester.semesterNumber}</div>
          </div>
        </div>

        <div style={{ background: '#fff', border: '1px solid rgba(171,183,183,.2)' }}>
          <div style={{ padding: '12px 18px', background: '#f1f4f6', borderBottom: '1px solid rgba(171,183,183,.12)' }}>
            <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.14em', color: '#2b3437' }}>[ SEMESTER SUMMARY ]</span>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#fff', borderBottom: '1px solid rgba(171,183,183,.15)' }}>
                  {['Semester', 'SGPA', 'Credits', 'Subjects'].map((label) => (
                    <th key={label} style={{ padding: '10px 14px', textAlign: 'left' }}>{label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {trend.map((semester, index) => (
                  <tr key={semester.semesterNumber} style={{ background: index % 2 === 0 ? '#fff' : '#fafbfc', borderBottom: '1px solid rgba(171,183,183,.1)' }}>
                    <td style={{ padding: '10px 14px' }}><span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 10, fontWeight: 700, textTransform: 'uppercase', color: '#2b3437' }}>Semester {semester.semesterNumber}</span></td>
                    <td style={{ padding: '10px 14px' }}><span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12, fontWeight: 700, color: '#005bc1' }}>{semester.sgpa.toFixed(2)}</span></td>
                    <td style={{ padding: '10px 14px' }}><span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: '#586064' }}>{semester.credits}</span></td>
                    <td style={{ padding: '10px 14px' }}><span style={{ fontFamily: "'Inter', sans-serif", fontSize: 12, color: '#2b3437' }}>{semester.subjects.length}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getCOAttainment } from '../../api/analysis';
import type { COAttainmentResponse } from '../../api/analysis';
import EmptyState from '../../components/ui/EmptyState';

const LEVEL_META: Record<number, { col: string; bg: string; border: string; label: string }> = {
  3: { col: '#005bc1', bg: '#dbeafe', border: 'rgba(0,91,193,.2)', label: 'Outstanding' },
  2: { col: '#0077b6', bg: '#e0f2fe', border: 'rgba(0,119,182,.2)', label: 'Satisfactory' },
  1: { col: '#d97706', bg: '#fef3c7', border: 'rgba(217,119,6,.2)', label: 'Needs improvement' },
  0: { col: '#9f403d', bg: '#fee2e2', border: 'rgba(159,64,61,.2)', label: 'Not attained' },
};

export default function COAttainmentSubjectPage() {
  const { offeringId = '1' } = useParams<{ offeringId: string }>();

  const { data: report, isLoading, isError } = useQuery<COAttainmentResponse>({
    queryKey: ['coAttainment', offeringId],
    queryFn: () => getCOAttainment(offeringId),
  });

  if (isError) {
    return (
      <EmptyState
        icon="error"
        label="Attainment Data Unavailable"
        description="The backend did not return detailed CO attainment data for this offering."
        style={{ marginTop: 60 }}
      />
    );
  }

  if (!isLoading && (!report || report.cos.length === 0)) {
    return (
      <EmptyState
        icon="insights"
        label="No Attainment Data"
        description="No CO attainment rows are available for this offering yet."
        style={{ marginTop: 60 }}
      />
    );
  }

  if (isLoading || !report) {
    return (
      <div style={{ padding: '24px', fontFamily: "'Space Grotesk', sans-serif", fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f' }}>
        Loading attainment data...
      </div>
    );
  }

  const overallTone = LEVEL_META[Math.round(report.overallScore)] ?? LEVEL_META[0];

  return (
    <div style={{ padding: '20px 24px', maxWidth: '1280px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <div style={{ background: '#fff', borderBottom: '1px solid rgba(171,179,183,.18)', padding: '16px 24px 18px' }}>
        <div style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '9px', textTransform: 'uppercase', letterSpacing: '.15em', color: '#737c7f', marginBottom: '4px' }}>[ COURSE OUTCOME ATTAINMENT ]</div>
        <h1 style={{ fontFamily: '"Inter", sans-serif', fontSize: '19px', fontWeight: 900, color: '#2b3437', letterSpacing: '-.3px', lineHeight: 1.15 }}>
          {report.offering.courseCode} · {report.offering.courseName}
        </h1>
        <div style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '.1em', color: '#737c7f', marginTop: '4px' }}>
          {report.offering.branch} · Semester {report.offering.semester} · {report.offering.academicYear}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
        <div style={{ background: '#fff', border: '1px solid rgba(171,179,183,.2)', padding: '14px 16px' }}>
          <div style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '8px', textTransform: 'uppercase', letterSpacing: '.14em', color: '#737c7f', marginBottom: 8 }}>[ Students ]</div>
          <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: '22px', fontWeight: 700, color: '#2b3437' }}>{report.totalStudents}</div>
        </div>
        <div style={{ background: '#fff', border: '1px solid rgba(171,179,183,.2)', padding: '14px 16px' }}>
          <div style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '8px', textTransform: 'uppercase', letterSpacing: '.14em', color: '#737c7f', marginBottom: 8 }}>[ Overall score ]</div>
          <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: '22px', fontWeight: 700, color: overallTone.col }}>{report.overallScore.toFixed(1)}</div>
        </div>
        <div style={{ background: '#fff', border: '1px solid rgba(171,179,183,.2)', padding: '14px 16px' }}>
          <div style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '8px', textTransform: 'uppercase', letterSpacing: '.14em', color: '#737c7f', marginBottom: 8 }}>[ Avg above 50% ]</div>
          <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: '22px', fontWeight: 700, color: '#005bc1' }}>{report.avgAbove50Pct}</div>
        </div>
        <div style={{ background: '#fff', border: '1px solid rgba(171,179,183,.2)', padding: '14px 16px' }}>
          <div style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '8px', textTransform: 'uppercase', letterSpacing: '.14em', color: '#737c7f', marginBottom: 8 }}>[ Avg percentage ]</div>
          <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: '22px', fontWeight: 700, color: '#2b3437' }}>{report.avgPct.toFixed(1)}%</div>
        </div>
      </div>

      <div style={{ background: '#fff', border: '1px solid rgba(171,179,183,.2)' }}>
        <div style={{ padding: '12px 18px', background: '#f1f4f6', borderBottom: '1px solid rgba(171,179,183,.12)' }}>
          <span style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.14em', color: '#2b3437' }}>[ CO BREAKDOWN ]</span>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#f8f9fa', borderBottom: '1px solid rgba(171,183,183,.15)' }}>
                {['CO', 'Description', 'Max', 'Avg', 'Above 50%', '%', 'Level'].map((label) => (
                  <th key={label} style={{ padding: '10px 14px', textAlign: label === 'Description' ? 'left' : 'center' }}>{label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {report.cos.map((co, index) => {
                const tone = LEVEL_META[co.level] ?? LEVEL_META[0];
                return (
                  <tr key={co.co} style={{ background: index % 2 === 0 ? '#fff' : '#fafbfc', borderBottom: '1px solid rgba(171,183,183,.1)' }}>
                    <td style={{ padding: '10px 14px', textAlign: 'center' }}><span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: '11px', fontWeight: 700, color: '#005bc1' }}>{co.co}</span></td>
                    <td style={{ padding: '10px 14px' }}><span style={{ fontFamily: '"Inter", sans-serif', fontSize: '11px', color: '#2b3437' }}>{co.desc}</span></td>
                    <td style={{ padding: '10px 14px', textAlign: 'center' }}>{co.max.toFixed(1)}</td>
                    <td style={{ padding: '10px 14px', textAlign: 'center' }}>{co.avg.toFixed(1)}</td>
                    <td style={{ padding: '10px 14px', textAlign: 'center' }}>{co.above}</td>
                    <td style={{ padding: '10px 14px', textAlign: 'center' }}>{co.pct.toFixed(1)}%</td>
                    <td style={{ padding: '10px 14px', textAlign: 'center' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: tone.bg, border: `1px solid ${tone.border}`, padding: '4px 8px' }}>
                        <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: '11px', fontWeight: 700, color: tone.col }}>{co.level}</span>
                        <span style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '8px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em', color: tone.col }}>{tone.label}</span>
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

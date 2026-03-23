import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { settingsApi } from '../../api/admin';
import { useToast } from '../../components/ui/Toast';
import EmptyState from '../../components/ui/EmptyState';
import Button from '../../components/ui/Button';

type GradeRow = {
  grade: string;
  min: number | null;
  max: number | null;
  pts: number;
  pass: boolean;
};

import { GRADE_THRESHOLDS } from '../../constants/marks';

export default function SettingsPage() {
  const { toast, success, error } = useToast();
  const queryClient = useQueryClient();
  const [grades, setGrades] = useState<GradeRow[]>([]);
  const [thresholds, setThresholds] = useState([
    { level: 1, pct: 0, label: 'LEVEL 1' },
    { level: 2, pct: 0, label: 'LEVEL 2' },
    { level: 3, pct: 0, label: 'LEVEL 3' },
  ]);

  const gradesQuery = useQuery({
    queryKey: ['settings', 'grades'],
    queryFn: () => settingsApi.getGrades().then((response) => response.data),
  });

  const thresholdsQuery = useQuery({
    queryKey: ['settings', 'attainment'],
    queryFn: () => settingsApi.getAttainment().then((response) => response.data),
  });

  const saveGrades = useMutation({
    mutationFn: settingsApi.saveGrades,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings', 'grades'] });
      success('Grade scale updated');
    },
    onError: (err: any) => {
      error(err.response?.data?.message || 'Failed to save grade scale');
    }
  });

  const saveAttainment = useMutation({
    mutationFn: settingsApi.saveAttainment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings', 'attainment'] });
      success('Attainment thresholds updated');
    },
    onError: (err: any) => {
      error(err.response?.data?.message || 'Failed to save thresholds');
    }
  });

  const handleGradeChange = (index: number, field: keyof GradeRow, value: string) => {
    let newVal: number | null = parseInt(value, 10);
    if (isNaN(newVal)) newVal = null;
    const updated = [...grades];
    updated[index] = { ...updated[index], [field]: newVal };
    setGrades(updated);
  };
  
  const handleThresholdChange = (index: number, value: string) => {
    let newVal = parseInt(value, 10);
    if (isNaN(newVal)) newVal = 0;
    const updated = [...thresholds];
    updated[index] = { ...updated[index], pct: newVal };
    setThresholds(updated);
  };

  useEffect(() => {
    if (gradesQuery.data) {
      setGrades(
        gradesQuery.data.map((row) => ({
          grade: row.grade,
          min: row.minScore,
          max: row.maxScore,
          pts: row.points,
          pass: row.grade !== 'F',
        })),
      );
    }
  }, [gradesQuery.data]);

  useEffect(() => {
    if (thresholdsQuery.data) {
      setThresholds([
        { level: 1, pct: thresholdsQuery.data.level1, label: 'LEVEL 1' },
        { level: 2, pct: thresholdsQuery.data.level2, label: 'LEVEL 2' },
        { level: 3, pct: thresholdsQuery.data.level3, label: 'LEVEL 3' },
      ]);
    }
  }, [thresholdsQuery.data]);

  if (gradesQuery.isError || thresholdsQuery.isError) {
    return (
      <EmptyState
        icon="error"
        label="Settings Unavailable"
        description="Grade scale and attainment settings could not be loaded."
        style={{ marginTop: 60 }}
      />
    );
  }

  if (!gradesQuery.isLoading && !thresholdsQuery.isLoading && grades.length === 0) {
    return (
      <EmptyState
        icon="tune"
        label="No Settings Found"
        description="The database does not have grade scale or attainment settings yet."
        style={{ marginTop: 60 }}
      />
    );
  }

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <style>{`
        .ni { width: 100%; padding: 9px 12px; background: #fff; border: 1px solid rgba(171,179,183,.3); font-family: "JetBrains Mono", monospace; font-size: 12px; color: #2b3437; border-radius: .125rem; outline: none; text-align: center; }
        .card { background: #fff; border: 1px solid rgba(171,183,183,.2); }
      `}</style>

      <div style={{ flexShrink: 0, background: 'rgba(255,255,255,.92)', backdropFilter: 'blur(12px)', borderBottom: '1px solid rgba(171,183,183,.18)', padding: '0 24px', height: '52px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', zIndex: 5 }}>
        <div>
          <div style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '9px', textTransform: 'uppercase', letterSpacing: '.15em', color: '#737c7f' }}>[ SYSTEM SETTINGS ]</div>
          <div style={{ fontFamily: '"Inter", sans-serif', fontSize: '13px', fontWeight: 700, color: '#2b3437', marginTop: '1px' }}>Grade scale & attainment configuration</div>
        </div>
      </div>

      <div style={{ flex: 1, overflow: 'auto', padding: '24px' }}>
        <div style={{ maxWidth: '880px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="card">
            <div style={{ padding: '14px 20px', background: '#f1f4f6', borderBottom: '1px solid rgba(171,183,183,.12)' }}>
              <span style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.14em', color: '#2b3437' }}>[ GRADE SCALE ]</span>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: '#f8f9fa', borderBottom: '1px solid rgba(171,183,183,.15)' }}>
                    <th style={{ padding: '10px 20px', textAlign: 'center' }}>GRADE</th>
                    <th style={{ padding: '10px 14px', textAlign: 'center' }}>MIN</th>
                    <th style={{ padding: '10px 14px', textAlign: 'center' }}>MAX</th>
                    <th style={{ padding: '10px 14px', textAlign: 'center' }}>POINTS</th>
                  </tr>
                </thead>
                <tbody>
                  {gradesQuery.isLoading ? (
                    <tr><td colSpan={4} style={{ padding: '36px', textAlign: 'center' }}>Loading...</td></tr>
                  ) : (
                    grades.map((grade, index) => {
                      const col = GRADE_THRESHOLDS.find(t => t[1] === grade.grade)?.[2] || '#586064';
                      return (
                        <tr key={grade.grade} style={{ borderBottom: '1px solid rgba(171,183,183,.1)' }}>
                          <td style={{ padding: '10px 20px', textAlign: 'center' }}>
                            <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: '15px', fontWeight: 900, color: col }}>{grade.grade}</span>
                          </td>
                          <td style={{ padding: '10px 14px', textAlign: 'center' }}><input type="number" className="ni" value={grade.min ?? ''} onChange={e => handleGradeChange(index, 'min', e.target.value)} /></td>
                          <td style={{ padding: '10px 14px', textAlign: 'center' }}><input type="number" className="ni" value={grade.max ?? ''} onChange={e => handleGradeChange(index, 'max', e.target.value)} /></td>
                          <td style={{ padding: '10px 14px', textAlign: 'center' }}><input type="number" className="ni" value={grade.pts ?? ''} onChange={e => handleGradeChange(index, 'pts', e.target.value)} /></td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            <div style={{ padding: '14px 20px', borderTop: '1px solid rgba(171,183,183,.1)', display: 'flex', justifyContent: 'flex-end' }}>
              <Button
                variant="primary"
                disabled={saveGrades.isPending}
                onClick={() => {
                  saveGrades.mutate(grades.map(g => ({ grade: g.grade, minScore: g.min ?? null, maxScore: g.max ?? null, points: g.pts } as any)));
                }}
              >
                {saveGrades.isPending ? 'SAVING...' : 'SAVE GRADE SCALE'}
              </Button>
            </div>
          </div>

          <div className="card">
            <div style={{ padding: '14px 20px', background: '#f1f4f6', borderBottom: '1px solid rgba(171,183,183,.12)' }}>
              <span style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.14em', color: '#2b3437' }}>[ CO ATTAINMENT THRESHOLDS ]</span>
            </div>
            <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              {thresholdsQuery.isLoading ? (
                <div style={{ fontFamily: '"Inter", sans-serif', fontSize: '12px', color: '#586064' }}>Loading thresholds...</div>
              ) : (
                thresholds.map((item, index) => (
                  <div key={item.level} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, padding: '12px 14px', background: '#fff', border: '1px solid rgba(171,183,183,.2)' }}>
                    <div>
                      <div style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '9px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.1em', color: '#2b3437' }}>{item.label}</div>
                      <div style={{ fontFamily: '"Inter", sans-serif', fontSize: '10px', color: '#737c7f' }}>{item.pct}% or more students above threshold</div>
                    </div>
                    <input type="number" min="0" max="100" className="ni" value={item.pct} onChange={e => handleThresholdChange(index, e.target.value)} style={{ width: '80px' }} />
                  </div>
                ))
              )}
            </div>
            <div style={{ padding: '14px 20px', borderTop: '1px solid rgba(171,183,183,.1)', display: 'flex', justifyContent: 'flex-end' }}>
              <Button
                variant="primary"
                disabled={saveAttainment.isPending}
                onClick={() => {
                  saveAttainment.mutate({
                    level1: thresholds.find(t => t.level === 1)?.pct || 0,
                    level2: thresholds.find(t => t.level === 2)?.pct || 0,
                    level3: thresholds.find(t => t.level === 3)?.pct || 0,
                  });
                }}
              >
                {saveAttainment.isPending ? 'SAVING...' : 'SAVE THRESHOLDS'}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

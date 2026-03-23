import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { uploadsApi, subjectsApi, type UploadHistoryEntry, type UploadResult } from '../../api/admin';
import { studentApi } from '../../api/students';
import { useToast } from '../../components/ui/Toast';

type UploadTab = 'students' | 'subjects';

const TABS: Record<
  UploadTab,
  {
    title: string;
    uploadType: 'STUDENTS' | 'SUBJECTS';
    endpoint: string;
    sampleFile: string;
    cols: string[];
  }
> = {
  students: {
    title: 'STUDENT DATA',
    uploadType: 'STUDENTS',
    endpoint: 'POST /api/v1/students/bulk-upload',
    sampleFile: '/sample-data/students.csv',
    cols: [
      'registration_number',
      'name',
      'program',
      'branch',
      'admission_year',
      'current_semester',
      'email (optional)',
      'phone (optional)',
      'section (optional)',
    ],
  },
  subjects: {
    title: 'SUBJECT DATA',
    uploadType: 'SUBJECTS',
    endpoint: 'POST /api/v1/subjects/bulk-upload',
    sampleFile: '/sample-data/subjects.csv',
    cols: [
      'code',
      'name',
      'type',
      'lecture_hours',
      'tutorial_hours',
      'practical_hours',
      'credits',
      'branch_codes',
      'semester',
    ],
  },
};

const EXTRA_FIXTURES = [
  { label: 'FACULTY', file: 'faculty.csv', href: '/sample-data/faculty.csv' },
  { label: 'PROGRAMS', file: 'programs.csv', href: '/sample-data/programs.csv' },
  { label: 'BRANCHES', file: 'branches.csv', href: '/sample-data/branches.csv' },
  { label: 'OFFERINGS', file: 'offerings.csv', href: '/sample-data/offerings.csv' },
  { label: 'GRADE SCALE', file: 'grade_scale.csv', href: '/sample-data/grade_scale.csv' },
  { label: 'ATTAINMENT', file: 'attainment_thresholds.csv', href: '/sample-data/attainment_thresholds.csv' },
];

type UploadState = {
  active: boolean;
  pct: number;
  fileName: string | null;
  result: UploadResult | null;
};

function formatUploadDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getHistoryBadgeTone(status: string) {
  const normalized = status.toUpperCase();

  if (normalized === 'ERROR') {
    return {
      label: 'ERROR',
      background: '#fee2e2',
      border: '1px solid rgba(159,64,61,.16)',
      color: '#9f403d',
      icon: 'error',
      spin: false,
      filled: false,
    };
  }

  if (normalized === 'PROCESSING') {
    return {
      label: 'PROCESSING',
      background: '#dbeafe',
      border: '1px solid rgba(0,91,193,.16)',
      color: '#005bc1',
      icon: 'autorenew',
      spin: true,
      filled: false,
    };
  }

  return {
    label: 'DONE',
    background: '#dcfce7',
    border: '1px solid rgba(22,163,74,.2)',
    color: '#16a34a',
    icon: 'check_circle',
    spin: false,
    filled: true,
  };
}

function renderColumnLabel(column: string) {
  const optional = column.endsWith(' (optional)');
  const name = optional ? column.replace(' (optional)', '') : column;

  return (
    <>
      <span>{name}</span>
      {optional && <span style={{ color: '#abb3b7' }}> (optional)</span>}
    </>
  );
}

export default function UploadPage() {
  const { toast, success, error } = useToast();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const progressTimerRef = useRef<number | null>(null);

  const [currentTab, setCurrentTab] = useState<UploadTab>('students');
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadState, setUploadState] = useState<UploadState>({
    active: false,
    pct: 0,
    fileName: null,
    result: null,
  });

  const tabConfig = TABS[currentTab];

  const historyQuery = useQuery<UploadHistoryEntry[]>({
    queryKey: ['upload-history', tabConfig.uploadType],
    queryFn: () => uploadsApi.listHistory(tabConfig.uploadType).then((response) => response.data),
  });

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      if (currentTab === 'students') {
        const form = new FormData();
        form.append('file', file);
        const response = await studentApi.bulkUpload(form);
        return response.data;
      }

      const response = await subjectsApi.bulkUpload(file);
      return response.data;
    },
    onSuccess: async (result, file) => {
      setUploadState({
        active: false,
        pct: 100,
        fileName: file.name,
        result,
      });

      await queryClient.invalidateQueries({ queryKey: ['upload-history', tabConfig.uploadType] });

      if (currentTab === 'students') {
        await queryClient.invalidateQueries({ queryKey: ['students'] });
      } else {
        await queryClient.invalidateQueries({ queryKey: ['subjects'] });
      }

      success(`Saved ${result.saved} ${currentTab} rows.`);
    },
    onError: (uploadError: any, file) => {
      setUploadState({
        active: false,
        pct: 100,
        fileName: file.name,
        result: null,
      });
      error(uploadError.response?.data?.message || 'Upload failed.');
    },
  });

  useEffect(() => {
    if (!uploadMutation.isPending) {
      if (progressTimerRef.current != null) {
        window.clearInterval(progressTimerRef.current);
        progressTimerRef.current = null;
      }
      return;
    }

    progressTimerRef.current = window.setInterval(() => {
      setUploadState((prev) => ({
        ...prev,
        pct: prev.pct >= 92 ? prev.pct : Math.min(prev.pct + Math.random() * 18, 92),
      }));
    }, 140);

    return () => {
      if (progressTimerRef.current != null) {
        window.clearInterval(progressTimerRef.current);
        progressTimerRef.current = null;
      }
    };
  }, [uploadMutation.isPending]);

  const history = historyQuery.data ?? [];
  const uploadErrors = uploadState.result?.errors ?? [];
  const skippedCount = uploadErrors.length;

  const handleTabChange = (tab: UploadTab) => {
    setCurrentTab(tab);
    setUploadState({ active: false, pct: 0, fileName: null, result: null });
  };

  const beginUpload = (file: File) => {
    setUploadState({
      active: true,
      pct: 8,
      fileName: file.name,
      result: null,
    });
    toast(`Uploading ${file.name}`, 'UPLOAD');
    uploadMutation.mutate(file);
  };

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault();
    setIsDragOver(false);
    const file = event.dataTransfer.files[0];
    if (file) {
      beginUpload(file);
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      beginUpload(file);
      event.target.value = '';
    }
  };

  const downloadTemplate = () => {
    const link = document.createElement('a');
    link.href = tabConfig.sampleFile;
    link.download = tabConfig.sampleFile.split('/').pop() || `${currentTab}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    toast(`Downloading ${link.download}`, 'TEMPLATE');
  };

  const resultSummary = useMemo(() => {
    if (!uploadState.result) {
      return null;
    }

    return {
      saved: uploadState.result.saved,
      skipped: uploadState.result.errors.length,
    };
  }, [uploadState.result]);

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <style>{`
        .tab-btn { padding: 0 18px; height: 100%; font-family: "Space Grotesk", sans-serif; font-size: 10px; font-weight: 600; text-transform: uppercase; letter-spacing: .12em; background: transparent; border: none; cursor: pointer; color: #737c7f; border-bottom: 2px solid transparent; transition: color .12s, border-color .12s; }
        .tab-btn.active { color: #005bc1; border-bottom-color: #005bc1; font-weight: 700; }
        .drop-zone { min-height: 180px; border: 2px dashed rgba(171,179,183,.4); padding: 24px; text-align: center; cursor: pointer; transition: border-color .12s, background .12s; border-radius: .125rem; display: flex; flex-direction: column; align-items: center; justify-content: center; }
        .drop-zone:hover, .drop-zone.drag-over { border-color: #005bc1; background: #f8fbff; }
        .prog-bar { height: 4px; background: #f1f4f6; overflow: hidden; border-radius: .125rem; }
        .prog-fill { height: 100%; background: #005bc1; transition: width .18s; }
        .fixture-card { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 14px; text-decoration: none; background: #fff; border: 1px solid rgba(171,183,183,.2); color: #2b3437; transition: border-color .12s, background .12s; }
        .fixture-card:hover { border-color: #005bc1; background: #f8fbff; }
        .history-spin { animation: upload-spin .8s linear infinite; }
        @keyframes upload-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>

      <div style={{ flexShrink: 0, background: 'rgba(255,255,255,.92)', backdropFilter: 'blur(12px)', borderBottom: '1px solid rgba(171,183,183,.18)', padding: '10px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', zIndex: 5 }}>
        <div>
          <div style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '9px', textTransform: 'uppercase', letterSpacing: '.15em', color: '#737c7f' }}>[ BULK DATA UPLOAD ]</div>
          <div style={{ fontFamily: '"Inter", sans-serif', fontSize: '13px', fontWeight: 700, color: '#2b3437', marginTop: '1px' }}>Import Students &amp; Subjects</div>
          <div style={{ fontFamily: '"Inter", sans-serif', fontSize: '11px', color: '#737c7f', marginTop: '2px' }}>Upload CSV files to add or update records in bulk</div>
        </div>
      </div>

      <div style={{ flexShrink: 0, background: '#fff', borderBottom: '1px solid rgba(171,183,183,.15)', padding: '0 24px', display: 'flex', height: '44px' }}>
        <button className={`tab-btn ${currentTab === 'students' ? 'active' : ''}`} onClick={() => handleTabChange('students')}>STUDENTS</button>
        <button className={`tab-btn ${currentTab === 'subjects' ? 'active' : ''}`} onClick={() => handleTabChange('subjects')}>SUBJECTS</button>
      </div>

      <div style={{ flex: 1, overflow: 'auto', padding: '24px' }}>
        <div style={{ maxWidth: '900px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ background: '#fff', border: '1px solid rgba(171,183,183,.2)' }}>
            <div style={{ padding: '14px 20px', background: '#f1f4f6', borderBottom: '1px solid rgba(171,183,183,.12)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.14em', color: '#2b3437' }}>[ UPLOAD {tabConfig.title} ]</span>
              <button onClick={downloadTemplate} style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '5px 10px', background: '#0c0f10', color: '#f7f7ff', border: 'none', cursor: 'pointer', borderRadius: '.125rem', fontFamily: '"Space Grotesk", sans-serif', fontSize: '8px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.12em' }}>
                <span className="material-symbols-outlined" style={{ fontSize: '13px' }}>download</span>DOWNLOAD SAMPLE CSV
              </button>
            </div>
            <div style={{ padding: '20px' }}>
              <div
                className={`drop-zone ${isDragOver ? 'drag-over' : ''}`}
                style={{ opacity: uploadMutation.isPending ? 0.6 : 1, cursor: uploadMutation.isPending ? 'not-allowed' : 'pointer' }}
                onDragOver={(event) => {
                  event.preventDefault();
                  if (!uploadMutation.isPending) setIsDragOver(true);
                }}
                onDragLeave={() => setIsDragOver(false)}
                onDrop={(event) => {
                  if (uploadMutation.isPending) {
                    event.preventDefault();
                    return;
                  }
                  handleDrop(event);
                }}
                onClick={() => !uploadMutation.isPending && fileInputRef.current?.click()}
              >
                <input type="file" ref={fileInputRef} style={{ display: 'none' }} accept=".csv,.xlsx" onChange={handleFileSelect} />
                <span className="material-symbols-outlined" style={{ fontSize: '36px', color: '#dbe4e7', display: 'block', marginBottom: '10px' }}>upload_file</span>
                <div style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.12em', color: '#586064', marginBottom: '4px' }}>DROP CSV OR XLSX HERE</div>
                <div style={{ fontFamily: '"Inter", sans-serif', fontSize: '11px', color: '#abb3b7' }}>or click to browse &middot; max 10 MB</div>
              </div>

              {(uploadState.active || uploadState.pct > 0) && !uploadState.result && (
                <div style={{ marginTop: '14px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span className="material-symbols-outlined" style={{ fontSize: '16px', color: '#005bc1' }}>description</span>
                      <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: '11px', color: '#2b3437' }}>{uploadState.fileName}</span>
                    </div>
                    <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: '11px', fontWeight: 700, color: '#005bc1' }}>{Math.round(uploadState.pct)}%</span>
                  </div>
                  <div className="prog-bar"><div className="prog-fill" style={{ width: `${uploadState.pct}%` }} /></div>
                </div>
              )}

              {resultSummary && (
                <div style={{ marginTop: '14px' }}>
                  <div style={{ padding: '14px 16px', background: '#f0fff4', border: '1px solid rgba(22,163,74,.2)', display: 'flex', alignItems: 'center', gap: '10px', marginBottom: skippedCount > 0 ? '10px' : '0' }}>
                    <span className="material-symbols-outlined" style={{ fontSize: '18px', color: '#16a34a', fontVariationSettings: '"FILL" 1' }}>check_circle</span>
                    <div>
                      <div style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.12em', color: '#16a34a' }}>UPLOAD DONE</div>
                      <div style={{ fontFamily: '"Inter", sans-serif', fontSize: '11px', color: '#586064', marginTop: '2px' }}>{resultSummary.saved} rows imported &middot; {resultSummary.skipped} rows skipped</div>
                    </div>
                  </div>

                  {skippedCount > 0 && (
                    <div style={{ border: '1px solid rgba(171,183,183,.2)', overflow: 'hidden' }}>
                      <div style={{ padding: '10px 14px', background: '#fff8f0', borderBottom: '1px solid rgba(217,119,6,.15)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span className="material-symbols-outlined" style={{ fontSize: '14px', color: '#d97706' }}>warning</span>
                        <span style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '9px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.1em', color: '#c55a11' }}>{skippedCount} ROWS WITH ERRORS (SKIPPED)</span>
                      </div>
                      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                          <tr style={{ background: '#f8f9fa' }}>
                            <th style={{ padding: '7px 14px', textAlign: 'left' }}><span style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '9px', textTransform: 'uppercase', letterSpacing: '.1em', color: '#737c7f' }}>ROW</span></th>
                            <th style={{ padding: '7px 14px', textAlign: 'left' }}><span style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '9px', textTransform: 'uppercase', letterSpacing: '.1em', color: '#737c7f' }}>REG.NO / CODE</span></th>
                            <th style={{ padding: '7px 14px', textAlign: 'left' }}><span style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '9px', textTransform: 'uppercase', letterSpacing: '.1em', color: '#737c7f' }}>REASON</span></th>
                          </tr>
                        </thead>
                        <tbody>
                          {uploadErrors.map((entry) => (
                            <tr key={`${entry.row}-${entry.identifier ?? 'no-id'}-${entry.reason}`} style={{ borderBottom: '1px solid rgba(171,183,183,.1)' }}>
                              <td style={{ padding: '8px 14px' }}><span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: '10px', color: '#737c7f' }}>{entry.row}</span></td>
                              <td style={{ padding: '8px 14px' }}><span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: '10px', color: '#2b3437' }}>{entry.identifier ?? '--'}</span></td>
                              <td style={{ padding: '8px 14px' }}><span style={{ fontFamily: '"Inter", sans-serif', fontSize: '11px', color: '#586064' }}>{entry.reason}</span></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div style={{ background: '#fff', border: '1px solid rgba(171,183,183,.2)' }}>
            <div style={{ padding: '12px 20px', background: '#f1f4f6', borderBottom: '1px solid rgba(171,183,183,.12)' }}>
              <span style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.14em', color: '#2b3437' }}>[ REQUIRED COLUMNS ]</span>
            </div>
            <div style={{ padding: '16px 20px' }}>
              <div style={{ padding: '12px 16px', background: '#f1f4f6', fontFamily: '"JetBrains Mono", monospace', fontSize: '11px', color: '#2b3437', lineHeight: 1.8, borderRadius: '.125rem' }}>
                {tabConfig.cols.map((column, index) => (
                  <div key={column}>
                    <span style={{ color: '#005bc1', fontWeight: 600 }}>{index + 1}.</span>{' '}
                    {renderColumnLabel(column)}
                  </div>
                ))}
              </div>
              <div style={{ marginTop: '10px', padding: '12px', background: '#f0f4ff', border: '1px solid rgba(0,91,193,.15)', display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                <span className="material-symbols-outlined" style={{ fontSize: '14px', color: '#005bc1', flexShrink: 0, marginTop: '1px' }}>info</span>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <div style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '9px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.12em', color: '#005bc1' }}>Endpoint:</div>
                  <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: '10px', color: '#2b3437' }}>{tabConfig.endpoint}</div>
                  <div style={{ fontFamily: '"Inter", sans-serif', fontSize: '11px', color: '#586064', lineHeight: 1.5 }}>
                    Sample file: <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: '10px', color: '#2b3437' }}>{tabConfig.sampleFile}</span><br />
                    Successful rows are written immediately. Upload history switches to DONE after the database write finishes.
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div style={{ background: '#fff', border: '1px solid rgba(171,183,183,.2)' }}>
            <div style={{ padding: '12px 20px', background: '#f1f4f6', borderBottom: '1px solid rgba(171,183,183,.12)' }}>
              <span style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.14em', color: '#2b3437' }}>[ ADDITIONAL FIXTURES ]</span>
            </div>
            <div style={{ padding: '16px 20px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
              {EXTRA_FIXTURES.map((fixture) => (
                <a key={fixture.file} href={fixture.href} download={fixture.file} className="fixture-card">
                  <div>
                    <div style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '9px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f', marginBottom: '4px' }}>[ {fixture.label} ]</div>
                    <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: '11px', color: '#005bc1' }}>{fixture.file}</div>
                  </div>
                  <span className="material-symbols-outlined" style={{ fontSize: '16px', color: '#586064' }}>download</span>
                </a>
              ))}
            </div>
          </div>

          <div style={{ background: '#fff', border: '1px solid rgba(171,183,183,.2)' }}>
            <div style={{ padding: '12px 20px', background: '#f1f4f6', borderBottom: '1px solid rgba(171,183,183,.12)' }}>
              <span style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.14em', color: '#2b3437' }}>[ UPLOAD HISTORY ]</span>
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(171,183,183,.15)' }}>
                  <th style={{ padding: '8px 20px', textAlign: 'left' }}><span style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '9px', textTransform: 'uppercase', letterSpacing: '.1em', color: '#737c7f' }}>FILE</span></th>
                  <th style={{ padding: '8px 10px', textAlign: 'center' }}><span style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '9px', textTransform: 'uppercase', letterSpacing: '.1em', color: '#737c7f' }}>DATE</span></th>
                  <th style={{ padding: '8px 10px', textAlign: 'center' }}><span style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '9px', textTransform: 'uppercase', letterSpacing: '.1em', color: '#737c7f' }}>ROWS</span></th>
                  <th style={{ padding: '8px 10px', textAlign: 'center' }}><span style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '9px', textTransform: 'uppercase', letterSpacing: '.1em', color: '#737c7f' }}>OK</span></th>
                  <th style={{ padding: '8px 10px', textAlign: 'center' }}><span style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '9px', textTransform: 'uppercase', letterSpacing: '.1em', color: '#737c7f' }}>ERRORS</span></th>
                  <th style={{ padding: '8px 10px', textAlign: 'center' }}><span style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '9px', textTransform: 'uppercase', letterSpacing: '.1em', color: '#737c7f' }}>STATUS</span></th>
                </tr>
              </thead>
              <tbody>
                {historyQuery.isLoading ? (
                  <tr>
                    <td colSpan={6} style={{ padding: '20px', textAlign: 'center', fontFamily: '"Space Grotesk", sans-serif', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '.1em', color: '#abb3b7' }}>LOADING HISTORY...</td>
                  </tr>
                ) : history.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ padding: '20px', textAlign: 'center', fontFamily: '"Space Grotesk", sans-serif', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '.1em', color: '#abb3b7' }}>NO COMPLETED UPLOADS YET</td>
                  </tr>
                ) : (
                  history.map((entry, index) => {
                    const badge = getHistoryBadgeTone(entry.status);

                    return (
                      <tr key={entry.id} style={{ background: index % 2 === 0 ? '#fff' : '#fafbfc', borderBottom: '1px solid rgba(171,183,183,.1)' }}>
                        <td style={{ padding: '10px 20px' }}><span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: '10px', color: '#2b3437' }}>{entry.filename}</span></td>
                        <td style={{ padding: '10px 10px', textAlign: 'center' }}><span style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '9px', color: '#737c7f' }}>{formatUploadDate(entry.uploadedAt)}</span></td>
                        <td style={{ padding: '10px 10px', textAlign: 'center' }}><span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: '11px', color: '#2b3437' }}>{entry.rowCount}</span></td>
                        <td style={{ padding: '10px 10px', textAlign: 'center' }}><span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: '11px', fontWeight: 700, color: '#16a34a' }}>{entry.successCount}</span></td>
                        <td style={{ padding: '10px 10px', textAlign: 'center' }}><span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: '11px', fontWeight: 700, color: entry.errorCount > 0 ? '#9f403d' : '#abb3b7' }}>{entry.errorCount}</span></td>
                        <td style={{ padding: '10px 10px', textAlign: 'center' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '2px 8px', background: badge.background, border: badge.border }}>
                            <span className={`material-symbols-outlined ${badge.spin ? 'history-spin' : ''}`} style={{ fontSize: '12px', color: badge.color, fontVariationSettings: badge.filled ? '"FILL" 1' : undefined }}>{badge.icon}</span>
                            <span style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '8px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em', color: badge.color }}>{badge.label}</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

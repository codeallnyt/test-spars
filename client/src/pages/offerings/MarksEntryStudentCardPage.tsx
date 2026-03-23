import React, { useState, useEffect, useMemo, useRef } from 'react';
import { CO_COLORS, gradeOf } from '../../constants/marks';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { examApi } from '../../api/exam';
import { marksApi } from '../../api/marks';
import { studentApi } from '../../api/students';
import { useEnrolledStudents } from '../../hooks/useEnrolledStudents';
import CompTabStrip from '../../components/layout/CompTabStrip';
import { SubjectComponent } from '../../constants/marks';
import { useToast } from '../../components/ui/Toast';
import Spinner from '../../components/ui/Spinner';



export default function MarksEntryStudentCardPage() {
  const { id = '', component = 'mid' } = useParams();
  const navigate = useNavigate();
  const { toast, success, error } = useToast();
  const queryClient = useQueryClient();

  const [curStudentId, setCurStudentId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [localMarks, setLocalMarks] = useState<Record<string, number | null>>({});

  // 1. Fetch Requirements
  const { data: setupData, isLoading: setupLoading } = useQuery({ queryKey: ['examSetup', id, component], queryFn: () => examApi.getSetup(id, component) });
  const { data: studentsData = [], isLoading: stuLoading } = useEnrolledStudents(id);
  
  // 2. We also fetch ALL marks to know "filled" status for the sidebar
  const { data: allMarksData } = useQuery({ queryKey: ['allMarks', id, component], queryFn: () => marksApi.getAllMarks(id, component) });

  const qs = setupData?.data.questions || [];
  const o = setupData?.data.offering || { courseCode: 'CS2104', branch: 'CSE', sem: 5 };
  const locked = setupData?.data.isStructureLocked || false;
  
  const students = studentsData;
  const filteredStudents = students.filter(s => s.name.toLowerCase().includes(search.toLowerCase()) || s.reg.includes(search));

  // Auto-select first student
  useEffect(() => {
    if (students.length > 0 && !curStudentId) {
      setCurStudentId(students[0].id);
    }
  }, [students, curStudentId]);

  // Fetch current student marks
  const { data: curMarksData, isLoading: curMarksLoading } = useQuery({
    queryKey: ['studentMarks', id, component, curStudentId],
    queryFn: () => marksApi.getStudentMarks(id, component, curStudentId!),
    enabled: !!curStudentId,
  });

  // Sync local marks with server when fetched
  useEffect(() => {
    if (curMarksData?.data.marks) {
      setLocalMarks(curMarksData.data.marks);
    } else {
      const empty: Record<string, null> = {};
      qs.forEach(q => empty[q.id || q.label] = null);
      setLocalMarks(empty);
    }
  }, [curMarksData, qs]);

  // Mutations
  const saveMutation = useMutation({
    mutationFn: () => marksApi.saveStudentMarks(id, component, curStudentId!, localMarks),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allMarks', id, component] });
      success('Marks saved successfully');
      
      const idx = students.findIndex(s => s.id === curStudentId);
      if (idx < students.length - 1) {
        setCurStudentId(students[idx + 1].id);
      }
    },
    onError: (err: any) => error(err.response?.data?.message || 'Save failed')
  });

  // Calculations
  const handleInput = (qid: string, max: number, valStr: string) => {
    if (locked) return;
    let v: number | null = null;
    if (valStr !== '') {
      v = parseFloat(valStr);
      if (v < 0) v = 0;
    }
    setLocalMarks(prev => ({ ...prev, [qid]: v }));
  };

  const total = useMemo<number>(
    () => Object.values(localMarks).reduce<number>((sum, value) => sum + (value ?? 0), 0),
    [localMarks]
  );
  const maxTotal = useMemo<number>(() => qs.reduce<number>((sum, q) => sum + q.maxMarks, 0), [qs]);
  const hasErrors = useMemo(() => qs.some(q => (localMarks[q.id || q.label] || 0) > q.maxMarks), [qs, localMarks]);
  
  const cosMap = useMemo(() => {
    const r: Record<string, { s: number, m: number }> = {};
    qs.forEach(q => {
      if (!r[q.coId]) r[q.coId] = { s: 0, m: 0 };
      r[q.coId].m += q.maxMarks;
      r[q.coId].s += localMarks[q.id || q.label] || 0;
    });
    return r;
  }, [qs, localMarks]);

  const onSave = () => {
    if (hasErrors) return toast('Fix marks exceeding max before saving', '#9f403d');
    saveMutation.mutate();
  };

  // Progress calculations
  const globalMarks = allMarksData?.data?.marks || {};
  const filledCount = students.filter(s => {
    const sm = globalMarks[s.id];
    return sm && qs.every(q => sm[q.id || q.label] !== null && sm[q.id || q.label] !== undefined);
  }).length;
  const pct = students.length ? (filledCount / students.length) * 100 : 0;

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === 'Enter') { e.preventDefault(); onSave(); }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  });

  if (setupLoading || stuLoading) return <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Spinner /></div>;

  const curStudent = students.find(s => s.id === curStudentId);
  const sIdx = curStudent ? students.indexOf(curStudent) : 0;

  const renderCell = (q: any, i: number, totalLen: number) => {
    const qid = q.id || q.label;
    const val = localMarks[qid];
    const isErr = val !== null && val > q.maxMarks;
    const c = CO_COLORS[q.coId] || '#005bc1';
    return (
      <div key={qid} style={{ padding: '14px 12px', display: 'flex', flexDirection: 'column', gap: 8, borderRight: i < totalLen - 1 ? '1px solid rgba(171,179,183,.12)' : '' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12, fontWeight: 700, color: '#005bc1' }}>{q.label}</span>
          <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, fontWeight: 700, padding: '2px 6px', color: '#fff', background: c, borderRadius: '.125rem' }}>{q.coId}</span>
        </div>
        <input 
          type="number" step="0.5" min="0" max={q.maxMarks} placeholder="—" disabled={locked}
          value={val === null ? '' : val}
          onChange={e => handleInput(qid, q.maxMarks, e.target.value)}
          style={{ width: '100%', background: isErr ? '#fff7f6' : '#f8f9fa', border: `1px solid ${isErr ? '#9f403d' : 'rgba(171,179,183,.3)'}`, padding: '10px 6px', textAlign: 'center', fontFamily: "'JetBrains Mono', monospace", fontSize: 18, fontWeight: 700, color: '#2b3437', borderRadius: '.125rem', outline: 'none', transition: 'all .12s' }}
          onFocus={e => { if (!isErr) e.target.style.borderColor = '#005bc1'; e.target.style.boxShadow = '0 0 0 2px rgba(0,91,193,.08)'; }}
          onBlur={e => { if (!isErr) e.target.style.borderColor = 'rgba(171,179,183,.3)'; e.target.style.boxShadow = 'none'; }}
        />
        <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textAlign: 'right', color: '#737c7f' }}>/ {q.maxMarks}</div>
      </div>
    );
  };

  const secA = qs.filter(q => q.section === 'A');
  const secB = qs.filter(q => q.section === 'B');
  const otherQs = qs.filter(q => !q.section);

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: '#f8f9fa' }}>
      <CompTabStrip
        offeringId={id}
        activeComp={component as SubjectComponent}
        baseRoute="/offerings/:id/marks/"
        getHref={(comp, offering) => `/offerings/${offering}/marks/${comp}/student-card`}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <button onClick={() => navigate(`/offerings/${id}/marks/${component}`)} style={{ display: 'flex', background: 'transparent', border: 'none', cursor: 'pointer', fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.15em', color: '#005bc1' }}>SWITCH MODE</button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.12em', color: '#586064' }}>[ {filledCount} / {students.length} FILLED ]</span>
            <div style={{ width: 100, height: 3, background: '#dbe4e7', overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${pct}%`, background: '#005bc1', transition: 'width .3s' }} />
            </div>
          </div>
        </div>
      </CompTabStrip>

      {/* THREE-PANEL BODY */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        
        {/* LEFT: Student List */}
        <div style={{ width: 220, flexShrink: 0, borderRight: '1px solid rgba(171,179,183,.2)', display: 'flex', flexDirection: 'column', background: '#f1f4f6' }}>
          <div style={{ padding: 10, borderBottom: '1px solid rgba(171,179,183,.15)' }}>
            <div style={{ position: 'relative' }}>
              <span className="msf" style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', fontSize: 15, color: '#737c7f', fontFamily: "'Material Symbols Outlined'" }}>search</span>
              <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search student..." style={{ width: '100%', background: '#fff', border: '1px solid rgba(171,179,183,.25)', padding: '7px 8px 7px 30px', fontSize: 11, fontFamily: "'Inter', sans-serif", color: '#2b3437', borderRadius: '.125rem', outline: 'none' }} onFocus={e => e.target.style.borderColor = '#005bc1'} onBlur={e => e.target.style.borderColor = 'rgba(171,179,183,.25)'} />
            </div>
          </div>
          <div style={{ flex: 1, overflowY: 'auto' }}>
            {filteredStudents.map(s => {
              const a = s.id === curStudentId;
              const f = !!globalMarks[s.id] && qs.every(q => globalMarks[s.id][q.id || q.label] !== null && globalMarks[s.id][q.id || q.label] !== undefined);
              return (
                <div key={s.id} onClick={() => setCurStudentId(s.id)} className={`s-item ${a ? 'active' : ''} ${f && !a ? 'done' : ''}`} style={{ padding: '10px 12px', cursor: 'pointer' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                    <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: '#005bc1', fontWeight: 500 }}>{s.reg}</span>
                    {f && !a ? <span className="msf msfill" style={{ fontSize: 14, color: '#16a34a', fontFamily: "'Material Symbols Outlined'" }}>check_circle</span> : <span style={{ width: 6, height: 6, borderRadius: '50%', background: a ? '#005bc1' : '#dbe4e7', flexShrink: 0 }} />}
                  </div>
                  <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 11, color: '#2b3437', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontWeight: a ? 600 : 400 }}>{s.name}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* CENTER: Card */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px' }}>
          {curMarksLoading ? <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Spinner /></div> : curStudent && (
            <div style={{ maxWidth: 780, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
              {/* Student Header */}
              <div style={{ background: '#fff', border: '1px solid rgba(171,179,183,.2)', padding: '14px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.15em', color: '#737c7f', marginBottom: 3 }}>[ ACTIVE STUDENT ]</div>
                  <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 20, fontWeight: 800, color: '#2b3437', lineHeight: 1.2 }}>{curStudent.name}</div>
                  <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: '#005bc1', marginTop: 3 }}>{curStudent.reg} · {o.branch} · SEM {o.sem}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f', marginBottom: 6 }}>{sIdx + 1} OF {students.length}</div>
                  <div style={{ display: 'flex', gap: 3, justifyContent: 'flex-end' }}>
                    {students.map((_, i) => <div key={i} style={{ width: 18, height: 3, borderRadius: 1, background: i < sIdx ? '#16a34a' : i === sIdx ? '#005bc1' : '#dbe4e7' }} />)}
                  </div>
                </div>
              </div>

              {/* Grid A */}
              {secA.length > 0 && (
                <div style={{ background: '#fff', border: '1px solid rgba(171,179,183,.2)', overflow: 'hidden' }}>
                  <div style={{ padding: '9px 16px', background: '#f1f4f6', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid rgba(171,179,183,.12)' }}>
                    <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.15em', color: '#2b3437' }}>[ SECTION A ]</span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(secA.length, 5)}, 1fr)` }}>
                    {secA.map((q, i) => renderCell(q, i, secA.length))}
                  </div>
                </div>
              )}

              {/* Grid B */}
              {secB.length > 0 && (
                <div style={{ background: '#fff', border: '1px solid rgba(171,179,183,.2)', overflow: 'hidden' }}>
                  <div style={{ padding: '9px 16px', background: '#f1f4f6', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid rgba(171,179,183,.12)' }}>
                    <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.15em', color: '#2b3437' }}>[ SECTION B ]</span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(secB.length, 6)}, 1fr)` }}>
                    {secB.map((q, i) => renderCell(q, i, secB.length))}
                  </div>
                </div>
              )}

              {/* Other Qs (Quiz/Assignment) */}
              {otherQs.length > 0 && (
                <div style={{ background: '#fff', border: '1px solid rgba(171,179,183,.2)', overflow: 'hidden' }}>
                  <div style={{ padding: '9px 16px', background: '#f1f4f6', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid rgba(171,179,183,.12)' }}>
                    <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.15em', color: '#2b3437' }}>[ QUESTIONS ]</span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(otherQs.length, 5)}, 1fr)` }}>
                    {otherQs.map((q, i) => renderCell(q, i, otherQs.length))}
                  </div>
                </div>
              )}

              {/* Nav Buttons */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 4 }}>
                <button onClick={() => setCurStudentId(students[sIdx - 1].id)} disabled={sIdx === 0} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '10px 18px', border: '1px solid rgba(171,179,183,.35)', fontFamily: "'Space Grotesk', sans-serif", fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.15em', color: '#586064', background: 'transparent', cursor: 'pointer', borderRadius: '.125rem', opacity: sIdx === 0 ? .3 : 1 }}>
                  <span className="msf" style={{ fontSize: 16, fontFamily: "'Material Symbols Outlined'" }}>arrow_back</span> PREV
                </button>
                <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.12em', color: '#abb3b7' }}>CTRL+ENTER TO SAVE · TAB BETWEEN FIELDS</div>
                <button onClick={onSave} disabled={saveMutation.isPending || locked} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '11px 22px', background: '#0c0f10', color: '#f7f7ff', border: 'none', cursor: 'pointer', borderRadius: '.125rem', fontFamily: "'Space Grotesk', sans-serif", fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.2em', opacity: (saveMutation.isPending || locked) ? .5 : 1 }}>
                  {saveMutation.isPending ? 'SAVING' : (sIdx < students.length - 1 ? 'SAVE & NEXT' : 'SAVE')}
                  <span className="msf" style={{ fontSize: 15, fontFamily: "'Material Symbols Outlined'" }}>{sIdx < students.length - 1 ? 'arrow_forward' : 'check'}</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT: CO Panel */}
        <div style={{ width: 200, flexShrink: 0, borderLeft: '1px solid rgba(171,179,183,.2)', display: 'flex', flexDirection: 'column', background: '#f1f4f6' }}>
          <div style={{ padding: '12px 14px', borderBottom: '1px solid rgba(171,179,183,.15)' }}>
            <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.15em', color: '#737c7f' }}>[ LIVE CO TOTALS ]</span>
          </div>
          <div style={{ flex: 1, overflowY: 'auto', padding: 14, display: 'flex', flexDirection: 'column', gap: 14 }}>
            {Object.entries(cosMap).map(([co, d]) => {
              const cName = CO_COLORS[co] || '#005bc1';
              const p = d.m > 0 ? Math.min(100, (d.s / d.m) * 100) : 0;
              return (
                <div key={co} style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 10, fontWeight: 700, color: cName }}>{co}</span>
                    <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: '#2b3437' }}>{d.s.toFixed(1)} <span style={{ color: '#737c7f', fontWeight: 400 }}>/ {d.m}</span></span>
                  </div>
                  <div style={{ height: 3, background: '#dbe4e7', overflow: 'hidden', borderRadius: 2 }}>
                    <div style={{ height: '100%', width: `${p}%`, background: cName, borderRadius: 2, transition: 'width .3s' }} />
                  </div>
                </div>
              );
            })}
          </div>
          <div style={{ padding: '12px 14px', borderTop: '1px solid rgba(171,179,183,.15)', background: '#fff' }}>
            <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f', marginBottom: 4 }}>[ COMPONENT TOTAL ]</div>
            <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 22, fontWeight: 700, color: '#2b3437', lineHeight: 1.2 }}>{total.toFixed(1)} <span style={{ fontSize: 13, fontWeight: 400, color: '#737c7f' }}>/ {maxTotal}</span></div>
            <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f', marginTop: 4 }}>GRADE: <span style={{ fontWeight: 700, color: gradeOf(total)[2] }}>{gradeOf(total)[1]}</span></div>
          </div>
        </div>

      </div>
    </div>
  );
}

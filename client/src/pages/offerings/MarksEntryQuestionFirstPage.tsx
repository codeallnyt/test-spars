import React, { useState, useEffect, useMemo, useRef } from 'react';
import { CO_COLORS } from '../../constants/marks';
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



export default function MarksEntryQuestionFirstPage() {
  const { id = '', component = 'mid' } = useParams();
  const navigate = useNavigate();
  const { toast, success, error } = useToast();
  const queryClient = useQueryClient();

  // 1. Fetch Requirements
  const { data: setupData, isLoading: setupLoading } = useQuery({ queryKey: ['examSetup', id, component], queryFn: () => examApi.getSetup(id, component) });
  const { data: studentsData = [], isLoading: stuLoading } = useEnrolledStudents(id);
  const { data: allMarksData, isLoading: marksLoading } = useQuery({ queryKey: ['allMarks', id, component], queryFn: () => marksApi.getAllMarks(id, component) });

  const qs = setupData?.data.questions || [];
  const o = setupData?.data.offering || { courseCode: 'CS2104', branch: 'CSE', sem: 5 };
  const locked = setupData?.data.isStructureLocked || false;
  const students = studentsData;
  const globalMarks = allMarksData?.data?.marks || {};

  // Local State
  const [curQ, setCurQ] = useState<string | null>(null);
  const [localColumn, setLocalColumn] = useState<Record<string, number | null>>({}); // studentId -> mark
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  // Auto-select first question
  useEffect(() => {
    if (qs.length > 0 && !curQ) {
      setCurQ(qs[0].id || qs[0].label);
    }
  }, [qs, curQ]);

  // Load column data when question or global marks change
  useEffect(() => {
    if (curQ && Object.keys(globalMarks).length > 0) {
      const col: Record<string, number | null> = {};
      students.forEach(s => {
        col[s.id] = globalMarks[s.id]?.[curQ] ?? null;
      });
      setLocalColumn(col);
    } else if (curQ) {
      const col: Record<string, null> = {};
      students.forEach(s => col[s.id] = null);
      setLocalColumn(col);
    }
  }, [curQ, globalMarks, students]);

  // Mutations
  const saveQMutation = useMutation({
    mutationFn: () => marksApi.saveQuestionMarks(id, component, curQ!, localColumn),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allMarks', id, component] });
      success('Column saved successfully');
    },
    onError: (err: any) => error(err.response?.data?.message || 'Save failed')
  });

  const activeQuestion = useMemo(() => qs.find(q => (q.id || q.label) === curQ), [qs, curQ]);

  const handleInput = (studentId: string, valStr: string) => {
    if (locked || !activeQuestion) return;
    let v: number | null = null;
    if (valStr !== '') {
      v = parseFloat(valStr);
      if (v < 0) v = 0;
    }
    setLocalColumn(prev => ({ ...prev, [studentId]: v }));
  };

  const hasErrors = useMemo(() => {
    if (!activeQuestion) return false;
    return Object.values(localColumn).some(m => m !== null && m > activeQuestion.maxMarks);
  }, [localColumn, activeQuestion]);

  const onSave = async () => {
    if (hasErrors) return toast('Fix marks exceeding max before saving', '#9f403d');
    await saveQMutation.mutateAsync();
  };

  const switchQ = async (newQ: string) => {
    if (curQ !== newQ) {
      if (!locked && Object.keys(localColumn).length > 0 && !hasErrors) {
        // Auto-save previous column silently before switching
        try {
          await marksApi.saveQuestionMarks(id, component, curQ!, localColumn);
          queryClient.invalidateQueries({ queryKey: ['allMarks', id, component] });
        } catch(e) { /* ignore silent fail, user will see error on explicit save */ }
      }
      setCurQ(newQ);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const nextId = students[index + 1]?.id;
      if (nextId && inputRefs.current[nextId]) {
        inputRefs.current[nextId]?.focus();
      }
    }
  };

  if (setupLoading || stuLoading || marksLoading) return <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Spinner /></div>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden', background: '#f8f9fa' }}>

      {/* HEADER */}
      <header style={{ flexShrink: 0, background: 'rgba(255,255,255,.92)', backdropFilter: 'blur(12px)', borderBottom: '1px solid rgba(171,179,183,.18)', padding: '0 20px', height: 52, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <button onClick={() => navigate(`/offerings/${id}/marks/${component}`)} style={{ display: 'flex', alignItems: 'center', gap: 4, background: 'transparent', border: 'none', cursor: 'pointer', padding: 4 }}>
            <span className="msf" style={{ fontSize: 18, color: '#737c7f', fontFamily: "'Material Symbols Outlined'" }}>arrow_back</span>
          </button>
          <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 17, fontWeight: 700, color: '#0c0f10', letterSpacing: '-.3px' }}>SPARS</span>
          <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.14em', color: '#737c7f', display: 'flex', alignItems: 'center', gap: 4 }}>
            <span style={{ cursor: 'pointer', color: '#737c7f' }}>{o.courseCode}</span>
            <span className="msf" style={{ fontSize: 10, fontFamily: "'Material Symbols Outlined'" }}>chevron_right</span>
            <span style={{ cursor: 'pointer', color: '#737c7f' }}>{o.branch} · SEM {o.sem}</span>
            <span className="msf" style={{ fontSize: 10, fontFamily: "'Material Symbols Outlined'" }}>chevron_right</span>
            <span style={{ color: '#2b3437', fontWeight: 700 }}>MARKS ENTRY</span>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.15em', border: '1px solid rgba(171,179,183,.3)', padding: '6px 10px', color: '#586064' }}>
            <span className="msf" style={{ fontSize: 13, color: '#005bc1', fontFamily: "'Material Symbols Outlined'" }}>list_alt</span> MODE: QUESTION FIRST
          </div>
          <button onClick={() => navigate(`/offerings/${id}/marks/${component}`)} style={{ display: 'flex', background: 'transparent', border: 'none', cursor: 'pointer', fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.15em', color: '#005bc1' }}>SWITCH MODE</button>
        </div>
      </header>

      {/* TABS */}
      <div style={{ flexShrink: 0, background: '#fff', borderBottom: '1px solid rgba(171,179,183,.15)', padding: '0 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 44 }}>
        <div style={{ display: 'flex', height: '100%' }}>
          <button style={{ padding: '0 16px', height: '100%', borderBottom: '2px solid #0c0f10', color: '#0c0f10', fontFamily: "'Space Grotesk', sans-serif", fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.12em', background: 'transparent', cursor: 'default' }}>{component}</button>
        </div>
      </div>

      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        
        {/* LEFT: Questions List */}
        <div style={{ width: 260, flexShrink: 0, borderRight: '1px solid rgba(171,179,183,.2)', display: 'flex', flexDirection: 'column', background: '#f1f4f6' }}>
          <div style={{ padding: '12px 14px', borderBottom: '1px solid rgba(171,179,183,.15)' }}>
            <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.15em', color: '#737c7f' }}>[ ALL QUESTIONS ]</span>
          </div>
          <div style={{ flex: 1, overflowY: 'auto' }}>
            {qs.map(q => {
              const qid = q.id || q.label;
              const a = qid === curQ;
              
              const filledInGlobal = students.filter(s => globalMarks[s.id]?.[qid] !== undefined && globalMarks[s.id]?.[qid] !== null).length;
              const p = students.length > 0 ? (filledInGlobal / students.length) * 100 : 0;
              const filledInLocal = Object.values(localColumn).filter(m => m !== null).length;
              const renderP = a ? (students.length > 0 ? (filledInLocal / students.length) * 100 : 0) : p;
              const renderF = a ? filledInLocal : filledInGlobal;

              return (
                <div key={qid} onClick={() => switchQ(qid)} className={`q-item ${a ? 'active' : ''}`} style={{ padding: '12px 16px', cursor: 'pointer', borderBottom: '1px solid rgba(171,179,183,.08)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 13, fontWeight: 700, color: '#005bc1' }}>{q.label}</span>
                      <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 8, fontWeight: 700, padding: '1px 5px', background: `${CO_COLORS[q.coId]}20`, color: CO_COLORS[q.coId] || '#005bc1', borderRadius: '.125rem' }}>{q.coId}</span>
                    </div>
                    <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, fontWeight: 600, color: '#586064' }}>{q.maxMarks}m</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ fontFamily: "'Inter', sans-serif", fontSize: 10, color: '#737c7f' }}>{renderF} / {students.length} filled</span>
                    {renderF === students.length && <span className="msf msfill" style={{ fontSize: 13, color: '#16a34a', fontFamily: "'Material Symbols Outlined'" }}>check_circle</span>}
                  </div>
                  <div style={{ height: 2, background: a ? '#dbe4e7' : 'rgba(171,179,183,.15)', overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${renderP}%`, background: renderF === students.length ? '#16a34a' : '#0c0f10', transition: 'width .2s' }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* RIGHT: Students Column */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: '#fff' }}>
          
          {/* Header */}
          <div style={{ padding: '14px 24px', background: '#fafbfc', borderBottom: '1px solid rgba(171,179,183,.15)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            {activeQuestion ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 24, fontWeight: 800, color: '#005bc1' }}>{activeQuestion.label}</span>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.12em', color: CO_COLORS[activeQuestion.coId] || '#005bc1' }}>{activeQuestion.coId} · {activeQuestion.section ? `SECTION ${activeQuestion.section}` : ''}</span>
                  <span style={{ fontFamily: "'Inter', sans-serif", fontSize: 11, color: '#586064' }}>Maximum Marks: <strong style={{ color: '#2b3437' }}>{activeQuestion.maxMarks}</strong></span>
                </div>
              </div>
            ) : <div />}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.12em', color: '#abb3b7' }}>TAB JUMPS DOWN · ENTER ADVANCES</div>
              <button onClick={onSave} disabled={saveQMutation.isPending || locked} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '9px 18px', background: '#0c0f10', color: '#f7f7ff', border: 'none', cursor: 'pointer', borderRadius: '.125rem', fontFamily: "'Space Grotesk', sans-serif", fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.15em', opacity: (saveQMutation.isPending || locked) ? .5 : 1 }}>
                <span className="msf" style={{ fontSize: 14, fontFamily: "'Material Symbols Outlined'" }}>save</span>{saveQMutation.isPending ? 'SAVING' : 'SAVE COLUMN'}
              </button>
            </div>
          </div>

          {/* List */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '24px' }}>
            <div style={{ maxWidth: 640, margin: '0 auto', display: 'flex', flexDirection: 'column' }}>
              
              <div style={{ display: 'grid', gridTemplateColumns: '80px 1fr 120px', padding: '0 16px 8px', borderBottom: '1px solid rgba(171,179,183,.2)', marginBottom: 8, fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f', fontWeight: 700 }}>
                <div>REG NO</div>
                <div>STUDENT NAME</div>
                <div style={{ textAlign: 'center' }}>MARKS</div>
              </div>

              {students.map((s, i) => {
                const val = localColumn[s.id];
                const isErr = val !== null && val > (activeQuestion?.maxMarks || 0);
                return (
                  <div key={s.id} style={{ display: 'grid', gridTemplateColumns: '80px 1fr 120px', alignItems: 'center', padding: '10px 16px', borderBottom: '1px solid rgba(171,179,183,.08)' }} onMouseOver={e => e.currentTarget.style.background = '#f8f9fa'} onMouseOut={e => e.currentTarget.style.background = 'transparent'}>
                    <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12, fontWeight: 600, color: '#005bc1' }}>{s.reg}</div>
                    <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 13, color: '#2b3437', fontWeight: 500 }}>{s.name}</div>
                    <div style={{ display: 'flex', justifyContent: 'center' }}>
                      <input 
                        ref={(el) => { inputRefs.current[s.id] = el; }}
                        type="number" step="0.5" min="0" max={activeQuestion?.maxMarks} placeholder="—" disabled={locked}
                        value={val === null ? '' : val}
                        onChange={e => handleInput(s.id, e.target.value)}
                        onKeyDown={e => handleKeyDown(e, i)}
                        style={{ width: 68, background: isErr ? '#fff7f6' : '#fff', border: `1px solid ${isErr ? '#9f403d' : 'rgba(171,179,183,.4)'}`, padding: '6px 4px', textAlign: 'center', fontFamily: "'JetBrains Mono', monospace", fontSize: 14, fontWeight: 700, color: '#2b3437', borderRadius: '.125rem', outline: 'none', transition: 'all .12s' }}
                        onFocus={e => { if (!isErr) e.target.style.borderColor = '#005bc1'; e.target.style.boxShadow = '0 0 0 2px rgba(0,91,193,.08)'; }}
                        onBlur={e => { if (!isErr) e.target.style.borderColor = 'rgba(171,179,183,.4)'; e.target.style.boxShadow = 'none'; }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

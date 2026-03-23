import React, { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { examApi } from '../../api/exam';
import { marksApi } from '../../api/marks';
import { useEnrolledStudents } from '../../hooks/useEnrolledStudents';
import CompTabStrip from '../../components/layout/CompTabStrip';
import { SubjectComponent } from '../../constants/marks';
import { useToast } from '../../components/ui/Toast';
import Spinner from '../../components/ui/Spinner';
import { CO_COLORS } from '../../constants/marks';

const DYNAMIC_CO_PALETTE = ['#005bc1', '#0077b6', '#0096c7', '#00b4d8', '#48cae4', '#16a34a', '#9333ea', '#d97706', '#ef4444'];

type SpeedQuestion = {
  id?: string;
  label: string;
  maxMarks: number;
  coId: string;
  section?: string | null;
};

function buildDefaultQuestions(component: string, defaultCoId: string): SpeedQuestion[] {
  const q: SpeedQuestion[] = [];
  if (component === 'mid') {
    for (let i = 0; i < 5; i++) q.push({ label: `1(${String.fromCharCode(97 + i)})`, maxMarks: 1, coId: defaultCoId, section: 'A' });
    for (let i = 0; i < 6; i++) q.push({ label: `2(${String.fromCharCode(97 + i)})`, maxMarks: 2.5, coId: defaultCoId, section: 'B' });
  } else if (component === 'end') {
    for (let i = 0; i < 10; i++) q.push({ label: `1(${String.fromCharCode(97 + i)})`, maxMarks: 2, coId: defaultCoId, section: 'A' });
    for (let g = 2; g <= 5; g++) {
      for (let i = 0; i < 3; i++) q.push({ label: `${g}(${String.fromCharCode(97 + i)})`, maxMarks: 5, coId: defaultCoId, section: 'B' });
    }
  } else if (component === 'quiz') {
    q.push({ label: 'Q1', maxMarks: 5, coId: defaultCoId });
  } else if (component === 'asn') {
    q.push({ label: 'T1', maxMarks: 10, coId: defaultCoId });
  }
  return q;
}

export default function MarksEntrySpeedPage() {
  const { id = '', component = 'mid' } = useParams();
  const navigate = useNavigate();
  const { toast, success, error } = useToast();
  const queryClient = useQueryClient();

  const { data: setupData, isLoading: setupLoading } = useQuery({ queryKey: ['examSetup', id, component], queryFn: () => examApi.getSetup(id, component) });
  const { data: studentsData = [], isLoading: stuLoading } = useEnrolledStudents(id);
  const { data: allMarksData, isLoading: marksLoading } = useQuery({ queryKey: ['allMarks', id, component], queryFn: () => marksApi.getAllMarks(id, component) });

  const rawQuestions = setupData?.data.questions || [];
  const cos = setupData?.data.cos || [];
  const defaultCoId = cos[0]?.id || 'CO1';
  const qs = useMemo(
    () => (rawQuestions.length > 0 ? rawQuestions : buildDefaultQuestions(component, defaultCoId)),
    [rawQuestions, component, defaultCoId],
  );
  const locked = setupData?.data.isStructureLocked || false;
  const students = studentsData;
  const globalMarks = allMarksData?.data?.marks || {};

  const [regInput, setRegInput] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [localMarks, setLocalMarks] = useState<Record<string, number | null>>({});
  const [skipped, setSkipped] = useState<string[]>([]);
  const [activeSuggestionIdx, setActiveSuggestionIdx] = useState(-1);

  const suggestions = useMemo(() => {
    const q = regInput.trim().toLowerCase();
    if (!q) return [];
    return students
      .filter((s) => s.reg.toLowerCase().startsWith(q) || s.name.toLowerCase().includes(q))
      .slice(0, 8);
  }, [regInput, students]);

  useEffect(() => {
    setActiveSuggestionIdx(-1);
  }, [regInput]);

  const selectedStudent = useMemo(
    () => students.find((s) => s.id === selectedStudentId) || null,
    [students, selectedStudentId],
  );

  const coLabelById = useMemo(() => {
    const map: Record<string, string> = {};
    cos.forEach((co) => {
      map[co.id] = co.label;
    });
    return map;
  }, [cos]);

  const coColorById = useMemo(() => {
    const map: Record<string, string> = {};
    cos.forEach((co, idx) => {
      map[co.id] = CO_COLORS[co.label] || DYNAMIC_CO_PALETTE[idx % DYNAMIC_CO_PALETTE.length];
    });
    return map;
  }, [cos]);

  useEffect(() => {
    if (setupLoading) return;
    const fetchedQuestionNumbers = rawQuestions.map((q) => q.label);
    const fetchedQuestionIds = rawQuestions.map((q) => q.id || q.label);
    const distinctCOs = [...new Set(qs.map((q) => coLabelById[q.coId] || q.coId))];
    console.groupCollapsed(`[SPEED_DEBUG] Setup fetched for offering=${id}, component=${component}`);
    console.log('[SPEED_DEBUG] Total questions fetched from setup:', rawQuestions.length);
    console.log('[SPEED_DEBUG] Question numbers from setup:', fetchedQuestionNumbers);
    console.log('[SPEED_DEBUG] Question IDs from setup:', fetchedQuestionIds);
    console.log('[SPEED_DEBUG] CO definitions fetched:', cos.map((co) => ({ id: co.id, label: co.label })));
    console.log('[SPEED_DEBUG] Distinct COs used by fetched questions:', distinctCOs);
    if (rawQuestions.length === 0) {
      console.warn('[SPEED_DEBUG] Setup returned 0 questions, using fallback defaults for component:', component);
      console.log('[SPEED_DEBUG] Fallback question numbers:', qs.map((q) => q.label));
    }
    console.groupEnd();
  }, [setupLoading, rawQuestions, qs, cos, coLabelById, id, component]);

  useEffect(() => {
    if (!selectedStudentId) return;
    const nextMarks: Record<string, number | null> = {};
    qs.forEach((q) => {
      const qid = q.id || q.label;
      nextMarks[qid] = globalMarks[selectedStudentId]?.[qid] ?? null;
    });
    setLocalMarks(nextMarks);
  }, [selectedStudentId, qs, globalMarks]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!selectedStudentId) return;
      await marksApi.saveStudentMarks(id, component, selectedStudentId, localMarks);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allMarks', id, component] });
      success('Saved and moved to next student');
      const currentIdx = students.findIndex((s) => s.id === selectedStudentId);
      const next = students.slice(currentIdx + 1).find((s) => {
        const sm = globalMarks[s.id];
        if (!sm) return true;
        return !qs.every((q) => sm[q.id || q.label] !== null && sm[q.id || q.label] !== undefined);
      });
      setSelectedStudentId(next?.id ?? null);
      setRegInput('');
    },
    onError: () => error('Save failed'),
  });

  const handleInput = (qid: string, max: number, val: string) => {
    if (locked) return;
    if (val === '') {
      setLocalMarks((prev) => ({ ...prev, [qid]: null }));
      return;
    }
    let n = Number(val);
    if (Number.isNaN(n)) n = 0;
    if (n < 0) n = 0;
    setLocalMarks((prev) => ({ ...prev, [qid]: n > max ? n : n }));
  };

  const hasErrors = useMemo(() => {
    for (const q of qs) {
      const v = localMarks[q.id || q.label];
      if (v !== null && v !== undefined && v > q.maxMarks) return true;
    }
    return false;
  }, [localMarks, qs]);

  const onSaveStudent = () => {
    if (!selectedStudentId) return;
    if (hasErrors) return toast('Fix marks exceeding max before saving', '#9f403d');
    saveMutation.mutate();
  };

  const pickSuggestion = (idx: number) => {
    const picked = suggestions[idx];
    if (!picked) return;
    setSelectedStudentId(picked.id);
    setRegInput('');
    setActiveSuggestionIdx(-1);
  };

  const filledStudents = students.filter((s) => {
    const sm = globalMarks[s.id];
    if (!sm) return false;
    return qs.every((q) => sm[q.id || q.label] !== null && sm[q.id || q.label] !== undefined);
  }).length;
  const pendingStudents = students.filter((s) => {
    const sm = globalMarks[s.id];
    if (!sm) return true;
    return !qs.every((q) => sm[q.id || q.label] !== null && sm[q.id || q.label] !== undefined);
  });
  const filledCells = students.reduce((acc, s) => {
    const sm = globalMarks[s.id] || {};
    return acc + qs.filter((q) => sm[q.id || q.label] !== null && sm[q.id || q.label] !== undefined).length;
  }, 0);
  const totalCells = students.length * qs.length;
  const qFilled = qs.filter((q) => localMarks[q.id || q.label] !== null && localMarks[q.id || q.label] !== undefined).length;
  const qProgressPct = qs.length ? (qFilled / qs.length) * 100 : 0;
  const overallPct = students.length ? (filledStudents / students.length) * 100 : 0;

  if (setupLoading || stuLoading || marksLoading) return <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Spinner /></div>;

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: '#f8f9fa' }}>
      <CompTabStrip
        offeringId={id}
        activeComp={component as SubjectComponent}
        baseRoute="/offerings/:id/marks/"
        getHref={(comp, offering) => `/offerings/${offering}/marks/${comp}/speed`}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <button onClick={() => navigate(`/offerings/${id}/marks/${component}`)} style={{ display: 'flex', background: 'transparent', border: 'none', cursor: 'pointer', fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.15em', color: '#005bc1' }}>SWITCH MODE</button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.12em', color: '#586064' }}>[ {filledCells} / {totalCells} CELLS ]</span>
            <div style={{ width: 100, height: 3, background: '#dbe4e7', overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${totalCells ? (filledCells / totalCells) * 100 : 0}%`, background: '#005bc1', transition: 'width .3s' }} />
            </div>
          </div>
        </div>
      </CompTabStrip>

      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '20px 24px', gap: 12, overflow: 'hidden' }}>
          <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.16em', color: '#737c7f' }}>
            [{selectedStudent ? ' PHASE 2 OF 2 - ENTER MARKS ' : ' PHASE 1 OF 2 - ENTER REGISTRATION NUMBER '}]
          </div>
          <div style={{ position: 'relative' }}>
            <input
              value={regInput}
              onChange={(e) => setRegInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown' && suggestions.length) {
                  e.preventDefault();
                  setActiveSuggestionIdx((prev) => Math.min(prev + 1, suggestions.length - 1));
                  return;
                }
                if (e.key === 'ArrowUp' && suggestions.length) {
                  e.preventDefault();
                  setActiveSuggestionIdx((prev) => Math.max(prev - 1, -1));
                  return;
                }
                if (e.key === 'Escape') {
                  setRegInput('');
                  setActiveSuggestionIdx(-1);
                  return;
                }
                if (e.key === 'Enter') {
                  if (activeSuggestionIdx >= 0) {
                    e.preventDefault();
                    pickSuggestion(activeSuggestionIdx);
                    return;
                  }
                  const exact = students.find((s) => s.reg === regInput.trim());
                  if (exact) {
                    setSelectedStudentId(exact.id);
                    setRegInput('');
                  }
                }
              }}
              placeholder="Type registration number..."
              style={{ width: '100%', background: '#fff', border: '2px solid rgba(171,179,183,.3)', padding: '14px 16px', fontFamily: "'JetBrains Mono', monospace", fontSize: 24, fontWeight: 700, color: '#2b3437', outline: 'none' }}
            />
            {!!suggestions.length && !selectedStudent && (
              <div style={{ position: 'absolute', left: 0, right: 0, top: '100%', zIndex: 20, background: '#fff', border: '1px solid rgba(171,179,183,.3)', borderTop: 'none', maxHeight: 240, overflowY: 'auto' }}>
                {suggestions.map((s, idx) => (
                  <button
                    key={s.id}
                    onClick={() => pickSuggestion(idx)}
                    style={{ width: '100%', textAlign: 'left', border: 'none', borderBottom: '1px solid rgba(171,179,183,.1)', background: activeSuggestionIdx === idx ? '#f0f4ff' : '#fff', cursor: 'pointer', padding: '10px 14px' }}
                  >
                    <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: '#005bc1', fontWeight: 700 }}>{s.reg}</div>
                    <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 12, color: '#2b3437' }}>{s.name}</div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {!selectedStudent ? (
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#abb3b7', fontFamily: "'Space Grotesk', sans-serif", fontSize: 11, letterSpacing: '.1em', textTransform: 'uppercase' }}>
              SPEED ENTRY READY
            </div>
          ) : (
            <>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#fff', border: '1px solid rgba(0,91,193,.2)', padding: '12px 14px' }}>
                <div>
                  <div style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700, fontSize: 14 }}>{selectedStudent.name}</div>
                  <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: '#005bc1' }}>{selectedStudent.reg}</div>
                </div>
                <button onClick={() => setSelectedStudentId(null)} style={{ border: '1px solid rgba(171,179,183,.3)', background: '#fff', cursor: 'pointer', padding: '6px 10px', fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.12em' }}>Back</button>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, letterSpacing: '.12em', textTransform: 'uppercase', color: '#737c7f' }}>{qFilled} / {qs.length} FILLED</span>
                <div style={{ width: 100, height: 3, background: '#dbe4e7' }}>
                  <div style={{ width: `${qProgressPct}%`, height: '100%', background: '#005bc1' }} />
                </div>
              </div>
              <div style={{ flex: 1, overflowY: 'auto', background: '#fff', border: '1px solid rgba(171,179,183,.2)' }}>
                {qs.length === 0 && (
                  <div style={{ padding: '24px 14px', textAlign: 'center', color: '#9f403d', fontFamily: "'Space Grotesk', sans-serif", fontSize: 10, textTransform: 'uppercase', letterSpacing: '.12em' }}>
                    No questions found. Complete exam setup first.
                  </div>
                )}
                {(() => {
                  let lastSection: string | null = null;
                  return qs.map((q) => {
                    const qid = q.id || q.label;
                    const v = localMarks[qid];
                    const isErr = v !== null && v !== undefined && v > q.maxMarks;
                    const coLabel = coLabelById[q.coId] || q.coId;
                    const coColor = coColorById[q.coId] || '#005bc1';
                    const showSection = !!q.section && q.section !== lastSection;
                    lastSection = q.section || null;
                    return (
                      <React.Fragment key={qid}>
                        {showSection && (
                          <div style={{ padding: '7px 14px', borderBottom: '1px solid rgba(171,179,183,.1)', background: '#fafbfc', fontFamily: "'Space Grotesk', sans-serif", fontSize: 8, color: '#737c7f', textTransform: 'uppercase', letterSpacing: '.12em', fontWeight: 700 }}>
                            Section {q.section}
                          </div>
                        )}
                        <div style={{ display: 'grid', gridTemplateColumns: '64px 1fr 80px 100px', alignItems: 'center', gap: 10, padding: '10px 14px', borderBottom: '1px solid rgba(171,179,183,.1)' }}>
                          <span style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, color: '#005bc1' }}>{q.label}</span>
                          <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, color: coColor, fontWeight: 700 }}>{coLabel}</span>
                          <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: '#586064', textAlign: 'center' }}>/ {q.maxMarks}</span>
                          <input
                            type="number"
                            step="0.5"
                            min="0"
                            max={q.maxMarks}
                            disabled={locked}
                            value={v === null || v === undefined ? '' : v}
                            onChange={(e) => handleInput(qid, q.maxMarks, e.target.value)}
                            style={{ width: '100%', background: isErr ? '#fff7f6' : '#fff', border: `1px solid ${isErr ? '#9f403d' : 'rgba(171,179,183,.35)'}`, padding: '8px 6px', textAlign: 'center', fontFamily: "'JetBrains Mono', monospace", fontSize: 16, fontWeight: 700, outline: 'none' }}
                          />
                        </div>
                      </React.Fragment>
                    );
                  });
                })()}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <button
                  onClick={() => {
                    if (!selectedStudentId) return;
                    setSkipped((prev) => (prev.includes(selectedStudentId) ? prev : [...prev, selectedStudentId]));
                    setSelectedStudentId(null);
                  }}
                  style={{ border: '1px solid rgba(171,179,183,.3)', background: '#fff', cursor: 'pointer', padding: '8px 14px', fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.12em' }}
                >
                  Skip
                </button>
                <button onClick={onSaveStudent} disabled={saveMutation.isPending || locked} style={{ background: '#0c0f10', color: '#f7f7ff', border: 'none', cursor: 'pointer', padding: '8px 16px', fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.15em', opacity: saveMutation.isPending || locked ? 0.5 : 1 }}>
                  {saveMutation.isPending ? 'Saving' : 'Save & Next'}
                </button>
              </div>
            </>
          )}
        </div>

        <div style={{ width: 280, borderLeft: '1px solid rgba(171,179,183,.18)', background: '#fff', display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: 14, borderBottom: '1px solid rgba(171,179,183,.12)' }}>
            <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, letterSpacing: '.14em', textTransform: 'uppercase', color: '#737c7f', marginBottom: 8 }}>[ SESSION PROGRESS ]</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <div style={{ background: '#f1f4f6', padding: 10, textAlign: 'center' }}>
                <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 22, color: '#005bc1', fontWeight: 700 }}>{filledStudents}</div>
                <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 8, letterSpacing: '.1em', textTransform: 'uppercase', color: '#737c7f' }}>Filled</div>
              </div>
              <div style={{ background: '#f1f4f6', padding: 10, textAlign: 'center' }}>
                <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 22, color: '#586064', fontWeight: 700 }}>{Math.max(0, students.length - filledStudents - skipped.length)}</div>
                <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 8, letterSpacing: '.1em', textTransform: 'uppercase', color: '#737c7f' }}>Remaining</div>
              </div>
            </div>
            <div style={{ marginTop: 10, height: 5, background: '#e8ecf0' }}>
              <div style={{ height: '100%', width: `${overallPct}%`, background: '#005bc1' }} />
            </div>
          </div>
          <div style={{ padding: 10, borderBottom: '1px solid rgba(171,179,183,.1)', fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.14em', color: '#737c7f' }}>[ PENDING ]</div>
          <div style={{ flex: 1, overflowY: 'auto' }}>
            {pendingStudents.map((s) => (
              <button
                key={s.id}
                onClick={() => setSelectedStudentId(s.id)}
                style={{ width: '100%', textAlign: 'left', border: 'none', borderBottom: '1px solid rgba(171,179,183,.08)', background: '#fff', cursor: 'pointer', padding: '8px 12px' }}
              >
                <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 11, color: '#586064' }}>{s.name}</div>
                <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 9, color: '#abb3b7' }}>{s.reg}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { examApi, ExamQuestion, CODefinition } from '../../api/exam';
import { useAuthStore } from '../../store/authStore';
import { useToast } from '../../components/ui/Toast';
import Spinner from '../../components/ui/Spinner';
import CompTabStrip from '../../components/layout/CompTabStrip';
import COButtons from '../../components/marks/COButtons';
import { SubjectComponent } from '../../constants/marks';

const COMP_INFO: Record<string, { max: number; secs: string; label: string }> = {
  mid: { max: 20, secs: "A + B", label: "MID SEMESTER" },
  quiz: { max: 5, secs: "Flexible", label: "QUIZ TEST" },
  asn: { max: 10, secs: "Flexible", label: "ASSIGNMENT" },
  att: { max: 5, secs: "N/A", label: "ATTENDANCE" },
  end: { max: 60, secs: "A + B", label: "END SEMESTER" },
};

function generateDefaults(comp: string, cos: CODefinition[]): ExamQuestion[] {
  const dCo = cos.length > 0 ? cos[0].id : 'CO1';
  let q: ExamQuestion[] = [];
  if (comp === 'mid') {
    for (let i = 0; i < 5; i++) q.push({ label: `1(${String.fromCharCode(97 + i)})`, maxMarks: 1, coId: dCo, section: 'A' });
    for (let i = 0; i < 6; i++) q.push({ label: `2(${String.fromCharCode(97 + i)})`, maxMarks: 2.5, coId: dCo, section: 'B' });
  } else if (comp === 'end') {
    for (let i = 0; i < 10; i++) q.push({ label: `1(${String.fromCharCode(97 + i)})`, maxMarks: 2, coId: dCo, section: 'A' });
    for (let g = 2; g <= 5; g++) {
      for (let i = 0; i < 3; i++) q.push({ label: `${g}(${String.fromCharCode(97 + i)})`, maxMarks: 5, coId: dCo, section: 'B', groupNumber: g });
    }
  } else if (comp === 'quiz') {
    q.push({ label: 'Q1', maxMarks: 5, coId: dCo });
  } else if (comp === 'asn') {
    q.push({ label: 'T1', maxMarks: 10, coId: dCo });
  }
  return q;
}

export default function ExamSetupPage() {
  const { id = '', component = 'mid' } = useParams();
  const navigate = useNavigate();
  const { toast, success, error } = useToast();
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  // Local Edits State
  const [qs, setQs] = useState<ExamQuestion[]>([]);
  const [cos, setCos] = useState<CODefinition[]>([]);
  const [newCoDesc, setNewCoDesc] = useState('');
  const [editMode, setEditMode] = useState(false);

  // Fetch from API
  const { data, isLoading, isError } = useQuery({
    queryKey: ['examSetup', id, component],
    queryFn: () => examApi.getSetup(id, component),
  });

  const isLocked = data?.data.isStructureLocked || false;
  const isAdmin = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN';

  // Hydrate local state
  useEffect(() => {
    if (data?.data) {
      setCos(data.data.cos);
      if (data.data.questions && data.data.questions.length > 0) {
        setQs(data.data.questions);
      } else {
        setQs(generateDefaults(component, data.data.cos));
      }
    }
  }, [data, component]);

  // Mutations
  const saveMutation = useMutation({
    mutationFn: () => examApi.saveSetup(id, component, { questions: qs }),
    onSuccess: () => {
      success(`${COMP_INFO[component].label} structure saved ✓`);
      queryClient.invalidateQueries({ queryKey: ['examSetup', id, component] });
    },
    onError: (err: any) => error(err.response?.data?.message || 'Failed to save structure')
  });

  const unlockMutation = useMutation({
    mutationFn: () => examApi.unlockSetup(id, component),
    onSuccess: () => {
      success('Structure unlocked by Admin');
      queryClient.invalidateQueries({ queryKey: ['examSetup', id, component] });
    }
  });

  const addCoMutation = useMutation({
    mutationFn: (desc: string) => examApi.addCO(id, desc),
    onSuccess: () => {
      setNewCoDesc('');
      queryClient.invalidateQueries({ queryKey: ['examSetup', id, component] });
    }
  });

  const removeCoMutation = useMutation({
    mutationFn: (coId: string) => examApi.removeCO(id, coId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['examSetup', id, component] });
    },
    onError: (err: any) => error(err.response?.data?.message || 'Cannot remove CO — it maps to existing questions')
  });

  // Calculate Total
  const { total, isValid, currentMax } = useMemo(() => {
    const cInfo = COMP_INFO[component];
    if (!cInfo) return { total: 0, isValid: false, currentMax: 0 };
    let t = 0;
    if (component === 'end') {
      const secA = qs.filter(q => q.section === 'A').reduce((a, q) => a + (Number(q.maxMarks) || 0), 0);
      let secB = 0;
      for (let g = 2; g <= 5; g++) {
        const groupQs = qs.filter(q => q.section === 'B' && q.groupNumber === g).map(q => Number(q.maxMarks) || 0).sort((a,b)=>b-a);
        if (groupQs.length >= 2) secB += groupQs[0] + groupQs[1];
        else if (groupQs.length === 1) secB += groupQs[0];
      }
      t = secA + secB;
    } else {
      t = qs.reduce((a, q) => a + (Number(q.maxMarks) || 0), 0);
    }
    const val = Math.abs(t - cInfo.max) < 0.01;
    return { total: t, isValid: val, currentMax: cInfo.max };
  }, [qs, component]);

  // UI Handlers
  const canEdit = editMode && !isLocked;
  const handleQChange = (idx: number, field: keyof ExamQuestion, val: any) => {
    if (!canEdit) return;
    const newQs = [...qs];
    newQs[idx] = { ...newQs[idx], [field]: val };
    setQs(newQs);
  };
  const handleQAdd = (template: ExamQuestion) => {
    if (!canEdit) return;
    setQs([...qs, template]);
  };
  const handleQDel = (idx: number) => {
    if (!canEdit) return;
    const newQs = [...qs];
    newQs.splice(idx, 1);
    setQs(newQs);
  };

  if (isLoading) return <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Spinner /></div>;
  if (isError) return <div style={{ padding: 40, color: '#9f403d', fontFamily: "'Space Grotesk', sans-serif" }}>Failed to load setup parameters.</div>;

  const o = data?.data.offering || { courseCode: 'CS2104', branch: 'CSE', sem: 5 };

  // Helper renders
  const renderQRow = (q: ExamQuestion, actualIdx: number, isAlt: boolean) => (
    <div key={actualIdx} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '0 14px', height: 52, borderRadius: '.125rem', transition: 'background .1s', background: isAlt ? '#fafbfc' : 'transparent', opacity: (isLocked || !canEdit) ? 0.75 : 1 }}>
      <input disabled={!canEdit} value={q.label} onChange={e => handleQChange(actualIdx, 'label', e.target.value)} style={{ width: 44, textAlign: 'center', background: canEdit ? '#fff' : '#f8f9fa', border: '1px solid rgba(171,179,183,.3)', padding: '5px 4px', fontFamily: "'JetBrains Mono', monospace", fontSize: 11, fontWeight: 700, color: '#005bc1', borderRadius: '.125rem', outline: 'none', cursor: canEdit ? 'text' : 'default' }} />
      <input disabled={!canEdit} type="number" step="0.5" value={q.maxMarks || ''} onChange={e => handleQChange(actualIdx, 'maxMarks', parseFloat(e.target.value) || 0)} style={{ width: 52, textAlign: 'center', background: canEdit ? '#fff' : '#f8f9fa', border: '1px solid rgba(171,179,183,.3)', padding: '5px 6px', fontFamily: "'JetBrains Mono', monospace", fontSize: 12, color: '#2b3437', borderRadius: '.125rem', outline: 'none', cursor: canEdit ? 'text' : 'default' }} />
      <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 8, textTransform: 'uppercase', letterSpacing: '.1em', color: '#abb3b7' }}>marks</span>
      <div style={{ display: 'flex', gap: 3, flex: 1 }}>
        {cos.length === 0 && canEdit ? (
          <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, color: '#d97706', fontStyle: 'italic' }}>
            ← Add COs first
          </span>
        ) : (
          <COButtons
            value={q.coId}
            options={cos.map((co) => ({ id: co.id, label: co.label }))}
            onChange={(coLabel) => {
              if (!canEdit) return;
              const matchedCo = cos.find((co) => co.label === coLabel);
              if (matchedCo) handleQChange(actualIdx, 'coId', matchedCo.id);
            }}
          />
        )}
      </div>
      {canEdit && (
        <button onClick={() => handleQDel(actualIdx)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: 2 }}>
          <span className="msf" style={{ fontSize: 16, color: '#9f403d', fontFamily: "'Material Symbols Outlined'" }}>close</span>
        </button>
      )}
    </div>
  );

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: '#f8f9fa' }}>
      
      <CompTabStrip offeringId={id} activeComp={component as SubjectComponent} baseRoute="/offerings/:id/setup/">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {isLocked && (
            <div style={{ padding: '3px 8px', background: '#fee2e2', border: '1px solid rgba(159,64,61,.2)', borderRadius: '.125rem' }}>
              <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.1em', color: '#9f403d' }}>STRUCTURE LOCKED</span>
            </div>
          )}
          {component !== 'att' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 14px', background: isValid ? '#f0fff4' : total > currentMax ? '#fff5f5' : '#fffbf0', border: `1px solid ${isValid ? 'rgba(22,163,74,.2)' : total > currentMax ? 'rgba(159,64,61,.2)' : 'rgba(217,119,6,.2)'}` }}>
              <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.12em', color: '#737c7f' }}>[ TOTAL ]</span>
              <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 16, fontWeight: 700, color: isValid ? '#16a34a' : total > currentMax ? '#9f403d' : '#d97706' }}>{total.toFixed(total % 1 === 0 ? 0 : 1)} / {currentMax}</span>
              <span className="msf msfill" style={{ fontSize: 16, color: isValid ? '#16a34a' : total > currentMax ? '#9f403d' : '#d97706', fontFamily: "'Material Symbols Outlined'" }}>{isValid ? 'check_circle' : total > currentMax ? 'cancel' : 'pending'}</span>
            </div>
          )}
          {isLocked && isAdmin ? (
            <button onClick={() => unlockMutation.mutate()} disabled={unlockMutation.isPending} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 16px', background: 'transparent', border: '1px solid rgba(159,64,61,.4)', color: '#9f403d', cursor: 'pointer', borderRadius: '.125rem', fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.15em' }}>
              <span className="msf" style={{ fontSize: 14, fontFamily: "'Material Symbols Outlined'" }}>lock_open</span>{unlockMutation.isPending ? 'UNLOCKING' : 'UNLOCK'}
            </button>
          ) : !isLocked && component !== 'att' && (
            editMode ? (
              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={() => { setEditMode(false); if(data?.data.questions?.length) setQs(data.data.questions); }} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px', background: 'transparent', border: '1px solid rgba(171,179,183,.4)', color: '#737c7f', cursor: 'pointer', borderRadius: '.125rem', fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.12em' }}>
                  <span className="msf" style={{ fontSize: 14, fontFamily: "'Material Symbols Outlined'" }}>close</span>CANCEL
                </button>
                <button onClick={() => {
                  if (cos.length === 0) return toast('Add at least one CO before saving.', '#d97706');
                  if (!isValid) return toast(`Total must equal ${currentMax}. Currently ${total.toFixed(1)}.`, '#9f403d');
                  saveMutation.mutate();
                  setEditMode(false);
                }} disabled={saveMutation.isPending} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 16px', background: '#0c0f10', color: '#f7f7ff', border: 'none', cursor: 'pointer', borderRadius: '.125rem', fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.15em' }}>
                  <span className="msf" style={{ fontSize: 14, fontFamily: "'Material Symbols Outlined'" }}>save</span>{saveMutation.isPending ? 'SAVING...' : 'SAVE STRUCTURE'}
                </button>
              </div>
            ) : (
              <button onClick={() => setEditMode(true)} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 16px', background: 'transparent', border: '1px solid rgba(0,91,193,.4)', color: '#005bc1', cursor: 'pointer', borderRadius: '.125rem', fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.15em' }}>
                <span className="msf" style={{ fontSize: 14, fontFamily: "'Material Symbols Outlined'" }}>edit</span>EDIT STRUCTURE
              </button>
            )
          )}
        </div>
      </CompTabStrip>

      {/* TWO-PANEL LAYOUT */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        
        {/* LEFT PANEL */}
        <div style={{ width: 280, flexShrink: 0, background: '#f8f9fa', borderRight: '1px solid rgba(171,179,183,.2)', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 0 }}>
          <div style={{ padding: 16, borderBottom: '1px solid rgba(171,179,183,.12)' }}>
            <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.15em', color: '#737c7f', marginBottom: 10 }}>[ COMPONENT DETAILS ]</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.1em', color: '#737c7f' }}>MAX MARKS</span>
                <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 14, fontWeight: 700, color: '#2b3437' }}>{COMP_INFO[component]?.max}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.1em', color: '#737c7f' }}>SECTIONS</span>
                <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, fontWeight: 600, color: '#2b3437' }}>{COMP_INFO[component]?.secs}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 4, borderTop: '1px solid rgba(171,179,183,.12)' }}>
                <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.1em', color: '#737c7f' }}>STATUS</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <div style={{ width: 5, height: 5, borderRadius: '50%', background: isLocked ? '#9f403d' : '#16a34a' }} />
                  <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em', color: isLocked ? '#9f403d' : '#16a34a' }}>{isLocked ? 'LOCKED' : 'UNLOCKED'}</span>
                </div>
              </div>
            </div>
          </div>
          <div style={{ padding: 16, flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.15em', color: '#737c7f' }}>[ COURSE OUTCOMES ]</div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {cos.map(c => (
                <div key={c.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, padding: 8, background: '#fff', border: '1px solid rgba(171,179,183,.2)' }}>
                  <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 10, fontWeight: 700, color: '#005bc1', flexShrink: 0, marginTop: 1 }}>{c.label}</span>
                  <span style={{ fontFamily: "'Inter', sans-serif", fontSize: 10, color: '#586064', lineHeight: 1.4, flex: 1 }}>{c.desc}</span>
                  {!isLocked && (
                    <button onClick={() => removeCoMutation.mutate(c.id)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', flexShrink: 0, padding: 0, marginTop: 1 }}>
                      <span className="msf" style={{ fontSize: 13, color: '#dbe4e7', fontFamily: "'Material Symbols Outlined'" }}>close</span>
                    </button>
                  )}
                </div>
              ))}
              {!isLocked && cos.length < 6 && (
                <div style={{ display: 'flex', gap: 4 }}>
                  <input value={newCoDesc} onChange={e => setNewCoDesc(e.target.value)} placeholder="Add new CO description" style={{ flex: 1, padding: '4px 8px', fontSize: 10, fontFamily: "'Inter', sans-serif", border: '1px solid rgba(171,179,183,.3)' }} />
                  <button onClick={() => newCoDesc && addCoMutation.mutate(newCoDesc)} disabled={addCoMutation.isPending} style={{ background: '#0c0f10', color: '#fff', border: 'none', fontSize: 10, padding: '0 8px', fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, cursor: 'pointer' }}>ADD</button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT PANEL - QUESTIONS SETUP */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px' }}>
          
          {component === 'mid' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ background: '#fff', border: '1px solid rgba(171,179,183,.2)', overflow: 'hidden' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px 8px', borderBottom: '1px solid rgba(171,179,183,.12)', marginBottom: 4 }}>
                  <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.14em', color: '#2b3437' }}>[ SECTION A ]</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, color: '#737c7f' }}>Compulsory · 1 mark each</span>
                    {!isLocked && <button onClick={() => handleQAdd({ label: `1(${String.fromCharCode(97 + qs.filter(q => q.section === 'A').length)})`, maxMarks: 1, coId: cos[0]?.id || 'CO1', section: 'A' })} style={{ display: 'flex', alignItems: 'center', gap: 2, background: 'transparent', border: 'none', cursor: 'pointer', fontFamily: "'Space Grotesk', sans-serif", fontSize: 8, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.1em', color: '#005bc1' }}><span className="msf" style={{ fontSize: 12, fontFamily: "'Material Symbols Outlined'" }}>add</span>ADD Q</button>}
                  </div>
                </div>
                <div style={{ padding: '4px 0' }}>
                  {qs.map((q, i) => q.section === 'A' ? renderQRow(q, i, qs.filter(x => x.section==='A').indexOf(q) % 2 === 1) : null)}
                </div>
              </div>
              <div style={{ background: '#fff', border: '1px solid rgba(171,179,183,.2)', overflow: 'hidden' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px 8px', borderBottom: '1px solid rgba(171,179,183,.12)', marginBottom: 4 }}>
                  <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.14em', color: '#2b3437' }}>[ SECTION B ]</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, color: '#737c7f' }}>Compulsory · 2.5 marks each</span>
                    {!isLocked && <button onClick={() => handleQAdd({ label: `2(${String.fromCharCode(97 + qs.filter(q => q.section === 'B').length)})`, maxMarks: 2.5, coId: cos[0]?.id || 'CO1', section: 'B' })} style={{ display: 'flex', alignItems: 'center', gap: 2, background: 'transparent', border: 'none', cursor: 'pointer', fontFamily: "'Space Grotesk', sans-serif", fontSize: 8, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.1em', color: '#005bc1' }}><span className="msf" style={{ fontSize: 12, fontFamily: "'Material Symbols Outlined'" }}>add</span>ADD Q</button>}
                  </div>
                </div>
                <div style={{ padding: '4px 0' }}>
                  {qs.map((q, i) => q.section === 'B' ? renderQRow(q, i, qs.filter(x => x.section==='B').indexOf(q) % 2 === 1) : null)}
                </div>
              </div>
            </div>
          )}

          {component === 'end' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ background: '#fff', border: '1px solid rgba(171,179,183,.2)', overflow: 'hidden' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px 8px', borderBottom: '1px solid rgba(171,179,183,.12)', marginBottom: 4 }}>
                  <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.14em', color: '#2b3437' }}>[ SECTION A ]</span>
                  <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, color: '#737c7f' }}>All compulsory · 2 marks each</span>
                </div>
                <div style={{ padding: '4px 0' }}>
                  {qs.map((q, i) => q.section === 'A' ? renderQRow(q, i, qs.filter(x => x.section==='A').indexOf(q) % 2 === 1) : null)}
                </div>
              </div>
              <div style={{ background: '#fff', border: '1px solid rgba(171,179,183,.2)', overflow: 'hidden' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px 8px', borderBottom: '1px solid rgba(171,179,183,.12)', marginBottom: 4 }}>
                  <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.14em', color: '#2b3437' }}>[ SECTION B ]</span>
                  <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, color: '#737c7f' }}>4 groups (Q2–Q5) · Student attempts any 2 of 3 per group</span>
                </div>
                <div style={{ padding: '8px 0' }}>
                  {[2, 3, 4, 5].map(g => (
                    <div key={g}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 14px', background: '#f0f4ff', borderLeft: '3px solid #005bc1', margin: g > 2 ? '8px 0 0' : 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.12em', color: '#005bc1' }}>Q{g}</span>
                          <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 8, color: '#737c7f' }}>Attempt any 2 of 3 · 5 marks each</span>
                        </div>
                      </div>
                      {qs.map((q, i) => q.section === 'B' && q.groupNumber === g ? (
                        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '0 14px', paddingLeft: 28, height: 52, borderRadius: '.125rem', transition: 'background .1s', opacity: isLocked ? 0.6 : 1 }}>
                          <div style={{ width: 3, height: 20, background: '#005bc1', opacity: .2, flexShrink: 0, marginRight: 4 }} />
                          <input disabled={isLocked} value={q.label} onChange={e => handleQChange(i, 'label', e.target.value)} style={{ width: 44, textAlign: 'center', background: '#fff', border: '1px solid rgba(171,179,183,.3)', padding: '5px 4px', fontFamily: "'JetBrains Mono', monospace", fontSize: 10, fontWeight: 700, color: '#005bc1', borderRadius: '.125rem', outline: 'none' }} />
                          <input disabled={isLocked} type="number" step="0.5" value={q.maxMarks || ''} onChange={e => handleQChange(i, 'maxMarks', parseFloat(e.target.value) || 0)} style={{ width: 52, textAlign: 'center', background: '#fff', border: '1px solid rgba(171,179,183,.3)', padding: '5px 6px', fontFamily: "'JetBrains Mono', monospace", fontSize: 12, color: '#2b3437', borderRadius: '.125rem', outline: 'none' }} />
                          <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 8, textTransform: 'uppercase', letterSpacing: '.1em', color: '#abb3b7' }}>marks</span>
                          <div style={{ display: 'flex', gap: 3, flex: 1, pointerEvents: isLocked ? 'none' : 'auto' }}>
                            {cos.map(c => <button key={c.id} onClick={() => handleQChange(i, 'coId', c.id)} style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 32, height: 26, fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, fontWeight: 700, border: `1px solid ${c.id === q.coId ? '#005bc1' : 'rgba(171,179,183,.3)'}`, background: c.id === q.coId ? '#005bc1' : '#fff', color: c.id === q.coId ? '#fff' : '#737c7f', cursor: 'pointer', borderRadius: '.125rem', transition: 'all .1s' }} title={c.desc}>{c.label}</button>)}
                          </div>
                        </div>
                      ) : null)}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {(component === 'quiz' || component === 'asn') && (
            <div style={{ background: '#fff', border: '1px solid rgba(171,179,183,.2)', overflow: 'hidden' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px 8px', borderBottom: '1px solid rgba(171,179,183,.12)', marginBottom: 4 }}>
                <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.14em', color: '#2b3437' }}>[ {COMP_INFO[component].label} QUESTIONS ]</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {!isLocked && <button onClick={() => handleQAdd({ label: `Q${qs.length + 1}`, maxMarks: 1, coId: cos[0]?.id || 'CO1' })} style={{ display: 'flex', alignItems: 'center', gap: 2, background: 'transparent', border: 'none', cursor: 'pointer', fontFamily: "'Space Grotesk', sans-serif", fontSize: 8, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.1em', color: '#005bc1' }}><span className="msf" style={{ fontSize: 12, fontFamily: "'Material Symbols Outlined'" }}>add</span>ADD QUESTION</button>}
                </div>
              </div>
              <div style={{ padding: '4px 0' }}>
                {qs.map((q, i) => renderQRow(q, i, i % 2 === 1))}
              </div>
            </div>
          )}

          {component === 'att' && (
            <div style={{ background: '#fff', border: '1px solid rgba(171,179,183,.2)', padding: 32, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
              <span className="msf" style={{ fontSize: 40, color: '#dbe4e7', fontFamily: "'Material Symbols Outlined'" }}>how_to_reg</span>
              <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 11, textTransform: 'uppercase', letterSpacing: '.14em', color: '#737c7f', fontWeight: 700 }}>NO SETUP REQUIRED</div>
              <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 12, color: '#586064', maxWidth: 360, lineHeight: 1.6 }}>Attendance is entered as a direct score (0–5) per student in the marks entry phase. CO distribution is handled automatically by the system.</div>
              <div style={{ padding: '10px 16px', background: '#f0f4ff', border: '1px solid rgba(0,91,193,.2)', marginTop: 4 }}>
                <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.1em', color: '#005bc1' }}>→ PROCEED DIRECTLY TO MARKS ENTRY</span>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}

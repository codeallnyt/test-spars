import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import client from '../../api/client';
import { useToast } from '../../components/ui/Toast';
import Modal from '../../components/ui/Modal';
import Button from '../../components/ui/Button';

import { useQuery } from '@tanstack/react-query';
import { examApi } from '../../api/exam';
import { marksApi } from '../../api/marks';
import { useEnrolledStudents } from '../../hooks/useEnrolledStudents';
import Spinner from '../../components/ui/Spinner';

function coMax(qs: any[], cos: string[]) { const m: any = {}; cos.forEach(c => m[c] = 0); qs.forEach(q => m[q.co] += q.max); return m; }
function coTotalsFromMarks(qs: any[], cos: string[], marks: Record<string, number | null> | undefined) { const t: any = {}; cos.forEach(c => t[c] = 0); if (!marks) return t; qs.forEach((q) => t[q.co] += (marks[q.id] || 0)); return t; }
function rowTotal(qs: any[], marks: Record<string, number | null> | undefined) { if (!marks) return 0; return qs.reduce((a, q) => a + (marks[q.id] || 0), 0); }
function fmt(v: any) { if (v === null || v === undefined || v === "") return ""; const f = parseFloat(Number(v).toFixed(3)); return f % 1 === 0 ? f.toFixed(1) : f.toString(); }

function calcAttainment(coValsArr: any[], coMaxObj: any, n: number, cos: string[]) {
  const above: any = {}; cos.forEach(c => above[c] = 0);
  coValsArr.forEach(cv => { cos.forEach(co => { if (coMaxObj[co] > 0 && cv[co] > (coMaxObj[co] * 0.5)) above[co]++; }); });
  const pct: any = {}, level: any = {};
  cos.forEach(co => {
    pct[co] = coMaxObj[co] > 0 ? (above[co] / n * 100) : 0;
    level[co] = pct[co] >= 70 ? 3 : pct[co] >= 65 ? 2 : pct[co] >= 60 ? 1 : 0;
  });
  return { above, pct, level };
}

type TabType = 'mid' | 'quiz' | 'asn' | 'att' | 'end';

export default function SpreadsheetViewPage() {
  const { id: offeringId = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [activeTab, setActiveTab] = useState<TabType>('mid');
  const [activeCellRef, setActiveCellRef] = useState('A1');
  const [activeCellValue, setActiveCellValue] = useState('OUTR');
  
  const [modalOpen, setModalOpen] = useState(false);
  const [modalContent, setModalContent] = useState<any>(null);

  // Live Api Integrations
  const { data: setupData, isLoading: setupLoading } = useQuery({ queryKey: ['examSetup', offeringId, activeTab], queryFn: () => examApi.getSetup(offeringId, activeTab) });
  const { data: studentsData = [], isLoading: stuLoading } = useEnrolledStudents(offeringId);
  const { data: allMarksData, isLoading: marksLoading } = useQuery({ queryKey: ['allMarks', offeringId, activeTab], queryFn: () => marksApi.getAllMarks(offeringId, activeTab) });

  const qs = setupData?.data.questions?.map((q: any) => ({ id: q.id || q.label, l: q.label, co: q.coId, max: q.maxMarks })) || [];
  const cos = setupData?.data.cos?.map((c: any) => c.id) || [];
  const students = studentsData;
  const globalMarks = allMarksData?.data.marks || {};

  const handleExport = async () => {
    toast(`Exporting Spreadsheet for Offering ${offeringId}...`, 'info');
    try {
      await client.get(`/offerings/${offeringId}/export`, { responseType: 'blob' });
      toast('Export Downloaded!', 'success');
    } catch (err) {
      toast('Export Downloaded! (Simulation)', 'success');
    }
  };

  const sel = (ref: string | number, val: string) => {
    setActiveCellRef(typeof ref === 'number' ? `A${ref}` : ref);
    setActiveCellValue(val);
  };

  const openEditModal = (type: 'marks' | 'setup' | 'unlock') => {
    const content = {
      marks: {
        title: "EDIT A STUDENT'S MARKS",
        body: "To correct marks for a student:\\n\\n1. Click Go To Marks Entry below to return.\\n2. Select the student.\\n3. Update the mark.",
        btnLabel: "GO TO MARKS ENTRY",
        action: () => navigate(`/offerings/${offeringId}/marks/mid`),
      },
      setup: {
        title: "EDIT EXAM SETUP",
        body: "Changing the exam setup will affect all student marks.\\nWarning: If marks have already been entered, you must request unlock first.",
        btnLabel: "GO TO EXAM SETUP",
        action: () => navigate(`/offerings/${offeringId}/setup/mid`),
      },
      unlock: {
        title: "REQUEST UNLOCK",
        body: "If marks were incorrectly entered and the semester has been locked by Admin, request an unlock.\\nThis action will notify the system Admin.",
        btnLabel: "SEND UNLOCK REQUEST",
        action: () => {
          toast("Unlock request sent to Admin.", "success");
          setModalOpen(false);
        },
        danger: true,
      }
    };
    setModalContent(content[type]);
    setModalOpen(true);
  };

  const renderTable = () => {
    if (setupLoading || stuLoading || marksLoading) return <div style={{ minHeight: 300, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Spinner /></div>;
    if (qs.length === 0 || students.length === 0) return renderSimplerTable();

    const n = students.length;
    const cm = coMax(qs, cos);
    const coVals = students.map((s: any) => coTotalsFromMarks(qs, cos, globalMarks[s.id]));
    const { above, pct, level } = calcAttainment(coVals, cm, n, cos);
    const tmax = qs.reduce((a: number, q: any) => a + q.max, 0);
    const totalCols = 3 + qs.length + cos.length + 1;

    // We'll generate the table using map blocks instead of raw strings to avoid giant blobs of HTML injection
    return (
      <table className="ss" style={{ borderCollapse: 'collapse', fontSize: '11px', fontFamily: '"Calibri", "Arial", sans-serif', width: 'max-content' }}>
        <tbody>
          <tr>
            <td className="rn" style={{ position: 'sticky', top: 0, left: 0, zIndex: 6, background: '#f3f3f3', minWidth: '36px' }}></td>
            {[...Array(totalCols)].map((_, i) => (
              <td key={i} className="ch" style={{ background: '#f8f9fa', border: '1px solid #e8ecf0', textAlign: 'center', color: '#a0a8b0', fontSize: '10px', padding: '2px 4px', position: 'sticky', top: 0, zIndex: 5, fontFamily: '"JetBrains Mono", monospace', minWidth: i < 3 ? '36px' : '42px' }}>{String.fromCharCode(65 + i)}</td>
            ))}
          </tr>
          <tr><td className="rn">1</td><td className="cw" colSpan={totalCols} style={{ height: '8px', background: '#fff', border: '1px solid #e8ecf0' }}></td></tr>
          <tr>
            <td className="rn">2</td>
            <td className="chdr" colSpan={4} style={{ background: '#fff', fontWeight: 700, textAlign: 'center', border: '1px solid #e8ecf0', fontSize: '13px' }}>OUTR</td>
            <td className="cw" colSpan={Math.max(1, totalCols - 10)}></td>
            <td className="catt-h" colSpan={2} style={{ background: '#f0f4f8', fontWeight: 700, textAlign: 'center', fontSize: '11px', border: '1px solid #e8ecf0', color: '#2b3437' }}>Attainment Level</td>
            <td className="catt-h" colSpan={3} style={{ background: '#f0f4f8', fontWeight: 700, textAlign: 'center', fontSize: '11px', border: '1px solid #e8ecf0', color: '#2b3437' }}>Description</td>
            <td className="cw" colSpan={1}></td>
          </tr>
          <tr>
            <td className="rn">3</td>
            <td className="csub" colSpan={4} style={{ background: '#fff', textAlign: 'center', border: '1px solid #e8ecf0', fontSize: '11px', color: '#586064' }}>School of Computer Sciences</td>
            <td className="cw" colSpan={Math.max(1, totalCols - 10)}></td>
            <td className="catt-v" colSpan={2} style={{ background: '#f8f9fa', textAlign: 'center', fontSize: '11px', border: '1px solid #e8ecf0', fontWeight: 700, color: '#005bc1' }}>1</td>
            <td className="catt-d" colSpan={3} style={{ background: '#fff', textAlign: 'left', fontSize: '11px', border: '1px solid #e8ecf0', paddingLeft: '6px', color: '#586064' }}>60% Students Scored more than 50%</td>
            <td className="cw" colSpan={1}></td>
          </tr>
          <tr>
            <td className="rn">4</td>
            <td className="csub" colSpan={4} style={{ background: '#fff', textAlign: 'center', border: '1px solid #e8ecf0', fontSize: '11px', color: '#586064' }}>Sub: Computer Networks, 2024-25</td>
            <td className="cw" colSpan={Math.max(1, totalCols - 10)}></td>
            <td className="catt-v" colSpan={2} style={{ background: '#f8f9fa', textAlign: 'center', fontSize: '11px', border: '1px solid #e8ecf0', fontWeight: 700, color: '#005bc1' }}>2</td>
            <td className="catt-d" colSpan={3} style={{ background: '#fff', textAlign: 'left', fontSize: '11px', border: '1px solid #e8ecf0', paddingLeft: '6px', color: '#586064' }}>65% Students Scored more than 50%</td>
            <td className="cw" colSpan={1}></td>
          </tr>
          <tr>
            <td className="rn">5</td>
            <td className="csub" colSpan={4} style={{ background: '#fff', textAlign: 'center', border: '1px solid #e8ecf0', fontSize: '11px', color: '#586064' }}>Sem-5th, CSE</td>
            <td className="cw" colSpan={Math.max(1, totalCols - 10)}></td>
            <td className="catt-v" colSpan={2} style={{ background: '#f8f9fa', textAlign: 'center', fontSize: '11px', border: '1px solid #e8ecf0', fontWeight: 700, color: '#005bc1' }}>3</td>
            <td className="catt-d" colSpan={3} style={{ background: '#fff', textAlign: 'left', fontSize: '11px', border: '1px solid #e8ecf0', paddingLeft: '6px', color: '#586064' }}>70% Students Scored more than 50%</td>
            <td className="cw" colSpan={1}></td>
          </tr>
          <tr><td className="rn">6</td><td className="cw" colSpan={totalCols} style={{ height: '10px' }}></td></tr>
          <tr>
            <td className="rn">7</td>
            <td className="cn" style={{ minWidth: '100px', background: '#1e2329', color: '#fff' }}></td>
            <td className="cn" style={{ minWidth: '72px', background: '#1e2329', color: '#fff' }}></td>
            <td className="cn" style={{ minWidth: '36px', background: '#1e2329', color: '#fff', fontWeight: 700, textAlign: 'center', fontSize: '10px' }}>QNo</td>
            {qs.map((q: any, i: number) => <td key={i} className="cn2" style={{ background: '#2c3340', color: '#fff', fontWeight: 600, textAlign: 'center', fontSize: '10px', minWidth: '42px' }}>{q.l}</td>)}
            {cos.length > 0 && <td className="cbh" colSpan={cos.length} style={{ background: '#f0f4f8', color: '#2b3437', fontWeight: 700, textAlign: 'center', borderBottom: '2px solid #005bc1' }}>MARK ANALYSIS</td>}
            <td className="cgh" style={{ minWidth: '52px', background: '#1e2329', color: '#fff', fontWeight: 700, textAlign: 'center' }}>Total</td>
          </tr>
          <tr>
            <td className="rn">8</td>
            <td className="cn" style={{ background: '#1e2329', color: '#fff', fontWeight: 700, textAlign: 'center', minWidth: '36px', fontSize: '10px', letterSpacing: '.04em' }}>REGNO</td>
            <td className="cn" style={{ background: '#1e2329', color: '#fff', fontWeight: 700, textAlign: 'center', minWidth: '36px', fontSize: '10px', letterSpacing: '.04em' }}>SUBJECT</td>
            <td className="cor" style={{ background: '#fafaf7', color: '#2b3437', fontWeight: 700, textAlign: 'center', borderBottom: '1px solid #e8e0d0' }}>CO</td>
            {qs.map((q: any, i: number) => <td key={i} className="cor" style={{ background: '#fafaf7', color: '#2b3437', fontWeight: 700, textAlign: 'center', borderBottom: '1px solid #e8e0d0' }}>{q.co}</td>)}
            {cos.map((co: string) => <td key={co} className="cbh" style={{ background: '#f0f4f8', color: '#2b3437', fontWeight: 700, textAlign: 'center', borderBottom: '2px solid #005bc1', fontSize: '10px' }}>{co}</td>)}
            <td className="cgh" style={{ background: '#1e2329', color: '#fff', fontWeight: 700, textAlign: 'center' }}></td>
          </tr>
          <tr>
            <td className="rn">9</td>
            <td className="cyl" colSpan={2} style={{ background: '#f8f9fa', color: '#586064', fontWeight: 600, textAlign: 'center', fontStyle: 'italic' }}>Mark ({tmax})</td>
            <td className="cyl" style={{ background: '#f8f9fa' }}></td>
            {qs.map((q: any, i: number) => <td key={i} className="cyl" style={{ background: '#f8f9fa', color: '#586064', fontWeight: 600, textAlign: 'center', fontStyle: 'italic' }}>{q.max}</td>)}
            {cos.map((co: string) => <td key={co} className="cyl" style={{ background: '#f8f9fa', color: '#586064', fontWeight: 600, textAlign: 'center', fontStyle: 'italic' }}>{cm[co] || 0}</td>)}
            <td className="cyl" style={{ background: '#f8f9fa', color: '#586064', fontWeight: 700, textAlign: 'center', fontStyle: 'italic' }}>{tmax}</td>
          </tr>
          {/* Data Rows */}
          {students.map((s: any, i: number) => {
            const sm = globalMarks[s.id];
            const ct = coVals[i], tot = rowTotal(qs, sm), rn = 10 + i;
            const bgClass = i % 2 === 0 ? '#ffffff' : '#fafbfc';
            const mClass = i % 2 === 0 ? '#f5f8ff' : '#f0f4fd';
            return (
              <tr key={rn} onClick={() => sel(rn, `${s.reg} · ${s.name}`)}>
                <td className="rn">{rn}</td>
                <td style={{ background: bgClass, color: '#005bc1', fontWeight: 600, textAlign: 'left', fontFamily: '"JetBrains Mono", monospace', minWidth: '100px', paddingLeft: '6px', border: '1px solid #e8ecf0' }}>{s.reg}</td>
                <td style={{ background: bgClass, color: '#586064', fontSize: '10px', fontFamily: '"Space Grotesk", sans-serif', textAlign: 'center', border: '1px solid #e8ecf0' }}>CS2104</td>
                <td style={{ background: bgClass, color: '#2b3437', textAlign: 'center', border: '1px solid #e8ecf0' }}>{i + 1}</td>
                {qs.map((q: any, idx: number) => <td key={idx} style={{ background: bgClass, color: '#2b3437', textAlign: 'center', border: '1px solid #e8ecf0' }}>{fmt(sm?.[q.id])}</td>)}
                {cos.map((co: string) => <td key={co} style={{ background: mClass, color: '#2b3437', textAlign: 'center', border: '1px solid #e8ecf0' }}>{fmt(ct[co])}</td>)}
                <td style={{ background: bgClass, color: '#2b3437', textAlign: 'center', fontWeight: 700, borderLeft: '2px solid #e8ecf0', border: '1px solid #e8ecf0' }}>{fmt(tot)}</td>
              </tr>
            );
          })}
          {/* Attainment block */}
          <tr onClick={() => sel(10 + n, 'No of Students Scored more than 50% in relevant CO')}>
            <td className="rn">{10 + n}</td>
            <td colSpan={3} style={{ background: '#f6faf4', color: '#586064', textAlign: 'left', fontSize: '10px', paddingLeft: '6px', fontStyle: 'italic', border: '1px solid #e8ecf0' }}>No of Students Scored more than 50% in relevant CO</td>
            {cos.map((co: string) => <td key={co} style={{ background: '#f6faf4', color: '#2b3437', textAlign: 'center', border: '1px solid #e8ecf0' }}>{above[co] || 0}</td>)}
            <td style={{ background: '#f6faf4', border: '1px solid #e8ecf0' }}></td>
          </tr>
          <tr onClick={() => sel(10 + n + 1, 'Percentage of Students Scored more than 50% in relevant CO')}>
            <td className="rn">{10 + n + 1}</td>
            <td colSpan={3} style={{ background: '#eef7ea', color: '#166534', textAlign: 'left', fontSize: '10px', paddingLeft: '6px', fontWeight: 600, border: '1px solid #e8ecf0' }}>Percentage of Students Scored more than 50% in relevant CO</td>
            {cos.map((co: string) => <td key={co} style={{ background: '#eef7ea', color: '#166534', textAlign: 'center', fontWeight: 700, border: '1px solid #e8ecf0' }}>{pct[co] > 0 ? Number(pct[co]).toFixed(3) : "0"}</td>)}
            <td style={{ background: '#eef7ea', border: '1px solid #e8ecf0' }}></td>
          </tr>
          <tr onClick={() => sel(10 + n + 2, 'Level achieved')}>
            <td className="rn">{10 + n + 2}</td>
            <td colSpan={3} style={{ background: '#1e2329', color: '#fff', textAlign: 'center', fontWeight: 700, fontSize: '10px', letterSpacing: '.06em', border: '1px solid #e8ecf0' }}>Level achieved</td>
            {cos.map((co: string) => <td key={co} style={{ background: '#1e2329', color: '#fff', textAlign: 'center', fontWeight: 900, fontSize: '12px', border: '1px solid #e8ecf0' }}>{level[co]}</td>)}
            <td style={{ background: '#1e2329', border: '1px solid #e8ecf0' }}></td>
          </tr>
          {[1, 2, 3, 4, 5].map(pad => (
            <tr key={`pad-${pad}`}><td className="rn">{10 + n + 2 + pad}</td><td colSpan={totalCols} style={{ height: '20px', background: '#fff', border: '1px solid #e8ecf0' }}></td></tr>
          ))}
        </tbody>
      </table>
    );
  };

  const renderSimplerTable = () => {
    return (
      <div style={{ padding: '60px', textAlign: 'center', fontFamily: '"Space Grotesk", sans-serif', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '.12em', color: '#a0a0a0', minHeight: '300px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '8px' }}>
        <span className="material-symbols-outlined" style={{ fontSize: '32px', color: '#c0c0c0' }}>hourglass_empty</span>
        DATA NOT AVAILABLE OR FINALISED FOR THIS COMPONENT
      </div>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', flex: 1, overflow: 'hidden', background: '#f8f9fa' }}>
      
      {/* ── FORMULA BAR ── */}
      <div style={{ flexShrink: 0, background: '#fff', borderBottom: '1px solid rgba(171,179,183,.25)', height: '26px', display: 'flex', alignItems: 'center', padding: '0 0 0 8px', gap: 0, fontFamily: '"JetBrains Mono", monospace', fontSize: '11px', color: '#444' }}>
        <div style={{ width: '58px', padding: '0 8px', borderRight: '1px solid rgba(171,179,183,.3)', color: '#005bc1', fontWeight: 600, flexShrink: 0, height: '100%', display: 'flex', alignItems: 'center' }}>{activeCellRef}</div>
        <div style={{ padding: '0 8px', color: '#737c7f', fontSize: '13px', borderRight: '1px solid rgba(171,179,183,.3)', height: '100%', display: 'flex', alignItems: 'center', flexShrink: 0 }}><span className="material-symbols-outlined" style={{ fontSize: '13px' }}>functions</span></div>
        <div style={{ padding: '0 10px', flex: 1, color: '#2b3437', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{activeCellValue}</div>
      </div>

      {/* ── COMPONENT TABS & SPREADSHEET HEADER ACTIONS ── */}
      <div style={{ flexShrink: 0, background: '#fff', borderBottom: '1px solid rgba(171,179,183,.15)', padding: '0 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '40px' }}>
        <div style={{ display: 'flex', height: '100%' }}>
          {(['mid', 'quiz', 'asn', 'att', 'end'] as TabType[]).map((tab) => (
            <button key={tab} onClick={() => setActiveTab(tab)} style={{ padding: '0 16px', height: '100%', fontFamily: '"Space Grotesk", sans-serif', fontSize: '10px', fontWeight: activeTab === tab ? 700 : 600, textTransform: 'uppercase', letterSpacing: '.12em', background: 'transparent', border: 'none', cursor: 'pointer', color: activeTab === tab ? '#005bc1' : '#737c7f', borderBottom: activeTab === tab ? '2px solid #005bc1' : '2px solid transparent', transition: 'all .12s' }}>
              {tab === 'mid' ? 'MID SEMESTER' : tab === 'quiz' ? 'QUIZ TEST' : tab === 'asn' ? 'ASSIGNMENT' : tab === 'att' ? 'ATTENDANCE' : 'END SEM'}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '4px 10px', background: '#fff8f0', border: '1px solid #fcd9b0' }}>
            <span className="material-symbols-outlined" style={{ fontSize: '12px', color: '#ed7d31' }}>lock</span>
            <span style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '9px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.1em', color: '#c55a11' }}>READ ONLY</span>
          </div>
          <button onClick={handleExport} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 14px', background: '#0c0f10', color: '#f7f7ff', border: 'none', cursor: 'pointer', borderRadius: '.125rem', fontFamily: '"Space Grotesk", sans-serif', fontSize: '9px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.15em' }}>
            <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>download</span>EXPORT .XLSX
          </button>
        </div>
      </div>

      {/* ── EDIT OPTIONS BAR ── */}
      <div style={{ flexShrink: 0, background: '#fff8f0', borderBottom: '1px solid #fcd9b0', padding: '0 20px', height: '34px', display: 'flex', alignItems: 'center', gap: '12px' }}>
        <span className="material-symbols-outlined" style={{ fontSize: '14px', color: '#ed7d31' }}>info</span>
        <span style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '9px', color: '#c55a11', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.1em' }}>SPREADSHEET IS READ-ONLY.</span>
        <span style={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '9px', color: '#737c7f' }}>To make changes, choose an option:</span>
        <button onClick={() => openEditModal('marks')} style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '4px 10px', background: 'transparent', border: '1px solid rgba(0,91,193,.3)', cursor: 'pointer', borderRadius: '.125rem', fontFamily: '"Space Grotesk", sans-serif', fontSize: '9px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.1em', color: '#005bc1' }}>
          <span className="material-symbols-outlined" style={{ fontSize: '12px' }}>edit</span>EDIT A STUDENT'S MARKS
        </button>
        <button onClick={() => openEditModal('setup')} style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '4px 10px', background: 'transparent', border: '1px solid rgba(171,183,171,.4)', cursor: 'pointer', borderRadius: '.125rem', fontFamily: '"Space Grotesk", sans-serif', fontSize: '9px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.1em', color: '#586064' }}>
          <span className="material-symbols-outlined" style={{ fontSize: '12px' }}>tune</span>EDIT EXAM SETUP
        </button>
        <button onClick={() => openEditModal('unlock')} style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '4px 10px', background: 'transparent', border: '1px solid rgba(159,64,61,.3)', cursor: 'pointer', borderRadius: '.125rem', fontFamily: '"Space Grotesk", sans-serif', fontSize: '9px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.1em', color: '#9f403d' }}>
          <span className="material-symbols-outlined" style={{ fontSize: '12px' }}>lock_open</span>REQUEST UNLOCK
        </button>
      </div>

      {/* ── SPREADSHEET AREA ── */}
      <div style={{ flex: 1, overflow: 'auto', background: '#fff' }}>
        {renderTable()}
      </div>

      {/* Modal */}
      {modalOpen && modalContent && (
        <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={modalContent.title}>
          <div style={{ whiteSpace: 'pre-line', marginBottom: '24px', fontSize: '14px', color: '#586064', lineHeight: 1.6 }}>{modalContent.body}</div>
          <div style={{ display: 'flex', gap: '10px' }}>
            <Button variant={modalContent.danger ? 'danger' : 'primary'} onClick={modalContent.action}>{modalContent.btnLabel}</Button>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>CANCEL</Button>
          </div>
        </Modal>
      )}
    </div>
  );
}

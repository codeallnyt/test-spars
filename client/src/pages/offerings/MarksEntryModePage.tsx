import React, { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';

const MODES = [
  { id: 'student-card', icon: 'person', title: 'Student Card', desc: 'Flip through students one by one. Best for grading answer sheet by answer sheet.' },
  { id: 'question-first', icon: 'list_alt', title: 'Question-First', desc: 'Enter one question for all students vertically. Matches the existing Excel column workflow.' },
  { id: 'speed', icon: 'bolt', title: 'Speed Entry', desc: 'Keyboard-only rapid entry. Best for fast typists entering large batches quickly.' },
];

export default function MarksEntryModePage() {
  const { id = '', component = 'mid' } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const selectMode = (mode: string) => {
    localStorage.setItem(`spars_mode_${user?.id}`, mode);
    navigate(`/offerings/${id}/marks/${component}/${mode}`);
  };

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: '#f8f9fa' }}>

      <div style={{ flex: 1, overflowY: 'auto', padding: '40px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div style={{ maxWidth: 800, width: '100%' }}>
          <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 10, textTransform: 'uppercase', letterSpacing: '.15em', color: '#737c7f', marginBottom: 8 }}>[ PHASE 2 OF 2 — MARKS ENTRY ]</div>
          <h1 style={{ fontFamily: "'Inter', sans-serif", fontSize: 24, fontWeight: 800, color: '#2b3437', marginBottom: 6 }}>Choose Entry Mode</h1>
          <p style={{ fontFamily: "'Inter', sans-serif", fontSize: 14, color: '#586064', marginBottom: 32 }}>Select how you prefer to input marks. You can always switch modes later without losing any saved data.</p>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
            {MODES.map((mode, i) => (
              <div 
                key={mode.id}
                onClick={() => selectMode(mode.id)}
                style={{ background: '#fff', border: '1px solid rgba(171,179,183,.25)', borderRadius: '.125rem', padding: 24, cursor: 'pointer', transition: 'all .15s ease', boxShadow: '0 2px 8px rgba(0,0,0,.02)' }}
                onMouseOver={(e) => { e.currentTarget.style.borderColor = '#005bc1'; e.currentTarget.style.boxShadow = '0 4px 16px rgba(0,91,193,.08)'; }}
                onMouseOut={(e) => { e.currentTarget.style.borderColor = 'rgba(171,179,183,.25)'; e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,.02)'; }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                  <div style={{ width: 40, height: 40, background: i === 0 ? '#e0f2fe' : i === 1 ? '#dbeafe' : i === 2 ? '#fef9c3' : '#f1f4f6', color: i === 0 ? '#0077b6' : i === 1 ? '#005bc1' : i === 2 ? '#d97706' : '#586064', borderRadius: '.125rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <span className="msf msfill" style={{ fontSize: 24, fontFamily: "'Material Symbols Outlined'" }}>{mode.icon}</span>
                  </div>
                  <h3 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 13, fontWeight: 700, color: '#0c0f10', textTransform: 'uppercase', letterSpacing: '.05em' }}>{mode.title}</h3>
                </div>
                <p style={{ fontFamily: "'Inter', sans-serif", fontSize: 13, color: '#586064', lineHeight: 1.5 }}>{mode.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

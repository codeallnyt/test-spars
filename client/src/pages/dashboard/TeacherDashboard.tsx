import { useQuery } from '@tanstack/react-query';
import { COMP_KEYS, COMP_LABELS } from '../../constants/marks';
import { dashboardApi, type TeacherSubject } from '../../api/dashboard';
import EmptyState from '../../components/ui/EmptyState';
import Card from '../../components/ui/Card';
import { useAuthStore } from '../../store/authStore';



const CO_LEVEL_COLORS: Record<number, string> = { 3: "#005bc1", 2: "#0077b6", 1: "#d97706", 0: "#9f403d" };
const CO_LEVEL_BG: Record<number, string> = { 3: "#dbeafe", 2: "#e0f2fe", 1: "#fef3c7", 0: "#fee2e2" };

export default function TeacherDashboard() {
  const { user } = useAuthStore();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['dashboard', 'faculty'],
    queryFn: dashboardApi.getTeacherDashboard,
  });

  if (isLoading) {
    return (
      <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
          {[...Array(4)].map((_, i) => (
            <div key={i} style={{ height: 180, background: '#fff', border: '1px solid rgba(171,183,183,.2)', borderRadius: '.125rem', padding: 20, animation: 'pulse 1.5s infinite' }} />
          ))}
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <EmptyState
        icon="error"
        label="FAILED TO LOAD DASHBOARD"
        description="Could not fetch dashboard metrics. Please check your connection or contact IT support."
        style={{ marginTop: 60 }}
      />
    );
  }

  const payload = data.data;

  return (
    <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 18 }}>
      <style>{`
        .subject-card {
          background: #fff;
          border: 1px solid rgba(171,183,183,.2);
          overflow: hidden;
          transition: box-shadow .15s, transform .15s;
          cursor: pointer;
          position: relative;
        }
        .subject-card:hover {
          box-shadow: 0 6px 24px rgba(0,91,193,.08);
          transform: translateY(-2px);
        }
        .co-badge {
          display: inline-flex; align-items: center; justify-content: center;
          width: 28px; height: 28px;
          font-family: 'JetBrains Mono', monospace; font-size: 9px; font-weight: 700;
          border: 1px solid;
        }
      `}</style>

      {/* PAGE TITLE */}
      <div style={{ padding: '0 0 4px', display: 'flex', flexDirection: 'column' }}>
        <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.15em', color: '#737c7f', marginBottom: 4 }}>
          [ FACULTY DASHBOARD ]
        </div>
        <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 13, fontWeight: 700, color: '#2b3437' }}>
          Welcome back, {user?.name || 'Faculty'}
        </div>
      </div>

      {/* ROW 1: SUBJECT CARDS */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <div>
            <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.15em', color: '#737c7f', marginBottom: 2 }}>[ MY ASSIGNED SUBJECTS ]</div>
            <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 13, fontWeight: 700, color: '#2b3437' }}>2024-25 · Even Semester</div>
          </div>
          <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.1em', color: '#005bc1', cursor: 'pointer', fontWeight: 600 }}>ALL SUBJECTS →</span>
        </div>
        
        {payload.subjects.length === 0 ? (
          <EmptyState
            icon="school"
            label="NO ASSIGNED SUBJECTS"
            description="You do not have any subjects assigned for the current semester."
          />
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
            {payload.subjects.map((s: TeacherSubject, i: number) => {
            const totalFilled = COMP_KEYS.reduce((a, k) => a + s.components[k].filled, 0);
            const totalStudents = COMP_KEYS.reduce((a, k) => a + s.components[k].total, 0);
            const overallPct = Math.round((totalFilled / totalStudents) * 100) || 0;
            const pendingEnd = s.components.end.filled === 0;
            const allDone = COMP_KEYS.every(k => s.components[k].filled === s.components[k].total);
            const C = 138;
            const ringFill = (overallPct / 100) * C;

            return (
              <div key={s.code} className={`subject-card fi s${i + 1}`}>
                <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: s.accent }} />
                <div style={{ padding: '14px 16px 10px' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
                    <div>
                      <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12, fontWeight: 700, color: s.accent, lineHeight: 1 }}>{s.code}</div>
                      <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 11, fontWeight: 600, color: '#2b3437', marginTop: 3, lineHeight: 1.3 }}>{s.name}</div>
                    </div>
                    <div style={{ flexShrink: 0 }}>
                      <svg width="48" height="48" viewBox="0 0 56 56">
                        <circle cx="28" cy="28" r="22" fill="none" stroke="#f1f4f6" strokeWidth="5" />
                        <circle cx="28" cy="28" r="22" fill="none" stroke={s.accent} strokeWidth="5"
                          strokeDasharray={C} strokeDashoffset={C - ringFill}
                          strokeLinecap="square" transform="rotate(-90 28 28)" style={{ transition: 'stroke-dashoffset .7s cubic-bezier(.4,0,.2,1)' }} />
                        <text x="28" y="32" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="10" fontWeight="700" fill="#2b3437">{overallPct}%</text>
                      </svg>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
                    <div style={{ padding: '2px 7px', background: `${s.accent}15`, border: `1px solid ${s.accent}30`, borderRadius: '.125rem' }}>
                      <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 8, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.1em', color: s.accent }}>{s.branch} · SEM {s.sem}</span>
                    </div>
                    <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, color: '#737c7f' }}>{s.students} students</span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                    {COMP_KEYS.map(k => {
                      const c = s.components[k];
                      const pct = Math.round((c.filled / c.total) * 100) || 0;
                      const done = c.filled === c.total;
                      const col = done ? "#16a34a" : pct > 0 ? "#005bc1" : "#dbe4e7";
                      
                      return (
                        <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                          <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 8, textTransform: 'uppercase', letterSpacing: '.08em', color: '#737c7f', width: 46, flexShrink: 0 }}>{COMP_LABELS[k]}</span>
                          <div style={{ flex: 1, height: 4, background: '#f1f4f6', overflow: 'hidden' }}>
                            <div style={{ height: '100%', width: `${pct}%`, background: col, transition: 'width .6s' }} />
                          </div>
                          <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 9, color: done ? "#16a34a" : pct > 0 ? "#2b3437" : "#abb3b7", width: 28, textAlign: 'right', flexShrink: 0 }}>{pct}%</span>
                          {done ? <span className="msf msfill" style={{ fontSize: 12, color: '#16a34a', flexShrink: 0, fontFamily: "'Material Symbols Outlined'" }}>check_circle</span>
                                : pct === 0 ? <span className="msf" style={{ fontSize: 12, color: '#dbe4e7', flexShrink: 0, fontFamily: "'Material Symbols Outlined'" }}>radio_button_unchecked</span>
                                : <span className="msf" style={{ fontSize: 12, color: '#005bc1', flexShrink: 0, fontFamily: "'Material Symbols Outlined'" }}>pending</span>}
                        </div>
                      );
                    })}
                  </div>
                </div>
                
                <div style={{ padding: '8px 16px', borderTop: '1px solid rgba(171,183,183,.12)', background: '#fafbfc', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', gap: 4 }}>
                    {s.co.slice(0, 5).map((c, idx) => (
                      <div key={idx} className="co-badge" style={{ background: CO_LEVEL_BG[c.level], borderColor: `${CO_LEVEL_COLORS[c.level]}30`, color: CO_LEVEL_COLORS[c.level] }}>
                        <span style={{ fontSize: 8 }}>{c.level}</span>
                      </div>
                    ))}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    {pendingEnd ? (
                      <>
                        <span style={{ width: 5, height: 5, borderRadius: '50%', background: '#d97706', animation: 'pulse 2s infinite' }} />
                        <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 8, textTransform: 'uppercase', letterSpacing: '.08em', color: '#d97706', fontWeight: 700 }}>END SEM DUE</span>
                      </>
                    ) : allDone ? (
                      <>
                        <span className="msf msfill" style={{ fontSize: 13, color: '#16a34a', fontFamily: "'Material Symbols Outlined'" }}>check_circle</span>
                        <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 8, textTransform: 'uppercase', letterSpacing: '.08em', color: '#16a34a', fontWeight: 700 }}>COMPLETE</span>
                      </>
                    ) : (
                      <>
                        <span className="msf" style={{ fontSize: 13, color: '#005bc1', fontFamily: "'Material Symbols Outlined'" }}>arrow_forward</span>
                        <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 8, textTransform: 'uppercase', letterSpacing: '.08em', color: '#005bc1', fontWeight: 700 }}>CONTINUE</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
          </div>
        )}
      </div>

      {/* ROW 2: CO TABLE, PASS/FAIL, ACTIVITY */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr', gap: 16 }}>
        <Card className="fi s3" label="CO ATTAINMENT OVERVIEW" actionLabel="DETAILS →" style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 0, marginTop: 8 }}>
            {payload.subjects.map((s, si) => (
              <div key={s.code} style={{ borderBottom: si < payload.subjects.length - 1 ? '1px solid rgba(171,183,183,.12)' : 'none', padding: '8px 0' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 5 }}>
                  <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, fontWeight: 700, color: s.accent }}>{s.code}</span>
                  <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 8, textTransform: 'uppercase', letterSpacing: '.08em', color: '#737c7f' }}>{s.branch} SEM {s.sem}</span>
                </div>
                <div style={{ display: 'flex', gap: 5 }}>
                  {s.co.map((c, ci) => (
                    <div key={ci} style={{ flex: 1, padding: '4px 0', background: CO_LEVEL_BG[c.level], border: `1px solid ${CO_LEVEL_COLORS[c.level]}25`, textAlign: 'center', borderRadius: '.125rem' }}>
                      <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12, fontWeight: 900, color: CO_LEVEL_COLORS[c.level] }}>{c.level}</div>
                      <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 7, textTransform: 'uppercase', letterSpacing: '.06em', color: CO_LEVEL_COLORS[c.level], fontWeight: 600 }}>{c.co}</div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="fi s4" label="STUDENT RESULTS" style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 20, flex: 1, marginTop: 12 }}>
            <div style={{ flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
              <svg width="110" height="110" viewBox="0 0 120 120">
                <circle cx="60" cy="60" r="46" fill="none" stroke="#f1f4f6" strokeWidth="10" />
                <circle cx="60" cy="60" r="46" fill="none" stroke="#005bc1" strokeWidth="10" strokeDasharray="289" strokeDashoffset={289 - ((payload.passRate / 100) * 289)} strokeLinecap="square" transform="rotate(-90 60 60)" />
                <circle cx="60" cy="60" r="46" fill="none" stroke="#9f403d" strokeWidth="10" strokeDasharray="289" strokeDashoffset={289 - (((100 - payload.passRate) / 100) * 289)} strokeLinecap="square" transform="rotate(-90 60 60)" />
                <text x="60" y="56" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="18" fontWeight="700" fill="#2b3437">{payload.passRate}%</text>
                <text x="60" y="70" textAnchor="middle" fontFamily="Space Grotesk, sans-serif" fontSize="8" fill="#737c7f" letterSpacing="1">PASS RATE</text>
              </svg>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, flex: 1 }}>
              <div style={{ padding: '8px 10px', background: '#f0f4ff', border: '1px solid rgba(0,91,193,.15)', borderRadius: '.125rem' }}>
                <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 20, fontWeight: 700, color: '#005bc1', lineHeight: 1 }}>{payload.passedStudents}</div>
                <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 8, textTransform: 'uppercase', letterSpacing: '.1em', color: '#737c7f', marginTop: 2 }}>[ STUDENTS PASSED ]</div>
              </div>
              <div style={{ padding: '8px 10px', background: '#fff5f5', border: '1px solid rgba(159,64,61,.15)', borderRadius: '.125rem' }}>
                <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 20, fontWeight: 700, color: '#9f403d', lineHeight: 1 }}>{payload.failedStudents}</div>
                <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 8, textTransform: 'uppercase', letterSpacing: '.1em', color: '#737c7f', marginTop: 2 }}>[ STUDENTS FAILED ]</div>
              </div>
              <div style={{ padding: '8px 10px', background: '#fff8f0', border: '1px solid rgba(217,119,6,.15)', borderRadius: '.125rem' }}>
                <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 20, fontWeight: 700, color: '#d97706', lineHeight: 1 }}>{payload.totalStudents}</div>
                <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 8, textTransform: 'uppercase', letterSpacing: '.1em', color: '#737c7f', marginTop: 2 }}>[ TOTAL (END SEM TBD) ]</div>
              </div>
            </div>
          </div>
        </Card>

        <Card className="fi s5" label="MY ACTIVITY" style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 0, flex: 1, overflowY: 'auto', maxHeight: 220, marginTop: 8 }}>
            {payload.activity.map((a, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, padding: '8px 0', borderBottom: i < payload.activity.length - 1 ? '1px solid rgba(171,183,183,.1)' : 'none' }}>
                <div style={{ width: 22, height: 22, background: `${a.col || a.color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1 }}>
                  <span className="msf msfill" style={{ fontSize: 12, color: a.col || a.color, fontFamily: "'Material Symbols Outlined'" }}>{a.icon}</span>
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 11, color: '#2b3437', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{a.text}</div>
                  <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 8, color: '#abb3b7', marginTop: 1 }}>{a.time}</div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* ROW 3: ALL SUBJECTS VIEW */}
      <Card className="fi s5">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <div>
            <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.14em', color: '#2b3437' }}>[ MARKS ENTRY STATUS — ALL SUBJECTS ]</div>
            <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, color: '#737c7f', marginTop: 2 }}>Click any subject row to go to marks entry</div>
          </div>
          <button style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '6px 12px', background: 'transparent', border: '1px solid rgba(0,91,193,.3)', cursor: 'pointer', borderRadius: '.125rem', fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.1em', color: '#005bc1' }}>
            <span className="msf" style={{ fontSize: 13, fontFamily: "'Material Symbols Outlined'" }}>edit_note</span>ENTER MARKS
          </button>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(171,183,183,.2)' }}>
                <th style={{ padding: '6px 12px', textAlign: 'left' }}><span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.1em', color: '#737c7f' }}>SUBJECT</span></th>
                <th style={{ padding: '6px 12px', textAlign: 'center' }}><span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.1em', color: '#737c7f' }}>BRANCH</span></th>
                <th style={{ padding: '6px 12px', textAlign: 'center' }}><span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.1em', color: '#737c7f' }}>STUDENTS</span></th>
                {COMP_KEYS.map(k => (
                  <th key={k} style={{ padding: '6px 12px', textAlign: 'center' }}><span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.1em', color: '#737c7f' }}>{COMP_LABELS[k]}</span></th>
                ))}
                <th style={{ padding: '6px 12px', textAlign: 'center' }}><span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.1em', color: '#737c7f' }}>ACTION</span></th>
              </tr>
            </thead>
            <tbody>
              {payload.subjects.map((s, i) => {
                const bg = i % 2 === 0 ? "#fff" : "#fafbfc";
                const allDone = COMP_KEYS.every(k => s.components[k].filled === s.components[k].total);
                return (
                  <tr key={s.code} className="trow" style={{ borderBottom: '1px solid rgba(171,183,183,.1)', background: bg }}>
                    <td style={{ padding: '10px 12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ width: 3, height: 28, background: s.accent, flexShrink: 0 }} />
                        <div>
                          <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, fontWeight: 700, color: s.accent }}>{s.code}</div>
                          <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 10, color: '#737c7f', maxWidth: 160, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.name}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '10px 12px', textAlign: 'center' }}>
                      <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, fontWeight: 700, color: '#2b3437' }}>{s.branch}</div>
                      <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 8, color: '#737c7f' }}>SEM {s.sem}</div>
                    </td>
                    <td style={{ padding: '10px 12px', textAlign: 'center' }}>
                      <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: '#2b3437' }}>{s.students}</span>
                    </td>
                    {COMP_KEYS.map(k => {
                      const c = s.components[k];
                      const pct = Math.round((c.filled / c.total) * 100) || 0;
                      const done = c.filled === c.total;
                      const none = c.filled === 0;
                      return (
                        <td key={k} style={{ padding: '8px 12px', textAlign: 'center' }}>
                          {done ? (
                            <span className="msf msfill" style={{ fontSize: 16, color: '#16a34a', fontFamily: "'Material Symbols Outlined'" }}>check_circle</span>
                          ) : none ? (
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                              <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: '#abb3b7' }}>0/{c.total}</span>
                              <div style={{ width: 40, height: 3, background: '#f1f4f6' }} />
                            </div>
                          ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
                              <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: '#005bc1', fontWeight: 600 }}>{c.filled}/{c.total}</span>
                              <div style={{ width: 40, height: 3, background: '#f1f4f6', overflow: 'hidden' }}>
                                <div style={{ height: '100%', width: `${pct}%`, background: '#005bc1' }} />
                              </div>
                            </div>
                          )}
                        </td>
                      );
                    })}
                    <td style={{ padding: '10px 12px', textAlign: 'center' }}>
                      {allDone ? (
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 8px', background: '#dcfce7', border: '1px solid rgba(22,163,74,.2)' }}>
                          <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 8, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.1em', color: '#16a34a' }}>COMPLETE</span>
                        </div>
                      ) : (
                        <button style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '4px 10px', background: '#0c0f10', color: '#f7f7ff', border: 'none', cursor: 'pointer', fontFamily: "'Space Grotesk', sans-serif", fontSize: 8, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.1em' }}>
                          <span className="msf" style={{ fontSize: 11, fontFamily: "'Material Symbols Outlined'" }}>edit_note</span>ENTER
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

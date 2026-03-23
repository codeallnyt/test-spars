import { useQuery } from '@tanstack/react-query';
import { dashboardApi } from '../../api/dashboard';
import { useAuthStore } from '../../store/authStore';
import EmptyState from '../../components/ui/EmptyState';
import StatCard from '../../components/ui/StatCard';
import Card from '../../components/ui/Card';
import CGPABarChart from '../../components/charts/CGPABarChart';
import PassRateLineChart from '../../components/charts/PassRateLineChart';
import GradeDonut from '../../components/charts/GradeDonut';

export default function AdminDashboard() {
  const { user } = useAuthStore();
  
  const { data, isLoading, isError } = useQuery({
    queryKey: ['dashboard', 'admin'],
    queryFn: dashboardApi.getAdminDashboard,
  });

  if (isLoading) {
    return (
      <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 18 }}>
        <style>{`@keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: .5; } }`}</style>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 12 }}>
          {[...Array(5)].map((_, i) => (
            <div key={i} style={{ height: 104, background: '#fff', border: '1px solid rgba(171,183,183,.2)', borderRadius: '.125rem', padding: 20 }}>
              <div style={{ width: '60%', height: 10, background: '#f1f4f6', marginBottom: 16, animation: 'pulse 1.5s infinite' }} />
              <div style={{ width: '40%', height: 32, background: '#f1f4f6', animation: 'pulse 1.5s infinite' }} />
            </div>
          ))}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 16 }}>
          <div style={{ height: 380, background: '#fff', border: '1px solid rgba(171,183,183,.2)', borderRadius: '.125rem', animation: 'pulse 1.5s infinite' }} />
          <div style={{ height: 380, background: '#fff', border: '1px solid rgba(171,183,183,.2)', borderRadius: '.125rem', animation: 'pulse 1.5s infinite' }} />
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

  // Handle CSS injected animations dynamically based on exact port requirements.
  return (
    <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 18 }}>
      <style>{`
        .fi { animation: fi .2s ease both; }
        .s1 { animation-delay: .04s; } .s2 { animation-delay: .08s; } .s3 { animation-delay: .12s; }
        .s4 { animation-delay: .16s; } .s5 { animation-delay: .20s; } .s6 { animation-delay: .24s; }
        @keyframes fi { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: none; } }
        .trow { transition: background .1s; cursor: pointer; }
        .trow:hover { background: #f8f9fa !important; }
        .bar-fill { transition: width .8s cubic-bezier(.4,0,.2,1); }
      `}</style>
      
      {/* ROW 1: STAT CARDS */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 12 }}>
        <StatCard
          className="fi s1"
          label="TOTAL STUDENTS"
          value={data.data.totalStudents}
          detail={data.data.totalStudents > 0 ? "+23 this sem" : undefined}
          accentColor="#005bc1"
        />
        <StatCard
          className="fi s2"
          label="FACULTY"
          value={data.data.facultyCount}
          detail="Across 11 branches"
          accentColor="#0096c7"
        />
        <StatCard
          className="fi s3"
          label="ACTIVE OFFERINGS"
          value={data.data.activeOfferings}
          detail="Sem 5 & 6 active"
          accentColor="#0077b6"
        />
        <StatCard
          className="fi s4"
          label="PROGRAMS"
          value={data.data.programsCount}
          detail="B.Tech · MCA · M.Sc"
          accentColor="#00b4d8"
        />
        <StatCard
          className="fi s5"
          label="PENDING MARKS"
          value={<span style={{ color: '#d97706' }}>{data.data.pendingMarks}</span>}
          detail="End sem due soon"
          accentColor="#d97706"
        />
      </div>

      {/* ROW 2: CGPA CHART & PASS RATE */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 16 }}>
        <Card className="fi s3" label="BRANCH-WISE AVERAGE CGPA" actionLabel="VIEW ALL →">
          <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, color: '#737c7f', marginTop: -10, marginBottom: 16 }}>B.Tech · Academic Year 2024-25</div>
          <CGPABarChart data={Array.from(new Map(data.data.branchPerformance.map(b => [b.id, b])).values())} />
        </Card>
        
        <Card className="fi s4" label="SEMESTER PASS RATE">
          {data.data.passRates.length === 0 ? (
            <div style={{ height: '100%', minHeight: 180, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
               <span className="msf msfill" style={{ fontSize: 32, color: '#dbe4e7', fontFamily: "'Material Symbols Outlined'" }}>bar_chart</span>
               <span style={{ fontFamily: "'Inter', sans-serif", fontSize: 13, color: '#abb3b7', marginTop: 12, fontWeight: 500 }}>No semester data yet</span>
            </div>
          ) : (
            <PassRateLineChart data={data.data.passRates} />
          )}
        </Card>
      </div>

      {/* ROW 3: DONUT & ACTIVITY & PROGRESS */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr 1fr', gap: 16 }}>
        <Card className="fi s4" label="GRADE DISTRIBUTION">
          {data.data.totalStudents === 0 || data.data.gradeDistribution.length === 0 ? (
            <div style={{ height: '100%', minHeight: 160, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
               <span className="msf msfill" style={{ fontSize: 32, color: '#dbe4e7', fontFamily: "'Material Symbols Outlined'" }}>bar_chart</span>
               <span style={{ fontFamily: "'Inter', sans-serif", fontSize: 13, color: '#abb3b7', marginTop: 12, fontWeight: 500 }}>No grade data yet</span>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 12 }}>
              <GradeDonut 
                data={data.data.gradeDistribution} 
                totalLabel={data.data.totalStudents.toString()}
                totalSub="STUDENTS"
                // In recharts, outer pie data requires mapped array. We inject mapping directly in GradeDonut component.
              />
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 5 }}>
                {data.data.gradeDistribution.map((g, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      <div style={{ width: 8, height: 8, background: g.col, flexShrink: 0 }} />
                      <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, fontWeight: 700, color: g.col }}>{g.g}</span>
                    </div>
                    <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: '#2b3437', fontWeight: 600 }}>{g.pct}%</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>

        <Card className="fi s5" label="RECENT ACTIVITY" actionLabel="ALL →" style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 0, flex: 1, overflowY: 'auto', maxHeight: 180, marginTop: 8 }}>
            {data.data.recentActivity.map((a, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '8px 0', borderBottom: i < data.data.recentActivity.length - 1 ? '1px solid rgba(171,183,183,.12)' : 'none' }}>
                <div style={{ width: 24, height: 24, background: `${a.color || a.col}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1 }}>
                  <span className="msf msfill" style={{ fontSize: 13, color: a.color || a.col, fontFamily: "'Material Symbols Outlined'" }}>{a.icon}</span>
                </div>
                <div style={{ flex: 1, overflow: 'hidden' }}>
                  <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 11, color: '#2b3437', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{a.text}</div>
                  <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, color: '#abb3b7', marginTop: 1 }}>{a.time}</div>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="fi s6" label="MARKS ENTRY PROGRESS" style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, flex: 1, marginTop: 8 }}>
            {data.data.marksProgress.map((m, i) => (
              <div key={i}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 3 }}>
                  <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.1em', color: '#586064' }}>{m.label}</span>
                  <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 9, color: '#2b3437' }}>{m.filled}/{m.total}</span>
                </div>
                <div style={{ height: 5, background: '#f1f4f6', overflow: 'hidden' }}>
                  <div className="bar-fill" style={{ height: '100%', width: `${(m.filled/m.total)*100}%`, background: m.col }} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* ROW 4: BRANCH TABLE */}
      <Card className="fi s6" label="BRANCH PERFORMANCE OVERVIEW" actionLabel="FULL REPORT →">
        <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 8 }}>
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(171,183,183,.2)' }}>
              <th style={{ padding: '6px 0', textAlign: 'left' }}><span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.1em', color: '#737c7f' }}>BRANCH</span></th>
              <th style={{ padding: '6px 10px', textAlign: 'center' }}><span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.1em', color: '#737c7f' }}>STUDENTS</span></th>
              <th style={{ padding: '6px 10px', textAlign: 'center' }}><span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.1em', color: '#737c7f' }}>AVG CGPA</span></th>
              <th style={{ padding: '6px 10px', textAlign: 'center' }}><span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.1em', color: '#737c7f' }}>PASS %</span></th>
              <th style={{ padding: '6px 10px', textAlign: 'center' }}><span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.1em', color: '#737c7f' }}>BACKLOGS</span></th>
              <th style={{ padding: '6px 10px', textAlign: 'center' }}><span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.1em', color: '#737c7f' }}>TREND</span></th>
            </tr>
          </thead>
          <tbody>
            {Array.from(new Map(data.data.branchPerformance.map(b => [b.id, b])).values()).map((b, i) => {
              const trendIcon = b.trend === 'up' ? 'trending_up' : b.trend === 'down' ? 'trending_down' : 'trending_flat';
              const trendCol = b.trend === 'up' ? '#16a34a' : b.trend === 'down' ? '#9f403d' : '#737c7f';
              const cgpaCol = b.cgpa >= 8 ? '#005bc1' : b.cgpa >= 7.5 ? '#0077b6' : b.cgpa >= 7 ? '#0096c7' : '#586064';
              const passCol = b.pass >= 95 ? '#16a34a' : b.pass >= 90 ? '#005bc1' : b.pass >= 85 ? '#d97706' : '#9f403d';
              const bg = i % 2 === 0 ? '#fff' : '#fafbfc';
              return (
                <tr key={b.code} className="trow" style={{ background: bg, borderBottom: '1px solid rgba(171,183,183,.1)' }}>
                  <td style={{ padding: '8px 0' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ width: 3, height: 22, background: cgpaCol }} />
                      <div>
                        <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 10, fontWeight: 700, color: '#2b3437' }}>{b.code}</div>
                        <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 10, color: '#737c7f' }}>{b.name}</div>
                      </div>
                    </div>
                  </td>
                  <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                    <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, fontWeight: 600, color: '#2b3437' }}>{b.students}</span>
                  </td>
                  <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                    <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12, fontWeight: 700, color: cgpaCol }}>{b.cgpa}</span>
                  </td>
                  <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '2px 8px', background: `${passCol}18`, border: `1px solid ${passCol}30` }}>
                      <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, fontWeight: 700, color: passCol }}>{b.pass}%</span>
                    </div>
                  </td>
                  <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                    {b.backlogs > 0 ? (
                      <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, fontWeight: 700, color: b.backlogs > 15 ? '#9f403d' : '#d97706' }}>{b.backlogs}</span>
                    ) : (
                      <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: '#16a34a' }}>0</span>
                    )}
                  </td>
                  <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                    <span className="msf msfill" style={{ fontSize: 16, color: trendCol, fontFamily: "'Material Symbols Outlined'" }}>{trendIcon}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
      
    </div>
  );
}

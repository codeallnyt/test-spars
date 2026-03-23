import { useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useBranchAttainment } from '../../hooks/useAttainment';

const BRANCH_LABELS: Record<string, string> = {
  cse: 'Computer Science & Engineering',
  it: 'Information Technology',
  ee: 'Electrical Engineering',
  ece: 'Electronics & Communication',
};

const LEVEL_META = {
  0: {
    color: '#9f403d',
    bg: '#fee2e2',
    border: 'rgba(159,64,61,.18)',
    label: 'Not attained',
  },
  1: {
    color: '#d97706',
    bg: '#fef3c7',
    border: 'rgba(217,119,6,.18)',
    label: 'Needs attention',
  },
  2: {
    color: '#0077b6',
    bg: '#e0f2fe',
    border: 'rgba(0,119,182,.18)',
    label: 'Satisfactory',
  },
  3: {
    color: '#005bc1',
    bg: '#dbeafe',
    border: 'rgba(0,91,193,.18)',
    label: 'Outstanding',
  },
} as const;

type Level = keyof typeof LEVEL_META;

export default function COAttainmentOverviewPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const branchId = searchParams.get('branch') ?? 'cse';
  const semesterValue = searchParams.get('semester') ?? '5';
  const semesterNumber = Number(semesterValue) || 5;

  const { data, isLoading } = useBranchAttainment(branchId, semesterNumber);
  const subjects = data ?? [];

  const summary = useMemo(() => {
    const total = subjects.length;
    const avgLevel = total
      ? Number(
          (
            subjects.reduce((sum, subject) => sum + subject.overallLevel, 0) / total
          ).toFixed(1),
        )
      : 0;
    const attained = subjects.filter((subject) => subject.overallLevel >= 2).length;
    const watchlist = subjects.filter((subject) => subject.overallLevel <= 1).length;
    const best = subjects.reduce<(typeof subjects)[number] | null>(
      (current, subject) =>
        !current || subject.overallLevel > current.overallLevel ? subject : current,
      null,
    );

    return { total, avgLevel, attained, watchlist, best };
  }, [subjects]);

  const levelMix = useMemo(() => {
    return [0, 1, 2, 3].map((level) => ({
      level: level as Level,
      count: subjects.filter((subject) => subject.overallLevel === level).length,
    }));
  }, [subjects]);

  const setFilter = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  };

  if (isLoading) {
    return (
      <div
        style={{
          padding: 24,
          fontFamily: "'Space Grotesk', sans-serif",
          fontSize: 10,
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '.12em',
          color: '#737c7f',
        }}
      >
        Loading attainment overview...
      </div>
    );
  }

  return (
    <div
      style={{
        flex: 1,
        overflow: 'auto',
        padding: 24,
      }}
    >
      <style>{`
        .fi { animation: fi .2s ease both; }
        .s1 { animation-delay: .04s; }
        .s2 { animation-delay: .08s; }
        .s3 { animation-delay: .12s; }
        .cc { transition: transform .15s ease, box-shadow .15s ease, border-color .15s ease; }
        .cc:hover { transform: translateY(-2px); box-shadow: 0 8px 28px rgba(0, 91, 193, .08); }
        @keyframes fi { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
      `}</style>

      <div style={{ maxWidth: 1180, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div
          className="fi"
          style={{
            background: '#fff',
            border: '1px solid rgba(171,183,183,.2)',
            padding: '18px 20px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap',
            }}
          >
            <div>
              <div
                style={{
                  fontFamily: "'Space Grotesk', sans-serif",
                  fontSize: 9,
                  textTransform: 'uppercase',
                  letterSpacing: '.15em',
                  color: '#737c7f',
                  marginBottom: 4,
                }}
              >
                [ CO ATTAINMENT OVERVIEW ]
              </div>
              <div
                style={{
                  fontFamily: "'Inter', sans-serif",
                  fontSize: 13,
                  fontWeight: 700,
                  color: '#2b3437',
                }}
              >
                {BRANCH_LABELS[branchId] ?? branchId.toUpperCase()} · Semester {semesterNumber}
              </div>
              <div
                style={{
                  marginTop: 6,
                  fontFamily: "'Inter', sans-serif",
                  fontSize: 13,
                  color: '#737c7f',
                }}
              >
                Subject-level course outcome attainment with direct drill-down to detailed analysis.
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <select
                value={branchId}
                onChange={(event) => setFilter('branch', event.target.value)}
                style={{
                  padding: '7px 10px',
                  background: '#fff',
                  border: '1px solid rgba(171,179,183,.3)',
                  fontFamily: "'Space Grotesk', sans-serif",
                  fontSize: 10,
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '.1em',
                  color: '#586064',
                }}
              >
                <option value="cse">CSE</option>
                <option value="it">IT</option>
                <option value="ece">ECE</option>
                <option value="ee">EE</option>
              </select>

              <select
                value={String(semesterNumber)}
                onChange={(event) => setFilter('semester', event.target.value)}
                style={{
                  padding: '7px 10px',
                  background: '#fff',
                  border: '1px solid rgba(171,179,183,.3)',
                  fontFamily: "'Space Grotesk', sans-serif",
                  fontSize: 10,
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '.1em',
                  color: '#586064',
                }}
              >
                {['1', '5', '6', '7', '8'].map((value) => (
                  <option key={value} value={value}>
                    Semester {value}
                  </option>
                ))}
              </select>

              <button
                onClick={() => navigate(`/reports/semester/${branchId}/${semesterNumber}`)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '8px 12px',
                  background: '#0c0f10',
                  color: '#f7f7ff',
                  border: 'none',
                  cursor: 'pointer',
                  fontFamily: "'Space Grotesk', sans-serif",
                  fontSize: 9,
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '.15em',
                }}
              >
                <span className="msf" style={{ fontSize: 14 }}>leaderboard</span>
                Semester ranking
              </button>
            </div>
          </div>
        </div>

        <div
          className="fi s1"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: 12,
          }}
        >
          {[
            { label: 'Subjects tracked', value: summary.total, color: '#2b3437' },
            { label: 'Average level', value: summary.avgLevel.toFixed(1), color: '#005bc1' },
            { label: 'At level 2+', value: summary.attained, color: '#16a34a' },
            { label: 'Watchlist', value: summary.watchlist, color: '#d97706' },
          ].map((item) => (
            <div
              key={item.label}
              style={{
                background: '#fff',
                border: '1px solid rgba(171,183,183,.2)',
                padding: '14px 16px',
              }}
            >
              <div
                style={{
                  fontFamily: "'Space Grotesk', sans-serif",
                  fontSize: 8,
                  textTransform: 'uppercase',
                  letterSpacing: '.14em',
                  color: '#737c7f',
                  marginBottom: 8,
                }}
              >
                [ {item.label} ]
              </div>
              <div
                style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 22,
                  fontWeight: 700,
                  color: item.color,
                }}
              >
                {item.value}
              </div>
            </div>
          ))}
        </div>

        <div
          className="fi s2"
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 2fr) minmax(280px, 1fr)',
            gap: 16,
          }}
        >
          <div
            style={{
              background: '#fff',
              border: '1px solid rgba(171,183,183,.2)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                padding: '12px 18px',
                background: '#f1f4f6',
                borderBottom: '1px solid rgba(171,183,183,.12)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <span
                style={{
                  fontFamily: "'Space Grotesk', sans-serif",
                  fontSize: 10,
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '.14em',
                  color: '#2b3437',
                }}
              >
                [ SUBJECT SNAPSHOT ]
              </span>
              <span
                style={{
                  fontFamily: "'Space Grotesk', sans-serif",
                  fontSize: 9,
                  textTransform: 'uppercase',
                  letterSpacing: '.12em',
                  color: '#737c7f',
                }}
              >
                branch + semester view
              </span>
            </div>

            <div style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 14 }}>
              {subjects.map((subject) => {
                const tone = LEVEL_META[subject.overallLevel as Level];
                const pct = Math.round((subject.overallLevel / 3) * 100);
                return (
                  <button
                    key={subject.offeringId}
                    onClick={() => navigate(`/analysis/co-attainment/${subject.offeringId}`)}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'minmax(0, 1.5fr) auto minmax(100px, 1fr) 60px',
                      gap: 16,
                      alignItems: 'center',
                      width: '100%',
                      padding: '12px 0',
                      background: 'transparent',
                      border: 'none',
                      borderBottom: '1px solid rgba(171,183,183,.12)',
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <div>
                      <div
                        style={{
                          fontFamily: "'JetBrains Mono', monospace",
                          fontSize: 12,
                          fontWeight: 700,
                          color: '#005bc1',
                          marginBottom: 4,
                        }}
                      >
                        {subject.subjectCode}
                      </div>
                      <div
                        style={{
                          fontFamily: "'Inter', sans-serif",
                          fontSize: 13,
                          fontWeight: 700,
                          color: '#2b3437',
                        }}
                      >
                        {subject.subjectName}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 4 }}>
                      {[subject.co1Level, subject.co2Level, subject.co3Level, subject.co4Level, subject.co5Level].map((lvl, idx) => {
                        const coTone = LEVEL_META[lvl as Level];
                        return (
                          <div key={idx} style={{ width: 24, height: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', background: coTone.bg, border: `1px solid ${coTone.border}` }}>
                            <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, fontWeight: 700, color: coTone.color }}>{lvl}</span>
                          </div>
                        );
                      })}
                    </div>

                    <div>
                      <div
                        style={{
                          height: 6,
                          background: '#e5edf0',
                          overflow: 'hidden',
                          marginBottom: 6,
                        }}
                      >
                        <div style={{ width: `${pct}%`, height: '100%', background: tone.color }} />
                      </div>
                      <div
                        style={{
                          fontFamily: "'Space Grotesk', sans-serif",
                          fontSize: 8,
                          textTransform: 'uppercase',
                          letterSpacing: '.1em',
                          color: '#737c7f',
                        }}
                      >
                        {tone.label}
                      </div>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <div
                        style={{
                          fontFamily: "'JetBrains Mono', monospace",
                          fontSize: 18,
                          fontWeight: 700,
                          color: tone.color,
                        }}
                      >
                        L{subject.overallLevel}
                      </div>
                    </div>
                  </button>
                );
              })}

              {subjects.length === 0 ? (
                <div
                  style={{
                    padding: '14px 0',
                    fontFamily: "'Inter', sans-serif",
                    fontSize: 13,
                    color: '#586064',
                  }}
                >
                  No attainment rows are available for this branch and semester yet.
                </div>
              ) : null}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div
              style={{
                background: '#fff',
                border: '1px solid rgba(171,183,183,.2)',
                padding: '16px 18px',
              }}
            >
              <div
                style={{
                  fontFamily: "'Space Grotesk', sans-serif",
                  fontSize: 9,
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '.14em',
                  color: '#2b3437',
                  marginBottom: 12,
                }}
              >
                [ LEVEL MIX ]
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {levelMix.map((item) => {
                  const tone = LEVEL_META[item.level];
                  const pct = summary.total ? Math.round((item.count / summary.total) * 100) : 0;
                  return (
                    <div key={item.level}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginBottom: 5,
                        }}
                      >
                        <span
                          style={{
                            fontFamily: "'Space Grotesk', sans-serif",
                            fontSize: 9,
                            fontWeight: 700,
                            textTransform: 'uppercase',
                            letterSpacing: '.1em',
                            color: tone.color,
                          }}
                        >
                          Level {item.level}
                        </span>
                        <span
                          style={{
                            fontFamily: "'JetBrains Mono', monospace",
                            fontSize: 11,
                            color: '#586064',
                          }}
                        >
                          {item.count}
                        </span>
                      </div>
                      <div style={{ height: 8, background: '#eef2f4', overflow: 'hidden' }}>
                        <div style={{ width: `${pct}%`, height: '100%', background: tone.color }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div
              style={{
                background: '#fff',
                border: '1px solid rgba(171,183,183,.2)',
                padding: '16px 18px',
              }}
            >
              <div
                style={{
                  fontFamily: "'Space Grotesk', sans-serif",
                  fontSize: 9,
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '.14em',
                  color: '#2b3437',
                  marginBottom: 12,
                }}
              >
                [ TOP SUBJECT ]
              </div>
              {summary.best ? (
                <>
                  <div
                    style={{
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: 13,
                      fontWeight: 700,
                      color: '#005bc1',
                      marginBottom: 6,
                    }}
                  >
                    {summary.best.subjectCode}
                  </div>
                  <div
                    style={{
                      fontFamily: "'Inter', sans-serif",
                      fontSize: 14,
                      fontWeight: 700,
                      color: '#2b3437',
                      marginBottom: 8,
                    }}
                  >
                    {summary.best.subjectName}
                  </div>
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      background: LEVEL_META[summary.best.overallLevel as Level].bg,
                      border: `1px solid ${LEVEL_META[summary.best.overallLevel as Level].border}`,
                      padding: '6px 8px',
                      marginBottom: 10,
                    }}
                  >
                    <span
                      style={{
                        fontFamily: "'JetBrains Mono', monospace",
                        fontSize: 12,
                        fontWeight: 700,
                        color: LEVEL_META[summary.best.overallLevel as Level].color,
                      }}
                    >
                      L{summary.best.overallLevel}
                    </span>
                    <span
                      style={{
                        fontFamily: "'Space Grotesk', sans-serif",
                        fontSize: 8,
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '.1em',
                        color: LEVEL_META[summary.best.overallLevel as Level].color,
                      }}
                    >
                      {LEVEL_META[summary.best.overallLevel as Level].label}
                    </span>
                  </div>
                  <div
                    style={{
                      fontFamily: "'Inter', sans-serif",
                      fontSize: 12,
                      color: '#586064',
                      lineHeight: 1.6,
                    }}
                  >
                    This subject currently leads the branch-semester slice and is the strongest drill-down candidate for detailed review.
                  </div>
                </>
              ) : (
                <div
                  style={{
                    fontFamily: "'Inter', sans-serif",
                    fontSize: 13,
                    color: '#586064',
                  }}
                >
                  No subject summary is available yet.
                </div>
              )}
            </div>
          </div>
        </div>

        <div
          className="fi s3"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: 14,
          }}
        >
          {subjects.map((subject) => {
            const levels = [
              subject.co1Level,
              subject.co2Level,
              subject.co3Level,
              subject.co4Level,
              subject.co5Level,
            ];
            const tone = LEVEL_META[subject.overallLevel as Level];

            return (
              <div
                key={subject.offeringId}
                className="cc"
                style={{
                  background: '#fff',
                  border: '1px solid rgba(171,183,183,.2)',
                  overflow: 'hidden',
                }}
              >
                <div style={{ height: 3, background: tone.color }} />
                <div style={{ padding: '16px 16px 14px', display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: 12,
                      alignItems: 'flex-start',
                    }}
                  >
                    <div>
                      <div
                        style={{
                          fontFamily: "'JetBrains Mono', monospace",
                          fontSize: 12,
                          fontWeight: 700,
                          color: '#005bc1',
                          marginBottom: 4,
                        }}
                      >
                        {subject.subjectCode}
                      </div>
                      <div
                        style={{
                          fontFamily: "'Inter', sans-serif",
                          fontSize: 15,
                          fontWeight: 700,
                          color: '#2b3437',
                          lineHeight: 1.35,
                        }}
                      >
                        {subject.subjectName}
                      </div>
                    </div>

                    <div
                      style={{
                        background: tone.bg,
                        border: `1px solid ${tone.border}`,
                        padding: '6px 8px',
                        minWidth: 82,
                        textAlign: 'center',
                      }}
                    >
                      <div
                        style={{
                          fontFamily: "'JetBrains Mono', monospace",
                          fontSize: 18,
                          fontWeight: 700,
                          color: tone.color,
                          lineHeight: 1,
                        }}
                      >
                        {subject.overallLevel}
                      </div>
                      <div
                        style={{
                          fontFamily: "'Space Grotesk', sans-serif",
                          fontSize: 7,
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          letterSpacing: '.1em',
                          color: tone.color,
                          marginTop: 3,
                        }}
                      >
                        Overall
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      fontFamily: "'Space Grotesk', sans-serif",
                      fontSize: 8,
                      textTransform: 'uppercase',
                      letterSpacing: '.12em',
                      color: '#737c7f',
                    }}
                  >
                    {BRANCH_LABELS[subject.branchId] ?? subject.branchId.toUpperCase()} / Semester {subject.semesterNumber}
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
                      gap: 8,
                    }}
                  >
                    {levels.map((level, index) => {
                      const coTone = LEVEL_META[level as Level];
                      return (
                        <div
                          key={`${subject.offeringId}-co-${index + 1}`}
                          style={{
                            background: coTone.bg,
                            border: `1px solid ${coTone.border}`,
                            padding: '8px 6px',
                            textAlign: 'center',
                          }}
                        >
                          <div
                            style={{
                              fontFamily: "'Space Grotesk', sans-serif",
                              fontSize: 7,
                              textTransform: 'uppercase',
                              letterSpacing: '.1em',
                              color: '#737c7f',
                              marginBottom: 4,
                            }}
                          >
                            CO{index + 1}
                          </div>
                          <div
                            style={{
                              fontFamily: "'JetBrains Mono', monospace",
                              fontSize: 14,
                              fontWeight: 700,
                              color: coTone.color,
                            }}
                          >
                            {level}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <button
                    onClick={() => navigate(`/analysis/co-attainment/${subject.offeringId}`)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                      padding: '8px 10px',
                      background: '#0c0f10',
                      border: 'none',
                      cursor: 'pointer',
                      fontFamily: "'Space Grotesk', sans-serif",
                      fontSize: 8,
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: '.12em',
                      color: '#f7f7ff',
                    }}
                  >
                    <span className="msf" style={{ fontSize: 13 }}>open_in_new</span>
                    Open detailed analysis
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

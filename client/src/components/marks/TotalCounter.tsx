// TotalCounter — sticky total/max display for exam setup.
export default function TotalCounter({ total, max }: { total: number; max: number }) {
  const over = total > max;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 14px', background: over ? '#fee2e2' : '#f0f4ff', border: `1px solid ${over ? 'rgba(159,64,61,.3)' : 'rgba(0,91,193,.15)'}`, borderRadius: '.125rem' }}>
      <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.12em', color: over ? '#9f403d' : '#737c7f' }}>Total</span>
      <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 13, fontWeight: 700, color: over ? '#9f403d' : '#2b3437' }}>{total} / {max}</span>
    </div>
  );
}

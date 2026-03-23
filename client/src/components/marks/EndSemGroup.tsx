import type { ReactNode } from 'react';
// EndSemGroup — Q2-Q5 group with "attempt 2 of 3" rule display.
export default function EndSemGroup({ groupNumber, children }: { groupNumber: number; children: ReactNode }) {
  return (
    <div style={{ marginBottom: 14, padding: 12, border: '1px solid rgba(171,179,183,.2)', borderRadius: '.125rem' }}>
      <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 8, textTransform: 'uppercase', letterSpacing: '.14em', color: '#737c7f', marginBottom: 8 }}>Group {groupNumber}</div>
      {children}
    </div>
  );
}

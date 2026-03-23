import type { ReactNode } from 'react';
// SectionBlock — Section A / B wrapper with label.
export default function SectionBlock({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div style={{ marginBottom: 20 }}>
      <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.14em', color: '#737c7f', marginBottom: 10 }}>[ {label.toUpperCase()} ]</div>
      {children}
    </div>
  );
}

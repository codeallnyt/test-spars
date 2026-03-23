import type { CSSProperties, ReactNode } from 'react';

interface StatCardProps {
  label: string;       // UPPERCASE Section label
  value: ReactNode;    // Large JetsBrains Mono value
  detail?: string;     // Small grey description text below
  accentColor?: string;// Left border accent color
  className?: string;
  style?: CSSProperties;
}

/**
 * Dashboard StatCard with metric typography and animated hover state.
 * @see SPARS_DESIGN_SKILL §6.6
 */
export default function StatCard({
  label,
  value,
  detail,
  accentColor = '#005bc1',
  className,
  style
}: StatCardProps) {
  return (
    <div
      className={className}
      style={{
        background: '#fff',
        border: '1px solid rgba(171,183,183,.2)',
        padding: '18px 20px',
        position: 'relative',
        overflow: 'hidden',
        transition: 'box-shadow .15s, transform .15s',
        borderRadius: '.125rem',
        cursor: 'default',
        ...style
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.boxShadow = '0 4px 20px rgba(0,91,193,.07)';
        e.currentTarget.style.transform = 'translateY(-1px)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.boxShadow = 'none';
        e.currentTarget.style.transform = 'none';
      }}
    >
      <div style={{ position: 'absolute', top: 0, left: 0, width: 3, height: '100%', background: accentColor }} />
      
      <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 8, textTransform: 'uppercase', letterSpacing: '.14em', color: '#737c7f', marginBottom: 8 }}>
        {label}
      </div>
      
      <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 28, fontWeight: 700, color: '#2b3437', lineHeight: 1 }}>
        {value}
      </div>
      
      {detail && (
        <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, color: '#586064', marginTop: 6 }}>
          {detail}
        </div>
      )}
    </div>
  );
}

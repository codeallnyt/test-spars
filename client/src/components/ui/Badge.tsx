interface BadgeProps {
  type?: 'status' | 'cgpa' | 'level' | 'backlog';
  value?: number | null;    // CGPA / level number / backlog count
  active?: boolean;         // for status badge
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}

const levelColors: Record<number, { bg: string; color: string }> = {
  3: { bg: '#dbeafe', color: '#005bc1' },
  2: { bg: '#e0f2fe', color: '#0077b6' },
  1: { bg: '#fef3c7', color: '#d97706' },
  0: { bg: '#fee2e2', color: '#9f403d' },
};

function cgpaColor(v: number) {
  if (v >= 8) return '#005bc1';
  if (v >= 7) return '#0077b6';
  if (v >= 6) return '#586064';
  return '#9f403d';
}

/**
 * SPARS Badges: Status, CGPA, Attainment Level, and Backlog variants.
 * @see SPARS_DESIGN_SKILL §6.8
 */
export default function Badge({ type = 'status', value, active = true, className, style, children }: BadgeProps) {
  
  if (type === 'cgpa' && value != null) {
    const c = cgpaColor(value);
    return (
      <span className={className} style={{ padding: '2px 8px', border: `1px solid ${c}30`, background: `${c}18`, fontFamily: "'JetBrains Mono', monospace", fontSize: 11, fontWeight: 700, color: c, borderRadius: '.125rem', ...style }}>
        {value.toFixed(2)}
      </span>
    );
  }
  
  if (type === 'level' && value != null) {
    const { bg, color } = levelColors[value] ?? levelColors[0];
    return (
      <span className={className} style={{ padding: '2px 8px', background: bg, fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.1em', color, borderRadius: '.125rem', ...style }}>
        L{value}
      </span>
    );
  }
  
  if (type === 'backlog' && value != null) {
    return (
      <span className={className} style={{ width: 20, height: 20, background: '#fee2e2', color: '#9f403d', fontFamily: "'JetBrains Mono', monospace", fontSize: 10, fontWeight: 900, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: '.125rem', ...style }}>
        {value}
      </span>
    );
  }

  // Default: active/inactive status
  const c = active ? '#16a34a' : '#9f403d';
  return (
    <span className={className} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, color: c, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.1em', ...style }}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: c }} />
      {children ?? (active ? 'Active' : 'Inactive')}
    </span>
  );
}

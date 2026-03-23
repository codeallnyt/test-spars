interface ChipProps {
  label: string;
  color?: string;  // dot + text color
  bg?: string;
  className?: string;
  style?: React.CSSProperties;
}

/** 
 * Status chip — dot + uppercase label
 * @see SPARS_DESIGN_SKILL §6.8 
 */
export default function Chip({ label, color = '#005bc1', bg = '#dbeafe', className, style }: ChipProps) {
  return (
    <div
      className={className}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 5,
        padding: '5px 10px', background: bg, border: `1px solid ${color}30`,
        borderRadius: '.125rem', ...style
      }}
    >
      <div style={{ width: 5, height: 5, borderRadius: '50%', background: color }} />
      <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.1em', color }}>
        {label}
      </span>
    </div>
  );
}

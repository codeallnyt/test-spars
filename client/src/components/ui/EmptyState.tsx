import type { CSSProperties, ReactNode } from 'react';

interface EmptyStateProps {
  icon: string;         // Material Symbols Outlined icon name
  label: string;        // Uppercase label
  description?: string; // Inter description
  action?: ReactNode;   // Optional button slot
  className?: string;
  style?: CSSProperties;
}

/**
 * Standard Empty State container.
 * @see SPARS_DESIGN_SKILL §11
 */
export default function EmptyState({ icon, label, description, action, className, style }: EmptyStateProps) {
  return (
    <div
      className={className}
      style={{
        padding: '48px 60px',
        textAlign: 'center',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        ...style
      }}
    >
      <span
        className="msf"
        style={{
          fontSize: 40,
          color: '#dbe4e7',
          fontFamily: "'Material Symbols Outlined'",
          fontVariationSettings: "'FILL' 0, 'wght' 300, 'GRAD' 0, 'opsz' 24"
        }}
      >
        {icon}
      </span>
      
      <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 11, textTransform: 'uppercase', letterSpacing: '.12em', color: '#abb3b7', fontWeight: 700 }}>
        [ {label.toUpperCase()} ]
      </div>
      
      {description && (
        <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 12, color: '#abb3b7', maxWidth: 300 }}>
          {description}
        </div>
      )}

      {action && (
        <div style={{ marginTop: 12 }}>
          {action}
        </div>
      )}
    </div>
  );
}

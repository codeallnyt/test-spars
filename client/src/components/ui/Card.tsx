import type { ReactNode, CSSProperties } from 'react';

interface CardProps {
  label?: string;            // Header label (e.g., [ SECTION LABEL ])
  actionLabel?: string;      // Header action text (e.g., ALL ->)
  onAction?: () => void;     // Header action click handler
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}

/**
 * Standard SPARS UI Card.
 * @see SPARS_DESIGN_SKILL §6.5
 */
export default function Card({ label, actionLabel, onAction, children, className, style }: CardProps) {
  return (
    <div
      className={className}
      style={{
        background: '#fff',
        border: '1px solid rgba(171,183,183,.2)',
        padding: 18,
        borderRadius: '.125rem',
        ...style
      }}
    >
      {(label || actionLabel) && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          {label && (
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
              [ {label.toUpperCase()} ]
            </span>
          )}
          {actionLabel && (
            <span
              onClick={onAction}
              style={{
                fontFamily: "'Space Grotesk', sans-serif",
                fontSize: 9,
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '.1em',
                color: '#005bc1',
                cursor: 'pointer',
              }}
            >
              {actionLabel}
            </span>
          )}
        </div>
      )}
      {children}
    </div>
  );
}

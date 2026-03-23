import type { ButtonHTMLAttributes } from 'react';
import Spinner from './Spinner';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost' | 'blue' | 'danger' | 'text';
  icon?: string;
  loading?: boolean;
}

/**
 * SPARS Standard Button
 * @see SPARS_DESIGN_SKILL §6.4
 */
export default function Button({
  variant = 'primary',
  icon,
  loading,
  className,
  style,
  children,
  ...props
}: ButtonProps) {
  let bg = 'transparent';
  let color = '#586064';
  let border = 'none';
  let fontWeight = 700;

  if (variant === 'primary') {
    bg = '#0c0f10';
    color = '#f7f7ff';
  } else if (variant === 'ghost') {
    border = '1px solid rgba(171,179,183,.35)';
  } else if (variant === 'blue') {
    bg = '#005bc1';
    color = '#fff';
  } else if (variant === 'danger') {
    border = '1px solid rgba(159,64,61,.3)';
    color = '#9f403d';
  } else if (variant === 'text') {
    color = '#005bc1';
  }

  return (
    <button
      className={className}
      disabled={loading || props.disabled}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        padding: variant === 'text' ? 0 : '7px 14px',
        background: bg,
        color: color,
        border: border,
        borderRadius: '.125rem',
        cursor: (loading || props.disabled) ? 'not-allowed' : 'pointer',
        opacity: (loading || props.disabled) ? 0.6 : 1,
        fontFamily: "'Space Grotesk', sans-serif",
        fontSize: 9,
        fontWeight: fontWeight,
        textTransform: 'uppercase',
        letterSpacing: variant === 'text' ? '.1em' : '.15em',
        transition: 'transform .1s, opacity .12s',
        ...style,
      }}
      onMouseDown={(e) => {
        if (!loading && !props.disabled && variant !== 'text') {
          e.currentTarget.style.transform = 'scale(0.98)';
        }
      }}
      onMouseUp={(e) => {
        if (!loading && !props.disabled && variant !== 'text') {
          e.currentTarget.style.transform = 'none';
        }
      }}
      onMouseLeave={(e) => {
        if (!loading && !props.disabled && variant !== 'text') {
          e.currentTarget.style.transform = 'none';
        }
      }}
      {...props}
    >
      {loading ? (
        <Spinner size={14} color={variant === 'primary' || variant === 'blue' ? '#fff' : color} />
      ) : icon ? (
        <span
          className="msf"
          style={{
            fontFamily: "'Material Symbols Outlined'",
            fontVariationSettings: "'FILL' 0, 'wght' 300, 'GRAD' 0, 'opsz' 24",
            fontSize: 14,
            lineHeight: 1,
          }}
        >
          {icon}
        </span>
      ) : null}
      {children}
    </button>
  );
}

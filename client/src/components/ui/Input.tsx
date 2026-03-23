import { forwardRef, useState } from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: string;
}

/**
 * Form Input — bracketed label, focus ring, error shake
 * @see SPARS_DESIGN_SKILL §6.12
 */
const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, icon, className, style, type, onFocus, onBlur, ...props }, ref) => {
    const [focused, setFocused] = useState(false);

    return (
      <div className={className} style={{ width: '100%', ...style }}>
        {label && (
          <div
            style={{
              fontFamily: "'Space Grotesk', sans-serif",
              fontSize: 9,
              textTransform: 'uppercase',
              letterSpacing: '.12em',
              color: error ? '#9f403d' : '#737c7f',
              marginBottom: 5,
              fontWeight: 700,
            }}
          >
            [ {label.toUpperCase()} ]
          </div>
        )}

        <div style={{ position: 'relative' }}>
          {icon && (
            <span
              className="msf"
              style={{
                fontFamily: "'Material Symbols Outlined'",
                position: 'absolute',
                left: 12,
                top: '50%',
                transform: 'translateY(-50%)',
                fontSize: 16,
                color: '#abb3b7',
                pointerEvents: 'none',
              }}
            >
              {icon}
            </span>
          )}

          <input
            ref={ref}
            type={type}
            onFocus={(e) => {
              setFocused(true);
              onFocus && onFocus(e);
            }}
            onBlur={(e) => {
              setFocused(false);
              onBlur && onBlur(e);
            }}
            style={{
              width: '100%',
              padding: '9px 12px',
              paddingLeft: icon ? 36 : 12,
              background: '#fff',
              border: `1px solid ${error ? '#9f403d' : focused ? '#005bc1' : 'rgba(171,179,183,.3)'}`,
              fontFamily: type === 'number' ? "'JetBrains Mono', monospace" : "'Inter', sans-serif",
              fontSize: 12,
              color: '#2b3437',
              borderRadius: '.125rem',
              outline: 'none',
              boxShadow: error ? '0 0 0 3px rgba(159,64,61,.07)' : focused ? '0 0 0 3px rgba(0,91,193,.07)' : 'none',
              transition: 'border-color .12s, box-shadow .12s',
              // hide spinners for number
              MozAppearance: type === 'number' ? 'textfield' : undefined,
              boxSizing: 'border-box',
            }}
            {...props}
          />
          {type === 'number' && (
            <style>{`
              input[type=number]::-webkit-inner-spin-button, 
              input[type=number]::-webkit-outer-spin-button { 
                -webkit-appearance: none; margin: 0; 
              }
            `}</style>
          )}
          {error && (
            <style>{`
              @keyframes shake {
                0%, 100% { transform: translateX(0); }
                25% { transform: translateX(-4px); }
                75% { transform: translateX(4px); }
              }
            `}</style>
          )}
        </div>

        {error && (
          <div
            style={{
              fontFamily: "'Inter', sans-serif",
              fontSize: 11,
              color: '#9f403d',
              marginTop: 4,
              animation: 'shake 0.3s cubic-bezier(.36,.07,.19,.97) both',
            }}
          >
            {error}
          </div>
        )}
      </div>
    );
  }
);
Input.displayName = 'Input';
export default Input;

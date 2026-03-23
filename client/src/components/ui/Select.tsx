import { forwardRef, useState } from 'react';

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  icon?: string;
  options: { label: string; value: string | number }[];
}

/**
 * Form Select — bracketed label, focus ring, error shake
 * @see SPARS_DESIGN_SKILL §6.12
 */
const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, icon, className, style, options, onFocus, onBlur, ...props }, ref) => {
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
                zIndex: 1,
              }}
            >
              {icon}
            </span>
          )}

          <select
            ref={ref}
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
              paddingRight: 32,
              background: '#fff',
              border: `1px solid ${error ? '#9f403d' : focused ? '#005bc1' : 'rgba(171,179,183,.3)'}`,
              fontFamily: "'Inter', sans-serif",
              fontSize: 12,
              color: '#2b3437',
              borderRadius: '.125rem',
              outline: 'none',
              boxShadow: error ? '0 0 0 3px rgba(159,64,61,.07)' : focused ? '0 0 0 3px rgba(0,91,193,.07)' : 'none',
              transition: 'border-color .12s, box-shadow .12s',
              cursor: 'pointer',
              appearance: 'none',
              boxSizing: 'border-box',
            }}
            {...props}
          >
            <option value="" disabled hidden>
              Select...
            </option>
            {options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          {/* Custom Dropdown Chevron */}
          <span
            className="msf"
            style={{
              fontFamily: "'Material Symbols Outlined'",
              position: 'absolute',
              right: 10,
              top: '50%',
              transform: 'translateY(-50%)',
              fontSize: 18,
              color: '#737c7f',
              pointerEvents: 'none',
            }}
          >
            expand_more
          </span>
        </div>

        {error && (
          <div
            style={{
              fontFamily: "'Inter', sans-serif",
              fontSize: 11,
              color: '#9f403d',
              marginTop: 4,
            }}
          >
            {error}
          </div>
        )}
      </div>
    );
  }
);
Select.displayName = 'Select';
export default Select;

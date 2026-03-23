import React, { forwardRef } from 'react';

export interface MarkInputProps {
  value: number | null;
  maxMarks: number;
  onChange: (val: number | null) => void;
  onTab?: () => void;
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  disabled?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const MarkInput = forwardRef<HTMLInputElement, MarkInputProps>(
  ({ value, maxMarks, onChange, onTab, onKeyDown, disabled = false, size = 'md' }, ref) => {
    const isErr = value !== null && value > maxMarks;

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const valStr = e.target.value;
      if (valStr === '') {
        onChange(null);
        return;
      }
      const v = parseFloat(valStr);
      if (!isNaN(v)) {
        if (v < 0) return;
        onChange(v);
      }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Tab' && onTab) {
        e.preventDefault();
        onTab();
      }
      if (onKeyDown) {
        onKeyDown(e);
      }
    };

    const sizeStyles = {
      sm: { width: 50, fontSize: 13, padding: '4px' },
      md: { width: 68, fontSize: 14, padding: '6px 4px' },
      lg: { width: '100%', fontSize: 18, padding: '10px 6px' }
    };

    return (
      <input
        ref={ref}
        type="number"
        step="0.5"
        min="0"
        max={maxMarks}
        placeholder="—"
        disabled={disabled}
        value={value === null ? '' : value}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        style={{
          ...sizeStyles[size],
          background: isErr ? '#fff7f6' : '#fff',
          border: `1px solid ${isErr ? '#9f403d' : 'rgba(171,179,183,.4)'}`,
          textAlign: 'center',
          fontFamily: "'JetBrains Mono', monospace",
          fontWeight: 700,
          color: isErr ? '#9f403d' : '#2b3437',
          borderRadius: '.125rem',
          outline: 'none',
          transition: 'all .12s'
        }}
        onFocus={(e) => {
          if (!isErr) {
            e.target.style.borderColor = '#005bc1';
            e.target.style.boxShadow = '0 0 0 2px rgba(0,91,193,.08)';
          }
        }}
        onBlur={(e) => {
          if (!isErr) {
            e.target.style.borderColor = 'rgba(171,179,183,.4)';
            e.target.style.boxShadow = 'none';
          }
        }}
      />
    );
  }
);
MarkInput.displayName = 'MarkInput';
export default MarkInput;

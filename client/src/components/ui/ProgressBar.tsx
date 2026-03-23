import { useEffect, useRef, useState } from 'react';

interface ProgressBarProps {
  value: number;   // 0–100
  color?: string;
  height?: number; // px, default 4
  className?: string;
  style?: React.CSSProperties;
}

/**
 * ProgressBar — animated fill (triggers 150ms after render).
 * @see SPARS_DESIGN_SKILL §6.9
 */
export default function ProgressBar({ value, color = '#005bc1', height = 4, className, style }: ProgressBarProps) {
  const [width, setWidth] = useState(0);

  useEffect(() => {
    // Delay slightly so the CSS transition takes effect after initial mount
    const t = setTimeout(() => {
      setWidth(Math.min(100, Math.max(0, value)));
    }, 150);
    return () => clearTimeout(t);
  }, [value]);

  return (
    <div className={className} style={{ height, background: '#f1f4f6', overflow: 'hidden', borderRadius: 2, ...style }}>
      <div
        style={{
          height: '100%',
          width: `${width}%`,
          background: color,
          transition: 'width .6s cubic-bezier(.4,0,.2,1)'
        }}
      />
    </div>
  );
}

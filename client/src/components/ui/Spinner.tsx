export default function Spinner({ size = 16, color = '#005bc1', thickness = 2, className, style }: { size?: number, color?: string, thickness?: number, className?: string, style?: React.CSSProperties }) {
  return (
    <div
      className={className}
      style={{
        width: size,
        height: size,
        border: `${thickness}px solid ${color}30`,
        borderTopColor: color,
        borderRadius: '50%',
        animation: 'spin .8s linear infinite',
        ...style
      }}
    >
      <style>{`
        @keyframes spin {
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

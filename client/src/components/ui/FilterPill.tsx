interface FilterPillProps {
  label: string;
  active?: boolean;
  onClick?: () => void;
}

export default function FilterPill({ label, active = false, onClick }: FilterPillProps) {
  return (
    <button
      onClick={onClick}
      style={{
        padding: '5px 12px', borderRadius: '.125rem', cursor: 'pointer',
        fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, fontWeight: 700,
        textTransform: 'uppercase', letterSpacing: '.1em',
        background: active ? '#dbeafe' : 'transparent',
        color: active ? '#005bc1' : '#737c7f',
        border: active ? '1px solid rgba(0,91,193,.2)' : '1px solid rgba(171,179,183,.35)',
        transition: 'all .12s',
      }}
    >
      {label}
    </button>
  );
}

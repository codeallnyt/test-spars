/** COButtons — segmented CO1-CO5 toggle buttons for question CO assignment. TODO: implement */
type COOption = { id: string; label: string };

export default function COButtons({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (co: string) => void;
  options?: COOption[];
}) {
  const cos = options?.length
    ? options.map((co) => co.label)
    : ['CO1', 'CO2', 'CO3', 'CO4', 'CO5'];

  const selectedLabel =
    options?.find((co) => co.id === value)?.label ?? value;

  return (
    <div style={{ display: 'flex', gap: 4 }}>
      {cos.map((co) => (
        <button key={co} onClick={() => onChange(co)} style={{ padding: '4px 8px', fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.1em', border: '1px solid rgba(171,179,183,.35)', background: selectedLabel === co ? '#005bc1' : 'transparent', color: selectedLabel === co ? '#fff' : '#737c7f', borderRadius: '.125rem', cursor: 'pointer' }}>{co}</button>
      ))}
    </div>
  );
}

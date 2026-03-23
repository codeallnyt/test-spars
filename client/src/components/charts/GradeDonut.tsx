import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';

interface GradeDonutProps {
  data: Array<{ g: string; pct: number; col: string }>;
  totalLabel: string;
  totalSub: string;
}

export default function GradeDonut({ data, totalLabel, totalSub }: GradeDonutProps) {
  const formatTooltip = (
    value: unknown,
    _name?: string | number,
    props?: { payload?: { g?: string } }
  ): [string, string] => {
    const numericValue = Array.isArray(value) ? value[0] : value;
    const pct = typeof numericValue === 'number' ? numericValue : Number(numericValue ?? 0);
    return [`${pct}%`, `Grade ${props?.payload?.g ?? ''}`];
  };

  return (
    <div style={{ width: 110, height: 110, position: 'relative' }}>
      {/* Center Label overlaid manually to ensure perfect centering matching prototype */}
      <div 
        style={{ 
          position: 'absolute', 
          top: 0, left: 0, right: 0, bottom: 0, 
          display: 'flex', 
          flexDirection: 'column', 
          alignItems: 'center', 
          justifyContent: 'center',
          pointerEvents: 'none'
        }}
      >
        <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 13, fontWeight: 700, color: '#2b3437', lineHeight: 1, marginTop: 4 }}>
          {totalLabel}
        </span>
        <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 7, color: '#737c7f', letterSpacing: 1, marginTop: 2 }}>
          {totalSub}
        </span>
      </div>

      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            innerRadius={36}
            outerRadius={50}
            paddingAngle={2}
            dataKey="pct"
            stroke="none"
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.col} />
            ))}
          </Pie>
          <Tooltip 
            contentStyle={{ 
              borderRadius: '.125rem', 
              border: '1px solid rgba(171,179,183,.2)',
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: 10,
              boxShadow: '0 4px 12px rgba(0,0,0,0.05)'
            }}
            formatter={formatTooltip}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

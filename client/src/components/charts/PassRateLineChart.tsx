import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

interface PassRateLineChartProps {
  data: Array<{ sem: number; rate: number }>;
}

export default function PassRateLineChart({ data }: PassRateLineChartProps) {
  const formatTooltip = (value: unknown) => {
    const numericValue = Array.isArray(value) ? value[0] : value;
    const rate = typeof numericValue === 'number' ? numericValue : Number(numericValue ?? 0);
    return [`${rate}%`, 'Pass Rate'] as const;
  };

  return (
    <div style={{ width: '100%', height: 160 }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
        >
          <defs>
            <linearGradient id="colorRate" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#005bc1" stopOpacity={0.15}/>
              <stop offset="95%" stopColor="#005bc1" stopOpacity={0.01}/>
            </linearGradient>
          </defs>
          <XAxis 
            dataKey="sem" 
            tickFormatter={(val) => `S${val}`}
            axisLine={false} 
            tickLine={false} 
            tick={{ 
              fill: '#737c7f', 
              fontSize: 8, 
              fontFamily: "'Space Grotesk', sans-serif", 
              fontWeight: 700 
            }} 
            dy={8}
          />
          <YAxis 
            domain={[80, 100]} 
            axisLine={false} 
            tickLine={false} 
            tickFormatter={(val) => `${val}%`}
            tick={{ 
              fill: '#abb3b7', 
              fontSize: 9, 
              fontFamily: "'JetBrains Mono', monospace" 
            }} 
          />
          <CartesianGrid vertical={false} stroke="rgba(171,179,183,.2)" strokeDasharray="3 3" />
          <Tooltip 
            contentStyle={{ 
              borderRadius: '.125rem', 
              border: '1px solid rgba(171,179,183,.2)',
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: 11,
              fontWeight: 700,
              boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
              color: '#005bc1'
            }}
            formatter={formatTooltip}
            labelFormatter={(label) => `Semester ${label}`}
          />
          <Area 
            type="monotone" 
            dataKey="rate" 
            stroke="#005bc1" 
            strokeWidth={2}
            fillOpacity={1} 
            fill="url(#colorRate)" 
            dot={{ r: 3.5, strokeWidth: 2, fill: '#fff', stroke: '#005bc1' }}
            activeDot={{ r: 5, fill: '#005bc1', stroke: '#fff', strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

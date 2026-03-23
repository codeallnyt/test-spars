import { BarChart, Bar, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

interface CGPABarChartProps {
  data: Array<{ code: string; cgpa: number }>;
}

export default function CGPABarChart({ data }: CGPABarChartProps) {
  // SPARS color logic for CGPA
  const getColor = (cgpa: number) => {
    if (cgpa >= 8) return '#005bc1';
    if (cgpa >= 7.5) return '#0077b6';
    if (cgpa >= 7) return '#0096c7';
    return '#586064';
  };

  return (
    <div style={{ width: '100%', height: 280 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 0, right: 30, left: 10, bottom: 0 }}
          barSize={18}
        >
          <XAxis type="number" domain={[0, 10]} hide />
          <YAxis
            type="category"
            dataKey="code"
            axisLine={false}
            tickLine={false}
            tick={{
              fill: '#005bc1',
              fontSize: 9,
              fontFamily: "'Space Grotesk', sans-serif",
              fontWeight: 700,
            }}
            width={60}
          />
          <Tooltip 
            cursor={{ fill: 'transparent' }}
            contentStyle={{ 
              borderRadius: '.125rem', 
              border: '1px solid rgba(171,179,183,.2)',
              fontFamily: "'Space Grotesk', sans-serif",
              fontSize: 10,
              boxShadow: '0 4px 12px rgba(0,0,0,0.05)'
            }}
          />
          <Bar dataKey="cgpa" background={{ fill: '#f1f4f6' }} radius={[0, 2, 2, 0]}>
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={getColor(entry.cgpa)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

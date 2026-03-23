import type { ExamQuestion } from '../../types/marks';
// QuestionRow — label + max + CO selector + delete button. TODO: full implementation.
export default function QuestionRow({ question, onDelete }: { question: ExamQuestion; onDelete?: () => void }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 0', borderBottom: '1px solid rgba(171,179,183,.1)' }}>
      <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12, color: '#2b3437', minWidth: 40 }}>{question.label}</span>
      <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, color: '#737c7f', textTransform: 'uppercase' }}>CO: {question.coId}</span>
      <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: '#586064' }}>max {question.maxMarks}</span>
      {onDelete && <button onClick={onDelete} style={{ marginLeft: 'auto', border: 'none', background: 'transparent', color: '#9f403d', cursor: 'pointer', fontSize: 16 }}>×</button>}
    </div>
  );
}

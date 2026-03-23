export const BRANCH_COLORS: Record<string, { bg: string; fg: string }> = {
  CSE:   { bg: '#dbeafe', fg: '#005bc1' },
  IT:    { bg: '#e0f2fe', fg: '#0077b6' },
  EE:    { bg: '#f0f4f8', fg: '#586064' },
  ECE:   { bg: '#ecfeff', fg: '#00b4d8' },
  CIVIL: { bg: '#f1f4f6', fg: '#586064' },
  MECH:  { bg: '#f1f4f6', fg: '#586064' },
  BT:    { bg: '#f0fdf4', fg: '#16a34a' },
  TEXT:  { bg: '#fefce8', fg: '#d97706' },
};

export const STATUS_STYLES = {
  'PENDING SETUP': { bg: '#fff8f0', fg: '#c55a11', bd: 'rgba(217,119,6,.2)' },
  'IN PROGRESS':   { bg: '#dbeafe', fg: '#005bc1', bd: 'rgba(0,91,193,.2)' },
  'COMPLETE':      { bg: '#dcfce7', fg: '#16a34a', bd: 'rgba(22,163,74,.2)' },
  'LOCKED':        { bg: '#1e2329', fg: '#fff',    bd: 'rgba(30,35,41,.2)' },
  'MARKS ONLY':    { bg: '#f1f4f6', fg: '#586064', bd: 'rgba(171,183,183,.2)' },
} as const;

import { NavLink } from 'react-router-dom';
import { COMP_KEYS, COMP_LABELS, type SubjectComponent } from '../../constants/marks';

interface CompTabStripProps {
  offeringId: string;
  activeComp: SubjectComponent;
  baseRoute: string; // e.g., '/offerings/:id/marks/speed/'
  getHref?: (component: SubjectComponent, offeringId: string, baseRoute: string) => string;
  children?: React.ReactNode;
}

export default function CompTabStrip({ offeringId, activeComp, baseRoute, getHref, children }: CompTabStripProps) {
  return (
    <div style={{ height: 44, borderBottom: '1px solid rgba(171,179,183,.15)', display: 'flex', alignItems: 'center', padding: '0 20px', overflowX: 'auto' }}>
      <div style={{ display: 'flex', gap: 24, margin: '0 auto', maxWidth: 1100, width: '100%' }}>
        {COMP_KEYS.map((ck) => {
          const isActive = ck === activeComp;
          const href = getHref
            ? getHref(ck, offeringId, baseRoute)
            : `${baseRoute.replace(':id', offeringId)}${ck}`;
          return (
            <NavLink
              key={ck}
              to={href}
              style={{
                fontFamily: "'Space Grotesk', sans-serif",
                fontSize: 11,
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '.12em',
                textDecoration: 'none',
                color: isActive ? '#005bc1' : '#737c7f',
                padding: '14px 0',
                borderBottom: `2px solid ${isActive ? '#005bc1' : 'transparent'}`,
                transition: 'all .12s',
                whiteSpace: 'nowrap'
              }}
            >
              {COMP_LABELS[ck]}
            </NavLink>
          );
        })}
      </div>
      {children && (
        <div style={{ flexShrink: 0, marginLeft: 24, display: 'flex', alignItems: 'center' }}>
          {children}
        </div>
      )}
    </div>
  );
}

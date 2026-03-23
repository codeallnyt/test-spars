import { useLocation, Link, useNavigate } from 'react-router-dom';

/**
 * Builds breadcrumbs based on current route.
 * Format: SPARS  ›  SECTION  ›  CURRENT
 * Uses Space Grotesk 9px uppercase per SPARS_DESIGN_SKILL §11.
 */
export default function Breadcrumb({ backArrow = false }: { backArrow?: boolean }) {
  const location = useLocation();
  const navigate = useNavigate();
  const path = location.pathname;

  // Split and filter empty segments
  const segments = path.split('/').filter(Boolean);

  const offeringId = segments[1] ?? '';
  const marksComponent = segments[3] ?? '';
  const marksMode = segments[4] ?? '';
  const setupComponent = segments[3] ?? '';

  const titleCase = (value: string) =>
    value
      .split('-')
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');

  // Map segments to readable names (simplified for scaffold)
  const getSegmentName = (seg: string) => {
    const map: Record<string, string> = {
      dashboard: 'Dashboard',
      students: 'Student Records',
      offerings: 'Course Offerings',
      setup: 'Exam Setup',
      marks: 'Marks Entry',
      spreadsheet: 'Spreadsheet',
      analysis: 'Analysis',
      'co-attainment': 'CO Attainment',
      reports: 'Reports',
      semester: 'Semester Ranking',
      branch: 'Branch Report',
      admin: 'Admin Portal',
      programs: 'Programs & Branches',
      subjects: 'Subject Library',
      users: 'Faculty Management',
      upload: 'Bulk Upload',
      settings: 'Config',
      mid: 'MID',
      quiz: 'QUIZ',
      asn: 'ASSIGN',
      att: 'ATTEND',
      end: 'END SEM',
      'student-card': 'STUDENT-CARD',
      'question-first': 'QUESTION-FIRST',
      speed: 'SPEED',
    };
    // If it's a UUID/ID, we ideally map it to a name in a real app,
    // but here we just truncate or say 'Details'
    if (seg.length > 15) return 'Details';
    return map[seg] || seg;
  };
  const offeringsCrumbs = () => {
    // /offerings
    if (segments.length === 1) {
      return [{ name: 'Course Offerings', path: '/offerings', isLast: true }];
    }

    // /offerings/:id/setup/:component
    if (segments[2] === 'setup') {
      return [
        { name: 'Course Offerings', path: '/offerings', isLast: false },
        { name: 'Exam Setup', path: `/offerings/${offeringId}/setup/mid`, isLast: !setupComponent },
        ...(setupComponent
          ? [{ name: getSegmentName(setupComponent), path: `/offerings/${offeringId}/setup/${setupComponent}`, isLast: true }]
          : []),
      ];
    }

    // /offerings/:id/marks/:component[/mode]
    if (segments[2] === 'marks') {
      // Mode chooser should be exactly: Course Offerings > Marks Entry
      if (!marksMode) {
        return [
          { name: 'Course Offerings', path: '/offerings', isLast: false },
          { name: 'Marks Entry', path: `/offerings/${offeringId}/marks/${marksComponent || 'mid'}`, isLast: true },
        ];
      }

      return [
        { name: 'Course Offerings', path: '/offerings', isLast: false },
        { name: 'Marks Entry', path: `/offerings/${offeringId}/marks/${marksComponent}`, isLast: false },
        { name: getSegmentName(marksComponent), path: `/offerings/${offeringId}/marks/${marksComponent}`, isLast: false },
        { name: getSegmentName(marksMode), path: path, isLast: true },
      ];
    }

    // /offerings/:id/spreadsheet
    if (segments[2] === 'spreadsheet') {
      return [
        { name: 'Course Offerings', path: '/offerings', isLast: false },
        { name: 'Spreadsheet', path: `/offerings/${offeringId}/spreadsheet`, isLast: true },
      ];
    }

    return [
      { name: 'Course Offerings', path: '/offerings', isLast: false },
      { name: titleCase(segments[2] ?? 'Details'), path: path, isLast: true },
    ];
  };

  const crumbs =
    segments[0] === 'offerings'
      ? offeringsCrumbs()
      : segments.map((seg, idx) => ({
          name: getSegmentName(seg),
          path: '/' + segments.slice(0, idx + 1).join('/'),
          isLast: idx === segments.length - 1,
        }));

  const textStyle = {
    fontFamily: "'Space Grotesk', sans-serif",
    fontSize: 9,
    textTransform: 'uppercase' as const,
    letterSpacing: '.14em',
  };

  const chevron = (
    <span style={{ fontFamily: "'Material Symbols Outlined'", fontSize: 10, color: '#abb3b7', margin: '0 8px' }}>
      chevron_right
    </span>
  );

  return (
    <div style={{ display: 'flex', alignItems: 'center' }}>
      {backArrow && (
        <button
          onClick={() => navigate(-1)}
          style={{
            background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center',
            color: '#737c7f', padding: 0, marginRight: 16,
          }}
        >
          <span style={{ fontFamily: "'Material Symbols Outlined'", fontSize: 20 }}>arrow_back</span>
        </button>
      )}



      {/* Segments */}
      {crumbs.map((crumb, idx) => (
        <span key={crumb.path} style={{ display: 'flex', alignItems: 'center' }}>
          {crumb.isLast ? (
            <span style={{ ...textStyle, color: '#2b3437', fontWeight: 700 }}>{crumb.name}</span>
          ) : (
            <Link to={crumb.path} style={{ ...textStyle, color: '#737c7f', textDecoration: 'none', fontWeight: 600 }}>
              {crumb.name}
            </Link>
          )}
          {!crumb.isLast && chevron}
        </span>
      ))}
    </div>
  );
}

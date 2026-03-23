import Button from './Button';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Smart Pagination controls
 */
export default function Pagination({ currentPage, totalPages, onPageChange, className, style }: PaginationProps) {
  if (totalPages <= 1) return null;

  // Render a smart list of pages with ellipses
  const getPages = () => {
    const pages: (number | string)[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      if (currentPage <= 4) {
        pages.push(1, 2, 3, 4, 5, '...', totalPages);
      } else if (currentPage >= totalPages - 3) {
        pages.push(1, '...', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
      } else {
        pages.push(1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages);
      }
    }
    return pages;
  };

  return (
    <div className={className} style={{ display: 'flex', alignItems: 'center', gap: 6, ...style }}>
      <Button
        variant="ghost"
        disabled={currentPage === 1}
        onClick={() => onPageChange(currentPage - 1)}
        style={{ padding: '4px 8px', borderColor: 'transparent' }}
      >
        <span className="msf" style={{ fontSize: 16 }}>chevron_left</span>
      </Button>

      {getPages().map((p, i) => (
        p === '...' ? (
          <span key={`ell-${i}`} style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 10, color: '#abb3b7', padding: '0 4px' }}>
            ...
          </span>
        ) : (
          <Button
            key={`page-${p}`}
            variant={currentPage === p ? 'primary' : 'ghost'}
            onClick={() => onPageChange(p as number)}
            style={{ 
              padding: '6px 10px', 
              minWidth: 28, 
              border: currentPage === p ? undefined : '1px solid rgba(171,179,183,.2)' 
            }}
          >
            {p}
          </Button>
        )
      ))}

      <Button
        variant="ghost"
        disabled={currentPage === totalPages}
        onClick={() => onPageChange(currentPage + 1)}
        style={{ padding: '4px 8px', borderColor: 'transparent' }}
      >
        <span className="msf" style={{ fontSize: 16 }}>chevron_right</span>
      </Button>
    </div>
  );
}

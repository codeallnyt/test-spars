import { format, parseISO } from 'date-fns';

/**
 * Format a marks value for display.
 * null  → "—"  (not entered)
 * 0     → "0"  (valid zero)
 */
export function formatMarks(value: number | null): string {
  return value === null ? '—' : String(value);
}

/**
 * Format CGPA to 2 decimal places.
 * null → "—"
 */
export function formatCGPA(value: number | null): string {
  return value === null ? '—' : value.toFixed(2);
}

/**
 * Format an ISO date string to "DD MMM YYYY" (e.g. "20 Mar 2026").
 */
export function formatDate(iso: string): string {
  try {
    return format(parseISO(iso), 'dd MMM yyyy');
  } catch {
    return iso;
  }
}

/**
 * Format an ISO date string to "MMM YYYY" — used for semester/academic year labels.
 */
export function formatMonthYear(iso: string): string {
  try {
    return format(parseISO(iso), 'MMM yyyy');
  } catch {
    return iso;
  }
}

/**
 * Get student initials (first + last word, max 2 chars).
 */
export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

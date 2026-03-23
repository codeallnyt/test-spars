import { Outlet } from 'react-router-dom';
import Header from './Header';

/**
 * Focused Layout for Exam Setup and Marks Entry.
 * No sidebar. Includes a back arrow in the header.
 */
export default function FocusedLayout() {
  return (
    <div className="engineering-grid" style={{ display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden', background: '#f8f9fa' }}>
      <Header backArrow={true} />
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        <Outlet />
      </div>
    </div>
  );
}

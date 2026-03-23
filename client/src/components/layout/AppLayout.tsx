import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';

/**
 * Main Layout — Full-width Header at top, sidebar + content area below.
 */
export default function AppLayout() {
  const [isPinned, setIsPinned] = useState(true);
  const [isHovered, setIsHovered] = useState(false);

  const sidebarVisible = isPinned || isHovered;

  return (
    <div
      className="engineering-grid"
      style={{ display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden', background: '#f8f9fa' }}
    >
      {/* Header — full width at top */}
      <Header />

      {/* Body row: sidebar + content */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden', position: 'relative' }}>

        {/* Sidebar placeholder pushes content when pinned */}
        <div style={{ width: isPinned ? 220 : 0, flexShrink: 0, transition: 'width 0.3s cubic-bezier(0.4, 0, 0.2, 1)' }} />

        {/* Invisible hover trigger when sidebar is unpinned */}
        {!isPinned && !isHovered && (
          <div
            onMouseEnter={() => setIsHovered(true)}
            style={{ position: 'absolute', top: 0, left: 0, bottom: 0, width: 20, zIndex: 99, cursor: 'pointer' }}
          />
        )}

        {/* Actual Sidebar */}
        <div
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: 0,
            width: 220,
            transform: `translateX(${sidebarVisible ? '0' : '-220px'})`,
            transition: 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.3s ease',
            zIndex: 100,
            boxShadow: (!isPinned && isHovered) ? '4px 0 24px rgba(0,0,0,0.1)' : 'none',
          }}
        >
          <Sidebar isPinned={isPinned} onTogglePin={() => setIsPinned(!isPinned)} />
        </div>

        {/* Main scrollable content */}
        <main style={{ flex: 1, overflow: 'auto', padding: '24px', backgroundImage: 'linear-gradient(to right, rgba(171,179,183,.07) 1px, transparent 1px), linear-gradient(to bottom, rgba(171,179,183,.07) 1px, transparent 1px)', backgroundSize: '20px 20px' }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}

import type { CSSProperties, ReactNode } from 'react';
import { useEffect, useRef } from 'react';

interface ModalProps {
  open?: boolean;
  isOpen?: boolean;
  onClose: () => void;
  title: string;
  label?: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
  style?: CSSProperties;
  width?: number | string;
  noPadding?: boolean;
}

/**
 * Modal — backdrop + box with header and footer slots.
 * @see SPARS_DESIGN_SKILL §6.11
 */
export default function Modal({
  open,
  isOpen,
  onClose,
  title,
  label,
  subtitle,
  children,
  footer,
  className,
  style,
  width,
  noPadding = false,
}: ModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);
  const visible = open ?? isOpen ?? false;
  const modalLabel = label ?? subtitle;

  useEffect(() => {
    if (visible) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      style={{
        position: 'fixed', inset: 0,
        background: 'rgba(0,0,0,.3)',
        zIndex: 100,
        display: 'flex', alignItems: 'center', justifyContent: 'center'
      }}
    >
      <div
        ref={modalRef}
        className={className}
        style={{
          background: '#fff',
          border: '1px solid rgba(171,179,183,.25)',
          width: width ?? 480, maxWidth: '90vw',
          maxHeight: '90vh', display: 'flex', flexDirection: 'column',
          boxShadow: '0 12px 40px rgba(0,0,0,.15)',
          borderRadius: '.125rem',
          animation: 'fi .15s ease both',
          ...style
        }}
      >
        <div style={{ padding: '20px 24px', borderBottom: '1px solid rgba(171,179,183,.15)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <div>
            {modalLabel && (
              <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.15em', color: '#737c7f', marginBottom: 4 }}>
                {modalLabel}
              </div>
            )}
            <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 14, fontWeight: 700, color: '#2b3437', lineHeight: 1.2 }}>
              {title}
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              color: '#737c7f', display: 'flex', padding: 4, borderRadius: 2
            }}
          >
            <span className="msf" style={{ fontSize: 20 }}>close</span>
          </button>
        </div>
        
        <div style={{ padding: noPadding ? 0 : '20px 24px', overflowY: 'auto' }}>
          {children}
        </div>
        
        {footer && (
          <div style={{ padding: '16px 24px', borderTop: '1px solid rgba(171,179,183,.15)', display: 'flex', gap: 8, justifyContent: 'flex-end', flexShrink: 0 }}>
            {footer}
          </div>
        )}
        
        <style>{`
          @keyframes fi { 0% { opacity: 0; transform: translateY(5px); } 100% { opacity: 1; transform: none; } }
        `}</style>
      </div>
    </div>
  );
}

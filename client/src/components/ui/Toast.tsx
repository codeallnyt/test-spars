import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';

interface ToastItem { id: number; message: string; type: 'info' | 'success' | 'error'; label?: string }

interface ToastContextValue {
  toast: (msg: string, label?: string) => void;
  success: (msg: string, label?: string) => void;
  error: (msg: string, label?: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

let _id = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const push = useCallback((message: string, type: ToastItem['type'], label?: string) => {
    const id = ++_id;
    setItems((prev) => [...prev, { id, message, type, label }]);
    setTimeout(() => {
      setItems((prev) => prev.filter((t) => t.id !== id));
    }, 2800);
  }, []);

  return (
    <ToastContext.Provider
      value={{
        toast: (m, l) => push(m, 'info', l),
        success: (m, l) => push(m, 'success', l),
        error: (m, l) => push(m, 'error', l),
      }}
    >
      {children}
      <div
        id="toast-wrap"
        style={{
          position: 'fixed', bottom: 20, right: 20, zIndex: 200,
          display: 'flex', flexDirection: 'column', gap: 6, pointerEvents: 'none'
        }}
      >
        {items.map((t) => {
          let bg = '#0c0f10';
          let icon = 'info';
          if (t.type === 'success') { bg = '#16a34a'; icon = 'check_circle'; }
          if (t.type === 'error') { bg = '#9f403d'; icon = 'error'; }

          return (
            <div
              key={t.id}
              style={{
                background: bg, color: '#f7f7ff', padding: '10px 16px',
                display: 'flex', alignItems: 'center', gap: 8,
                fontFamily: "'Space Grotesk', sans-serif", fontSize: 10,
                fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.12em',
                borderRadius: '.125rem', boxShadow: '0 4px 16px rgba(0,0,0,.2)',
                animation: 'toast-fi .15s ease both'
              }}
            >
              <span className="msf" style={{ fontVariationSettings: "'FILL' 1, 'wght' 400, 'GRAD' 0, 'opsz' 24", fontSize: 14 }}>
                {icon}
              </span>
              <span>
                {t.label ? <span style={{ opacity: 0.7, marginRight: 4 }}>[{t.label}]</span> : null}
                {t.message}
              </span>
            </div>
          );
        })}
        <style>{`
          @keyframes toast-fi { 0% { opacity: 0; transform: translateY(5px); } 100% { opacity: 1; transform: none; } }
        `}</style>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}

import { ReactNode } from 'react';

export function PageContainer({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`flex-1 flex flex-col overflow-hidden bg-surface ${className}`} style={{ height: '100%' }}>
      {children}
    </div>
  );
}

export function PageHeader({ 
  title, 
  subtitle, 
  actions, 
  children,
  className = ''
}: { 
  title: ReactNode; 
  subtitle?: ReactNode; 
  actions?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`shrink-0 bg-surface-white border-b border-[rgba(171,183,183,0.18)] px-6 py-3.5 flex items-center justify-between z-10 relative ${className}`}>
      <div>
        {subtitle && (
          <div className="font-label text-xs font-bold uppercase tracking-widest text-outline mb-1 block">
            {subtitle}
          </div>
        )}
        <h1 className="font-sans text-2xl font-bold text-on-surface m-0 leading-tight">
          {title}
        </h1>
        {children}
      </div>
      {actions && (
        <div className="flex gap-2 items-center">
          {actions}
        </div>
      )}
    </div>
  );
}

export function PageFilterBar({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`shrink-0 bg-surface-white border-b border-[rgba(171,183,183,0.15)] px-6 py-2.5 flex items-center gap-2 flex-wrap ${className}`}>
      {children}
    </div>
  );
}

export function PageContent({ children, className = '', noPadding = true }: { children: ReactNode; className?: string; noPadding?: boolean }) {
  return (
    <div className={`flex-1 overflow-auto bg-surface-white ${!noPadding ? 'p-6' : 'p-0'} ${className}`}>
      {children}
    </div>
  );
}

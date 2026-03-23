import { useEffect, type ReactNode } from 'react';
import { authApi } from '../../api/auth';
import { useAuthStore } from '../../store/authStore';

let bootstrapPromise: Promise<void> | null = null;

async function restoreSession() {
  const store = useAuthStore.getState();

  try {
    const refreshResponse = await authApi.refresh();
    const accessToken = refreshResponse.data.accessToken;

    if (!accessToken) {
      throw new Error('Refresh did not return an access token.');
    }

    store.setToken(accessToken);

    const meResponse = await authApi.me();
    store.setAuth(meResponse.data, accessToken);
  } catch {
    store.clearAuth();
  } finally {
    store.finishBootstrap();
  }
}

function ensureBootstrap() {
  if (!bootstrapPromise) {
    bootstrapPromise = restoreSession().finally(() => {
      bootstrapPromise = null;
    });
  }

  return bootstrapPromise;
}

interface AuthBootstrapProps {
  children: ReactNode;
}

export default function AuthBootstrap({ children }: AuthBootstrapProps) {
  const isBootstrapped = useAuthStore((state) => state.isBootstrapped);
  const isBootstrapping = useAuthStore((state) => state.isBootstrapping);
  const startBootstrap = useAuthStore((state) => state.startBootstrap);

  useEffect(() => {
    if (isBootstrapped || isBootstrapping) {
      return;
    }

    startBootstrap();
    void ensureBootstrap();
  }, [isBootstrapped, isBootstrapping, startBootstrap]);

  if (!isBootstrapped) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#f8f9fa',
          backgroundImage:
            'linear-gradient(to right, rgba(171,179,183,.07) 1px, transparent 1px), linear-gradient(to bottom, rgba(171,179,183,.07) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              width: 26,
              height: 26,
              border: '2px solid rgba(0,91,193,.18)',
              borderTopColor: '#005bc1',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite',
            }}
          />
          <div
            style={{
              fontFamily: "'Space Grotesk', sans-serif",
              fontSize: 9,
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '.14em',
              color: '#737c7f',
            }}
          >
            Restoring session...
          </div>
          <style>{`@keyframes spin { 100% { transform: rotate(360deg); } }`}</style>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

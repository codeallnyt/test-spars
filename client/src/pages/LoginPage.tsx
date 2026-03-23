import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authApi } from '../api/auth';
import { useAuthStore } from '../store/authStore';

/**
 * SPARS Login Page
 * Ported exactly from html pages/01_login.html
 */
export default function LoginPage() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);
  const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:4000/api/v1';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || success) return;

    setError(null);
    setLoading(true);

    try {
      const { data } = await authApi.login({ email, password });
      
      setLoading(false);
      setSuccess(true);
      setAuth(data.user, data.accessToken);
      
      setTimeout(() => {
        if (data.user.mustChangePassword) {
          navigate('/change-password', { replace: true });
        } else {
          navigate('/dashboard', { replace: true });
        }
      }, 1000);
    } catch (err: any) {
      setLoading(false);
      if (!err.response) {
        setError(`API request failed at ${apiBaseUrl}. Check that the backend is running and CORS allows this frontend origin.`);
      } else if (err.response?.status === 401) {
        setError('Invalid email or password.');
      } else {
        setError(err.response?.data?.message || 'An error occurred. Please try again.');
      }
    }
  };

  return (
    <div
      style={{
        fontFamily: "'Inter', sans-serif",
        background: '#f8f9fa',
        color: '#2b3437',
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px 16px',
        backgroundImage: `
          linear-gradient(to right, rgba(171,179,183,.07) 1px, transparent 1px),
          linear-gradient(to bottom, rgba(171,179,183,.07) 1px, transparent 1px)
        `,
        backgroundSize: '20px 20px',
      }}
    >
      <div
        className="fi"
        style={{
          width: '100%',
          maxWidth: 400,
          background: '#fff',
          border: '1px solid rgba(171,179,183,.2)',
          padding: '40px 36px',
          borderRadius: '.125rem',
          // Note: Responsive padding logic via inline media queries is tricky in standard React.
          // Using a style block for the fi/shake/responsive rules below.
        }}
      >
        <style>{`
          .field-input {
            width: 100%;
            background: #fff;
            border: 1px solid rgba(171,179,183,.3);
            padding: 11px 14px;
            font-family: 'Inter', sans-serif;
            font-size: 13px;
            color: #2b3437;
            border-radius: .125rem;
            outline: none;
            transition: border-color .12s, box-shadow .12s;
          }
          .field-input:focus { border-color: #005bc1; box-shadow: 0 0 0 3px rgba(0,91,193,.07); }
          .field-input::placeholder { color: #abb3b7; }
          .field-input.has-error { border-color: #9f403d; box-shadow: 0 0 0 3px rgba(159,64,61,.07); }
          
          .btn-primary {
            width: 100%;
            padding: 12px;
            background: #0c0f10;
            color: #f7f7ff;
            border: none;
            cursor: pointer;
            border-radius: .125rem;
            font-family: 'Space Grotesk', sans-serif;
            font-size: 10px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: .18em;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            transition: background .12s, transform .1s;
          }
          .btn-primary:hover:not(:disabled) { background: #1e2329; }
          .btn-primary:active:not(:disabled) { transform: scale(.99); }
          .btn-primary:disabled { cursor: not-allowed; }
            
          @keyframes shake {
            0%, 100% { transform: translateX(0); }
            20%, 60% { transform: translateX(-4px); }
            40%, 80% { transform: translateX(4px); }
          }
          .shake { animation: shake .3s ease; }
          
          .fi { animation: fi .22s ease both; }
          @keyframes fi {
            from { opacity: 0; transform: translateY(6px); }
            to { opacity: 1; transform: none; }
          }
          
          @media (max-width: 480px) {
            .fi { padding: 28px 20px !important; }
          }
        `}</style>

        {/* Wordmark */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 32 }}>
          <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 20, fontWeight: 700, color: '#0c0f10', letterSpacing: '-.3px' }}>
            SPARS
          </span>
          <div style={{ width: 1, height: 16, background: 'rgba(171,179,183,.4)' }} />
          <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.18em', color: '#abb3b7', fontWeight: 600 }}>
            OUTR
          </span>
        </div>

        {/* Heading */}
        <div style={{ marginBottom: 28 }}>
          <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.18em', color: '#737c7f', marginBottom: 6 }}>
            [ SIGN IN ]
          </div>
          <h1 style={{ fontFamily: "'Inter', sans-serif", fontSize: 18, fontWeight: 800, color: '#2b3437', letterSpacing: '-.3px', lineHeight: 1.2, margin: 0 }}>
            Access your portal
          </h1>
          <p style={{ fontFamily: "'Inter', sans-serif", fontSize: 12, color: '#737c7f', margin: '4px 0 0 0' }}>
            Use your OUTR faculty or admin credentials.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          
          {/* Email */}
          <div>
            <label style={{ display: 'block', fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.14em', color: '#737c7f', marginBottom: 6, fontWeight: 600 }}>
              [ EMAIL ADDRESS ]
            </label>
            <input
              id="email"
              type="email"
              className="field-input"
              placeholder="name@outr.ac.in"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          {/* Password */}
          <div>
            <label style={{ display: 'block', fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.14em', color: '#737c7f', marginBottom: 6, fontWeight: 600 }}>
              [ PASSWORD ]
            </label>
            <div style={{ position: 'relative' }}>
              <input
                id="password"
                type={showPwd ? "text" : "password"}
                className={`field-input ${error ? 'has-error shake' : ''}`}
                placeholder="••••••••"
                autoComplete="current-password"
                required
                style={{ paddingRight: 42 }}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPwd(!showPwd)}
                style={{
                  position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
                  background: 'transparent', border: 'none', cursor: 'pointer', padding: 0,
                  display: 'flex', alignItems: 'center'
                }}
              >
                <span className="msf" style={{ fontSize: 18, color: '#abb3b7', fontVariationSettings: "'FILL' 0, 'wght' 300, 'GRAD' 0, 'opsz' 24", fontFamily: "'Material Symbols Outlined'" }}>
                  {showPwd ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div style={{ display: 'flex', padding: '10px 12px', background: '#fff5f5', border: '1px solid rgba(159,64,61,.25)', alignItems: 'center', gap: 8, borderRadius: '.125rem' }}>
              <span className="msf" style={{ fontSize: 15, color: '#9f403d', flexShrink: 0, fontVariationSettings: "'FILL' 0, 'wght' 300, 'GRAD' 0, 'opsz' 24", fontFamily: "'Material Symbols Outlined'" }}>error</span>
              <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em', color: '#9f403d' }}>
                {error}
              </span>
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            className="btn-primary"
            disabled={loading || success}
            style={{ 
              marginTop: 4, 
              background: success ? '#16a34a' : (loading ? '#586064' : undefined) 
            }}
          >
            <span>
              {success ? 'REDIRECTING...' : loading ? 'SIGNING IN...' : 'SIGN IN'}
            </span>
            <span className="msf" style={{ fontSize: 16, color: 'rgba(247,247,255,.6)', fontVariationSettings: "'FILL' 0, 'wght' 300, 'GRAD' 0, 'opsz' 24", fontFamily: "'Material Symbols Outlined'" }}>
              {success ? 'check' : loading ? 'hourglass_empty' : 'arrow_forward'}
            </span>
          </button>
        </form>

        {/* Divider */}
        <div style={{ margin: '24px 0 20px', display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ flex: 1, height: 1, background: 'rgba(171,179,183,.2)' }} />
          <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 8, textTransform: 'uppercase', letterSpacing: '.14em', color: '#abb3b7' }}>
            ROLE
          </span>
          <div style={{ flex: 1, height: 1, background: 'rgba(171,179,183,.2)' }} />
        </div>

        {/* Role chips */}
        <div style={{ display: 'flex', gap: 8 }}>
          <div style={{ flex: 1, padding: '8px 10px', background: '#f8f9fa', border: '1px solid rgba(171,179,183,.2)', textAlign: 'center', borderRadius: '.125rem' }}>
            <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.1em', color: '#2b3437', marginBottom: 2 }}>ADMIN</div>
            <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 10, color: '#737c7f' }}>Full access</div>
          </div>
          <div style={{ flex: 1, padding: '8px 10px', background: '#f8f9fa', border: '1px solid rgba(171,179,183,.2)', textAlign: 'center', borderRadius: '.125rem' }}>
            <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.1em', color: '#2b3437', marginBottom: 2 }}>FACULTY</div>
            <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 10, color: '#737c7f' }}>Assigned subjects</div>
          </div>
        </div>

        {/* Help */}
        <div style={{ marginTop: 24, textAlign: 'center' }}>
          <button
            style={{
              background: 'transparent', border: 'none', cursor: 'pointer',
              fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase',
              letterSpacing: '.12em', color: '#abb3b7', display: 'inline-flex', alignItems: 'center', gap: 5,
              transition: 'color .12s'
            }}
            onMouseOver={(e) => e.currentTarget.style.color = '#005bc1'}
            onMouseOut={(e) => e.currentTarget.style.color = '#abb3b7'}
          >
            <span className="msf" style={{ fontSize: 13, fontVariationSettings: "'FILL' 0, 'wght' 300, 'GRAD' 0, 'opsz' 24", fontFamily: "'Material Symbols Outlined'" }}>help_outline</span>
            CONTACT IT SUPPORT
          </button>
        </div>

      </div>
    </div>
  );
}

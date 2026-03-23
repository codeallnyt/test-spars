import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authApi } from '../api/auth';
import { useAuthStore } from '../store/authStore';
import { useToast } from '../components/ui/Toast';

export default function ChangePasswordPage() {
  const navigate = useNavigate();
  const { user, accessToken, setAuth } = useAuthStore();
  const { toast } = useToast();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorContext, setErrorContext] = useState<'current' | 'new' | 'confirm' | 'server' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;

    setErrorContext(null);
    setErrorMsg(null);

    if (!currentPassword || !newPassword || !confirmPassword) {
      setErrorContext('current');
      setErrorMsg('All fields are required');
      return;
    }

    if (newPassword.length < 8) {
      setErrorContext('new');
      setErrorMsg('Password must be at least 8 characters');
      return;
    }

    if (newPassword === currentPassword) {
      setErrorContext('new');
      setErrorMsg('New password must be different from current');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorContext('confirm');
      setErrorMsg('Passwords do not match');
      return;
    }

    setLoading(true);

    try {
      await authApi.changePassword({ currentPassword, newPassword });
      
      if (user && accessToken) {
        setAuth({ ...user, mustChangePassword: false }, accessToken);
      }
      
      toast('Password updated successfully', 'success');
      navigate('/dashboard', { replace: true });
    } catch (err: any) {
      setLoading(false);
      setErrorContext('server');
      setErrorMsg(err.response?.data?.message || 'An error occurred. Please try again.');
    }
  };

  const renderError = (context: string) => {
    if (errorContext !== context) return null;
    return (
      <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
        <span className="msf" style={{ fontSize: 13, color: '#9f403d', fontVariationSettings: "'FILL' 0, 'wght' 300, 'GRAD' 0, 'opsz' 24", fontFamily: "'Material Symbols Outlined'" }}>error</span>
        <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em', color: '#9f403d' }}>
          {errorMsg}
        </span>
      </div>
    );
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
        }}
      >
        <style>{`
          .field-input { width: 100%; background: #fff; border: 1px solid rgba(171,179,183,.3); padding: 11px 14px; font-family: 'Inter', sans-serif; font-size: 13px; color: #2b3437; border-radius: .125rem; outline: none; transition: border-color .12s, box-shadow .12s; }
          .field-input:focus { border-color: #005bc1; box-shadow: 0 0 0 3px rgba(0,91,193,.07); }
          .field-input.has-error { border-color: #9f403d; box-shadow: 0 0 0 3px rgba(159,64,61,.07); }
          .btn-primary { width: 100%; padding: 12px; background: #0c0f10; color: #f7f7ff; border: none; cursor: pointer; border-radius: .125rem; font-family: 'Space Grotesk', sans-serif; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .18em; display: flex; align-items: center; justify-content: center; gap: 8px; transition: background .12s, transform .1s; }
          .btn-primary:hover:not(:disabled) { background: #1e2329; }
          .btn-primary:disabled { cursor: not-allowed; opacity: 0.7; }
          @keyframes shake { 0%, 100% { transform: translateX(0); } 20%, 60% { transform: translateX(-4px); } 40%, 80% { transform: translateX(4px); } }
          .shake { animation: shake .3s ease; }
          .fi { animation: fi .22s ease both; }
          @keyframes fi { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
          .pw-toggle { position: absolute; right: 12px; top: 50%; transform: translateY(-50%); background: transparent; border: none; cursor: pointer; padding: 0; display: flex; alignItems: center; }
        `}</style>

        <div style={{ marginBottom: 28 }}>
          <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.18em', color: '#737c7f', marginBottom: 6 }}>
            [ CHANGE PASSWORD ]
          </div>
          <h1 style={{ fontFamily: "'Inter', sans-serif", fontSize: 18, fontWeight: 800, color: '#2b3437', letterSpacing: '-.3px', lineHeight: 1.2, margin: 0 }}>
            Set your new password
          </h1>
          <p style={{ fontFamily: "'Inter', sans-serif", fontSize: 12, color: '#737c7f', margin: '4px 0 0 0' }}>
            You are using a temporary password. Please set a new one to continue.
          </p>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          
          <div>
            <label style={{ display: 'block', fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.14em', color: '#737c7f', marginBottom: 6, fontWeight: 600 }}>
              [ CURRENT PASSWORD ]
            </label>
            <div style={{ position: 'relative' }}>
              <input type={showCurrent ? "text" : "password"} className={`field-input ${errorContext === 'current' ? 'has-error shake' : ''}`} style={{ paddingRight: 42 }} autoFocus value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
              <button type="button" onClick={() => setShowCurrent(!showCurrent)} className="pw-toggle">
                <span className="msf" style={{ fontSize: 18, color: '#abb3b7', fontVariationSettings: "'FILL' 0, 'wght' 300, 'GRAD' 0, 'opsz' 24", fontFamily: "'Material Symbols Outlined'" }}>{showCurrent ? 'visibility_off' : 'visibility'}</span>
              </button>
            </div>
            {renderError('current')}
          </div>

          <div>
            <label style={{ display: 'block', fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.14em', color: '#737c7f', marginBottom: 6, fontWeight: 600 }}>
              [ NEW PASSWORD ]
            </label>
            <div style={{ position: 'relative' }}>
              <input type={showNew ? "text" : "password"} className={`field-input ${errorContext === 'new' ? 'has-error shake' : ''}`} style={{ paddingRight: 42 }} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
              <button type="button" onClick={() => setShowNew(!showNew)} className="pw-toggle">
                <span className="msf" style={{ fontSize: 18, color: '#abb3b7', fontVariationSettings: "'FILL' 0, 'wght' 300, 'GRAD' 0, 'opsz' 24", fontFamily: "'Material Symbols Outlined'" }}>{showNew ? 'visibility_off' : 'visibility'}</span>
              </button>
            </div>
            {renderError('new')}
          </div>

          <div>
            <label style={{ display: 'block', fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, textTransform: 'uppercase', letterSpacing: '.14em', color: '#737c7f', marginBottom: 6, fontWeight: 600 }}>
              [ CONFIRM PASSWORD ]
            </label>
            <div style={{ position: 'relative' }}>
              <input type={showConfirm ? "text" : "password"} className={`field-input ${errorContext === 'confirm' || errorContext === 'server' ? 'has-error shake' : ''}`} style={{ paddingRight: 42 }} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
              <button type="button" onClick={() => setShowConfirm(!showConfirm)} className="pw-toggle">
                <span className="msf" style={{ fontSize: 18, color: '#abb3b7', fontVariationSettings: "'FILL' 0, 'wght' 300, 'GRAD' 0, 'opsz' 24", fontFamily: "'Material Symbols Outlined'" }}>{showConfirm ? 'visibility_off' : 'visibility'}</span>
              </button>
            </div>
            {renderError('confirm')}
            {renderError('server')}
          </div>

          <button type="submit" className="btn-primary" disabled={loading} style={{ marginTop: 4 }}>
            <span>{loading ? 'SAVING...' : 'SET NEW PASSWORD'}</span>
            <span className="msf" style={{ fontSize: 16, color: 'rgba(247,247,255,.6)', fontVariationSettings: "'FILL' 0, 'wght' 300, 'GRAD' 0, 'opsz' 24", fontFamily: "'Material Symbols Outlined'" }}>
              {loading ? 'hourglass_empty' : 'arrow_forward'}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
}

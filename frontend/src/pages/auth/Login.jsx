import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BarChart2, ShieldCheck } from 'lucide-react';
import { GoogleLogin } from '@react-oauth/google';
import api from '../../api/axios';
import { useAuthStore } from '../../store/auth.store';
import toast from 'react-hot-toast';

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState('credentials'); // 'credentials' | 'totp'
  const [preAuthToken, setPreAuthToken] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [pendingUser, setPendingUser] = useState(null);

  const login = useAuthStore((s) => s.login);
  const navigate = useNavigate();

  const handleGoogleSuccess = async (credentialResponse) => {
    setLoading(true);
    try {
      const { data } = await api.post('/auth/google', { credential: credentialResponse.credential });
      login(data.data.user, data.data.token, data.data.session_id);
      toast.success(`Welcome back, ${data.data.user.name}!`);
      navigate('/dashboard');
    } catch (err) { 
      toast.error(err.response?.data?.error || 'Google Sign-In failed');
    } finally { 
      setLoading(false); 
    }
  };

  const handleCredentials = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', form);
      if (data.data.requires_2fa) {
        setPreAuthToken(data.data.pre_auth_token);
        setPendingUser(data.data.user);
        setStep('totp');
      } else {
        login(data.data.user, data.data.token, data.data.session_id);
        toast.success(`Welcome back, ${data.data.user.name}!`);
        navigate('/dashboard');
      }
    } catch (err) { 
      toast.error(err.response?.data?.error || 'Login failed. Please try again.');
    } finally { 
      setLoading(false); 
    }
  };

  const handleTotp = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post(
        '/auth/2fa/verify',
        { token: totpCode },
        { headers: { Authorization: `Bearer ${preAuthToken}` } }
      );
      login(data.data.user, data.data.token);
      toast.success(`Welcome back, ${data.data.user.name}!`);
      navigate('/dashboard');
    } catch (err) { 
      toast.error(err.response?.data?.error || 'Verification failed. Please check the code.');
    } finally { 
      setLoading(false); 
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-base)', padding: '1rem' }}>
      <div className="card fade-in" style={{ width: '100%', maxWidth: 400, padding: '2rem' }}>

        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{ width: 48, height: 48, background: step === 'totp' ? '#6366f1' : 'var(--accent)', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 0.75rem', transition: 'background 0.3s' }}>
            {step === 'totp' ? <ShieldCheck size={24} color="#fff" /> : <BarChart2 size={24} color="#fff" />}
          </div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)' }}>
            {step === 'totp' ? '2-Factor Verification' : 'CoreInventory'}
          </h1>
          <p style={{ color: 'var(--text-muted)', marginTop: '0.25rem', fontSize: '0.875rem' }}>
            {step === 'totp' ? 'Enter the 6-digit code from your authenticator app' : 'Sign in to your account'}
          </p>
        </div>

        {step === 'credentials' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={() => toast.error('Google Sign-In failed')}
                theme="filled_black"
                shape="rectangular"
                width="100%"
              />
            </div>
            
            <div style={{ display: 'flex', alignItems: 'center', color: 'var(--text-muted)', fontSize: '0.75rem', margin: '0.5rem 0' }}>
              <div style={{ flex: 1, height: 1, background: 'var(--border)' }}></div>
              <span style={{ padding: '0 0.75rem' }}>OR CONTINUE WITH EMAIL</span>
              <div style={{ flex: 1, height: 1, background: 'var(--border)' }}></div>
            </div>

            <form onSubmit={handleCredentials} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Email</label>
                <input className="input" type="email" placeholder="admin@coreinventory.com" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} required />
              </div>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Password</label>
                <input className="input" type="password" placeholder="••••••••" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} required />
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: '0.5rem' }} disabled={loading}>
                {loading ? 'Signing in...' : 'Sign In →'}
              </button>
              <div style={{ marginTop: '0.5rem', textAlign: 'center', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                <Link to="/forgot-password" style={{ color: 'var(--accent)', textDecoration: 'none' }}>Forgot password?</Link>
                <span style={{ margin: '0 0.5rem' }}>·</span>
                <Link to="/signup" style={{ color: 'var(--accent)', textDecoration: 'none' }}>Create account</Link>
              </div>
              <div style={{ marginTop: '0.5rem', padding: '0.75rem', background: 'var(--bg-hover)', borderRadius: 'var(--radius-sm)', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                <div><strong style={{ color: 'var(--text-secondary)' }}>Demo:</strong> admin@coreinventory.com / admin123</div>
                <div><strong style={{ color: 'var(--text-secondary)' }}>Staff:</strong> staff@coreinventory.com / staff123</div>
              </div>
            </form>
          </div>
        )}

        {step === 'totp' && (
          <form onSubmit={handleTotp}>
            <div style={{ background: 'var(--bg-hover)', border: '1px solid #6366f144', borderRadius: 'var(--radius-sm)', padding: '0.75rem 1rem', marginBottom: '1.25rem', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
              Signed in as <strong style={{ color: 'var(--text-primary)' }}>{pendingUser?.email}</strong>
            </div>
            <div className="form-group">
              <label className="form-label">Email Verification Code</label>
              <input
                className="input"
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="000000"
                value={totpCode}
                onChange={e => setTotpCode(e.target.value.replace(/\D/g, ''))}
                autoFocus
                required
                style={{ fontSize: '1.5rem', letterSpacing: '0.5rem', textAlign: 'center' }}
              />
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.4rem' }}>
                We've sent a 6-digit code to your email address.
              </p>
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', background: '#6366f1' }} disabled={loading || totpCode.length !== 6}>
              {loading ? 'Verifying...' : 'Verify & Login'}
            </button>
            <button type="button" className="btn btn-secondary" style={{ width: '100%', justifyContent: 'center', marginTop: '0.5rem' }} onClick={() => { setStep('credentials'); setTotpCode(''); }}>
              ← Use a different account
            </button>
          </form>
        )}

      </div>
    </div>
  );
}

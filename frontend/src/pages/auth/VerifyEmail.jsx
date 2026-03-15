import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../../api/axios';
import { CheckCircle, XCircle, Loader2 } from 'lucide-react';

export default function VerifyEmail() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [status, setStatus] = useState('loading'); // 'loading' | 'success' | 'error'
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) { setStatus('error'); setMessage('Invalid verification link — no token found.'); return; }
    api.get(`/auth/verify-email?token=${token}`)
      .then(res => { setStatus('success'); setMessage(res.data.message); })
      .catch(err => { setStatus('error'); setMessage(err.response?.data?.error || 'Verification failed.'); });
  }, [token]);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-base)', padding: '1rem' }}>
      <div className="card fade-in" style={{ width: '100%', maxWidth: 400, padding: '2.5rem', textAlign: 'center' }}>
        {status === 'loading' && (
          <>
            <Loader2 size={48} style={{ margin: '0 auto 1rem', color: 'var(--accent)', animation: 'spin 1s linear infinite' }} />
            <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 700 }}>Verifying your email...</h2>
          </>
        )}
        {status === 'success' && (
          <>
            <CheckCircle size={48} style={{ margin: '0 auto 1rem', color: '#10b981' }} />
            <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, color: '#10b981' }}>Email Verified!</h2>
            <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>{message}</p>
            <Link to="/login" className="btn btn-primary" style={{ marginTop: '1.5rem', display: 'inline-block' }}>Sign In →</Link>
          </>
        )}
        {status === 'error' && (
          <>
            <XCircle size={48} style={{ margin: '0 auto 1rem', color: '#ef4444' }} />
            <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, color: '#ef4444' }}>Verification Failed</h2>
            <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>{message}</p>
            <Link to="/login" style={{ display: 'block', marginTop: '1rem', color: 'var(--accent)', textDecoration: 'none', fontSize: '0.875rem' }}>← Back to login</Link>
          </>
        )}
      </div>
    </div>
  );
}

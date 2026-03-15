import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import toast from 'react-hot-toast';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/auth/forgot-password', { email });
      setSent(true);
      toast.success('Check your email for a reset link!');
    } catch { } finally { setLoading(false); }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-base)', padding: '1rem' }}>
      <div className="card fade-in" style={{ width: '100%', maxWidth: 400, padding: '2rem' }}>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: 800, marginBottom: '0.5rem' }}>Forgot Password</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '1.5rem' }}>
          Enter your email and we'll send a secure reset link.
        </p>
        {sent ? (
          <div style={{ padding: '1rem', background: '#10b98122', border: '1px solid #10b98144', borderRadius: 'var(--radius-sm)', color: '#10b981', textAlign: 'center' }}>
            <strong>Email sent!</strong> Check your inbox for the password reset link.<br/>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>The link expires in 15 minutes.</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input className="input" type="email" placeholder="your@email.com" value={email} onChange={e => setEmail(e.target.value)} required />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} disabled={loading}>
              {loading ? 'Sending...' : 'Send Reset Link'}
            </button>
          </form>
        )}
        <Link to="/login" style={{ display: 'block', textAlign: 'center', marginTop: '1rem', color: 'var(--text-muted)', textDecoration: 'none', fontSize: '0.875rem' }}>← Back to login</Link>
      </div>
    </div>
  );
}

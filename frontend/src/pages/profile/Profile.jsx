import { useState, useEffect } from 'react';
import { ShieldCheck, ShieldOff, QrCode, Check, X } from 'lucide-react';
import { useAuthStore } from '../../store/auth.store';
import api from '../../api/axios';
import toast from 'react-hot-toast';

function TwoFASection() {
  const [tfaEnabled, setTfaEnabled] = useState(null); // null = loading
  const [qrCode, setQrCode] = useState('');
  const [secret, setSecret] = useState('');
  const [confirmToken, setConfirmToken] = useState('');
  const [step, setStep] = useState('idle'); // 'idle' | 'setup' | 'disable'
  const [loading, setLoading] = useState(false);

  const fetchStatus = () =>
    api.get('/auth/2fa/status').then(r => setTfaEnabled(r.data.data.totp_enabled));

  useEffect(() => { fetchStatus(); }, []);

  const handleSetup = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/auth/2fa/setup');
      setQrCode(data.data.qr_code);
      setSecret(data.data.secret);
      setStep('setup');
    } finally { setLoading(false); }
  };

  const handleEnable = async () => {
    if (confirmToken.length !== 6) return;
    setLoading(true);
    try {
      await api.post('/auth/2fa/enable', { token: confirmToken });
      toast.success('2FA enabled! Your account is now more secure.');
      setConfirmToken('');
      setStep('idle');
      setQrCode('');
      fetchStatus();
    } finally { setLoading(false); }
  };

  const handleDisable = async () => {
    if (confirmToken.length !== 6) return;
    setLoading(true);
    try {
      await api.post('/auth/2fa/disable', { token: confirmToken });
      toast.success('2FA disabled.');
      setConfirmToken('');
      setStep('idle');
      fetchStatus();
    } finally { setLoading(false); }
  };

  const cancel = () => { setStep('idle'); setConfirmToken(''); setQrCode(''); };

  return (
    <div className="card" style={{ padding: '1.5rem', marginTop: '1rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
        <div style={{ width: 36, height: 36, borderRadius: 8, background: tfaEnabled ? '#10b98122' : '#64748b22', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {tfaEnabled ? <ShieldCheck size={18} color="#10b981" /> : <ShieldOff size={18} color="#64748b" />}
        </div>
        <div>
          <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1rem' }}>Two-Factor Authentication</h3>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.1rem' }}>
            {tfaEnabled === null ? 'Loading...' : tfaEnabled ? '✅ Active — your account is protected' : '⚠️ Not enabled — add an extra layer of security'}
          </p>
        </div>
        <div style={{ marginLeft: 'auto' }}>
          <span className={`badge ${tfaEnabled ? 'badge-done' : 'badge-draft'}`}>{tfaEnabled ? 'Enabled' : 'Disabled'}</span>
        </div>
      </div>

      {/* Idle state */}
      {step === 'idle' && (
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          {!tfaEnabled && (
            <button className="btn btn-primary" onClick={handleSetup} disabled={loading} style={{ background: '#6366f1' }}>
              <QrCode size={15} />Set up 2FA
            </button>
          )}
          {tfaEnabled && (
            <button className="btn btn-danger" onClick={() => setStep('disable')}>
              <ShieldOff size={15} />Disable 2FA
            </button>
          )}
        </div>
      )}

      {/* Setup: show QR code and ask to verify */}
      {step === 'setup' && (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', alignItems: 'start' }}>
            <div>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '0.75rem', lineHeight: 1.6 }}>
                <strong>Step 1:</strong> Scan this QR code with your authenticator app (Google Authenticator, Authy, 1Password, etc.)
              </p>
              {qrCode && (
                <img src={qrCode} alt="2FA QR Code" style={{ width: 180, height: 180, borderRadius: 8, border: '2px solid var(--border)', background: '#fff', padding: 4 }} />
              )}
            </div>
            <div>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '0.5rem', lineHeight: 1.6 }}>
                <strong>Step 2:</strong> Or enter this key manually into your app:
              </p>
              <code style={{ display: 'block', background: 'var(--bg-hover)', padding: '0.5rem 0.75rem', borderRadius: 6, fontSize: '0.8rem', color: '#6366f1', wordBreak: 'break-all', marginBottom: '1rem', letterSpacing: '0.05em' }}>
                {secret}
              </code>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                <strong>Step 3:</strong> Enter the 6-digit code shown in your app:
              </p>
              <input
                className="input"
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="000000"
                value={confirmToken}
                onChange={e => setConfirmToken(e.target.value.replace(/\D/g, ''))}
                autoFocus
                style={{ fontSize: '1.25rem', letterSpacing: '0.4rem', textAlign: 'center', marginBottom: '0.75rem' }}
              />
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button className="btn btn-primary" style={{ background: '#6366f1' }} onClick={handleEnable} disabled={loading || confirmToken.length !== 6}>
                  <Check size={15} />{loading ? 'Enabling...' : 'Enable 2FA'}
                </button>
                <button className="btn btn-secondary" onClick={cancel}><X size={15} />Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Disable: confirm with current code */}
      {step === 'disable' && (
        <div>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>
            Enter your current authenticator code to disable 2FA:
          </p>
          <input
            className="input"
            type="text"
            inputMode="numeric"
            maxLength={6}
            placeholder="000000"
            value={confirmToken}
            onChange={e => setConfirmToken(e.target.value.replace(/\D/g, ''))}
            autoFocus
            style={{ fontSize: '1.25rem', letterSpacing: '0.4rem', textAlign: 'center', maxWidth: 200, marginBottom: '0.75rem' }}
          />
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="btn btn-danger" onClick={handleDisable} disabled={loading || confirmToken.length !== 6}>
              <ShieldOff size={15} />{loading ? 'Disabling...' : 'Disable 2FA'}
            </button>
            <button className="btn btn-secondary" onClick={cancel}><X size={15} />Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Profile() {
  const user = useAuthStore((s) => s.user);
  return (
    <div style={{ maxWidth: 560 }}>
      <div className="page-header">
        <h1 className="page-title">My Profile</h1>
      </div>
      <div className="card" style={{ padding: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
          <div style={{ width: 64, height: 64, background: 'var(--accent)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', fontWeight: 800, color: '#fff', fontFamily: 'var(--font-display)' }}>
            {user?.name?.[0]?.toUpperCase()}
          </div>
          <div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.2rem' }}>{user?.name}</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', textTransform: 'capitalize' }}>{user?.role?.replace('_', ' ')}</p>
          </div>
        </div>
        <div style={{ display: 'grid', gap: '0.75rem' }}>
          {[['Email', user?.email], ['Role', user?.role?.replace('_', ' ')], ['User ID', `#${user?.id}`]].map(([k, v]) => (
            <div key={k} style={{ padding: '0.75rem', background: 'var(--bg-hover)', borderRadius: 'var(--radius-sm)', display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{k}</span>
              <span style={{ fontSize: '0.875rem', color: 'var(--text-primary)', fontWeight: 500, textTransform: 'capitalize' }}>{v}</span>
            </div>
          ))}
        </div>
      </div>

      <TwoFASection />
    </div>
  );
}

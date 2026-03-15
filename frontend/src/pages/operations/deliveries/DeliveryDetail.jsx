import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle, XCircle } from 'lucide-react';
import api from '../../../api/axios';
import toast from 'react-hot-toast';

const STEPS = ['draft', 'waiting', 'ready', 'done'];
function StatusStepper({ status }) {
  if (status === 'canceled') return <span className="badge badge-canceled" style={{ fontSize: '0.85rem', padding: '0.4rem 1rem', marginBottom: '1.5rem', display: 'inline-block' }}>Canceled</span>;
  return (
    <div style={{ display: 'flex', alignItems: 'center', marginBottom: '1.5rem' }}>
      {STEPS.map((s, i) => {
        const active = STEPS.indexOf(status) >= i;
        return <div key={s} style={{ display: 'flex', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '0.3rem 0.75rem', borderRadius: 999, background: active ? 'var(--accent)22' : 'transparent', border: `1px solid ${active ? 'var(--accent)' : 'var(--border)'}` }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: active ? 'var(--accent)' : 'var(--border)' }} />
            <span style={{ fontSize: '0.78rem', fontWeight: 600, color: active ? 'var(--accent)' : 'var(--text-muted)', textTransform: 'capitalize' }}>{s}</span>
          </div>
          {i < STEPS.length - 1 && <div style={{ width: 24, height: 1, background: 'var(--border)' }} />}
        </div>;
      })}
    </div>
  );
}

export default function DeliveryDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [delivery, setDelivery] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetch = () => api.get(`/deliveries/${id}`).then(r => setDelivery(r.data.data)).catch(() => navigate('/deliveries'));
  useEffect(() => { fetch(); }, [id]);

  const handleValidate = async () => {
    if (!confirm('Validate? Stock will be deducted.')) return;
    setLoading(true);
    try { await api.post(`/deliveries/${id}/validate`); toast.success('Delivery validated!'); fetch(); } finally { setLoading(false); }
  };
  const handleCancel = async () => {
    if (!confirm('Cancel this delivery?')) return;
    setLoading(true);
    try { await api.post(`/deliveries/${id}/cancel`); toast.success('Canceled.'); fetch(); } finally { setLoading(false); }
  };

  if (!delivery) return <div style={{ padding: '2rem', color: 'var(--text-muted)' }}>Loading...</div>;
  const canAct = !['done', 'canceled'].includes(delivery.status);

  return (
    <div style={{ maxWidth: 720 }}>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate(-1)}><ArrowLeft size={15} /></button>
          <div><h1 className="page-title">Delivery #{delivery.id}</h1><p className="page-subtitle">{delivery.customer}</p></div>
        </div>
        {canAct && <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-danger" onClick={handleCancel} disabled={loading}><XCircle size={15} />Cancel</button>
          <button className="btn btn-success" onClick={handleValidate} disabled={loading}><CheckCircle size={15} />Validate</button>
        </div>}
      </div>
      <StatusStepper status={delivery.status} />
      <div className="card" style={{ padding: '1.25rem', marginBottom: '1rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem' }}>
          {[['Customer', delivery.customer], ['Reference', delivery.reference || '—'], ['Date', delivery.scheduled_date || '—'], ['Notes', delivery.notes || '—'], ['Created by', delivery.created_by_name || '—'], ['Validated', delivery.validated_at ? new Date(delivery.validated_at).toLocaleString() : '—']].map(([k, v]) => (
            <div key={k}><div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>{k}</div><div style={{ fontSize: '0.875rem', color: 'var(--text-primary)', fontWeight: 500 }}>{v}</div></div>
          ))}
        </div>
      </div>
      <div className="card" style={{ padding: '1.25rem' }}>
        <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, marginBottom: '0.75rem', fontSize: '0.95rem' }}>Items ({delivery.items?.length})</h3>
        <div className="table-wrap"><table>
          <thead><tr><th>Product</th><th>SKU</th><th>From</th><th>Qty</th><th>UoM</th></tr></thead>
          <tbody>{delivery.items?.map(item => (
            <tr key={item.id}>
              <td style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{item.product_name}</td>
              <td><code style={{ color: 'var(--accent)', fontSize: '0.8rem' }}>{item.sku}</code></td>
              <td>{item.location_name}</td>
              <td style={{ fontWeight: 600 }}>{item.quantity}</td>
              <td>{item.unit_of_measure}</td>
            </tr>
          ))}</tbody>
        </table></div>
      </div>
    </div>
  );
}

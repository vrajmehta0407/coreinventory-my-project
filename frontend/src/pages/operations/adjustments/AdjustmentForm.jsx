import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import api from '../../../api/axios';
import toast from 'react-hot-toast';

export default function AdjustmentForm() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ product_id: '', location_id: '', counted_qty: '', reason: 'correction' });
  const [products, setProducts] = useState([]);
  const [locations, setLocations] = useState([]);
  const [currentStock, setCurrentStock] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get('/products', { params: { limit: 200 } }).then(r => setProducts(r.data.data));
    api.get('/locations').then(r => setLocations(r.data.data));
  }, []);

  useEffect(() => {
    if (form.product_id && form.location_id) {
      api.get(`/products/${form.product_id}/stock`).then(r => {
        const loc = r.data.data.by_location.find(l => l.location_id === parseInt(form.location_id));
        setCurrentStock(loc ? loc.quantity : 0);
      });
    }
  }, [form.product_id, form.location_id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/adjustments', { ...form, product_id: parseInt(form.product_id), location_id: parseInt(form.location_id), counted_qty: parseInt(form.counted_qty) });
      toast.success('Adjustment applied!');
      navigate('/adjustments');
    } finally { setLoading(false); }
  };

  const diff = form.counted_qty !== '' && currentStock !== null ? parseInt(form.counted_qty) - currentStock : null;

  return (
    <div style={{ maxWidth: 500 }}>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}><button className="btn btn-secondary btn-sm" onClick={() => navigate(-1)}><ArrowLeft size={15} /></button><h1 className="page-title">New Stock Adjustment</h1></div>
      </div>
      <div className="card" style={{ padding: '1.5rem' }}>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Product *</label>
            <select className="input" value={form.product_id} onChange={e => setForm(f => ({ ...f, product_id: e.target.value }))} required>
              <option value="">Select product…</option>
              {products.map(p => <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Location *</label>
            <select className="input" value={form.location_id} onChange={e => setForm(f => ({ ...f, location_id: e.target.value }))} required>
              <option value="">Select location…</option>
              {locations.map(l => <option key={l.id} value={l.id}>{l.warehouse_name} — {l.name}</option>)}
            </select>
          </div>
          {currentStock !== null && (
            <div style={{ padding: '0.75rem', background: 'var(--bg-hover)', borderRadius: 'var(--radius-sm)', marginBottom: '1rem', fontSize: '0.875rem' }}>
              <span style={{ color: 'var(--text-muted)' }}>Current recorded stock: </span>
              <strong style={{ color: 'var(--text-primary)' }}>{currentStock}</strong>
            </div>
          )}
          <div className="form-group">
            <label className="form-label">Physically Counted Quantity *</label>
            <input className="input" type="number" min="0" value={form.counted_qty} onChange={e => setForm(f => ({ ...f, counted_qty: e.target.value }))} required />
          </div>
          {diff !== null && (
            <div style={{ padding: '0.75rem', background: diff < 0 ? '#ef444422' : diff > 0 ? '#10b98122' : 'var(--bg-hover)', border: `1px solid ${diff < 0 ? '#ef444444' : diff > 0 ? '#10b98144' : 'var(--border)'}`, borderRadius: 'var(--radius-sm)', marginBottom: '1rem', fontSize: '0.875rem', color: diff < 0 ? '#ef4444' : diff > 0 ? '#10b981' : 'var(--text-muted)' }}>
              Difference: <strong>{diff > 0 ? '+' : ''}{diff}</strong> {diff === 0 ? '(no change)' : diff > 0 ? '(stock increase)' : '(stock decrease)'}
            </div>
          )}
          <div className="form-group">
            <label className="form-label">Reason *</label>
            <select className="input" value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} required>
              {['correction', 'damage', 'theft', 'other'].map(r => <option key={r} value={r} style={{ textTransform: 'capitalize' }}>{r}</option>)}
            </select>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Applying...' : 'Apply Adjustment'}</button>
            <button type="button" className="btn btn-secondary" onClick={() => navigate(-1)}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Trash2, ArrowLeft } from 'lucide-react';
import api from '../../../api/axios';
import toast from 'react-hot-toast';

export default function TransferForm() {
  const navigate = useNavigate();
  const [header, setHeader] = useState({ from_location_id: '', to_location_id: '', notes: '', scheduled_date: '' });
  const [items, setItems] = useState([{ product_id: '', quantity: 1 }]);
  const [products, setProducts] = useState([]);
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get('/products', { params: { limit: 200 } }).then(r => setProducts(r.data.data));
    api.get('/locations').then(r => setLocations(r.data.data));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/transfers', { ...header, from_location_id: parseInt(header.from_location_id), to_location_id: parseInt(header.to_location_id), items: items.map(i => ({ product_id: parseInt(i.product_id), quantity: parseInt(i.quantity) })) });
      toast.success('Transfer created!');
      navigate(`/transfers/${data.data.id}`);
    } finally { setLoading(false); }
  };

  return (
    <div style={{ maxWidth: 720 }}>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}><button className="btn btn-secondary btn-sm" onClick={() => navigate(-1)}><ArrowLeft size={15} /></button><h1 className="page-title">New Internal Transfer</h1></div>
      </div>
      <form onSubmit={handleSubmit}>
        <div className="card" style={{ padding: '1.25rem', marginBottom: '1rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">From Location *</label>
              <select className="input" value={header.from_location_id} onChange={e => setHeader(h => ({ ...h, from_location_id: e.target.value }))} required>
                <option value="">Select source…</option>
                {locations.map(l => <option key={l.id} value={l.id}>{l.warehouse_name} — {l.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">To Location *</label>
              <select className="input" value={header.to_location_id} onChange={e => setHeader(h => ({ ...h, to_location_id: e.target.value }))} required>
                <option value="">Select destination…</option>
                {locations.filter(l => l.id !== parseInt(header.from_location_id)).map(l => <option key={l.id} value={l.id}>{l.warehouse_name} — {l.name}</option>)}
              </select>
            </div>
            <div className="form-group"><label className="form-label">Scheduled Date</label><input className="input" type="date" value={header.scheduled_date} onChange={e => setHeader(h => ({ ...h, scheduled_date: e.target.value }))} /></div>
            <div className="form-group"><label className="form-label">Notes</label><input className="input" value={header.notes} onChange={e => setHeader(h => ({ ...h, notes: e.target.value }))} /></div>
          </div>
        </div>
        <div className="card" style={{ padding: '1.25rem', marginBottom: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
            <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.95rem' }}>Products to Transfer</h3>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setItems(p => [...p, { product_id: '', quantity: 1 }])}><Plus size={14} />Add Row</button>
          </div>
          <div className="table-wrap"><table>
            <thead><tr><th>Product</th><th>Quantity</th><th></th></tr></thead>
            <tbody>{items.map((item, i) => (
              <tr key={i}>
                <td><select className="input" value={item.product_id} onChange={e => setItems(p => p.map((it, idx) => idx === i ? { ...it, product_id: e.target.value } : it))} required>
                  <option value="">Select product…</option>
                  {products.map(p => <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}
                </select></td>
                <td><input className="input" type="number" min="1" value={item.quantity} onChange={e => setItems(p => p.map((it, idx) => idx === i ? { ...it, quantity: e.target.value } : it))} style={{ width: 90 }} required /></td>
                <td>{items.length > 1 && <button type="button" className="btn btn-danger btn-sm" onClick={() => setItems(p => p.filter((_, idx) => idx !== i))}><Trash2 size={13} /></button>}</td>
              </tr>
            ))}</tbody>
          </table></div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Creating...' : 'Create Transfer'}</button>
          <button type="button" className="btn btn-secondary" onClick={() => navigate(-1)}>Cancel</button>
        </div>
      </form>
    </div>
  );
}

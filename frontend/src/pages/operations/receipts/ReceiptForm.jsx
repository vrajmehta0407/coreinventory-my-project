import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Trash2, ArrowLeft } from 'lucide-react';
import api from '../../../api/axios';
import toast from 'react-hot-toast';

export default function ReceiptForm() {
  const navigate = useNavigate();
  const [header, setHeader] = useState({ supplier: '', reference: '', notes: '', scheduled_date: '' });
  const [items, setItems] = useState([{ product_id: '', location_id: '', quantity: 1 }]);
  const [products, setProducts] = useState([]);
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get('/products', { params: { limit: 200 } }).then(r => setProducts(r.data.data));
    api.get('/locations').then(r => setLocations(r.data.data));
  }, []);

  const updateItem = (i, field, value) => setItems(prev => prev.map((it, idx) => idx === i ? { ...it, [field]: value } : it));
  const addItem = () => setItems(prev => [...prev, { product_id: '', location_id: '', quantity: 1 }]);
  const removeItem = (i) => setItems(prev => prev.filter((_, idx) => idx !== i));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/receipts', { ...header, items: items.map(i => ({ ...i, product_id: parseInt(i.product_id), location_id: parseInt(i.location_id), quantity: parseInt(i.quantity) })) });
      toast.success('Receipt created!');
      navigate(`/receipts/${data.data.id}`);
    } finally { setLoading(false); }
  };

  return (
    <div style={{ maxWidth: 760 }}>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate(-1)}><ArrowLeft size={15} /></button>
          <h1 className="page-title">New Receipt</h1>
        </div>
      </div>
      <form onSubmit={handleSubmit}>
        <div className="card" style={{ padding: '1.25rem', marginBottom: '1rem' }}>
          <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, marginBottom: '1rem', fontSize: '0.95rem' }}>Header</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group"><label className="form-label">Supplier *</label><input className="input" value={header.supplier} onChange={e => setHeader(h => ({ ...h, supplier: e.target.value }))} required /></div>
            <div className="form-group"><label className="form-label">Reference / PO#</label><input className="input" value={header.reference} onChange={e => setHeader(h => ({ ...h, reference: e.target.value }))} /></div>
            <div className="form-group"><label className="form-label">Scheduled Date</label><input className="input" type="date" value={header.scheduled_date} onChange={e => setHeader(h => ({ ...h, scheduled_date: e.target.value }))} /></div>
            <div className="form-group"><label className="form-label">Notes</label><input className="input" value={header.notes} onChange={e => setHeader(h => ({ ...h, notes: e.target.value }))} /></div>
          </div>
        </div>
        <div className="card" style={{ padding: '1.25rem', marginBottom: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
            <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.95rem' }}>Products</h3>
            <button type="button" className="btn btn-secondary btn-sm" onClick={addItem}><Plus size={14} />Add Row</button>
          </div>
          <div className="table-wrap"><table>
            <thead><tr><th>Product</th><th>Destination</th><th>Quantity</th><th></th></tr></thead>
            <tbody>
              {items.map((item, i) => (
                <tr key={i}>
                  <td><select className="input" value={item.product_id} onChange={e => updateItem(i, 'product_id', e.target.value)} required>
                    <option value="">Select product…</option>
                    {products.map(p => <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}
                  </select></td>
                  <td><select className="input" value={item.location_id} onChange={e => updateItem(i, 'location_id', e.target.value)} required>
                    <option value="">Select location…</option>
                    {locations.map(l => <option key={l.id} value={l.id}>{l.warehouse_name} — {l.name}</option>)}
                  </select></td>
                  <td><input className="input" type="number" min="1" value={item.quantity} onChange={e => updateItem(i, 'quantity', e.target.value)} style={{ width: 90 }} required /></td>
                  <td>{items.length > 1 && <button type="button" className="btn btn-danger btn-sm" onClick={() => removeItem(i)}><Trash2 size={13}/></button>}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Creating...' : 'Create Receipt'}</button>
          <button type="button" className="btn btn-secondary" onClick={() => navigate(-1)}>Cancel</button>
        </div>
      </form>
    </div>
  );
}

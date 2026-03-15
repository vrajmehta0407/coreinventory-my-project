import { useState, useEffect } from 'react';
import api from '../../api/axios';

const TYPE_COLORS = { receipt: '#10b981', delivery: '#ef4444', transfer: '#6366f1', adjustment: '#f59e0b' };

export default function MoveHistory() {
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ type: '', from: '', to: '' });

  useEffect(() => {
    setLoading(true);
    api.get('/movements', { params: { ...filters, limit: 100 } }).then(r => setMovements(r.data.data)).finally(() => setLoading(false));
  }, [filters]);

  const handleExport = () => {
    const headers = ['Date', 'Product', 'SKU', 'Type', 'From', 'To', 'Qty Change', 'Reference', 'By'];
    const rows = movements.map(m => [
      new Date(m.created_at).toLocaleDateString(), m.product_name, m.sku, m.type,
      m.from_location_name || '—', m.to_location_name || '—', m.qty_change,
      `${m.reference_type || ''}#${m.reference_id || ''}`, m.created_by_name || '—'
    ]);
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'move_history.csv'; a.click();
  };

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Move History</h1><p className="page-subtitle">Immutable stock movement ledger</p></div>
        <button className="btn btn-secondary" onClick={handleExport}>↓ Export CSV</button>
      </div>
      <div className="card">
        <div style={{ padding: '1rem', borderBottom: '1px solid var(--border)', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <select className="input" style={{ width: 150 }} value={filters.type} onChange={e => setFilters(f => ({ ...f, type: e.target.value }))}>
            <option value="">All Types</option>
            {['receipt','delivery','transfer','adjustment'].map(t => <option key={t} value={t}>{t}</option>)}
          </select>
          <input className="input" type="date" style={{ width: 160 }} value={filters.from} onChange={e => setFilters(f => ({ ...f, from: e.target.value }))} placeholder="From date" />
          <input className="input" type="date" style={{ width: 160 }} value={filters.to} onChange={e => setFilters(f => ({ ...f, to: e.target.value }))} placeholder="To date" />
        </div>
        {loading ? <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>Loading...</div> : movements.length === 0 ? <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>No movements found</div> : (
          <div className="table-wrap"><table>
            <thead><tr><th>Date</th><th>Product</th><th>Type</th><th>From</th><th>To</th><th>Qty Change</th><th>Reference</th><th>By</th></tr></thead>
            <tbody>{movements.map(m => (
              <tr key={m.id}>
                <td style={{ fontSize: '0.8rem', whiteSpace: 'nowrap' }}>{new Date(m.created_at).toLocaleString()}</td>
                <td><div style={{ fontWeight: 500, color: 'var(--text-primary)', fontSize: '0.875rem' }}>{m.product_name}</div><div><code style={{ color: 'var(--accent)', fontSize: '0.75rem' }}>{m.sku}</code></div></td>
                <td><span style={{ color: TYPE_COLORS[m.type], fontWeight: 700, fontSize: '0.8rem', textTransform: 'capitalize' }}>{m.type}</span></td>
                <td style={{ fontSize: '0.8rem' }}>{m.from_location_name || '—'}</td>
                <td style={{ fontSize: '0.8rem' }}>{m.to_location_name || '—'}</td>
                <td style={{ fontWeight: 700, color: m.qty_change >= 0 ? 'var(--stock-in)' : 'var(--stock-out)' }}>{m.qty_change > 0 ? '+' : ''}{m.qty_change}</td>
                <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{m.reference_type}#{m.reference_id}</td>
                <td style={{ fontSize: '0.8rem' }}>{m.created_by_name || '—'}</td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </div>
    </div>
  );
}

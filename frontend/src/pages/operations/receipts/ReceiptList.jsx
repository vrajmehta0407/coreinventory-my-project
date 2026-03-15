import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import api from '../../../api/axios';

export default function ReceiptList() {
  const [rows, setRows] = useState([]);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/receipts', { params: { status, limit: 100 } }).then(r => setRows(r.data.data)).finally(() => setLoading(false));
  }, [status]);

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Receipts</h1><p className="page-subtitle">Incoming goods from suppliers</p></div>
        <Link to="/receipts/new" className="btn btn-primary"><Plus size={16} />New Receipt</Link>
      </div>
      <div className="card">
        <div style={{ padding: '1rem', borderBottom: '1px solid var(--border)' }}>
          <select className="input" style={{ width: 160 }} value={status} onChange={e => setStatus(e.target.value)}>
            <option value="">All Status</option>
            {['draft','waiting','ready','done','canceled'].map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        {loading ? <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>Loading...</div> : rows.length === 0 ? <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>No receipts found</div> : (
          <div className="table-wrap"><table>
            <thead><tr><th>#</th><th>Supplier</th><th>Reference</th><th>Status</th><th>Date</th><th></th></tr></thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.id}>
                  <td>#{r.id}</td>
                  <td style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{r.supplier}</td>
                  <td>{r.reference || '—'}</td>
                  <td><span className={`badge badge-${r.status}`}>{r.status}</span></td>
                  <td style={{ fontSize: '0.8rem' }}>{new Date(r.created_at).toLocaleDateString()}</td>
                  <td><Link to={`/receipts/${r.id}`} className="btn btn-secondary btn-sm">View</Link></td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </div>
    </div>
  );
}

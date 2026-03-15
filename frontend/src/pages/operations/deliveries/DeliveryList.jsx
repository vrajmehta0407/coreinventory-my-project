import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import api from '../../../api/axios';

export default function DeliveryList() {
  const [rows, setRows] = useState([]);
  const [status, setStatus] = useState('');
  useEffect(() => { api.get('/deliveries', { params: { status, limit: 100 } }).then(r => setRows(r.data.data)); }, [status]);
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Delivery Orders</h1><p className="page-subtitle">Outgoing goods to customers</p></div>
        <Link to="/deliveries/new" className="btn btn-primary"><Plus size={16} />New Delivery</Link>
      </div>
      <div className="card">
        <div style={{ padding: '1rem', borderBottom: '1px solid var(--border)' }}>
          <select className="input" style={{ width: 160 }} value={status} onChange={e => setStatus(e.target.value)}>
            <option value="">All Status</option>
            {['draft','waiting','ready','done','canceled'].map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="table-wrap"><table>
          <thead><tr><th>#</th><th>Customer</th><th>Reference</th><th>Status</th><th>Date</th><th></th></tr></thead>
          <tbody>{rows.map(r => (
            <tr key={r.id}>
              <td>#{r.id}</td>
              <td style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{r.customer}</td>
              <td>{r.reference || '—'}</td>
              <td><span className={`badge badge-${r.status}`}>{r.status}</span></td>
              <td style={{ fontSize: '0.8rem' }}>{new Date(r.created_at).toLocaleDateString()}</td>
              <td><Link to={`/deliveries/${r.id}`} className="btn btn-secondary btn-sm">View</Link></td>
            </tr>
          ))}</tbody>
        </table></div>
      </div>
    </div>
  );
}

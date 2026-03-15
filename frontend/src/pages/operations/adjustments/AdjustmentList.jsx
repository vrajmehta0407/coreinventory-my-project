import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../../api/axios';

export default function AdjustmentList() {
  const [rows, setRows] = useState([]);
  useEffect(() => { api.get('/adjustments').then(r => setRows(r.data.data)); }, []);
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Stock Adjustments</h1><p className="page-subtitle">Fix stock discrepancies from physical counts</p></div>
        <Link to="/adjustments/new" className="btn btn-primary">+ New Adjustment</Link>
      </div>
      <div className="card">
        {rows.length === 0 ? <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>No adjustments yet</div> : (
          <div className="table-wrap"><table>
            <thead><tr><th>Product</th><th>Location</th><th>System Qty</th><th>Counted Qty</th><th>Difference</th><th>Reason</th><th>Date</th></tr></thead>
            <tbody>{rows.map(r => (
              <tr key={r.id}>
                <td style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{r.product_name}</td>
                <td>{r.location_name}</td>
                <td>{r.system_qty}</td>
                <td>{r.counted_qty}</td>
                <td style={{ color: r.difference < 0 ? 'var(--stock-out)' : r.difference > 0 ? 'var(--stock-in)' : 'var(--text-muted)', fontWeight: 600 }}>{r.difference > 0 ? '+' : ''}{r.difference}</td>
                <td><span className="badge badge-waiting" style={{ textTransform: 'capitalize' }}>{r.reason}</span></td>
                <td style={{ fontSize: '0.8rem' }}>{new Date(r.created_at).toLocaleDateString()}</td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </div>
    </div>
  );
}

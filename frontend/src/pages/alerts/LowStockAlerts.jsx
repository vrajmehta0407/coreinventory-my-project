import { useState, useEffect } from 'react';
import { AlertTriangle } from 'lucide-react';
import api from '../../api/axios';

export default function LowStockAlerts() {
  const [alerts, setAlerts] = useState([]);
  useEffect(() => { api.get('/dashboard/alerts').then(r => setAlerts(r.data.data)); }, []);
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Low Stock Alerts</h1><p className="page-subtitle">{alerts.length} products need attention</p></div>
      </div>
      <div className="card">
        {alerts.length === 0 ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            <AlertTriangle size={40} style={{ margin: '0 auto 0.75rem', color: 'var(--stock-in)', opacity: 0.5 }} />
            <p>All products are adequately stocked ✓</p>
          </div>
        ) : (
          <div className="table-wrap"><table>
            <thead><tr><th>Product</th><th>SKU</th><th>Current Stock</th><th>Min Level</th><th>Status</th><th>Unit</th></tr></thead>
            <tbody>{alerts.map(a => (
              <tr key={a.id}>
                <td style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{a.name}</td>
                <td><code style={{ color: 'var(--accent)', fontSize: '0.8rem' }}>{a.sku}</code></td>
                <td style={{ fontWeight: 700, color: a.total_quantity === 0 ? 'var(--stock-out)' : 'var(--stock-low)' }}>{a.total_quantity}</td>
                <td>{a.min_stock_level}</td>
                <td><span className={`badge ${a.total_quantity === 0 ? 'badge-out-of-stock' : 'badge-low-stock'}`}>{a.total_quantity === 0 ? 'Out of Stock' : 'Low Stock'}</span></td>
                <td>{a.unit_of_measure}</td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </div>
    </div>
  );
}

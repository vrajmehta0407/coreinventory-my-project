import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, AlertTriangle, ArrowDownToLine, Truck, Repeat2, TrendingUp } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import api from '../api/axios';

function KPICard({ icon: Icon, label, value, color, to }) {
  const content = (
    <div className="card" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem', transition: 'border-color 0.2s' }}>
      <div style={{ width: 48, height: 48, borderRadius: 12, background: color + '22', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Icon size={22} color={color} />
      </div>
      <div>
        <div style={{ fontSize: '1.75rem', fontWeight: 800, fontFamily: 'var(--font-display)', color: 'var(--text-primary)', lineHeight: 1 }}>{value ?? '—'}</div>
        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>{label}</div>
      </div>
    </div>
  );
  return to ? <Link to={to} style={{ textDecoration: 'none' }}>{content}</Link> : content;
}

export default function Dashboard() {
  const [kpis, setKpis] = useState(null);
  const [recentOps, setRecentOps] = useState([]);
  const [alerts, setAlerts] = useState([]);

  useEffect(() => {
    api.get('/dashboard/kpis').then(r => setKpis(r.data.data));
    api.get('/dashboard/recent-ops').then(r => setRecentOps(r.data.data));
    api.get('/dashboard/alerts').then(r => setAlerts(r.data.data.slice(0, 5)));
  }, []);

  const statusBadge = (status) => <span className={`badge badge-${status}`}>{status}</span>;
  const typeColor = { receipt: '#10b981', delivery: '#ef4444', transfer: '#6366f1', adjustment: '#f59e0b' };

  // Mock chart data
  const chartData = [
    { name: 'Mon', receipts: 12, deliveries: 8 },
    { name: 'Tue', receipts: 18, deliveries: 14 },
    { name: 'Wed', receipts: 9, deliveries: 16 },
    { name: 'Thu', receipts: 22, deliveries: 11 },
    { name: 'Fri', receipts: 15, deliveries: 19 },
    { name: 'Sat', receipts: 7, deliveries: 5 },
    { name: 'Sun', receipts: 11, deliveries: 9 },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Live inventory snapshot & operations overview</p>
        </div>
      </div>

      {/* KPI Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        <KPICard icon={Package} label="Total Products" value={kpis?.total_products} color="var(--accent)" to="/products" />
        <KPICard icon={AlertTriangle} label="Low Stock Items" value={kpis?.low_stock_count} color="var(--stock-low)" to="/alerts" />
        <KPICard icon={AlertTriangle} label="Out of Stock" value={kpis?.out_of_stock_count} color="var(--stock-out)" to="/alerts" />
        <KPICard icon={ArrowDownToLine} label="Pending Receipts" value={kpis?.pending_receipts} color="#10b981" to="/receipts" />
        <KPICard icon={Truck} label="Pending Deliveries" value={kpis?.pending_deliveries} color="#ef4444" to="/deliveries" />
        <KPICard icon={Repeat2} label="Active Transfers" value={kpis?.scheduled_transfers} color="#6366f1" to="/transfers" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '1rem', alignItems: 'start' }}>
        {/* Chart */}
        <div className="card" style={{ padding: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <TrendingUp size={18} color="var(--accent)" />
            <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700 }}>Stock Movement Trend</span>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="gr" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--accent)" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="var(--accent)" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gr2" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)' }} />
              <Area type="monotone" dataKey="receipts" stroke="var(--accent)" fill="url(#gr)" strokeWidth={2} name="Receipts" />
              <Area type="monotone" dataKey="deliveries" stroke="#ef4444" fill="url(#gr2)" strokeWidth={2} name="Deliveries" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Low Stock */}
        <div className="card" style={{ padding: '1.25rem' }}>
          <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, marginBottom: '0.75rem', color: 'var(--stock-low)', fontSize: '0.95rem' }}>⚠️ Low Stock Alerts</h3>
          {alerts.length === 0 ? <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>All items in stock ✓</p> : alerts.map(a => (
            <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 0', borderBottom: '1px solid var(--border)' }}>
              <div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-primary)', fontWeight: 500 }}>{a.name}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{a.sku}</div>
              </div>
              <span className={`badge ${a.total_quantity === 0 ? 'badge-out-of-stock' : 'badge-low-stock'}`}>{a.total_quantity} {a.unit_of_measure}</span>
            </div>
          ))}
          <Link to="/alerts" style={{ display: 'block', marginTop: '0.75rem', textAlign: 'center', fontSize: '0.8rem', color: 'var(--accent)', textDecoration: 'none' }}>View all alerts →</Link>
        </div>
      </div>

      {/* Recent Operations */}
      <div className="card" style={{ marginTop: '1rem', padding: '1.25rem' }}>
        <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, marginBottom: '0.75rem' }}>Recent Operations</h3>
        {recentOps.length === 0 ? <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>No operations yet</p> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Type</th><th>Description</th><th>Status</th><th>Date</th></tr></thead>
              <tbody>
                {recentOps.map(op => (
                  <tr key={`${op.type}-${op.id}`}>
                    <td><span style={{ color: typeColor[op.type], fontWeight: 600, textTransform: 'capitalize', fontSize: '0.8rem' }}>{op.type}</span></td>
                    <td>
                      <Link to={`/${op.type === 'receipt' ? 'receipts' : op.type === 'delivery' ? 'deliveries' : op.type === 'transfer' ? 'transfers' : 'adjustments'}/${op.id}`} style={{ color: 'var(--accent)', textDecoration: 'none' }}>
                        #{op.id} — {op.description}
                      </Link>
                    </td>
                    <td>{statusBadge(op.status)}</td>
                    <td style={{ fontSize: '0.8rem' }}>{new Date(op.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

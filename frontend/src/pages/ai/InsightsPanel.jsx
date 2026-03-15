import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { useAIStore } from '../../store/ai.store';
import { cardStyle, cardTitleStyle, Spinner, Empty } from './AIInsightsDashboard';

export default function InsightsPanel() {
  const { insights, loading } = useAIStore();

  if (loading.insights) return <Spinner />;
  if (!insights) return <Empty msg="No insights data available" />;

  const { top_movers, fastest_growing, declining_products, slow_movers, warehouse_utilization } = insights;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Top movers bar chart */}
      <div style={cardStyle}>
        <h3 style={cardTitleStyle}>🚀 Top Selling Products (Last 30 Days)</h3>
        {top_movers.length === 0 ? <Empty msg="No sales data yet" /> : (
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={top_movers} layout="vertical" margin={{ left: 20, right: 30 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" horizontal={false} />
              <XAxis type="number" tick={{ fill: '#64748b', fontSize: 11 }} />
              <YAxis dataKey="product_name" type="category" width={130} tick={{ fill: '#e2e8f0', fontSize: 12 }} />
              <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px', color: '#f1f5f9' }} />
              <Bar dataKey="total_out_30d" name="Units Sold" radius={[0, 6, 6, 0]}>
                {top_movers.map((_, i) => (
                  <Cell key={i} fill={`hsl(${240 + i * 25}, 70%, ${65 - i * 5}%)`} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        {/* Growing */}
        <div style={cardStyle}>
          <h3 style={cardTitleStyle}>📈 Fastest Growing Products</h3>
          {fastest_growing.length === 0 ? <Empty msg="No significant growth detected" /> : (
            fastest_growing.map(p => (
              <div key={p.product_id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px', borderRadius: '10px', background: 'rgba(34,197,94,0.07)', marginBottom: '8px', border: '1px solid rgba(34,197,94,0.15)' }}>
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: '#e2e8f0' }}>{p.product_name}</div>
                  <div style={{ fontSize: '11px', color: '#64748b' }}>prev: {p.prev_30d} → now: {p.recent_30d}</div>
                </div>
                <span style={{ color: '#22c55e', fontWeight: 800, fontSize: '15px' }}>+{p.growth_pct}%</span>
              </div>
            ))
          )}
        </div>

        {/* Declining */}
        <div style={cardStyle}>
          <h3 style={cardTitleStyle}>📉 Declining Products</h3>
          {declining_products.length === 0 ? <Empty msg="No declining trends detected" /> : (
            declining_products.map(p => (
              <div key={p.product_id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px', borderRadius: '10px', background: 'rgba(239,68,68,0.07)', marginBottom: '8px', border: '1px solid rgba(239,68,68,0.15)' }}>
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: '#e2e8f0' }}>{p.product_name}</div>
                  <div style={{ fontSize: '11px', color: '#64748b' }}>prev: {p.prev_30d} → now: {p.recent_30d}</div>
                </div>
                <span style={{ color: '#ef4444', fontWeight: 800, fontSize: '15px' }}>{p.growth_pct}%</span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Warehouse utilization */}
      {warehouse_utilization.length > 0 && (
        <div style={cardStyle}>
          <h3 style={cardTitleStyle}>🏭 Warehouse Utilization</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '14px' }}>
            {warehouse_utilization.map(w => (
              <div key={w.id} style={{ padding: '16px', borderRadius: '14px', background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)', textAlign: 'center' }}>
                <div style={{ fontSize: '20px', marginBottom: '6px' }}>🏭</div>
                <div style={{ fontWeight: 700, color: '#e2e8f0', marginBottom: '4px' }}>{w.warehouse_name}</div>
                <div style={{ fontSize: '13px', color: '#94a3b8' }}>{w.location_count} locations</div>
                <div style={{ fontSize: '20px', fontWeight: 800, color: '#a5b4fc', marginTop: '6px' }}>{w.total_stock.toLocaleString()}</div>
                <div style={{ fontSize: '11px', color: '#64748b' }}>units in stock</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

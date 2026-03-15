import React from 'react';
import { useAIStore } from '../../store/ai.store';
import { cardStyle, cardTitleStyle, Spinner, Empty } from './AIInsightsDashboard';

const STATUS_CONFIG = {
  understocked: { color: '#ef4444', bg: 'rgba(239,68,68,0.1)', label: '⬇️ Understocked' },
  overstocked:  { color: '#f59e0b', bg: 'rgba(245,158,11,0.1)', label: '⬆️ Overstocked' },
  optimal:      { color: '#22c55e', bg: 'rgba(34,197,94,0.1)',  label: '✅ Optimal' },
};

export default function OptimizePanel() {
  const { optimize, loading } = useAIStore();

  const grouped = {
    understocked: optimize.filter(p => p.stock_status === 'understocked'),
    overstocked:  optimize.filter(p => p.stock_status === 'overstocked'),
    optimal:      optimize.filter(p => p.stock_status === 'optimal'),
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px' }}>
        {Object.entries(grouped).map(([status, items]) => {
          const cfg = STATUS_CONFIG[status];
          return (
            <div key={status} style={{ padding: '18px', borderRadius: '14px', background: cfg.bg, border: `1px solid ${cfg.color}44`, textAlign: 'center' }}>
              <div style={{ fontSize: '26px', fontWeight: 800, color: cfg.color }}>{items.length}</div>
              <div style={{ fontSize: '13px', fontWeight: 600, color: cfg.color, marginTop: '2px' }}>{cfg.label}</div>
            </div>
          );
        })}
      </div>

      <div style={cardStyle}>
        <h3 style={cardTitleStyle}>⚙️ Inventory Optimization — EOQ Recommendations</h3>
        <p style={{ fontSize: '12px', color: '#64748b', marginBottom: '16px', marginTop: '-8px' }}>
          Based on Economic Order Quantity (EOQ) model using annual demand, ordering cost ($50), and holding cost rate (25%).
        </p>

        {loading.optimize ? <Spinner /> : optimize.length === 0 ? <Empty msg="No optimization data — add stock movements to generate insights" /> : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                  {['Product', 'SKU', 'Status', 'Current', 'Min Rec.', 'Max Rec.', 'EOQ', 'Annual Demand'].map(h => (
                    <th key={h} style={{ padding: '10px 12px', textAlign: 'left', color: '#64748b', fontWeight: 600, fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.06em', whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {optimize.map((p, i) => {
                  const cfg = STATUS_CONFIG[p.stock_status];
                  return (
                    <tr key={p.product_id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', background: i % 2 === 0 ? 'rgba(255,255,255,0.01)' : 'transparent' }}
                      onMouseEnter={e => e.currentTarget.style.background = 'rgba(99,102,241,0.07)'}
                      onMouseLeave={e => e.currentTarget.style.background = i % 2 === 0 ? 'rgba(255,255,255,0.01)' : 'transparent'}>
                      <td style={{ padding: '12px', fontWeight: 600, color: '#e2e8f0' }}>{p.product_name}</td>
                      <td style={{ padding: '12px', color: '#64748b', fontFamily: 'monospace' }}>{p.sku}</td>
                      <td style={{ padding: '12px' }}>
                        <span style={{ padding: '3px 10px', borderRadius: '6px', fontSize: '11px', fontWeight: 600, background: cfg.bg, color: cfg.color }}>
                          {cfg.label}
                        </span>
                      </td>
                      <td style={{ padding: '12px', color: '#e2e8f0', fontWeight: 600 }}>{p.current_stock}</td>
                      <td style={{ padding: '12px', color: '#94a3b8' }}>{p.recommended_min_stock}</td>
                      <td style={{ padding: '12px', color: '#94a3b8' }}>{p.recommended_max_stock}</td>
                      <td style={{ padding: '12px', color: '#a5b4fc', fontWeight: 700 }}>{p.economic_order_qty}</td>
                      <td style={{ padding: '12px', color: '#64748b' }}>{Number(p.annual_demand).toLocaleString()}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

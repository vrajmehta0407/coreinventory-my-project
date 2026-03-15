import React, { useState } from 'react';
import { useAIStore } from '../../store/ai.store';
import { cardStyle, cardTitleStyle, Spinner, Empty } from './AIInsightsDashboard';

export default function DeadStockList() {
  const { deadStock, loading, fetchDeadStock } = useAIStore();
  const [threshold, setThreshold] = useState(90);

  const handleChange = (t) => {
    setThreshold(t);
    fetchDeadStock(t);
  };

  const totalHoldingCost = deadStock.reduce((s, p) => s + (p.estimated_holding_cost || 0), 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px' }}>
        {[
          { label: 'Dead Stock Items', value: deadStock.length, color: '#64748b', icon: '💤' },
          { label: 'Total Units Affected', value: deadStock.reduce((s, p) => s + p.current_stock, 0), color: '#f59e0b', icon: '📦' },
          { label: 'Est. Holding Cost', value: `$${totalHoldingCost.toFixed(0)}`, color: '#ef4444', icon: '💸' },
        ].map(k => (
          <div key={k.label} style={{ padding: '18px', borderRadius: '14px', background: 'var(--bg-2,#1e293b)', border: '1px solid rgba(255,255,255,0.06)', textAlign: 'center' }}>
            <div style={{ fontSize: '24px' }}>{k.icon}</div>
            <div style={{ fontSize: '24px', fontWeight: 800, color: k.color, marginTop: '4px' }}>{k.value}</div>
            <div style={{ fontSize: '12px', color: '#64748b' }}>{k.label}</div>
          </div>
        ))}
      </div>

      <div style={cardStyle}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
          <h3 style={{ ...cardTitleStyle, margin: 0 }}>💤 Dead & Slow Stock ({deadStock.length})</h3>
          <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
            <span style={{ fontSize: '12px', color: '#64748b', marginRight: '4px' }}>Dormant for:</span>
            {[60, 90, 120, 180].map(t => (
              <button key={t} onClick={() => handleChange(t)}
                style={{ padding: '5px 12px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontSize: '12px', fontWeight: 600, background: threshold === t ? 'linear-gradient(135deg, #6366f1, #a855f7)' : 'rgba(255,255,255,0.07)', color: threshold === t ? '#fff' : '#94a3b8', transition: 'all 0.2s' }}>
                {t}d+
              </button>
            ))}
          </div>
        </div>

        {loading.deadStock ? <Spinner /> : deadStock.length === 0 ? (
          <Empty msg="✅ No dead or slow-moving stock detected" />
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                  {['Product', 'SKU', 'Classification', 'Current Stock', 'Days Dormant', 'Last Movement', 'Est. Holding Cost'].map(h => (
                    <th key={h} style={{ padding: '10px 12px', textAlign: 'left', color: '#64748b', fontWeight: 600, fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {deadStock.map((p, i) => (
                  <tr key={p.product_id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', background: i % 2 === 0 ? 'rgba(255,255,255,0.01)' : 'transparent' }}
                    onMouseEnter={e => e.currentTarget.style.background = 'rgba(99,102,241,0.07)'}
                    onMouseLeave={e => e.currentTarget.style.background = i % 2 === 0 ? 'rgba(255,255,255,0.01)' : 'transparent'}>
                    <td style={{ padding: '12px', fontWeight: 600, color: '#e2e8f0' }}>{p.product_name}</td>
                    <td style={{ padding: '12px', color: '#64748b', fontFamily: 'monospace' }}>{p.sku}</td>
                    <td style={{ padding: '12px' }}>
                      <span style={{ padding: '3px 10px', borderRadius: '6px', fontSize: '11px', fontWeight: 600, background: p.classification === 'dead_stock' ? 'rgba(100,116,139,0.2)' : 'rgba(245,158,11,0.15)', color: p.classification === 'dead_stock' ? '#94a3b8' : '#f59e0b', textTransform: 'capitalize' }}>
                        {p.classification === 'dead_stock' ? '💤 Dead Stock' : '🐢 Slow Moving'}
                      </span>
                    </td>
                    <td style={{ padding: '12px', color: '#e2e8f0' }}>{p.current_stock} {p.unit_of_measure}</td>
                    <td style={{ padding: '12px', color: p.days_dormant >= 180 ? '#ef4444' : p.days_dormant >= 90 ? '#f59e0b' : '#94a3b8', fontWeight: 600 }}>{p.days_dormant === 999 ? 'Never moved' : `${p.days_dormant}d`}</td>
                    <td style={{ padding: '12px', color: '#64748b' }}>{p.last_movement_at ? new Date(p.last_movement_at).toLocaleDateString() : 'Never'}</td>
                    <td style={{ padding: '12px', color: '#ef4444', fontWeight: 600 }}>${(p.estimated_holding_cost || 0).toFixed(0)}</td>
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

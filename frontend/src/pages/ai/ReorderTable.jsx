import React, { useState } from 'react';
import { useAIStore } from '../../store/ai.store';
import { cardStyle, cardTitleStyle, UrgencyBadge, Spinner, Empty } from './AIInsightsDashboard';

export default function ReorderTable() {
  const { reorderSuggestions, loading } = useAIStore();
  const [filter, setFilter] = useState('all');
  const [sort, setSort] = useState('urgency');

  const urgencies = ['all', 'critical', 'high', 'medium', 'low'];
  const urgencyOrder = { critical: 0, high: 1, medium: 2, low: 3 };

  const filtered = reorderSuggestions
    .filter(r => filter === 'all' || r.urgency === filter)
    .sort((a, b) => {
      if (sort === 'urgency') return urgencyOrder[a.urgency] - urgencyOrder[b.urgency];
      if (sort === 'stockout') return a.days_until_stockout - b.days_until_stockout;
      if (sort === 'qty') return b.suggested_reorder_qty - a.suggested_reorder_qty;
      return 0;
    });

  return (
    <div style={cardStyle}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
        <h3 style={{ ...cardTitleStyle, margin: 0 }}>📦 Smart Reorder Suggestions ({reorderSuggestions.length})</h3>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: '4px' }}>
            {urgencies.map(u => (
              <button key={u} onClick={() => setFilter(u)}
                style={{ padding: '4px 12px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontSize: '12px', fontWeight: 600, textTransform: 'capitalize', background: filter === u ? 'linear-gradient(135deg, #6366f1, #a855f7)' : 'rgba(255,255,255,0.07)', color: filter === u ? '#fff' : '#94a3b8', transition: 'all 0.2s' }}>
                {u}
              </button>
            ))}
          </div>
          <select onChange={e => setSort(e.target.value)} value={sort} style={{ padding: '5px 10px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.07)', color: '#f1f5f9', fontSize: '12px', outline: 'none' }}>
            <option value="urgency">Sort: Urgency</option>
            <option value="stockout">Sort: Stockout Days</option>
            <option value="qty">Sort: Reorder Qty</option>
          </select>
        </div>
      </div>

      {loading.reorder ? <Spinner /> : filtered.length === 0 ? <Empty msg="✅ No reorder suggestions for selected filter" /> : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                {['Urgency', 'Product', 'SKU', 'Current Stock', 'Avg Daily', 'Stockout In', 'Safety Stock', 'Reorder Qty'].map(h => (
                  <th key={h} style={{ padding: '10px 12px', textAlign: 'left', color: '#64748b', fontWeight: 600, fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.06em', whiteSpace: 'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((r, i) => (
                <tr key={r.product_id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', background: i % 2 === 0 ? 'rgba(255,255,255,0.01)' : 'transparent', transition: 'background 0.15s' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'rgba(99,102,241,0.07)'}
                  onMouseLeave={e => e.currentTarget.style.background = i % 2 === 0 ? 'rgba(255,255,255,0.01)' : 'transparent'}>
                  <td style={{ padding: '12px 12px' }}><UrgencyBadge urgency={r.urgency} /></td>
                  <td style={{ padding: '12px 12px', fontWeight: 600, color: '#e2e8f0' }}>{r.product_name}</td>
                  <td style={{ padding: '12px 12px', color: '#64748b', fontFamily: 'monospace' }}>{r.sku}</td>
                  <td style={{ padding: '12px 12px', color: r.current_stock < r.safety_stock ? '#ef4444' : '#e2e8f0', fontWeight: r.current_stock < r.safety_stock ? 700 : 400 }}>{r.current_stock}</td>
                  <td style={{ padding: '12px 12px', color: '#94a3b8' }}>{r.avg_daily_demand}</td>
                  <td style={{ padding: '12px 12px', color: r.days_until_stockout < 7 ? '#ef4444' : '#f59e0b', fontWeight: 600 }}>{r.days_until_stockout === 999 ? '∞' : `${r.days_until_stockout}d`}</td>
                  <td style={{ padding: '12px 12px', color: '#94a3b8' }}>{r.safety_stock}</td>
                  <td style={{ padding: '12px 12px' }}>
                    <span style={{ padding: '4px 12px', borderRadius: '8px', background: 'rgba(99,102,241,0.15)', color: '#a5b4fc', fontWeight: 700, fontSize: '14px' }}>+{r.suggested_reorder_qty}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

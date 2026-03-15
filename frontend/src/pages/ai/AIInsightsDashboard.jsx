import React, { useEffect, useState, useRef } from 'react';
import ai from '../../api/ai';
import { useAIStore } from '../../store/ai.store';
import ForecastChart from './ForecastChart';
import ReorderTable from './ReorderTable';
import AnomalyAlerts from './AnomalyAlerts';
import DeadStockList from './DeadStockList';
import AIAssistant from './AIAssistant';
import InsightsPanel from './InsightsPanel';
import InventoryHealthScore from './InventoryHealthScore';
import OptimizePanel from './OptimizePanel';

const TABS = [
  { id: 'overview',   label: '📊 Overview' },
  { id: 'forecast',   label: '📈 Forecast' },
  { id: 'reorder',    label: '📦 Reorder' },
  { id: 'anomalies',  label: '🚨 Anomalies' },
  { id: 'deadstock',  label: '💤 Dead Stock' },
  { id: 'insights',   label: '🔍 Insights' },
  { id: 'optimize',   label: '⚙️ Optimize' },
  { id: 'assistant',  label: '🤖 AI Chat' },
];

export default function AIInsightsDashboard() {
  const { serviceOnline, reorderSuggestions, lowStock, anomalies, deadStock, fetchAll } = useAIStore();
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => { fetchAll(); }, []);

  const criticalReorders = reorderSuggestions.filter(r => r.urgency === 'critical' || r.urgency === 'high').length;
  const criticalAnomalies = anomalies.filter(a => a.severity === 'critical' || a.severity === 'high').length;

  // Compute health score 0-100
  const total = reorderSuggestions.length + deadStock.length + criticalAnomalies + lowStock.length;
  const healthScore = Math.max(0, Math.round(100 - (total * 5)));

  return (
    <div style={{ padding: '24px', minHeight: '100vh', background: 'var(--bg-1, #0f172a)', color: 'var(--text-1, #f1f5f9)' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 700, background: 'linear-gradient(135deg, #6366f1, #a855f7, #ec4899)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            🤖 AI Intelligence Center
          </h1>
          <p style={{ margin: '4px 0 0', color: 'var(--text-muted, #94a3b8)', fontSize: '14px' }}>
            Demand forecasting, anomaly detection, and smart inventory insights
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 16px', borderRadius: '20px', background: serviceOnline === true ? 'rgba(34,197,94,0.15)' : serviceOnline === false ? 'rgba(239,68,68,0.15)' : 'rgba(148,163,184,0.15)', border: `1px solid ${serviceOnline === true ? 'rgba(34,197,94,0.4)' : serviceOnline === false ? 'rgba(239,68,68,0.4)' : 'rgba(148,163,184,0.3)'}` }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: serviceOnline === true ? '#22c55e' : serviceOnline === false ? '#ef4444' : '#94a3b8', display: 'inline-block', animation: serviceOnline === true ? 'pulse 2s infinite' : 'none' }} />
          <span style={{ fontSize: '13px', fontWeight: 500 }}>
            AI Service: {serviceOnline === true ? 'Online' : serviceOnline === false ? 'Offline' : 'Checking...'}
          </span>
        </div>
      </div>

      {serviceOnline === false && (
        <div style={{ padding: '16px', borderRadius: '12px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', marginBottom: '24px', display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
          <span style={{ fontSize: '20px' }}>⚠️</span>
          <div>
            <strong>AI service is not running.</strong>
            <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#94a3b8' }}>
              Start it with: <code style={{ background: 'rgba(0,0,0,0.3)', padding: '2px 6px', borderRadius: 4 }}>cd ai-service && uvicorn main:app --host 127.0.0.1 --port 8000</code>
            </p>
          </div>
        </div>
      )}

      {/* Tab Navigation */}
      <div style={{ display: 'flex', gap: '4px', marginBottom: '24px', background: 'var(--bg-2, #1e293b)', padding: '6px', borderRadius: '14px', flexWrap: 'wrap' }}>
        {TABS.map(t => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            style={{ padding: '8px 16px', borderRadius: '10px', border: 'none', cursor: 'pointer', fontSize: '13px', fontWeight: 500, transition: 'all 0.2s', background: activeTab === t.id ? 'linear-gradient(135deg, #6366f1, #a855f7)' : 'transparent', color: activeTab === t.id ? '#fff' : '#94a3b8', boxShadow: activeTab === t.id ? '0 2px 8px rgba(99,102,241,0.4)' : 'none' }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <OverviewTab healthScore={healthScore} criticalReorders={criticalReorders} criticalAnomalies={criticalAnomalies} />
      )}
      {activeTab === 'forecast'  && <ForecastChart />}
      {activeTab === 'reorder'   && <ReorderTable />}
      {activeTab === 'anomalies' && <AnomalyAlerts />}
      {activeTab === 'deadstock' && <DeadStockList />}
      {activeTab === 'insights'  && <InsightsPanel />}
      {activeTab === 'optimize'  && <OptimizePanel />}
      {activeTab === 'assistant' && <AIAssistant />}
    </div>
  );
}

function OverviewTab({ healthScore, criticalReorders, criticalAnomalies }) {
  const { reorderSuggestions, lowStock, anomalies, deadStock, insights, loading } = useAIStore();

  const kpis = [
    { label: 'At-Risk Products', value: lowStock.length, icon: '⚡', color: '#f59e0b', bg: 'rgba(245,158,11,0.1)' },
    { label: 'Urgent Reorders', value: criticalReorders, icon: '📦', color: '#ef4444', bg: 'rgba(239,68,68,0.1)' },
    { label: 'Anomalies (30d)', value: anomalies.length, icon: '🚨', color: '#f97316', bg: 'rgba(249,115,22,0.1)' },
    { label: 'Dead Stock Items', value: deadStock.length, icon: '💤', color: '#64748b', bg: 'rgba(100,116,139,0.1)' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Health + KPIs row */}
      <div style={{ display: 'grid', gridTemplateColumns: '200px 1fr', gap: '20px', alignItems: 'start' }}>
        <InventoryHealthScore score={healthScore} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '14px' }}>
          {kpis.map(k => (
            <div key={k.label} style={{ padding: '18px', borderRadius: '16px', background: k.bg, border: `1px solid ${k.color}33`, textAlign: 'center' }}>
              <div style={{ fontSize: '28px' }}>{k.icon}</div>
              <div style={{ fontSize: '28px', fontWeight: 700, color: k.color }}>{k.value}</div>
              <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '2px' }}>{k.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Top movers + top reorders */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        {/* Top selling */}
        <div style={cardStyle}>
          <h3 style={cardTitleStyle}>🚀 Fastest Moving Products</h3>
          {loading.insights ? <Spinner /> : (insights?.top_movers || []).length === 0 ? <Empty msg="No movement data yet" /> : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {(insights?.top_movers || []).slice(0, 5).map((p, i) => (
                <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '10px', borderRadius: '10px', background: 'rgba(255,255,255,0.04)' }}>
                  <span style={{ width: 24, height: 24, borderRadius: '50%', background: 'linear-gradient(135deg, #6366f1, #a855f7)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: 700, flexShrink: 0 }}>{i + 1}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '13px', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.product_name}</div>
                    <div style={{ fontSize: '11px', color: '#94a3b8' }}>{p.sku}</div>
                  </div>
                  <span style={{ color: '#22c55e', fontWeight: 700, fontSize: '14px' }}>{p.total_out_30d} units</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Urgent reorders */}
        <div style={cardStyle}>
          <h3 style={cardTitleStyle}>🆘 Urgent Action Required</h3>
          {loading.reorder ? <Spinner /> : reorderSuggestions.filter(r => r.urgency === 'critical' || r.urgency === 'high').length === 0 ? (
            <Empty msg="✅ No urgent reorders needed" />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {reorderSuggestions.filter(r => r.urgency === 'critical' || r.urgency === 'high').slice(0, 5).map(r => (
                <div key={r.product_id} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '10px', borderRadius: '10px', background: 'rgba(255,255,255,0.04)' }}>
                  <UrgencyBadge urgency={r.urgency} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '13px', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.product_name}</div>
                    <div style={{ fontSize: '11px', color: '#94a3b8' }}>~{r.days_until_stockout}d until stockout</div>
                  </div>
                  <span style={{ fontWeight: 700, fontSize: '14px', color: '#f59e0b' }}>+{r.suggested_reorder_qty}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent anomalies */}
      {anomalies.length > 0 && (
        <div style={cardStyle}>
          <h3 style={cardTitleStyle}>🚨 Recent Anomalies</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '12px' }}>
            {anomalies.slice(0, 4).map(a => (
              <div key={a.movement_id} style={{ padding: '14px', borderRadius: '12px', background: `${severityColor(a.severity)}11`, border: `1px solid ${severityColor(a.severity)}44` }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                  <SeverityIcon severity={a.severity} />
                  <span style={{ fontSize: '12px', fontWeight: 600, color: severityColor(a.severity), textTransform: 'uppercase', letterSpacing: '0.05em' }}>{a.severity}</span>
                </div>
                <div style={{ fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>{a.product_name}</div>
                <div style={{ fontSize: '12px', color: '#94a3b8' }}>{a.description}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Shared helpers ───────────────────────────────────────────
export const cardStyle = {
  background: 'var(--bg-2, #1e293b)',
  borderRadius: '16px',
  padding: '20px',
  border: '1px solid rgba(255,255,255,0.06)',
};

export const cardTitleStyle = {
  margin: '0 0 16px',
  fontSize: '15px',
  fontWeight: 700,
  color: '#e2e8f0',
};

export function UrgencyBadge({ urgency }) {
  const colors = { critical: '#ef4444', high: '#f97316', medium: '#f59e0b', low: '#22c55e' };
  return (
    <span style={{ padding: '2px 10px', borderRadius: '20px', fontSize: '11px', fontWeight: 700, background: `${colors[urgency] || colors.low}22`, color: colors[urgency] || colors.low, textTransform: 'uppercase', border: `1px solid ${colors[urgency] || colors.low}44`, whiteSpace: 'nowrap' }}>
      {urgency}
    </span>
  );
}

export function severityColor(s) {
  return ({ critical: '#ef4444', high: '#f97316', medium: '#f59e0b', low: '#22c55e' })[s] || '#94a3b8';
}

export function SeverityIcon({ severity }) {
  return <span>{({ critical: '🔴', high: '🟠', medium: '🟡', low: '🟢' })[severity] || '⚪'}</span>;
}

export function Spinner() {
  return <div style={{ textAlign: 'center', color: '#6366f1', padding: '32px', fontSize: '24px' }}>⏳</div>;
}

export function Empty({ msg }) {
  return <div style={{ textAlign: 'center', color: '#475569', padding: '32px', fontSize: '14px' }}>{msg || 'No data'}</div>;
}

import React, { useState } from 'react';
import { useAIStore } from '../../store/ai.store';
import { cardStyle, cardTitleStyle, SeverityIcon, severityColor, Spinner, Empty } from './AIInsightsDashboard';

const TYPE_LABELS = {
  large_withdrawal: 'Large Withdrawal',
  suspicious_adjustment: 'Suspicious Adjustment',
  abnormal_transfer: 'Abnormal Transfer',
  unusual_movement: 'Unusual Movement',
};

export default function AnomalyAlerts() {
  const { anomalies, loading, fetchAnomalies } = useAIStore();
  const [daysBack, setDaysBack] = useState(30);
  const [severityFilter, setSeverityFilter] = useState('all');

  const handleDaysChange = (d) => {
    setDaysBack(d);
    fetchAnomalies(d);
  };

  const filtered = severityFilter === 'all'
    ? anomalies
    : anomalies.filter(a => a.severity === severityFilter);

  const counts = {
    critical: anomalies.filter(a => a.severity === 'critical').length,
    high: anomalies.filter(a => a.severity === 'high').length,
    medium: anomalies.filter(a => a.severity === 'medium').length,
    low: anomalies.filter(a => a.severity === 'low').length,
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Summary cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px' }}>
        {Object.entries(counts).map(([sev, cnt]) => (
          <button key={sev} onClick={() => setSeverityFilter(sev === severityFilter ? 'all' : sev)}
            style={{ padding: '14px', borderRadius: '14px', border: `1px solid ${severityColor(sev)}${severityFilter === sev ? 'aa' : '33'}`, background: severityFilter === sev ? `${severityColor(sev)}22` : 'rgba(255,255,255,0.03)', cursor: 'pointer', textAlign: 'center', transition: 'all 0.2s' }}>
            <div style={{ fontSize: '22px', fontWeight: 800, color: severityColor(sev) }}>{cnt}</div>
            <div style={{ fontSize: '11px', color: '#64748b', textTransform: 'capitalize', marginTop: '2px' }}>{sev}</div>
          </button>
        ))}
      </div>

      <div style={cardStyle}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
          <h3 style={{ ...cardTitleStyle, margin: 0 }}>🚨 Anomaly Detection ({filtered.length})</h3>
          <div style={{ display: 'flex', gap: '4px' }}>
            {[7, 14, 30, 90].map(d => (
              <button key={d} onClick={() => handleDaysChange(d)}
                style={{ padding: '5px 12px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontSize: '12px', fontWeight: 600, background: daysBack === d ? 'linear-gradient(135deg, #6366f1, #a855f7)' : 'rgba(255,255,255,0.07)', color: daysBack === d ? '#fff' : '#94a3b8', transition: 'all 0.2s' }}>
                {d}d
              </button>
            ))}
          </div>
        </div>

        {loading.anomalies ? <Spinner /> : filtered.length === 0 ? (
          <Empty msg="✅ No anomalous movements detected in this period" />
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '14px' }}>
            {filtered.map(a => (
              <div key={a.movement_id} style={{ padding: '16px', borderRadius: '14px', background: `${severityColor(a.severity)}0d`, border: `1px solid ${severityColor(a.severity)}33`, transition: 'transform 0.15s, box-shadow 0.15s' }}
                onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = `0 8px 24px ${severityColor(a.severity)}22`; }}
                onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'none'; }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <SeverityIcon severity={a.severity} />
                    <span style={{ fontSize: '11px', fontWeight: 700, color: severityColor(a.severity), textTransform: 'uppercase', letterSpacing: '0.07em' }}>{a.severity}</span>
                  </div>
                  <span style={{ fontSize: '11px', color: '#475569', background: 'rgba(255,255,255,0.06)', padding: '2px 8px', borderRadius: '6px' }}>
                    {TYPE_LABELS[a.anomaly_type] || a.anomaly_type}
                  </span>
                </div>
                <div style={{ fontSize: '14px', fontWeight: 700, color: '#e2e8f0', marginBottom: '4px' }}>{a.product_name}</div>
                <div style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '8px' }}>{a.description}</div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '11px', color: '#475569' }}>Z-score: <strong style={{ color: '#e2e8f0' }}>{a.z_score}</strong></span>
                  <span style={{ fontSize: '11px', color: '#475569' }}>{new Date(a.detected_at).toLocaleDateString()}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { ComposedChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { useAIStore } from '../../store/ai.store';
import { cardStyle, cardTitleStyle, Spinner, Empty } from './AIInsightsDashboard';
import ai from '../../api/ai';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export default function ForecastChart() {
  const [products, setProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState('');
  const [days, setDays] = useState(7);
  const [forecastData, setForecastData] = useState(null);
  const [fetching, setFetching] = useState(false);
  const [localError, setLocalError] = useState(null);
  const [loadingProducts, setLoadingProducts] = useState(true);

  // Fetch product list using correct backend URL
  useEffect(() => {
    const token = JSON.parse(localStorage.getItem('auth-storage') || '{}')?.state?.token;
    setLoadingProducts(true);
    fetch(`${API_BASE}/products?limit=200`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(r => r.json())
      .then(d => {
        const list = d.data || [];
        setProducts(list);
        if (list.length > 0) setSelectedProduct(String(list[0].id));
      })
      .catch(err => {
        console.error('Failed to load products:', err);
        setLocalError('Failed to load product list. Ensure backend is running.');
      })
      .finally(() => setLoadingProducts(false));
  }, []);

  // Fetch forecast whenever product or days change
  useEffect(() => {
    if (!selectedProduct) return;
    setFetching(true);
    setLocalError(null);
    setForecastData(null);
    ai.forecast(parseInt(selectedProduct, 10), days)
      .then(res => setForecastData(res))
      .catch(e => setLocalError(
        e.response?.data?.error ||
        e.response?.data?.detail ||
        e.message ||
        'AI service unavailable'
      ))
      .finally(() => setFetching(false));
  }, [selectedProduct, days]);

  const chartData = forecastData?.forecast || [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={cardStyle}>
        {/* Header + Controls */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
          <h3 style={{ ...cardTitleStyle, margin: 0 }}>📈 Demand Forecast</h3>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
            {/* Product selector */}
            {loadingProducts ? (
              <span style={{ color: '#64748b', fontSize: 13 }}>Loading products…</span>
            ) : (
              <select
                value={selectedProduct}
                onChange={e => setSelectedProduct(e.target.value)}
                style={selStyle}
              >
                {products.length === 0
                  ? <option value="">No products found</option>
                  : products.map(p => (
                      <option key={p.id} value={String(p.id)}>{p.name} ({p.sku})</option>
                    ))
                }
              </select>
            )}
            {/* Horizon buttons */}
            {[7, 14, 30].map(d => (
              <button key={d} onClick={() => setDays(d)}
                style={{
                  padding: '6px 16px', borderRadius: '8px', border: 'none',
                  cursor: 'pointer', fontWeight: 600, fontSize: '13px', transition: 'all 0.2s',
                  background: days === d ? 'linear-gradient(135deg,#6366f1,#a855f7)' : 'rgba(255,255,255,0.08)',
                  color: days === d ? '#fff' : '#94a3b8',
                  boxShadow: days === d ? '0 2px 8px rgba(99,102,241,0.35)' : 'none',
                }}>
                {d}d
              </button>
            ))}
          </div>
        </div>

        {/* Body */}
        {fetching ? (
          <Spinner />
        ) : localError ? (
          <div style={{ padding: '24px', textAlign: 'center', color: '#ef4444', fontSize: '14px' }}>
            ⚠️ {localError}
          </div>
        ) : chartData.length === 0 ? (
          <Empty msg="No forecast data — select a product with movement history" />
        ) : (
          <>
            {/* Stats row */}
            {forecastData && (
              <div style={{ display: 'flex', gap: '12px', marginBottom: '16px', flexWrap: 'wrap' }}>
                {[
                  { label: 'Product',           value: forecastData.product_name },
                  { label: 'SKU',               value: forecastData.sku },
                  { label: 'Avg Daily Demand',  value: `${forecastData.avg_daily_demand} units` },
                  { label: 'Horizon',           value: `${days} days` },
                ].map(s => (
                  <div key={s.label} style={{ padding: '8px 14px', borderRadius: '10px', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}>
                    <div style={{ fontSize: '10px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em' }}>{s.label}</div>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: '#e2e8f0', marginTop: '2px' }}>{s.value}</div>
                  </div>
                ))}
              </div>
            )}

            {/* Chart */}
            <ResponsiveContainer width="100%" height={320}>
              <ComposedChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                <defs>
                  <linearGradient id="forecastGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#6366f1" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="ciGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#a855f7" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#a855f7" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis
                  dataKey="date"
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  tickFormatter={v => v ? v.slice(5) : ''}
                />
                <YAxis tick={{ fill: '#64748b', fontSize: 11 }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px', color: '#f1f5f9' }}
                  formatter={(v, n) => [typeof v === 'number' ? v.toFixed(1) : v, n]}
                />
                <Legend wrapperStyle={{ color: '#94a3b8', fontSize: '12px' }} />
                <Area type="monotone" dataKey="high"          name="Upper CI"  stroke="rgba(168,85,247,0.4)"  strokeDasharray="4 3" fill="url(#ciGrad)" />
                <Area type="monotone" dataKey="predicted_qty" name="Forecast"  stroke="#6366f1" strokeWidth={2.5} fill="url(#forecastGrad)" dot={{ fill: '#6366f1', r: 4 }} activeDot={{ r: 7 }} />
                <Area type="monotone" dataKey="low"           name="Lower CI"  stroke="rgba(168,85,247,0.4)"  strokeDasharray="4 3" fill="rgba(0,0,0,0)" />
              </ComposedChart>
            </ResponsiveContainer>
          </>
        )}
      </div>
    </div>
  );
}

const selStyle = {
  padding: '7px 12px', borderRadius: '8px',
  background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)',
  color: '#f1f5f9', fontSize: '13px', outline: 'none', minWidth: '200px',
};

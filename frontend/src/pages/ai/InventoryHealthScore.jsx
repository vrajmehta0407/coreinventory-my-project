import React from 'react';
import { cardStyle, cardTitleStyle } from './AIInsightsDashboard';

const SCORE_CONFIG = [
  { min: 80, label: 'Excellent', color: '#22c55e' },
  { min: 60, label: 'Good',      color: '#84cc16' },
  { min: 40, label: 'Fair',      color: '#f59e0b' },
  { min: 20, label: 'Poor',      color: '#f97316' },
  { min: 0,  label: 'Critical',  color: '#ef4444' },
];

function getConfig(score) {
  return SCORE_CONFIG.find(c => score >= c.min) || SCORE_CONFIG[SCORE_CONFIG.length - 1];
}

export default function InventoryHealthScore({ score }) {
  const cfg = getConfig(score);
  const circumference = 2 * Math.PI * 54; // r=54
  const strokeDashoffset = circumference - (score / 100) * circumference;

  return (
    <div style={{ ...cardStyle, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '20px', textAlign: 'center' }}>
      <div style={{ position: 'relative', width: 120, height: 120 }}>
        <svg width="120" height="120" style={{ transform: 'rotate(-90deg)' }}>
          <circle cx="60" cy="60" r="54" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="10" />
          <circle
            cx="60" cy="60" r="54" fill="none"
            stroke={cfg.color} strokeWidth="10"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            style={{ transition: 'stroke-dashoffset 1s ease' }}
          />
        </svg>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ fontSize: '24px', fontWeight: 800, color: cfg.color }}>{score}</span>
          <span style={{ fontSize: '10px', color: '#94a3b8', fontWeight: 500 }}>/ 100</span>
        </div>
      </div>
      <div style={{ marginTop: '10px' }}>
        <div style={{ fontSize: '13px', fontWeight: 700, color: cfg.color }}>{cfg.label}</div>
        <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>Inventory Health</div>
      </div>
    </div>
  );
}

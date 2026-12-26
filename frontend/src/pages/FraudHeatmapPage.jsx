import React, { useState, useEffect } from 'react';
import { 
  Grid, 
  Clock, 
  Calendar, 
  MapPin, 
  Layers, 
  AlertTriangle, 
  BarChart2, 
  ShieldAlert, 
  Info, 
  Sparkles,
  TrendingUp,
  Activity,
  Compass
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell
} from 'recharts';
import { getFraudHeatmapPatterns } from '../api';
import LoadingSpinner from '../components/LoadingSpinner';

const DAYS_OF_WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function FraudHeatmapPage({ setActivePage }) {
  const [datasetType, setDatasetType] = useState('ieee_fraud');
  const [metricMode, setMetricMode] = useState('risk'); // 'risk' or 'volume'
  const [heatmapData, setHeatmapData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [hoveredCell, setHoveredCell] = useState(null);
  const [error, setError] = useState(null);

  const fetchData = async (type = datasetType) => {
    setLoading(true);
    setError(null);
    try {
      const data = await getFraudHeatmapPatterns(null, type);
      setHeatmapData(data);
    } catch (err) {
      console.error('Error fetching heatmap patterns:', err);
      setError('Failed to compute spatio-temporal heatmap patterns.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(datasetType);
  }, [datasetType]);

  // Determine cell color based on risk rate or volume
  const getCellColor = (val, maxVal, isRisk) => {
    if (!val || val === 0) return 'bg-white/[0.03] border-white/[0.05] text-slate-600';
    const ratio = Math.min(1, val / (maxVal || 1));
    
    if (isRisk) {
      if (ratio > 0.75) return 'bg-rose-500/80 text-white font-bold border-rose-400 shadow-[0_0_12px_rgba(244,63,94,0.6)]';
      if (ratio > 0.50) return 'bg-amber-500/70 text-white font-semibold border-amber-400 shadow-[0_0_8px_rgba(245,158,11,0.4)]';
      if (ratio > 0.25) return 'bg-indigo-600/60 text-slate-200 border-indigo-400';
      return 'bg-blue-600/30 text-slate-300 border-blue-500/30';
    } else {
      if (ratio > 0.75) return 'bg-cyan-500/80 text-white font-bold border-cyan-400 shadow-[0_0_12px_rgba(6,182,212,0.6)]';
      if (ratio > 0.50) return 'bg-blue-600/70 text-white font-semibold border-blue-400';
      if (ratio > 0.25) return 'bg-indigo-700/50 text-slate-300 border-indigo-500/30';
      return 'bg-blue-900/30 text-slate-400 border-blue-800/30';
    }
  };

  // Find max risk and max count for coloring
  // Transform backend hour_day_matrix into 7 rows x 24 columns
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const matrix = dayNames.map((dName, dayIdx) => {
    const dayItems = (heatmapData?.hour_day_matrix || []).filter(item => item.day === dayIdx);
    const hours = Array.from({ length: 24 }).map((_, h) => {
      const item = dayItems.find(i => i.hour === h) || {};
      return {
        hour: h,
        total_count: item.total_transactions || 0,
        fraud_count: item.fraud_transactions || 0,
        fraud_rate: item.fraud_rate_pct ? item.fraud_rate_pct / 100 : 0,
        activity_intensity: item.activity_intensity || 0,
        risk_intensity: item.risk_intensity || 0
      };
    });
    return { day_index: dayIdx, day_name: dName, hours };
  });

  const categories = (heatmapData?.category_analysis || heatmapData?.categories || []).map(c => ({
    category: c.category,
    total_count: c.total_transactions || c.total_count || 0,
    fraud_rate: c.fraud_rate_pct !== undefined ? c.fraud_rate_pct / 100 : (c.fraud_rate || 0)
  }));

  const countries = (heatmapData?.country_analysis || heatmapData?.countries || []).map(c => ({
    country: c.country,
    total_count: c.total_transactions || c.total_count || 0,
    fraud_rate: c.fraud_rate_pct !== undefined ? c.fraud_rate_pct / 100 : (c.fraud_rate || 0)
  }));

  const insights = heatmapData?.summary_insights || heatmapData?.insights || {};

  let maxRisk = 0;
  let maxCount = 0;
  matrix.forEach(row => {
    row.hours.forEach(h => {
      if (h.fraud_rate > maxRisk) maxRisk = h.fraud_rate;
      if (h.total_count > maxCount) maxCount = h.total_count;
    });
  });

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="glass-card p-6 rounded-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-4 border border-white/[0.08] relative overflow-hidden">
        <div className="absolute -top-12 -right-12 w-64 h-64 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-cyan-400 uppercase tracking-wider mb-1">
            <Compass className="w-4 h-4" />
            <span>Spatio-Temporal Pattern Intelligence</span>
          </div>
          <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight">
            Fraud Pattern Heatmap
          </h2>
          <p className="text-xs md:text-sm text-slate-400 max-w-2xl mt-1">
            Visualizing high-velocity anomaly surges across a <strong className="text-slate-200">7×24 Day-Hour matrix</strong>, transaction categories, and geographic origins.
          </p>
        </div>

        {/* Dataset & Mode Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="bg-white/[0.04] p-1 rounded-xl border border-white/[0.08] flex items-center">
            <button
              onClick={() => setDatasetType('ieee_fraud')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                datasetType === 'ieee_fraud'
                  ? 'bg-blue-600 text-white shadow-[0_0_12px_rgba(59,130,246,0.5)]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              IEEE-CIS
            </button>
            <button
              onClick={() => setDatasetType('paysim')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                datasetType === 'paysim'
                  ? 'bg-blue-600 text-white shadow-[0_0_12px_rgba(59,130,246,0.5)]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              PaySim
            </button>
            <button
              onClick={() => setDatasetType('online_retail')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                datasetType === 'online_retail'
                  ? 'bg-blue-600 text-white shadow-[0_0_12px_rgba(59,130,246,0.5)]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Retail II
            </button>
          </div>

          <div className="bg-white/[0.04] p-1 rounded-xl border border-white/[0.08] flex items-center">
            <button
              onClick={() => setMetricMode('risk')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                metricMode === 'risk'
                  ? 'bg-rose-600 text-white shadow-[0_0_12px_rgba(244,63,94,0.5)]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Fraud Risk Rate
            </button>
            <button
              onClick={() => setMetricMode('volume')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                metricMode === 'volume'
                  ? 'bg-cyan-600 text-white shadow-[0_0_12px_rgba(6,182,212,0.5)]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Activity Volume
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner message="Aggregating 7x24 spatio-temporal matrix..." />
      ) : (
        <>
          {/* Key Metric Highlights */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="glass-card p-4 rounded-xl border border-white/[0.08]">
              <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider flex items-center space-x-1">
                <Clock className="w-3.5 h-3.5 text-rose-400" />
                <span>Peak Risk Window</span>
              </div>
              <div className="text-lg md:text-xl font-bold text-rose-400 mt-1">
                {insights.peak_risk_hour || '02:00 - 04:00'}
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">Highest concentration of anomalies</div>
            </div>

            <div className="glass-card p-4 rounded-xl border border-white/[0.08]">
              <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider flex items-center space-x-1">
                <Activity className="w-3.5 h-3.5 text-cyan-400" />
                <span>Peak Traffic Hour</span>
              </div>
              <div className="text-lg md:text-xl font-bold text-cyan-400 mt-1">
                {insights.peak_transaction_hour || '14:00'}
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">Maximum legitimate throughput</div>
            </div>

            <div className="glass-card p-4 rounded-xl border border-white/[0.08]">
              <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider flex items-center space-x-1">
                <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
                <span>Top Vulnerable Channel</span>
              </div>
              <div className="text-lg md:text-xl font-bold text-amber-400 mt-1 truncate">
                {insights.peak_category || 'TRANSFER / W'}
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">High velocity & value risk</div>
            </div>

            <div className="glass-card p-4 rounded-xl border border-white/[0.08]">
              <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider flex items-center space-x-1">
                <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                <span>Dataset Records</span>
              </div>
              <div className="text-lg md:text-xl font-bold text-white mt-1">
                {heatmapData?.total_records_analyzed?.toLocaleString() || '—'}
              </div>
              <div className="text-[10px] text-emerald-400 mt-0.5">Analyzed & Mapped</div>
            </div>
          </div>

          {/* 7x24 Hour vs Day Heatmap Matrix Card */}
          <div className="glass-card p-5 rounded-2xl border border-white/[0.08]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="text-sm md:text-base font-bold text-white flex items-center space-x-2">
                  <Grid className="w-4 h-4 text-cyan-400" />
                  <span>7×24 Temporal Anomaly Matrix</span>
                </h3>
                <p className="text-xs text-slate-400">
                  Showing {metricMode === 'risk' ? 'Fraud Rate % (color intensity = risk level)' : 'Transaction Volume (color intensity = density)'} across Day of Week & Hour of Day
                </p>
              </div>

              {/* Legend */}
              <div className="flex items-center space-x-2 text-[10px] text-slate-400">
                <span>Low</span>
                <div className="flex space-x-1">
                  <div className="w-3.5 h-3.5 rounded bg-blue-600/30 border border-blue-500/30" />
                  <div className="w-3.5 h-3.5 rounded bg-indigo-600/60 border border-indigo-400" />
                  <div className="w-3.5 h-3.5 rounded bg-amber-500/70 border border-amber-400" />
                  <div className="w-3.5 h-3.5 rounded bg-rose-500/80 border border-rose-400" />
                </div>
                <span>High Risk</span>
              </div>
            </div>

            {/* Matrix Container */}
            <div className="overflow-x-auto pb-2">
              <div className="min-w-[760px]">
                {/* Hours Header (0 to 23) */}
                <div className="grid grid-cols-[80px_repeat(24,1fr)] gap-1 mb-1 text-[10px] text-slate-400 font-mono text-center">
                  <div className="text-left pl-2 font-sans text-slate-400">Day / Hr</div>
                  {Array.from({ length: 24 }).map((_, h) => (
                    <div key={h} className="truncate">
                      {h % 2 === 0 ? String(h).padStart(2, '0') : ''}
                    </div>
                  ))}
                </div>

                {/* Day Rows */}
                <div className="space-y-1">
                  {matrix.map((row) => (
                    <div key={row.day_index} className="grid grid-cols-[80px_repeat(24,1fr)] gap-1 items-center">
                      <div className="text-xs font-semibold text-slate-300 pl-2 truncate">
                        {row.day_name}
                      </div>

                      {row.hours?.map((h) => {
                        const isRiskMode = metricMode === 'risk';
                        const val = isRiskMode ? h.fraud_rate : h.total_count;
                        const maxVal = isRiskMode ? maxRisk : maxCount;
                        const colorClass = getCellColor(val, maxVal, isRiskMode);

                        return (
                          <div
                            key={h.hour}
                            onMouseEnter={() => setHoveredCell({ ...h, dayName: row.day_name })}
                            onMouseLeave={() => setHoveredCell(null)}
                            className={`h-7 rounded-md border flex items-center justify-center text-[10px] transition-all cursor-pointer hover:scale-110 hover:z-10 relative ${colorClass}`}
                          >
                            {isRiskMode ? (
                              h.fraud_rate > 0 ? `${(h.fraud_rate * 100).toFixed(0)}%` : '0'
                            ) : (
                              h.total_count > 0 ? (h.total_count > 99 ? '99+' : h.total_count) : '0'
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Cell Inspection Detail Strip */}
            <div className="mt-4 p-3 rounded-xl bg-white/[0.02] border border-white/[0.06] flex items-center justify-between text-xs">
              {hoveredCell ? (
                <div className="flex items-center space-x-6 text-slate-300">
                  <div className="flex items-center space-x-1.5">
                    <Calendar className="w-3.5 h-3.5 text-cyan-400" />
                    <span><strong>{hoveredCell.dayName}</strong> at <strong>{String(hoveredCell.hour).padStart(2, '0')}:00</strong></span>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    <Activity className="w-3.5 h-3.5 text-blue-400" />
                    <span>Transactions: <strong className="text-white">{hoveredCell.total_count}</strong></span>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
                    <span>Fraud Flagged: <strong className="text-rose-400">{hoveredCell.fraud_count}</strong> ({(hoveredCell.fraud_rate * 100).toFixed(1)}%)</span>
                  </div>
                </div>
              ) : (
                <span className="text-slate-400 italic">Hover over any time slot in the matrix to inspect exact transaction volume and fraud risk breakdown.</span>
              )}
            </div>
          </div>

          {/* Bottom Grid: Category Breakdown & Geographic Analysis */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Category Breakdown Card */}
            <div className="glass-card p-5 rounded-2xl border border-white/[0.08]">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm md:text-base font-bold text-white flex items-center space-x-2">
                    <BarChart2 className="w-4 h-4 text-purple-400" />
                    <span>Fraud Distribution by Category / Channel</span>
                  </h3>
                  <p className="text-xs text-slate-400">Risk intensity across transaction types</p>
                </div>
              </div>

              {categories && categories.length > 0 ? (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={categories}
                      layout="vertical"
                      margin={{ top: 10, right: 30, left: 30, bottom: 10 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#ffffff0a" />
                      <XAxis type="number" stroke="#94a3b8" fontSize={11} tickFormatter={(v) => `${(v * 100).toFixed(0)}%`} domain={[0, 'dataMax + 0.05']} />
                      <YAxis dataKey="category" type="category" stroke="#cbd5e1" fontSize={11} width={80} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '0.75rem', fontSize: '11px' }}
                        formatter={(val, name) => [
                          name === 'fraud_rate' ? `${(val * 100).toFixed(1)}%` : val,
                          name === 'fraud_rate' ? 'Fraud Rate' : 'Total Txns'
                        ]}
                      />
                      <Bar dataKey="fraud_rate" fill="#8B5CF6" radius={[0, 4, 4, 0]}>
                        {categories.map((entry, idx) => (
                          <Cell 
                            key={`cell-${idx}`} 
                            fill={entry.fraud_rate > 0.15 ? '#F43F5E' : entry.fraud_rate > 0.05 ? '#8B5CF6' : '#3B82F6'} 
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-48 flex items-center justify-center text-slate-400 text-xs">
                  No categorical breakdown available for this dataset schema.
                </div>
              )}
            </div>

            {/* Geographic Analysis or Schema Fallback Notice */}
            <div className="glass-card p-5 rounded-2xl border border-white/[0.08]">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm md:text-base font-bold text-white flex items-center space-x-2">
                    <MapPin className="w-4 h-4 text-cyan-400" />
                    <span>Geographic Origin Analysis</span>
                  </h3>
                  <p className="text-xs text-slate-400">Country and regional transaction density</p>
                </div>
              </div>

              {countries && countries.length > 0 ? (
                <div className="space-y-3">
                  {countries.slice(0, 5).map((c) => (
                    <div key={c.country} className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06] flex items-center justify-between">
                      <div className="flex items-center space-x-2.5">
                        <div className="w-7 h-7 rounded-lg bg-blue-500/20 text-cyan-400 flex items-center justify-center font-bold text-xs">
                          {c.country.substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div className="text-xs font-semibold text-white">{c.country}</div>
                          <div className="text-[10px] text-slate-400">{c.total_count} transactions</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs font-mono font-bold text-rose-400">{(c.fraud_rate * 100).toFixed(1)}%</div>
                        <div className="text-[10px] text-slate-400">Risk Rate</div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-6 rounded-xl bg-blue-950/20 border border-blue-500/20 text-center flex flex-col items-center justify-center space-y-2">
                  <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center text-cyan-400 mb-1">
                    <Info className="w-5 h-5" />
                  </div>
                  <h4 className="text-xs font-bold text-white">Geographic Data Notice</h4>
                  <p className="text-[11px] text-slate-300 max-w-sm leading-relaxed">
                    Geographic country attributes (e.g. <code>Country</code>, <code>addr2</code>) are not present in this dataset's schema. This is standard in mobile money systems (such as PaySim) and anonymized banking records.
                  </p>
                  <p className="text-[10px] text-slate-400">
                    Spatio-temporal intelligence continues to track time-zone offsets, day-of-week cadence, and transaction velocity.
                  </p>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
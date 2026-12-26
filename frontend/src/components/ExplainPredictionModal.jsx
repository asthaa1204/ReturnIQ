import React, { useState } from 'react';
import { 
  X, 
  ShieldAlert, 
  ShieldCheck, 
  AlertTriangle, 
  Info, 
  Clock, 
  Cpu, 
  Sparkles, 
  TrendingUp, 
  TrendingDown, 
  HelpCircle,
  Layers,
  ArrowRight
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  Cell, 
  ReferenceLine 
} from 'recharts';

export default function ExplainPredictionModal({ isOpen, onClose, explanation, loading, error }) {
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'features' | 'shap'

  if (!isOpen) return null;

  const isFraud = explanation?.prediction === 1 || explanation?.prediction_label === 'Fraudulent';
  const riskScore = explanation?.risk_score ?? (explanation?.fraud_probability ? (explanation.fraud_probability * 100).toFixed(1) : 0);

  // Prepare chart data for SHAP waterfall / contribution breakdown
  const chartData = (explanation?.top_contributing_features || []).map(f => ({
    name: f.feature,
    value: f.feature_value,
    contribution: f.contribution,
    isPositive: f.contribution > 0
  }));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto animate-fade-in">
      <div className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto glass-card rounded-3xl border border-white/10 shadow-[0_20px_60px_rgba(0,0,0,0.8)] p-6 md:p-8 space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-white/10">
          <div className="flex items-center space-x-3">
            <div className={`p-3 rounded-2xl ${
              isFraud 
                ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30 shadow-[0_0_15px_rgba(244,63,94,0.3)]' 
                : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 shadow-[0_0_15px_rgba(16,185,129,0.3)]'
            }`}>
              {isFraud ? <ShieldAlert className="w-6 h-6" /> : <ShieldCheck className="w-6 h-6" />}
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-xl font-bold text-white tracking-wide">
                  Transaction Prediction Explanation
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold tracking-wider uppercase bg-blue-500/20 text-blue-300 border border-blue-500/30">
                  SHAP Explainability
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5 flex items-center space-x-2">
                <span>Transaction ID: <strong className="text-slate-200">#{explanation?.transaction_id || 'N/A'}</strong></span>
                <span>•</span>
                <span className="flex items-center space-x-1">
                  <Clock className="w-3 h-3 text-slate-500" />
                  <span>{explanation?.prediction_timestamp ? new Date(explanation.prediction_timestamp).toLocaleString() : 'Recent'}</span>
                </span>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 border border-white/5 transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center space-y-3">
            <div className="w-10 h-10 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin shadow-[0_0_15px_rgba(6,182,212,0.4)]" />
            <p className="text-sm text-slate-300 font-medium">Computing SHAP feature attributions...</p>
            <p className="text-xs text-slate-500">Decomposing decision trees across velocity and card signals</p>
          </div>
        ) : error ? (
          <div className="p-6 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-300 space-y-2">
            <div className="flex items-center space-x-2 font-semibold">
              <AlertTriangle className="w-5 h-5" />
              <span>Explanation Unavailable</span>
            </div>
            <p className="text-xs text-rose-200/80">{error}</p>
          </div>
        ) : explanation ? (
          <>
            {/* Top Summary Banner */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {/* Verdict Card */}
              <div className={`p-4 rounded-2xl border ${
                isFraud 
                  ? 'bg-rose-950/30 border-rose-500/30 text-rose-200' 
                  : 'bg-emerald-950/30 border-emerald-500/30 text-emerald-200'
              }`}>
                <span className="text-[10px] font-semibold tracking-wider uppercase text-slate-400">Prediction Verdict</span>
                <div className="text-2xl font-black mt-1 flex items-center space-x-2">
                  <span>{explanation.prediction_label}</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  {isFraud ? 'Flagged as high-risk pattern' : 'Consistent with normal baseline'}
                </p>
              </div>

              {/* Risk Score Card */}
              <div className="p-4 rounded-2xl border border-white/10 bg-white/[0.02]">
                <span className="text-[10px] font-semibold tracking-wider uppercase text-slate-400">Model Risk Score</span>
                <div className="text-2xl font-black mt-1 text-white flex items-baseline space-x-1">
                  <span>{riskScore}%</span>
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                    riskScore >= 70 ? 'bg-rose-500/20 text-rose-400' :
                    riskScore >= 30 ? 'bg-amber-500/20 text-amber-400' : 'bg-emerald-500/20 text-emerald-400'
                  }`}>
                    {explanation.risk_level || (riskScore >= 70 ? 'High' : riskScore >= 30 ? 'Medium' : 'Low')}
                  </span>
                </div>
                {/* Progress bar */}
                <div className="w-full bg-slate-800 rounded-full h-1.5 mt-2 overflow-hidden">
                  <div 
                    className={`h-full rounded-full transition-all duration-500 ${
                      riskScore >= 70 ? 'bg-gradient-to-r from-amber-500 to-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.5)]' :
                      riskScore >= 30 ? 'bg-gradient-to-r from-blue-500 to-amber-500' : 'bg-gradient-to-r from-blue-500 to-emerald-400'
                    }`}
                    style={{ width: `${Math.min(100, Math.max(2, riskScore))}%` }}
                  />
                </div>
              </div>

              {/* Model Info Card */}
              <div className="p-4 rounded-2xl border border-white/10 bg-white/[0.02]">
                <span className="text-[10px] font-semibold tracking-wider uppercase text-slate-400">Model Engine</span>
                <div className="text-base font-bold text-white mt-1 flex items-center space-x-1.5">
                  <Cpu className="w-4 h-4 text-cyan-400" />
                  <span className="truncate">{explanation.model_name || 'Random Forest'}</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1 truncate">
                  {explanation.model_version || 'Supervised Classification'}
                </p>
              </div>

              {/* Attribution Engine Card */}
              <div className="p-4 rounded-2xl border border-white/10 bg-white/[0.02]">
                <span className="text-[10px] font-semibold tracking-wider uppercase text-slate-400">Methodology</span>
                <div className="text-base font-bold text-cyan-300 mt-1 flex items-center space-x-1.5">
                  <Sparkles className="w-4 h-4 text-purple-400" />
                  <span className="truncate">SHAP TreeExplainer</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Expected Base: {explanation.base_value ?? '0.035'}
                </p>
              </div>
            </div>

            {/* Plain-Language Narrative Explanation */}
            <div className="p-5 rounded-2xl bg-gradient-to-r from-blue-950/20 via-purple-950/20 to-slate-900/30 border border-blue-500/20 space-y-2">
              <div className="flex items-center space-x-2 text-cyan-300 font-semibold text-xs uppercase tracking-wider">
                <Sparkles className="w-4 h-4" />
                <span>Plain-Language Synthesis</span>
              </div>
              <p className="text-sm text-slate-200 leading-relaxed font-sans">
                {explanation.plain_language_explanation}
              </p>
              <div className="pt-2 flex items-center space-x-2 text-[11px] text-slate-400 italic">
                <Info className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" />
                <span>
                  Feature values indicate statistical influence on the machine learning model's prediction score, not verified external causality.
                </span>
              </div>
            </div>

            {/* Navigation Tabs */}
            <div className="flex items-center space-x-2 border-b border-white/10 pb-2">
              <button
                onClick={() => setActiveTab('overview')}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  activeTab === 'overview'
                    ? 'bg-blue-600/30 text-cyan-300 border border-blue-500/40 shadow-[0_0_10px_rgba(6,182,212,0.2)]'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Top 5 Contributing Features
              </button>
              <button
                onClick={() => setActiveTab('features')}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  activeTab === 'features'
                    ? 'bg-blue-600/30 text-cyan-300 border border-blue-500/40 shadow-[0_0_10px_rgba(6,182,212,0.2)]'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Positive vs Negative Influences
              </button>
              <button
                onClick={() => setActiveTab('shap')}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  activeTab === 'shap'
                    ? 'bg-blue-600/30 text-cyan-300 border border-blue-500/40 shadow-[0_0_10px_rgba(6,182,212,0.2)]'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                SHAP Impact Chart
              </button>
            </div>

            {/* Tab 1: Top 5 Contributing Features Table */}
            {activeTab === 'overview' && (
              <div className="space-y-4">
                <div className="overflow-x-auto rounded-2xl border border-white/10">
                  <table className="w-full text-left text-xs text-slate-300">
                    <thead className="bg-white/[0.04] text-slate-400 uppercase text-[10px] tracking-wider border-b border-white/10">
                      <tr>
                        <th className="py-3 px-4">Feature Name</th>
                        <th className="py-3 px-4">Observed Value</th>
                        <th className="py-3 px-4">SHAP Contribution</th>
                        <th className="py-3 px-4">Directional Impact</th>
                        <th className="py-3 px-4">Model Interpretation</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 font-mono">
                      {(explanation.top_contributing_features || []).map((feat, idx) => (
                        <tr key={idx} className="hover:bg-white/[0.02] transition-colors">
                          <td className="py-3 px-4 font-bold text-white font-sans">{feat.feature}</td>
                          <td className="py-3 px-4 text-cyan-300">{String(feat.feature_value ?? 'N/A')}</td>
                          <td className={`py-3 px-4 font-bold ${feat.contribution > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                            {feat.contribution > 0 ? `+${feat.contribution}` : feat.contribution}
                          </td>
                          <td className="py-3 px-4 font-sans">
                            <span className={`inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                              feat.contribution > 0 
                                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' 
                                : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                            }`}>
                              {feat.contribution > 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                              <span>{feat.contribution > 0 ? 'Pushes toward Fraud' : 'Pushes toward Legitimate'}</span>
                            </span>
                          </td>
                          <td className="py-3 px-4 font-sans text-slate-300 text-xs">
                            {feat.influence}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Tab 2: Separate Positive and Negative Contributions */}
            {activeTab === 'features' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Positive (Risk-Elevating) Contributions */}
                <div className="p-4 rounded-2xl bg-rose-950/20 border border-rose-500/20 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2 text-rose-300 font-semibold text-xs uppercase tracking-wider">
                      <TrendingUp className="w-4 h-4 text-rose-400" />
                      <span>Positive Contributions (Push Toward Fraud)</span>
                    </div>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 font-semibold">
                      {explanation.positive_contributions?.length || 0} features
                    </span>
                  </div>

                  {explanation.positive_contributions?.length > 0 ? (
                    <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                      {explanation.positive_contributions.map((pos, i) => (
                        <div key={i} className="flex items-center justify-between p-2.5 rounded-xl bg-white/[0.03] border border-white/5 text-xs">
                          <div>
                            <span className="font-semibold text-white">{pos.feature}</span>
                            <span className="text-slate-400 ml-2 font-mono">val: {String(pos.feature_value ?? 'N/A')}</span>
                          </div>
                          <span className="font-mono font-bold text-rose-400">+{pos.contribution}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 italic py-4 text-center">No features significantly elevated fraud risk.</p>
                  )}
                </div>

                {/* Negative (Risk-Mitigating) Contributions */}
                <div className="p-4 rounded-2xl bg-emerald-950/20 border border-emerald-500/20 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2 text-emerald-300 font-semibold text-xs uppercase tracking-wider">
                      <TrendingDown className="w-4 h-4 text-emerald-400" />
                      <span>Negative Contributions (Push Toward Legitimate)</span>
                    </div>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-semibold">
                      {explanation.negative_contributions?.length || 0} features
                    </span>
                  </div>

                  {explanation.negative_contributions?.length > 0 ? (
                    <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                      {explanation.negative_contributions.map((neg, i) => (
                        <div key={i} className="flex items-center justify-between p-2.5 rounded-xl bg-white/[0.03] border border-white/5 text-xs">
                          <div>
                            <span className="font-semibold text-white">{neg.feature}</span>
                            <span className="text-slate-400 ml-2 font-mono">val: {String(neg.feature_value ?? 'N/A')}</span>
                          </div>
                          <span className="font-mono font-bold text-emerald-400">{neg.contribution}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 italic py-4 text-center">No features provided mitigating support.</p>
                  )}
                </div>
              </div>
            )}

            {/* Tab 3: Recharts SHAP Impact Waterfall Chart */}
            {activeTab === 'shap' && (
              <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/10 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2 text-cyan-300 font-semibold text-xs uppercase tracking-wider">
                    <Layers className="w-4 h-4" />
                    <span>Top Feature Attributions (SHAP Magnitude)</span>
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono">
                    Baseline: {explanation.base_value}
                  </span>
                </div>

                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={chartData}
                      layout="vertical"
                      margin={{ top: 10, right: 30, left: 60, bottom: 5 }}
                    >
                      <XAxis type="number" stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                      <YAxis dataKey="name" type="category" stroke="#64748b" tick={{ fill: '#e2e8f0', fontSize: 11 }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'rgba(7, 11, 20, 0.95)',
                          borderColor: 'rgba(255,255,255,0.15)',
                          borderRadius: '12px',
                          color: '#fff',
                          fontSize: '11px'
                        }}
                        formatter={(val, name, item) => [
                          `${val > 0 ? '+' : ''}${val} (Value: ${item.payload.value})`,
                          'SHAP Influence'
                        ]}
                      />
                      <ReferenceLine x={0} stroke="#475569" strokeDasharray="3 3" />
                      <Bar dataKey="contribution" radius={[0, 4, 4, 0]}>
                        {chartData.map((entry, index) => (
                          <Cell 
                            key={`cell-${index}`} 
                            fill={entry.isPositive ? '#f43f5e' : '#10b981'} 
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex items-center justify-center space-x-6 text-xs text-slate-400 pt-2">
                  <div className="flex items-center space-x-2">
                    <span className="w-3 h-3 rounded bg-rose-500 inline-block" />
                    <span>Positive SHAP (Elevates Fraud Risk)</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="w-3 h-3 rounded bg-emerald-500 inline-block" />
                    <span>Negative SHAP (Elevates Legitimate Status)</span>
                  </div>
                </div>
              </div>
            )}
          </>
        ) : null}

        {/* Footer */}
        <div className="flex items-center justify-end pt-4 border-t border-white/10 space-x-3">
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold transition-all cursor-pointer"
          >
            Close Inspector
          </button>
        </div>
      </div>
    </div>
  );
}
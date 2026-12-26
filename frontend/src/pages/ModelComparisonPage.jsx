import React, { useState, useEffect } from 'react';
import { 
  GitCompare, 
  Cpu, 
  BarChart2, 
  CheckCircle2, 
  AlertCircle, 
  Layers, 
  Play, 
  Sparkles, 
  Info, 
  ShieldAlert, 
  Sliders, 
  Clock, 
  Target, 
  Activity, 
  TrendingUp,
  FileText
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar
} from 'recharts';
import { getModelComparison, runModelComparison } from '../api';
import LoadingSpinner from '../components/LoadingSpinner';

const METRIC_COLORS = {
  accuracy: '#3B82F6',
  precision: '#06B6D4',
  recall: '#F59E0B',
  f1_score: '#10B981',
  roc_auc: '#8B5CF6',
  pr_auc: '#EC4899'
};

export default function ModelComparisonPage({ setActivePage }) {
  const [datasetType, setDatasetType] = useState('ieee_fraud');
  const [testSplit, setTestSplit] = useState(0.2);
  const [comparisonData, setComparisonData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [training, setTraining] = useState(false);
  const [selectedModelName, setSelectedModelName] = useState(null);
  const [error, setError] = useState(null);

  const fetchComparison = async (type = datasetType) => {
    setLoading(true);
    setError(null);
    try {
      const data = await getModelComparison(type);
      setComparisonData(data);
      const list = Array.isArray(data?.models) ? data.models : (data?.comparison_table || []);
      if (list.length > 0) {
        setSelectedModelName(list[0].algorithm);
      }
    } catch (err) {
      console.error('Error fetching model comparison:', err);
      setError('Failed to fetch benchmark comparison data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComparison(datasetType);
  }, [datasetType]);

  const handleRunComparison = async () => {
    setTraining(true);
    setError(null);
    try {
      const result = await runModelComparison(datasetType, testSplit);
      setComparisonData(result);
      const list = Array.isArray(result?.models) ? result.models : (result?.comparison_table || []);
      if (list.length > 0) {
        setSelectedModelName(list[0].algorithm);
      }
    } catch (err) {
      console.error('Error running model comparison:', err);
      setError(err?.response?.data?.detail || 'Error running comparative model training.');
    } finally {
      setTraining(false);
    }
  };

  const modelList = Array.isArray(comparisonData?.models) 
    ? comparisonData.models 
    : (comparisonData?.comparison_table || (comparisonData?.models ? Object.values(comparisonData.models) : []));

  const selectedModel = modelList.find(m => m.algorithm === selectedModelName) || modelList[0];

  const toPct = (val) => {
    if (val === undefined || val === null) return 0;
    return val <= 1.0 ? +(val * 100).toFixed(1) : +val.toFixed(1);
  };

  // Prepare chart data for multi-metric comparison
  const chartData = modelList.map(m => ({
    name: m.algorithm,
    Accuracy: toPct(m.accuracy),
    Precision: toPct(m.precision),
    Recall: toPct(m.recall),
    'F1 Score': toPct(m.f1_score),
    'ROC-AUC': toPct(m.roc_auc),
    'PR-AUC': toPct(m.pr_auc),
  }));

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="glass-card p-6 rounded-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-4 border border-white/[0.08] relative overflow-hidden">
        <div className="absolute -top-12 -right-12 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-cyan-400 uppercase tracking-wider mb-1">
            <GitCompare className="w-4 h-4" />
            <span>Multi-Model Benchmarking</span>
          </div>
          <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight">
            Machine Learning Model Comparison
          </h2>
          <p className="text-xs md:text-sm text-slate-400 max-w-2xl mt-1">
            Benchmarking <strong className="text-slate-200">Logistic Regression, Random Forest, XGBoost</strong> and <strong className="text-slate-200">Isolation Forest</strong> on identical stratified test partitions for objective, reproducible performance evaluation.
          </p>
        </div>

        {/* Controls */}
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
              IEEE-CIS Fraud
            </button>
            <button
              onClick={() => setDatasetType('paysim')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                datasetType === 'paysim'
                  ? 'bg-blue-600 text-white shadow-[0_0_12px_rgba(59,130,246,0.5)]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              PaySim Mobile
            </button>
          </div>

          <div className="flex items-center space-x-2 bg-white/[0.04] px-3 py-1.5 rounded-xl border border-white/[0.08]">
            <Sliders className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-xs text-slate-300">Test Split:</span>
            <select
              value={testSplit}
              onChange={(e) => setTestSplit(parseFloat(e.target.value))}
              className="bg-transparent text-xs text-white font-semibold focus:outline-none cursor-pointer"
            >
              <option value={0.15} className="bg-slate-900">15%</option>
              <option value={0.20} className="bg-slate-900">20% (Default)</option>
              <option value={0.25} className="bg-slate-900">25%</option>
              <option value={0.30} className="bg-slate-900">30%</option>
            </select>
          </div>

          <button
            onClick={handleRunComparison}
            disabled={training}
            className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-semibold shadow-[0_0_15px_rgba(59,130,246,0.35)] transition-all cursor-pointer disabled:opacity-50"
          >
            {training ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Training 4 Models...</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Re-train & Compare</span>
              </>
            )}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <LoadingSpinner message="Calculating stratified multi-model evaluation metrics..." />
      ) : (
        <>
          {/* Key Metric Highlights / Winner Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="glass-card p-4 rounded-xl border border-white/[0.08]">
              <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Top Precision</div>
              <div className="text-lg md:text-xl font-bold text-cyan-400 mt-1">
                {comparisonData?.comparison_table ? (
                  `${Math.max(...comparisonData.comparison_table.map(m => m.precision * 100)).toFixed(1)}%`
                ) : '—'}
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">Minimizes False Flagging</div>
            </div>

            <div className="glass-card p-4 rounded-xl border border-white/[0.08]">
              <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Top Recall</div>
              <div className="text-lg md:text-xl font-bold text-amber-400 mt-1">
                {comparisonData?.comparison_table ? (
                  `${Math.max(...comparisonData.comparison_table.map(m => m.recall * 100)).toFixed(1)}%`
                ) : '—'}
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">Catches Maximum Fraud</div>
            </div>

            <div className="glass-card p-4 rounded-xl border border-white/[0.08]">
              <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Top PR-AUC Score</div>
              <div className="text-lg md:text-xl font-bold text-pink-400 mt-1">
                {comparisonData?.comparison_table ? (
                  `${Math.max(...comparisonData.comparison_table.map(m => m.pr_auc * 100)).toFixed(1)}%`
                ) : '—'}
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">Imbalance Gold Standard</div>
            </div>

            <div className="glass-card p-4 rounded-xl border border-white/[0.08]">
              <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Test Sample Count</div>
              <div className="text-lg md:text-xl font-bold text-white mt-1">
                {comparisonData?.test_samples ? `${comparisonData.test_samples.toLocaleString()} txns` : '—'}
              </div>
              <div className="text-[10px] text-emerald-400 mt-0.5">Identical Stratified Split</div>
            </div>
          </div>

          {/* Model Performance Comparison Table */}
          <div className="glass-card rounded-2xl border border-white/[0.08] overflow-hidden">
            <div className="p-4 md:p-5 border-b border-white/[0.08] flex items-center justify-between">
              <div>
                <h3 className="text-sm md:text-base font-bold text-white">Model Performance Benchmarks</h3>
                <p className="text-xs text-slate-400">All models evaluated on the identical test split with fixed seed</p>
              </div>
              <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-1 rounded bg-blue-500/10 text-blue-300 border border-blue-500/20">
                Stratified Cross-Evaluation
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-white/[0.03] text-slate-400 border-b border-white/[0.08] uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Algorithm</th>
                    <th className="py-3 px-4 font-semibold">Type</th>
                    <th className="py-3 px-4 font-semibold text-right">Accuracy</th>
                    <th className="py-3 px-4 font-semibold text-right">Precision</th>
                    <th className="py-3 px-4 font-semibold text-right">Recall</th>
                    <th className="py-3 px-4 font-semibold text-right">F1-Score</th>
                    <th className="py-3 px-4 font-semibold text-right">ROC-AUC</th>
                    <th className="py-3 px-4 font-semibold text-right">PR-AUC</th>
                    <th className="py-3 px-4 font-semibold text-right">Training Time</th>
                    <th className="py-3 px-4 font-semibold text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {modelList.map((m) => {
                    const isSelected = selectedModelName === m.algorithm;
                    return (
                      <tr 
                        key={m.algorithm}
                        onClick={() => setSelectedModelName(m.algorithm)}
                        className={`transition-colors cursor-pointer ${
                          isSelected ? 'bg-blue-600/15' : 'hover:bg-white/[0.02]'
                        }`}
                      >
                        <td className="py-3 px-4 font-bold text-white flex items-center space-x-2">
                          <Cpu className={`w-3.5 h-3.5 ${isSelected ? 'text-cyan-400' : 'text-slate-400'}`} />
                          <span>{m.algorithm}</span>
                          {m.algorithm === 'Random Forest' && (
                            <span className="text-[9px] px-1.5 py-0.2 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">Top Ensemble</span>
                          )}
                          {m.algorithm === 'XGBoost' && (
                            <span className="text-[9px] px-1.5 py-0.2 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">Gradient Boost</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-slate-400">
                          {m.algorithm === 'Isolation Forest' ? 'Unsupervised Anomaly' : 'Supervised Classifier'}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-slate-200">{toPct(m.accuracy)}%</td>
                        <td className="py-3 px-4 text-right font-mono text-cyan-400 font-semibold">{toPct(m.precision)}%</td>
                        <td className="py-3 px-4 text-right font-mono text-amber-400 font-semibold">{toPct(m.recall)}%</td>
                        <td className="py-3 px-4 text-right font-mono text-emerald-400 font-semibold">{toPct(m.f1_score)}%</td>
                        <td className="py-3 px-4 text-right font-mono text-purple-400 font-semibold">{toPct(m.roc_auc)}%</td>
                        <td className="py-3 px-4 text-right font-mono text-pink-400 font-semibold">{toPct(m.pr_auc)}%</td>
                        <td className="py-3 px-4 text-right font-mono text-slate-400">{m.training_time !== undefined ? `${m.training_time.toFixed(3)}s` : '—'}</td>
                        <td className="py-3 px-4 text-center">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedModelName(m.algorithm);
                            }}
                            className={`px-2.5 py-1 rounded-md text-[10px] font-semibold transition-all ${
                              isSelected 
                                ? 'bg-cyan-500 text-slate-900' 
                                : 'bg-white/[0.06] text-slate-300 hover:bg-white/[0.1]'
                            }`}
                          >
                            {isSelected ? 'Selected' : 'Inspect'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Comparative Metrics Chart */}
          <div className="glass-card p-5 rounded-2xl border border-white/[0.08]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="text-sm md:text-base font-bold text-white flex items-center space-x-2">
                  <BarChart2 className="w-4 h-4 text-cyan-400" />
                  <span>Comparative Metric Distribution</span>
                </h3>
                <p className="text-xs text-slate-400">Side-by-side benchmarking of key performance indicators</p>
              </div>
            </div>

            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 20, left: -10, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ffffff0a" />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={11} domain={[0, 100]} tickLine={false} tickFormatter={(v) => `${v}%`} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '0.75rem', fontSize: '11px' }}
                    formatter={(val) => [`${val}%`]}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                  <Bar dataKey="Accuracy" fill={METRIC_COLORS.accuracy} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Precision" fill={METRIC_COLORS.precision} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Recall" fill={METRIC_COLORS.recall} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="F1 Score" fill={METRIC_COLORS.f1_score} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="ROC-AUC" fill={METRIC_COLORS.roc_auc} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="PR-AUC" fill={METRIC_COLORS.pr_auc} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Model Detail Cards: Confusion Matrix & Feature Importances */}
          {selectedModel && (() => {
            let tn = '—', fp = '—', fn = '—', tp = '—';
            const cm = selectedModel.confusion_matrix;
            if (Array.isArray(cm) && cm.length === 2 && Array.isArray(cm[0]) && cm[0].length === 2) {
              tn = cm[0][0];
              fp = cm[0][1];
              fn = cm[1][0];
              tp = cm[1][1];
            } else if (cm && typeof cm === 'object') {
              tn = cm.tn ?? '—';
              fp = cm.fp ?? '—';
              fn = cm.fn ?? '—';
              tp = cm.tp ?? '—';
            }

            let featList = [];
            const fi = selectedModel.feature_importance || selectedModel.feature_importances;
            if (Array.isArray(fi)) {
              featList = fi.map(item => ({
                feature: item.feature,
                pct: (item.importance <= 1.0 ? item.importance * 100 : item.importance).toFixed(1)
              }));
            } else if (fi && typeof fi === 'object') {
              featList = Object.entries(fi).map(([k, v]) => ({
                feature: k,
                pct: (v <= 1.0 ? v * 100 : v).toFixed(1)
              }));
            }

            return (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Confusion Matrix Card */}
                <div className="glass-card p-5 rounded-2xl border border-white/[0.08]">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="text-sm md:text-base font-bold text-white flex items-center space-x-2">
                        <Target className="w-4 h-4 text-amber-400" />
                        <span>Confusion Matrix: {selectedModelName}</span>
                      </h3>
                      <p className="text-xs text-slate-400">Stratified test predictions vs ground-truth labels</p>
                    </div>
                    <span className="text-xs font-mono text-cyan-400">
                      F1: {toPct(selectedModel.f1_score)}%
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 max-w-md mx-auto my-3">
                    <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-center">
                      <div className="text-[10px] uppercase font-bold text-emerald-400">True Negatives (TN)</div>
                      <div className="text-xl md:text-2xl font-bold text-white mt-1">
                        {typeof tn === 'number' ? tn.toLocaleString() : tn}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-1">Correctly identified Legitimate</div>
                    </div>

                    <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-center">
                      <div className="text-[10px] uppercase font-bold text-rose-400">False Positives (FP)</div>
                      <div className="text-xl md:text-2xl font-bold text-white mt-1">
                        {typeof fp === 'number' ? fp.toLocaleString() : fp}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-1">Legitimate flagged as Fraud</div>
                    </div>

                    <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-center">
                      <div className="text-[10px] uppercase font-bold text-amber-400">False Negatives (FN)</div>
                      <div className="text-xl md:text-2xl font-bold text-white mt-1">
                        {typeof fn === 'number' ? fn.toLocaleString() : fn}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-1">Missed Fraud Transactions</div>
                    </div>

                    <div className="p-4 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-center">
                      <div className="text-[10px] uppercase font-bold text-cyan-400">True Positives (TP)</div>
                      <div className="text-xl md:text-2xl font-bold text-white mt-1">
                        {typeof tp === 'number' ? tp.toLocaleString() : tp}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-1">Correctly caught Fraud</div>
                    </div>
                  </div>

                  <div className="mt-4 p-3 rounded-xl bg-white/[0.02] border border-white/[0.05] text-[11px] text-slate-400 flex items-center justify-between">
                    <span>Precision / Recall Balance:</span>
                    <span className="text-white font-mono">
                      Prec: {toPct(selectedModel.precision)}% · Rec: {toPct(selectedModel.recall)}%
                    </span>
                  </div>
                </div>

                {/* Feature Importance Card */}
                <div className="glass-card p-5 rounded-2xl border border-white/[0.08]">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="text-sm md:text-base font-bold text-white flex items-center space-x-2">
                        <Sparkles className="w-4 h-4 text-purple-400" />
                        <span>Feature Importances: {selectedModelName}</span>
                      </h3>
                      <p className="text-xs text-slate-400">Top predictive attributes driving classification decisions</p>
                    </div>
                  </div>

                  {featList.length > 0 ? (
                    <div className="space-y-3">
                      {featList.slice(0, 6).map((item) => (
                        <div key={item.feature} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-mono text-slate-300">{item.feature}</span>
                            <span className="font-mono text-purple-300 font-semibold">{item.pct}%</span>
                          </div>
                          <div className="h-2 w-full bg-white/[0.06] rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-gradient-to-r from-blue-500 to-purple-500 rounded-full transition-all duration-500"
                              style={{ width: `${Math.min(100, Math.max(5, parseFloat(item.pct) * 2.5))}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="h-48 flex flex-col items-center justify-center text-center text-slate-400 text-xs">
                      <Info className="w-6 h-6 mb-2 text-slate-500" />
                      <span>Feature weights not directly represented for this model structure (e.g. Unsupervised Isolation Forest uses isolation path depth).</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {/* Educational Callout Panel */}
          <div className="glass-card p-5 rounded-2xl border border-blue-500/20 bg-gradient-to-r from-blue-950/20 via-indigo-950/20 to-slate-900/40">
            <div className="flex items-start space-x-3">
              <div className="w-8 h-8 rounded-lg bg-blue-500/20 flex items-center justify-center text-cyan-400 shrink-0 mt-0.5">
                <Info className="w-4 h-4" />
              </div>
              <div className="space-y-1 text-xs">
                <h4 className="font-bold text-white text-sm">
                  Educational Insights: Metric Selection for Imbalanced Fraud Detection
                </h4>
                <p className="text-slate-300 leading-relaxed">
                  In fraud detection datasets where fraud occurs in only 2% to 5% of all transactions, standard <strong>Accuracy can be highly misleading</strong> (a naive model predicting non-fraud for 100% of transactions would achieve 98% accuracy while missing all fraud).
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 text-slate-400">
                  <div className="p-2.5 rounded-lg bg-white/[0.03] border border-white/[0.05]">
                    <strong className="text-cyan-300 block mb-0.5">Precision Matters</strong>
                    High precision means flagged transactions are genuinely suspicious, minimizing customer friction and costly false alarms for legitimate users.
                  </div>
                  <div className="p-2.5 rounded-lg bg-white/[0.03] border border-white/[0.05]">
                    <strong className="text-amber-300 block mb-0.5">Recall is Critical</strong>
                    High recall ensures the system intercepts the maximum percentage of fraudulent attempts, reducing unrecovered financial loss.
                  </div>
                  <div className="p-2.5 rounded-lg bg-white/[0.03] border border-white/[0.05]">
                    <strong className="text-pink-300 block mb-0.5">PR-AUC Gold Standard</strong>
                    Precision-Recall AUC measures model reliability under severe class imbalance, rewarding models that keep precision high even as recall expands.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
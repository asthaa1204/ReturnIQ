import React, { useState, useEffect } from 'react';
import { 
  GitFork, 
  Sliders, 
  BarChart3, 
  Table as TableIcon, 
  Sparkles, 
  ArrowRight, 
  TrendingUp, 
  Info,
  HelpCircle,
  Zap,
  Layers
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer 
} from 'recharts';
import { getAssociationRules } from '../api';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

const COLOR_PURPLE = '#8B5CF6';
const COLOR_CYAN = '#06B6D4';

export default function PatternMiningPage({ setActivePage }) {
  const [algorithm, setAlgorithm] = useState('fpgrowth');
  const [minSupport, setMinSupport] = useState(0.015);
  const [minConfidence, setMinConfidence] = useState(0.2);
  const [maxRules, setMaxRules] = useState(25);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchRules = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await getAssociationRules({
        algorithm,
        min_support: parseFloat(minSupport),
        min_confidence: parseFloat(minConfidence),
        max_rules: parseInt(maxRules)
      });
      setData(res);
    } catch (err) {
      console.error(err);
      setError('Failed to extract association rules. Please ensure Online Retail II dataset is cleaned.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRules();
  }, []);

  const handleApplyParams = (e) => {
    e.preventDefault();
    fetchRules();
  };

  if (loading) {
    return <LoadingSpinner message="Mining frequent itemsets and association rules via MLxtend..." />;
  }

  if (error || !data) {
    return (
      <div className="max-w-7xl mx-auto">
        <EmptyState
          title="Pattern Mining Unavailable"
          description={error || "Please upload or generate the Online Retail II dataset."}
          actionLabel="Go to Dataset Management"
          onAction={() => setActivePage('datasets')}
        />
      </div>
    );
  }

  const { summary, rules, chart_data } = data;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Parameters & Algorithm Controls */}
      <div className="glass-card rounded-2xl p-6 space-y-4">
        <form onSubmit={handleApplyParams} className="space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-bold text-white flex items-center space-x-2">
                <Sliders className="w-4 h-4 text-purple-400" />
                <span>Association Rule Mining Configuration</span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Adjust support and confidence thresholds to uncover co-purchasing patterns via MLxtend.
              </p>
            </div>

            <button
              type="submit"
              className="self-start lg:self-auto px-5 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-semibold rounded-xl shadow-[0_0_15px_rgba(139,92,246,0.3)] transition-all cursor-pointer"
            >
              Run Association Mining
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 pt-3 border-t border-white/[0.06]">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Algorithm</label>
              <select
                value={algorithm}
                onChange={(e) => setAlgorithm(e.target.value)}
                className="w-full text-xs font-semibold p-2.5 border border-white/10 rounded-xl bg-[#0F172A] text-white focus:outline-none focus:border-purple-400"
              >
                <option value="fpgrowth">FP-Growth (Frequent Pattern Tree)</option>
                <option value="apriori">Apriori (Candidate Generation)</option>
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-300">Min Support</label>
                <span className="text-[10px] font-mono font-bold text-purple-300 bg-purple-500/15 px-1.5 py-0.5 rounded border border-purple-500/30">
                  {(minSupport * 100).toFixed(1)}%
                </span>
              </div>
              <input
                type="range"
                min="0.005"
                max="0.08"
                step="0.005"
                value={minSupport}
                onChange={(e) => setMinSupport(e.target.value)}
                className="w-full accent-purple-500 cursor-pointer"
              />
              <span className="text-[10px] text-slate-500">Basket frequency threshold</span>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-300">Min Confidence</label>
                <span className="text-[10px] font-mono font-bold text-purple-300 bg-purple-500/15 px-1.5 py-0.5 rounded border border-purple-500/30">
                  {(minConfidence * 100).toFixed(0)}%
                </span>
              </div>
              <input
                type="range"
                min="0.1"
                max="0.8"
                step="0.05"
                value={minConfidence}
                onChange={(e) => setMinConfidence(e.target.value)}
                className="w-full accent-purple-500 cursor-pointer"
              />
              <span className="text-[10px] text-slate-500">Rule conditional probability</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Max Rules Output</label>
              <select
                value={maxRules}
                onChange={(e) => setMaxRules(e.target.value)}
                className="w-full text-xs p-2.5 border border-white/10 rounded-xl bg-[#0F172A] text-white focus:outline-none focus:border-purple-400"
              >
                <option value="15">Top 15 Rules</option>
                <option value="25">Top 25 Rules</option>
                <option value="50">Top 50 Rules</option>
              </select>
            </div>
          </div>
        </form>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card rounded-2xl p-4.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Transactions Mined</span>
          <div className="text-2xl font-bold text-white mt-1 font-mono">
            {summary.total_transactions.toLocaleString()}
          </div>
          <p className="text-[10px] text-slate-400 mt-0.5">{summary.unique_items_analyzed} distinct catalogue items</p>
        </div>

        <div className="glass-card rounded-2xl p-4.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Frequent Itemsets</span>
          <div className="text-2xl font-bold text-purple-400 mt-1 font-mono">
            {summary.frequent_itemsets_count.toLocaleString()}
          </div>
          <p className="text-[10px] text-slate-400 mt-0.5">Satisfied support threshold</p>
        </div>

        <div className="glass-card rounded-2xl p-4.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Strong Rules Discovered</span>
          <div className="text-2xl font-bold text-cyan-400 mt-1 font-mono">
            {rules.length.toLocaleString()}
          </div>
          <p className="text-[10px] text-slate-400 mt-0.5">Filtered by lift &gt; 1.0</p>
        </div>

        <div className="glass-card rounded-2xl p-4.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Active Engine</span>
          <div className="text-xl font-bold text-white mt-1 truncate">
            {summary.algorithm_used}
          </div>
          <p className="text-[10px] text-slate-400 mt-0.5">Scikit-learn compatible MLxtend</p>
        </div>
      </div>

      {/* Top Rules Chart */}
      {chart_data.length > 0 && (
        <div className="glass-card rounded-2xl p-6">
          <h3 className="text-sm font-bold text-white mb-1">Top Rules Ranked by Lift Factor</h3>
          <p className="text-xs text-slate-400 mb-4">
            Lift &gt; 1 indicates strong positive affinity (how much more likely consequent is bought given antecedent).
          </p>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chart_data} margin={{ top: 10, right: 10, left: -10, bottom: 25 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255, 255, 255, 0.05)" />
                <XAxis dataKey="rule" tick={{ fontSize: 9, fill: '#94A3B8' }} interval={0} angle={-15} textAnchor="end" height={45} />
                <YAxis tick={{ fontSize: 10, fill: '#94A3B8' }} />
                <Tooltip 
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const p = payload[0].payload;
                      return (
                        <div className="bg-[#0B1120]/95 backdrop-blur-xl text-white p-2.5 rounded-xl text-xs border border-white/10 shadow-2xl">
                          <div className="font-semibold text-slate-200">{p.rule}</div>
                          <div className="mt-1 font-mono text-[11px] text-purple-300">Lift: {p.lift}x</div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar dataKey="lift" name="Lift Score" fill={COLOR_PURPLE} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Detailed Rules Table */}
      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="p-5 border-b border-white/[0.07] flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-white">Discovered Association Rules Table</h3>
            <p className="text-xs text-slate-400 mt-0.5">Detailed evaluation of Antecedents ➔ Consequents.</p>
          </div>
          <span className="text-xs text-slate-400 font-mono">Showing {rules.length} rules</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-white/[0.03] border-b border-white/[0.07] text-slate-400 font-semibold uppercase text-[10px] tracking-wider">
                <th className="py-3 px-4">Antecedents (If bought)</th>
                <th className="py-3 px-2 text-center"></th>
                <th className="py-3 px-4">Consequents (Also bought)</th>
                <th className="py-3 px-4 text-right">Support</th>
                <th className="py-3 px-4 text-right">Confidence</th>
                <th className="py-3 px-4 text-right font-bold text-purple-400">Lift</th>
                <th className="py-3 px-4 text-right">Leverage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04] font-mono text-[11px] text-slate-300">
              {rules.map((r, i) => (
                <tr key={i} className="hover:bg-white/[0.04] transition-colors">
                  <td className="py-2.5 px-4 font-sans font-medium text-cyan-300 max-w-xs truncate" title={r.antecedents}>
                    {r.antecedents}
                  </td>
                  <td className="py-2.5 px-2 text-center font-bold text-purple-400">➔</td>
                  <td className="py-2.5 px-4 font-sans font-semibold text-purple-300 max-w-xs truncate" title={r.consequents}>
                    {r.consequents}
                  </td>
                  <td className="py-2.5 px-4 text-right text-slate-400">{(r.support * 100).toFixed(2)}%</td>
                  <td className="py-2.5 px-4 text-right text-slate-300">{(r.confidence * 100).toFixed(1)}%</td>
                  <td className="py-2.5 px-4 text-right font-bold text-purple-300 bg-purple-500/10">
                    {r.lift.toFixed(2)}x
                  </td>
                  <td className="py-2.5 px-4 text-right text-slate-500">{r.leverage.toFixed(4)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

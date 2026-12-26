import React, { useState, useEffect } from 'react';
import { 
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, 
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer 
} from 'recharts';
import { 
  ShieldAlert, 
  RotateCcw, 
  TrendingUp, 
  Users, 
  ShoppingBag, 
  AlertCircle,
  Sparkles,
  ArrowRight,
  Package,
  Layers,
  Percent,
  Network,
  Table as TableIcon,
  HelpCircle,
  ExternalLink,
  ChevronRight,
  Activity,
  Zap,
  ArrowUpRight,
  ReceiptText,
  GitCompare,
  Compass,
  Sliders,
  FileCheck2
} from 'lucide-react';
import { getOverviewDashboard, getTransactions, generateSampleDataset, explainTransaction } from '../api';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import AskReturnIQ from '../components/AskReturnIQ';
import ExplainPredictionModal from '../components/ExplainPredictionModal';

// Dark Glassmorphism Color Palette
const COLOR_BLUE = '#3B82F6';
const COLOR_CYAN = '#06B6D4';
const COLOR_PURPLE = '#8B5CF6';
const COLOR_TEAL = '#14B8A6';
const COLOR_AMBER = '#F59E0B';
const COLOR_ROSE = '#F43F5E';

const FRAUD_DONUT_COLORS = [COLOR_CYAN, COLOR_ROSE];
const SEGMENT_DONUT_COLORS = [COLOR_PURPLE, COLOR_CYAN, COLOR_BLUE, COLOR_TEAL, COLOR_AMBER];

export default function OverviewPage({ setActivePage, dateRange, selectedDataset }) {
  const [data, setData] = useState(null);
  const [recentTx, setRecentTx] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [loadingSample, setLoadingSample] = useState(false);
  const [associationViewMode, setAssociationViewMode] = useState('network'); // 'network' | 'table'
  const [hoveredRule, setHoveredRule] = useState(null);

  // Explanation Modal state
  const [explainModalOpen, setExplainModalOpen] = useState(false);
  const [explanationData, setExplanationData] = useState(null);
  const [explanationLoading, setExplanationLoading] = useState(false);
  const [explanationError, setExplanationError] = useState(null);

  const handleOpenExplanation = async (txId) => {
    try {
      setExplainModalOpen(true);
      setExplanationLoading(true);
      setExplanationError(null);
      const res = await explainTransaction(txId, 'Random Forest');
      setExplanationData(res);
    } catch (err) {
      console.error(err);
      setExplanationError(`Could not generate SHAP explanation for transaction #${txId}. Model may need retraining or transaction is outside active fraud dataset.`);
    } finally {
      setExplanationLoading(false);
    }
  };

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      setError(null);
      const [resDashboard, resTx] = await Promise.all([
        getOverviewDashboard(),
        getTransactions({ dataset_type: 'online_retail', page: 1, page_size: 6 }).catch(() => ({ records: [] }))
      ]);
      setData(resDashboard);
      setRecentTx(resTx?.records || []);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch overview analytics. Please ensure the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const handleQuickLoadDemo = async () => {
    try {
      setLoadingSample(true);
      await generateSampleDataset('ieee_fraud');
      await generateSampleDataset('online_retail');
      await fetchDashboard();
    } catch (err) {
      console.error(err);
      alert('Failed to generate sample datasets.');
    } finally {
      setLoadingSample(false);
    }
  };

  if (loading) {
    return <LoadingSpinner message="Aggregating 7 Graph Analyses from Processed Datasets..." />;
  }

  if (error) {
    return (
      <div className="max-w-7xl mx-auto space-y-4">
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm flex items-center space-x-3 backdrop-blur-md">
          <AlertCircle className="w-5 h-5 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      </div>
    );
  }

  const { status, kpis, graphs } = data || {};
  const hasEitherData = status?.has_ieee_fraud || status?.has_online_retail;

  if (!hasEitherData) {
    return (
      <div className="max-w-7xl mx-auto">
        <EmptyState
          title="No Processed Datasets Found"
          description="ReturnIQ requires IEEE-CIS Fraud Detection or UCI Online Retail II datasets to populate the 7 analytical graph models. You can upload custom CSV/Excel files or instantly load demonstration datasets."
          secondaryActionLabel="Load Demonstration Datasets (Instant)"
          onSecondaryAction={handleQuickLoadDemo}
          isSecondaryLoading={loadingSample}
          actionLabel="Go to Dataset Management"
          onAction={() => setActivePage('datasets')}
        />
      </div>
    );
  }

  // Formatting helpers
  const totalTx = ((kpis?.total_ieee_transactions || 0) + (kpis?.total_retail_transactions || 0));
  const fraudTx = kpis?.fraud_transactions_count || 0;
  const fraudRate = kpis?.fraud_rate_pct !== undefined ? kpis.fraud_rate_pct : 0;
  const returnIndicators = ((kpis?.total_cancellation_invoices || 0) + (kpis?.total_negative_qty_events || 0));

  // Sparkline data generation based on actual graphs for subtle mini-charts in KPI cards
  const miniTrendData = graphs?.graph2_fraud_over_time?.slice(-6) || [
    { v: 10 }, { v: 15 }, { v: 12 }, { v: 18 }, { v: 14 }, { v: 22 }
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Top Banner if only one dataset is loaded */}
      {(!status?.has_ieee_fraud || !status?.has_online_retail) && (
        <div className="glass-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-blue-500/20 bg-blue-500/[0.04]">
          <div className="flex items-center space-x-3 text-xs text-blue-200 font-medium">
            <Sparkles className="w-4 h-4 text-cyan-400 shrink-0" />
            <span>
              {!status.has_ieee_fraud 
                ? "IEEE-CIS Fraud Detection dataset not uploaded yet. Fraud graphs will display empty states until uploaded."
                : "UCI Online Retail II dataset not uploaded yet. Return, Customer, and Association graphs will display empty states."
              }
            </span>
          </div>
          <button
            onClick={() => setActivePage('datasets')}
            className="text-xs font-semibold text-cyan-400 hover:text-cyan-300 flex items-center space-x-1 shrink-0 cursor-pointer"
          >
            <span>Dataset Hub</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* =========================================================================
          ROW 1: FOUR KPI CARDS (WITH VALUES, DESCRIPTIONS & SUBTLE MINI CHARTS)
         ========================================================================= */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Total Transactions */}
        <div className="glass-card rounded-2xl p-5 relative overflow-hidden group hover:border-blue-500/40 transition-all duration-300">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Transactions</span>
            <div className="p-2 rounded-xl bg-blue-500/10 text-cyan-400 border border-blue-500/20 shadow-[0_0_12px_rgba(6,182,212,0.2)]">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <div>
              <div className="text-2xl lg:text-3xl font-extrabold text-white tracking-tight font-mono">
                {totalTx.toLocaleString()}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                {kpis?.total_ieee_transactions?.toLocaleString()} IEEE · {kpis?.total_retail_transactions?.toLocaleString()} Retail
              </p>
            </div>
            {/* Sparkline */}
            <div className="w-20 h-10 opacity-70 group-hover:opacity-100 transition-opacity">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={miniTrendData}>
                  <defs>
                    <linearGradient id="miniTotalGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={COLOR_CYAN} stopOpacity={0.5} />
                      <stop offset="100%" stopColor={COLOR_CYAN} stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <Area type="monotone" dataKey="fraud_count" stroke={COLOR_CYAN} strokeWidth={2} fill="url(#miniTotalGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* KPI 2: Fraud Transactions */}
        <div className="glass-card rounded-2xl p-5 relative overflow-hidden group hover:border-rose-500/40 transition-all duration-300">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Fraud Transactions</span>
            <div className="p-2 rounded-xl bg-rose-500/10 text-rose-400 border border-rose-500/20 shadow-[0_0_12px_rgba(244,63,94,0.2)]">
              <ShieldAlert className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <div>
              <div className="text-2xl lg:text-3xl font-extrabold text-rose-400 tracking-tight font-mono">
                {fraudTx.toLocaleString()}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Confirmed IEEE-CIS labels
              </p>
            </div>
            {/* Sparkline */}
            <div className="w-20 h-10 opacity-70 group-hover:opacity-100 transition-opacity">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={miniTrendData}>
                  <defs>
                    <linearGradient id="miniFraudGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={COLOR_ROSE} stopOpacity={0.5} />
                      <stop offset="100%" stopColor={COLOR_ROSE} stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <Area type="monotone" dataKey="fraud_count" stroke={COLOR_ROSE} strokeWidth={2} fill="url(#miniFraudGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* KPI 3: Fraud Rate */}
        <div className="glass-card rounded-2xl p-5 relative overflow-hidden group hover:border-purple-500/40 transition-all duration-300">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Fraud Rate</span>
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20 shadow-[0_0_12px_rgba(139,92,246,0.2)]">
              <Percent className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <div>
              <div className="text-2xl lg:text-3xl font-extrabold text-white tracking-tight font-mono flex items-baseline space-x-1.5">
                <span>{fraudRate}%</span>
                <span className="text-[10px] font-bold text-rose-400 bg-rose-500/15 px-1.5 py-0.5 rounded border border-rose-500/30">
                  Target
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Prevalence across dataset
              </p>
            </div>
            {/* Sparkline */}
            <div className="w-20 h-10 opacity-70 group-hover:opacity-100 transition-opacity">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={miniTrendData}>
                  <defs>
                    <linearGradient id="miniRateGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={COLOR_PURPLE} stopOpacity={0.5} />
                      <stop offset="100%" stopColor={COLOR_PURPLE} stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <Area type="monotone" dataKey="fraud_rate_pct" stroke={COLOR_PURPLE} strokeWidth={2} fill="url(#miniRateGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* KPI 4: Return/Cancellation Indicators */}
        <div className="glass-card rounded-2xl p-5 relative overflow-hidden group hover:border-amber-500/40 transition-all duration-300">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Return Indicators</span>
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 shadow-[0_0_12px_rgba(245,158,11,0.2)]">
              <RotateCcw className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <div>
              <div className="text-2xl lg:text-3xl font-extrabold text-amber-400 tracking-tight font-mono">
                {returnIndicators.toLocaleString()}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                {kpis?.total_cancellation_invoices || 0} 'C' · {kpis?.total_negative_qty_events || 0} Neg Qty
              </p>
            </div>
            {/* Sparkline */}
            <div className="w-20 h-10 opacity-70 group-hover:opacity-100 transition-opacity">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={graphs?.graph3_return_trends?.slice(-6) || miniTrendData}>
                  <defs>
                    <linearGradient id="miniAmberGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={COLOR_AMBER} stopOpacity={0.5} />
                      <stop offset="100%" stopColor={COLOR_AMBER} stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <Area type="monotone" dataKey="cancellation_invoices" stroke={COLOR_AMBER} strokeWidth={2} fill="url(#miniAmberGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          FEATURE SHORTCUT HUB: QUICK ACCESS TO ENHANCED MODULES
         ========================================================================= */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <button
          onClick={() => setActivePage('fraud')}
          className="glass-card p-3.5 rounded-xl border border-white/[0.08] hover:border-cyan-500/40 text-left transition-all cursor-pointer group hover:bg-white/[0.04]"
        >
          <div className="flex items-center justify-between mb-1.5">
            <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-400 group-hover:scale-110 transition-transform">
              <ShieldAlert className="w-4 h-4" />
            </div>
            <ArrowUpRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-cyan-400 transition-colors" />
          </div>
          <div className="text-xs font-bold text-white group-hover:text-cyan-300">Explain Predictions</div>
          <div className="text-[10px] text-slate-400 mt-0.5">SHAP Feature Attribution</div>
        </button>

        <button
          onClick={() => setActivePage('model_comparison')}
          className="glass-card p-3.5 rounded-xl border border-white/[0.08] hover:border-blue-500/40 text-left transition-all cursor-pointer group hover:bg-white/[0.04]"
        >
          <div className="flex items-center justify-between mb-1.5">
            <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400 group-hover:scale-110 transition-transform">
              <GitCompare className="w-4 h-4" />
            </div>
            <ArrowUpRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-blue-400 transition-colors" />
          </div>
          <div className="text-xs font-bold text-white group-hover:text-blue-300">Model Benchmarking</div>
          <div className="text-[10px] text-slate-400 mt-0.5">XGB, RF, LR & IsoForest</div>
        </button>

        <button
          onClick={() => setActivePage('heatmap')}
          className="glass-card p-3.5 rounded-xl border border-white/[0.08] hover:border-purple-500/40 text-left transition-all cursor-pointer group hover:bg-white/[0.04]"
        >
          <div className="flex items-center justify-between mb-1.5">
            <div className="p-2 rounded-lg bg-purple-500/10 text-purple-400 group-hover:scale-110 transition-transform">
              <Compass className="w-4 h-4" />
            </div>
            <ArrowUpRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-purple-400 transition-colors" />
          </div>
          <div className="text-xs font-bold text-white group-hover:text-purple-300">Fraud Heatmap</div>
          <div className="text-[10px] text-slate-400 mt-0.5">7×24 Day-Hour Patterns</div>
        </button>

        <button
          onClick={() => setActivePage('whatif')}
          className="glass-card p-3.5 rounded-xl border border-white/[0.08] hover:border-amber-500/40 text-left transition-all cursor-pointer group hover:bg-white/[0.04]"
        >
          <div className="flex items-center justify-between mb-1.5">
            <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400 group-hover:scale-110 transition-transform">
              <Sliders className="w-4 h-4" />
            </div>
            <ArrowUpRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-amber-400 transition-colors" />
          </div>
          <div className="text-xs font-bold text-white group-hover:text-amber-300">What-If Simulator</div>
          <div className="text-[10px] text-slate-400 mt-0.5">Counterfactual Risk Delta</div>
        </button>

        <button
          onClick={() => setActivePage('data_quality')}
          className="glass-card p-3.5 rounded-xl border border-white/[0.08] hover:border-emerald-500/40 text-left transition-all cursor-pointer group hover:bg-white/[0.04]"
        >
          <div className="flex items-center justify-between mb-1.5">
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 group-hover:scale-110 transition-transform">
              <FileCheck2 className="w-4 h-4" />
            </div>
            <ArrowUpRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-emerald-400 transition-colors" />
          </div>
          <div className="text-xs font-bold text-white group-hover:text-emerald-300">Data Quality Audit</div>
          <div className="text-[10px] text-slate-400 mt-0.5">Schema & Null Diagnostics</div>
        </button>
      </section>

      {/* =========================================================================
          INTERACTIVE ANALYTICS INTELLIGENCE: ASK RETURNIQ
         ========================================================================= */}
      <AskReturnIQ 
        onNavigatePage={setActivePage} 
        onExplainTransaction={handleOpenExplanation} 
      />

      {/* =========================================================================
          ROW 2: THREE CHARTS
          - Graph 1: Fraud vs Non-Fraud Distribution (Donut Chart)
          - Graph 2: Fraud Trend Over Time (Area Chart)
          - Graph 3: Fraud by Transaction Category (Bar Chart)
         ========================================================================= */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* GRAPH 1: Fraud vs Non-Fraud Distribution */}
        <div className="glass-card rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] font-bold text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 uppercase tracking-wider px-2 py-0.5 rounded-md">
                Graph 1 · IEEE-CIS
              </span>
              <span className="text-[10px] text-slate-500 font-mono">Target (isFraud)</span>
            </div>
            <h3 className="text-sm font-bold text-white tracking-tight">Fraud vs Non-Fraud Distribution</h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Ratio of verified legitimate records vs fraudulent events.
            </p>
          </div>

          {status?.has_ieee_fraud && graphs?.graph1_fraud_distribution?.length > 0 ? (
            <div className="mt-3">
              <div className="h-56 w-full relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={graphs.graph1_fraud_distribution}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={62}
                      outerRadius={84}
                      paddingAngle={4}
                      stroke="#070B14"
                      strokeWidth={3}
                    >
                      {graphs.graph1_fraud_distribution.map((entry, index) => (
                        <Cell 
                          key={`cell-${index}`} 
                          fill={FRAUD_DONUT_COLORS[index % FRAUD_DONUT_COLORS.length]} 
                        />
                      ))}
                    </Pie>
                    <Tooltip 
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const p = payload[0].payload;
                          return (
                            <div className="bg-[#0B1120]/95 backdrop-blur-xl text-white p-2.5 rounded-xl text-xs border border-white/10 shadow-2xl">
                              <div className="font-semibold text-slate-200">{p.name}</div>
                              <div className="text-cyan-400 font-mono font-bold mt-1">
                                {p.value?.toLocaleString()} records ({p.percentage}%)
                              </div>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Legend 
                      verticalAlign="bottom" 
                      height={32} 
                      iconType="circle"
                      formatter={(val) => <span className="text-[11px] text-slate-300 font-medium">{val}</span>}
                    />
                  </PieChart>
                </ResponsiveContainer>

                {/* Center Counter */}
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none pb-8">
                  <span className="text-[9px] uppercase font-bold text-slate-500 tracking-wider">Total</span>
                  <span className="text-base font-extrabold text-white font-mono">
                    {(kpis?.total_ieee_transactions || 0).toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-3 border-t border-white/[0.06] text-[11px]">
                <div className="flex items-center space-x-1.5">
                  <span className="w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_6px_#22d3ee]"></span>
                  <span className="text-slate-400 truncate">Legitimate: <strong className="text-slate-200 font-mono">{graphs.graph1_fraud_distribution[0]?.percentage}%</strong></span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <span className="w-2 h-2 rounded-full bg-rose-500 shadow-[0_0_6px_#f43f5e]"></span>
                  <span className="text-slate-400 truncate">Fraud: <strong className="text-rose-400 font-mono">{graphs.graph1_fraud_distribution[1]?.percentage}%</strong></span>
                </div>
              </div>
            </div>
          ) : (
            <div className="h-56 mt-3 flex flex-col items-center justify-center text-center p-4 bg-white/[0.02] rounded-xl border border-dashed border-white/10">
              <ShieldAlert className="w-7 h-7 text-slate-600 mb-1.5" />
              <p className="text-xs font-semibold text-slate-400">IEEE-CIS Fraud Dataset Required</p>
            </div>
          )}
        </div>

        {/* GRAPH 2: Fraud Trend Over Time */}
        <div className="glass-card rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] font-bold text-purple-400 bg-purple-500/10 border border-purple-500/20 uppercase tracking-wider px-2 py-0.5 rounded-md">
                Graph 2 · Timeline
              </span>
              <span className="text-[10px] text-slate-500 font-mono">TransactionDT</span>
            </div>
            <h3 className="text-sm font-bold text-white tracking-tight">Fraud Trend Over Time</h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Historical fraud frequency trajectory over sequence timeline.
            </p>
          </div>

          {status?.has_ieee_fraud && graphs?.graph2_fraud_over_time?.length > 0 ? (
            <div className="mt-3">
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={graphs.graph2_fraud_over_time} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="fraudTimeGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={COLOR_PURPLE} stopOpacity={0.45} />
                        <stop offset="95%" stopColor={COLOR_BLUE} stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255, 255, 255, 0.05)" />
                    <XAxis 
                      dataKey="time_label" 
                      tick={{ fontSize: 9, fill: '#94A3B8' }} 
                      axisLine={{ stroke: 'rgba(255,255,255,0.08)' }}
                      tickLine={false}
                    />
                    <YAxis 
                      tick={{ fontSize: 9, fill: '#94A3B8' }} 
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip 
                      content={({ active, payload, label }) => {
                        if (active && payload && payload.length) {
                          const p = payload[0].payload;
                          return (
                            <div className="bg-[#0B1120]/95 backdrop-blur-xl text-white p-2.5 rounded-xl text-xs border border-white/10 shadow-2xl">
                              <div className="font-semibold text-slate-300">{label}</div>
                              <div className="mt-1 space-y-0.5 font-mono text-[11px]">
                                <div className="text-rose-400">Fraud: {p.fraud_count}</div>
                                <div className="text-cyan-300">Volume: {p.total_transactions}</div>
                                <div className="text-purple-300">Rate: {p.fraud_rate_pct}%</div>
                              </div>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="fraud_count" 
                      stroke={COLOR_PURPLE} 
                      strokeWidth={2.5} 
                      fill="url(#fraudTimeGrad)" 
                      dot={{ r: 2.5, fill: COLOR_PURPLE }}
                      activeDot={{ r: 5, strokeWidth: 0, fill: COLOR_CYAN }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-white/[0.06] text-[11px] text-slate-400">
                <span>Checkpoints over timeline</span>
                <span className="text-purple-400 font-mono font-semibold">{graphs.graph2_fraud_over_time.length} Intervals</span>
              </div>
            </div>
          ) : (
            <div className="h-56 mt-3 flex flex-col items-center justify-center text-center p-4 bg-white/[0.02] rounded-xl border border-dashed border-white/10">
              <TrendingUp className="w-7 h-7 text-slate-600 mb-1.5" />
              <p className="text-xs font-semibold text-slate-400">Timeline Data Required</p>
            </div>
          )}
        </div>

        {/* GRAPH 3: Fraud by Transaction Category */}
        <div className="glass-card rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] font-bold text-blue-400 bg-blue-500/10 border border-blue-500/20 uppercase tracking-wider px-2 py-0.5 rounded-md">
                Graph 3 · Category
              </span>
              <span className="text-[10px] text-slate-500 font-mono">ProductCD</span>
            </div>
            <h3 className="text-sm font-bold text-white tracking-tight">Fraud by Transaction Category</h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Transaction product code distribution & fraud frequency.
            </p>
          </div>

          {status?.has_ieee_fraud && graphs?.graph3_category_fraud?.length > 0 ? (
            <div className="mt-3">
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart 
                    data={graphs.graph3_category_fraud} 
                    margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255, 255, 255, 0.05)" />
                    <XAxis 
                      dataKey="code" 
                      tick={{ fontSize: 10, fill: '#94A3B8' }} 
                      axisLine={{ stroke: 'rgba(255,255,255,0.08)' }}
                      tickLine={false}
                    />
                    <YAxis 
                      tick={{ fontSize: 9, fill: '#94A3B8' }} 
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip 
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const p = payload[0].payload;
                          return (
                            <div className="bg-[#0B1120]/95 backdrop-blur-xl text-white p-2.5 rounded-xl text-xs border border-white/10 shadow-2xl">
                              <div className="font-semibold text-slate-200">{p.category}</div>
                              <div className="mt-1 space-y-0.5 font-mono text-[11px]">
                                <div className="text-cyan-300">Total Tx: {p.total_transactions?.toLocaleString()}</div>
                                <div className="text-rose-400">Fraud: {p.fraud_count}</div>
                                <div className="text-purple-300">Rate: {p.fraud_rate_pct}%</div>
                              </div>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Bar 
                      dataKey="total_transactions" 
                      name="Volume" 
                      fill={COLOR_CYAN} 
                      radius={[4, 4, 0, 0]} 
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-white/[0.06] text-[11px] text-slate-400">
                <span>Product code categories</span>
                <span className="text-cyan-400 font-mono font-semibold">{graphs.graph3_category_fraud.length} Codes</span>
              </div>
            </div>
          ) : (
            <div className="h-56 mt-3 flex flex-col items-center justify-center text-center p-4 bg-white/[0.02] rounded-xl border border-dashed border-white/10">
              <Layers className="w-7 h-7 text-slate-600 mb-1.5" />
              <p className="text-xs font-semibold text-slate-400">Category Feature Not Available</p>
            </div>
          )}
        </div>
      </section>

      {/* =========================================================================
          ROW 3: THREE CHARTS
          - Graph 4: Monthly Return/Cancellation Trends (Area Chart)
          - Graph 5: Top Products by Return Indicators (Horizontal Bar)
          - Graph 6: Customer Segmentation (Donut Chart)
         ========================================================================= */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* GRAPH 4: Monthly Return/Cancellation Trends */}
        <div className="glass-card rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 uppercase tracking-wider px-2 py-0.5 rounded-md">
                Graph 4 · Retail II
              </span>
              <span className="text-[10px] text-slate-500 font-mono">Invoice Date</span>
            </div>
            <h3 className="text-sm font-bold text-white tracking-tight">Monthly Return & Cancellation Trends</h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Tracking 'C' cancellation invoices vs negative quantity events.
            </p>
          </div>

          {status?.has_online_retail && graphs?.graph3_return_trends?.length > 0 ? (
            <div className="mt-3">
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={graphs.graph3_return_trends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="amberAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={COLOR_AMBER} stopOpacity={0.4} />
                        <stop offset="95%" stopColor={COLOR_AMBER} stopOpacity={0.0} />
                      </linearGradient>
                      <linearGradient id="tealAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={COLOR_TEAL} stopOpacity={0.4} />
                        <stop offset="95%" stopColor={COLOR_TEAL} stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255, 255, 255, 0.05)" />
                    <XAxis dataKey="period" tick={{ fontSize: 9, fill: '#94A3B8' }} axisLine={{ stroke: 'rgba(255,255,255,0.08)' }} tickLine={false} />
                    <YAxis tick={{ fontSize: 9, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                    <Tooltip 
                      content={({ active, payload, label }) => {
                        if (active && payload && payload.length) {
                          const p = payload[0].payload;
                          return (
                            <div className="bg-[#0B1120]/95 backdrop-blur-xl text-white p-2.5 rounded-xl text-xs border border-white/10 shadow-2xl">
                              <div className="font-semibold text-slate-200">Period: {label}</div>
                              <div className="mt-1 space-y-0.5 font-mono text-[11px]">
                                <div className="text-amber-400">'C' Invoices: {p.cancellation_invoices}</div>
                                <div className="text-teal-400">Negative Qty: {p.negative_qty_events}</div>
                              </div>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Legend verticalAlign="bottom" height={28} iconType="circle" formatter={(val) => <span className="text-[10px] text-slate-400">{val}</span>} />
                    <Area type="monotone" dataKey="cancellation_invoices" name="'C' Invoices" stroke={COLOR_AMBER} strokeWidth={2} fill="url(#amberAreaGrad)" />
                    <Area type="monotone" dataKey="negative_qty_events" name="Neg Qty Events" stroke={COLOR_TEAL} strokeWidth={2} fill="url(#tealAreaGrad)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-white/[0.06] text-[11px] text-slate-400">
                <span>Distinguished return indicators</span>
                <span className="text-amber-400 font-mono font-semibold">{graphs.graph3_return_trends.length} Intervals</span>
              </div>
            </div>
          ) : (
            <div className="h-56 mt-3 flex flex-col items-center justify-center text-center p-4 bg-white/[0.02] rounded-xl border border-dashed border-white/10">
              <RotateCcw className="w-7 h-7 text-slate-600 mb-1.5" />
              <p className="text-xs font-semibold text-slate-400">Online Retail II Dataset Required</p>
            </div>
          )}
        </div>

        {/* GRAPH 5: Top Products by Return Indicators (Horizontal Bar) */}
        <div className="glass-card rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] font-bold text-teal-400 bg-teal-500/10 border border-teal-500/20 uppercase tracking-wider px-2 py-0.5 rounded-md">
                Graph 5 · SKU Level
              </span>
              <span className="text-[10px] text-slate-500 font-mono">StockCode</span>
            </div>
            <h3 className="text-sm font-bold text-white tracking-tight">Top Products by Return Indicators</h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Items with highest negative quantities and cancellations.
            </p>
          </div>

          {status?.has_online_retail && graphs?.graph4_top_products?.length > 0 ? (
            <div className="mt-3">
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart 
                    data={graphs.graph4_top_products.slice(0, 5)} 
                    layout="vertical" 
                    margin={{ top: 5, right: 15, left: 5, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(255, 255, 255, 0.05)" />
                    <XAxis type="number" tick={{ fontSize: 9, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                    <YAxis 
                      dataKey="product_name" 
                      type="category" 
                      width={100} 
                      tick={{ fontSize: 9, fill: '#CBD5E1' }}
                      axisLine={{ stroke: 'rgba(255,255,255,0.08)' }}
                      tickLine={false}
                    />
                    <Tooltip 
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const p = payload[0].payload;
                          return (
                            <div className="bg-[#0B1120]/95 backdrop-blur-xl text-white p-2.5 rounded-xl text-xs border border-white/10 shadow-2xl max-w-xs">
                              <div className="font-semibold text-slate-200">{p.product_name}</div>
                              <div className="mt-1 space-y-0.5 font-mono text-[11px]">
                                <div className="text-teal-400">Indicators: {p.total_indicators}</div>
                                <div className="text-amber-400">Cancellations: {p.cancellations}</div>
                                <div className="text-rose-400">Estimated Lost: £{p.lost_amount?.toLocaleString()}</div>
                              </div>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Bar 
                      dataKey="total_indicators" 
                      name="Indicators" 
                      fill={COLOR_TEAL} 
                      radius={[0, 4, 4, 0]} 
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-white/[0.06] text-[11px] text-slate-400">
                <span>Ranked by frequency</span>
                <button 
                  onClick={() => setActivePage('returns')}
                  className="text-teal-400 hover:text-teal-300 font-semibold inline-flex items-center space-x-1 cursor-pointer"
                >
                  <span>Deep Dive</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          ) : (
            <div className="h-56 mt-3 flex flex-col items-center justify-center text-center p-4 bg-white/[0.02] rounded-xl border border-dashed border-white/10">
              <ShoppingBag className="w-7 h-7 text-slate-600 mb-1.5" />
              <p className="text-xs font-semibold text-slate-400">Product Data Required</p>
            </div>
          )}
        </div>

        {/* GRAPH 6: Customer Segmentation (Donut Chart) */}
        <div className="glass-card rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] font-bold text-purple-400 bg-purple-500/10 border border-purple-500/20 uppercase tracking-wider px-2 py-0.5 rounded-md">
                Graph 6 · RFM K-Means
              </span>
              <span className="text-[10px] text-slate-500 font-mono">k = 4</span>
            </div>
            <h3 className="text-sm font-bold text-white tracking-tight">Customer Segmentation</h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Recency, Frequency, and Monetary behavioural cohorts.
            </p>
          </div>

          {status?.has_online_retail && graphs?.graph6_customer_segmentation?.length > 0 ? (
            <div className="mt-3">
              <div className="h-56 w-full relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={graphs.graph6_customer_segmentation}
                      dataKey="customer_count"
                      nameKey="segment_name"
                      cx="50%"
                      cy="50%"
                      innerRadius={62}
                      outerRadius={84}
                      paddingAngle={4}
                      stroke="#070B14"
                      strokeWidth={3}
                    >
                      {graphs.graph6_customer_segmentation.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={SEGMENT_DONUT_COLORS[index % SEGMENT_DONUT_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const p = payload[0].payload;
                          return (
                            <div className="bg-[#0B1120]/95 backdrop-blur-xl text-white p-2.5 rounded-xl text-xs border border-white/10 shadow-2xl">
                              <div className="font-semibold text-slate-200">{p.segment_name}</div>
                              <div className="mt-1 space-y-0.5 font-mono text-[11px]">
                                <div className="text-purple-300">Cohort: {p.customer_count} ({p.percentage}%)</div>
                                <div className="text-emerald-400">Avg Spend: £{p.avg_monetary}</div>
                                <div className="text-amber-400">Recency: {p.avg_recency}d</div>
                              </div>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Legend 
                      verticalAlign="bottom" 
                      height={32} 
                      iconType="circle"
                      formatter={(val) => <span className="text-[10px] text-slate-300 font-medium">{val}</span>}
                    />
                  </PieChart>
                </ResponsiveContainer>

                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none pb-8">
                  <span className="text-[9px] uppercase font-bold text-slate-500 tracking-wider">Profiles</span>
                  <span className="text-base font-extrabold text-white font-mono">
                    {(kpis?.unique_retail_customers || 0).toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-white/[0.06] text-[11px] text-slate-400">
                <span>Standardized RFM Space</span>
                <button 
                  onClick={() => setActivePage('customers')}
                  className="text-purple-400 hover:text-purple-300 font-semibold inline-flex items-center space-x-1 cursor-pointer"
                >
                  <span>PCA Scatter</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          ) : (
            <div className="h-56 mt-3 flex flex-col items-center justify-center text-center p-4 bg-white/[0.02] rounded-xl border border-dashed border-white/10">
              <Users className="w-7 h-7 text-slate-600 mb-1.5" />
              <p className="text-xs font-semibold text-slate-400">Customer Data Required</p>
            </div>
          )}
        </div>
      </section>

      {/* =========================================================================
          ROW 4:
          - Left (2/3 col): Product Association Analysis (Graph 7)
          - Right (1/3 col): Recent Transactions Table
         ========================================================================= */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* GRAPH 7: Product Association Analysis (2 Cols) */}
        <div className="lg:col-span-2 glass-card rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
              <div>
                <div className="flex items-center space-x-2 mb-1">
                  <span className="text-[10px] font-bold text-purple-400 bg-purple-500/10 border border-purple-500/20 uppercase tracking-wider px-2 py-0.5 rounded-md">
                    Graph 7 · Market Basket
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono">MLxtend (FP-Growth)</span>
                </div>
                <h3 className="text-sm font-bold text-white tracking-tight">Product Association Analysis</h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Frequent co-purchasing item combinations ranked by Lift factor.
                </p>
              </div>

              {/* View Mode Toggle */}
              <div className="inline-flex p-1 bg-white/[0.04] rounded-xl border border-white/[0.08] self-start sm:self-auto">
                <button
                  onClick={() => setAssociationViewMode('network')}
                  className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    associationViewMode === 'network'
                      ? 'bg-blue-600/40 text-cyan-300 border border-blue-500/40 shadow-[0_0_12px_rgba(6,182,212,0.25)]'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Network className="w-3.5 h-3.5" />
                  <span>Network Flow</span>
                </button>
                <button
                  onClick={() => setAssociationViewMode('table')}
                  className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    associationViewMode === 'table'
                      ? 'bg-blue-600/40 text-cyan-300 border border-blue-500/40 shadow-[0_0_12px_rgba(6,182,212,0.25)]'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <TableIcon className="w-3.5 h-3.5" />
                  <span>Rules Matrix</span>
                </button>
              </div>
            </div>

            {status?.has_online_retail && graphs?.graph7_association_rules?.length > 0 ? (
              <div className="mt-3 space-y-4">
                {associationViewMode === 'network' ? (
                  /* Visual Association Network Cards */
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {graphs.graph7_association_rules.slice(0, 4).map((rule, idx) => {
                      const isHovered = hoveredRule === idx;
                      const parts = rule.rule.split('→').map(s => s.trim());
                      const antecedent = parts[0] || rule.rule;
                      const consequent = parts[1] || 'Affinity Item';

                      return (
                        <div
                          key={idx}
                          onMouseEnter={() => setHoveredRule(idx)}
                          onMouseLeave={() => setHoveredRule(null)}
                          className={`p-3.5 rounded-xl border transition-all duration-200 cursor-pointer ${
                            isHovered
                              ? 'bg-white/[0.08] border-cyan-400/50 shadow-[0_0_15px_rgba(6,182,212,0.25)]'
                              : 'bg-white/[0.03] border-white/[0.06] hover:border-white/20'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[11px] mb-2">
                            <span className="text-slate-400 font-mono">Rule #{idx + 1}</span>
                            <span className="px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-300 border border-purple-500/30 font-mono font-bold text-[10px]">
                              {rule.lift}x Lift
                            </span>
                          </div>

                          <div className="flex items-center space-x-2 my-2 text-xs">
                            <div className="flex-1 p-2 bg-blue-500/10 border border-blue-500/20 rounded-lg text-cyan-300 font-semibold truncate" title={antecedent}>
                              {antecedent}
                            </div>
                            <ArrowRight className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                            <div className="flex-1 p-2 bg-purple-500/10 border border-purple-500/20 rounded-lg text-purple-300 font-semibold truncate" title={consequent}>
                              {consequent}
                            </div>
                          </div>

                          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/[0.06] text-[10px] text-center font-mono">
                            <div>
                              <span className="text-slate-500 uppercase text-[9px] block">Lift</span>
                              <span className="text-purple-400 font-bold">{rule.lift}x</span>
                            </div>
                            <div>
                              <span className="text-slate-500 uppercase text-[9px] block">Confidence</span>
                              <span className="text-slate-300 font-bold">{rule.confidence_pct}%</span>
                            </div>
                            <div>
                              <span className="text-slate-500 uppercase text-[9px] block">Support</span>
                              <span className="text-slate-300 font-bold">{rule.support_pct}%</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  /* Rules Matrix Table */
                  <div className="overflow-x-auto rounded-xl border border-white/[0.07] bg-white/[0.02]">
                    <table className="w-full text-left text-xs font-sans">
                      <thead className="bg-white/[0.04] text-slate-400 uppercase text-[10px] font-bold tracking-wider border-b border-white/[0.07]">
                        <tr>
                          <th className="py-2.5 px-3">#</th>
                          <th className="py-2.5 px-3">Antecedents</th>
                          <th className="py-2.5 px-3">Consequents</th>
                          <th className="py-2.5 px-3 text-right">Support</th>
                          <th className="py-2.5 px-3 text-right">Confidence</th>
                          <th className="py-2.5 px-3 text-right">Lift</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.05] text-slate-300 font-mono text-[11px]">
                        {graphs.graph7_association_rules.map((rule, idx) => {
                          const parts = rule.rule.split('→').map(s => s.trim());
                          return (
                            <tr key={idx} className="hover:bg-white/[0.04] transition-colors">
                              <td className="py-2 px-3 text-slate-500">{idx + 1}</td>
                              <td className="py-2 px-3 text-cyan-300 max-w-[120px] truncate">{parts[0]}</td>
                              <td className="py-2 px-3 text-purple-300 max-w-[120px] truncate">{parts[1]}</td>
                              <td className="py-2 px-3 text-right text-slate-400">{rule.support_pct}%</td>
                              <td className="py-2 px-3 text-right text-slate-200">{rule.confidence_pct}%</td>
                              <td className="py-2 px-3 text-right font-bold text-purple-400">{rule.lift}x</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ) : (
              <div className="h-44 mt-3 flex flex-col items-center justify-center text-center p-4 bg-white/[0.02] rounded-xl border border-dashed border-white/10">
                <GitFork className="w-7 h-7 text-slate-600 mb-1.5" />
                <p className="text-xs font-semibold text-slate-400">Online Retail II Dataset Required</p>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-white/[0.06] text-[11px] text-slate-400 mt-3">
            <span>Lift factor &gt; 1 indicates positive buying affinity</span>
            <button 
              onClick={() => setActivePage('patterns')}
              className="text-purple-400 hover:text-purple-300 font-semibold inline-flex items-center space-x-1 cursor-pointer"
            >
              <span>Pattern Studio</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Recent Transactions Table (1 Col) */}
        <div className="glass-card rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] font-bold text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 uppercase tracking-wider px-2 py-0.5 rounded-md">
                Live Feed
              </span>
              <button 
                onClick={() => setActivePage('transactions')}
                className="text-[10px] text-cyan-400 hover:text-cyan-300 flex items-center space-x-1 font-semibold cursor-pointer"
              >
                <span>View All</span>
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>
            <h3 className="text-sm font-bold text-white tracking-tight">Recent Transactions</h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Latest recorded orders and indicator events.
            </p>
          </div>

          <div className="my-3 overflow-y-auto max-h-[260px] space-y-2 pr-1">
            {recentTx.length > 0 ? (
              recentTx.map((tx, idx) => {
                const isCancellation = tx.is_cancellation === true || tx.is_cancellation === "True";
                const isNegative = tx.is_negative_qty === true || tx.is_negative_qty === "True";

                return (
                  <div 
                    key={idx}
                    onClick={() => setActivePage('transactions')}
                    className="p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06] hover:bg-white/[0.07] hover:border-blue-500/30 transition-all cursor-pointer flex items-center justify-between"
                  >
                    <div className="min-w-0 pr-2">
                      <div className="flex items-center space-x-2">
                        <span className="font-mono font-bold text-xs text-white truncate">
                          {tx.Invoice || tx.TransactionID || `#${idx + 1}`}
                        </span>
                        {isCancellation ? (
                          <span className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                            'C' Cancel
                          </span>
                        ) : isNegative ? (
                          <span className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-rose-500/15 text-rose-300 border border-rose-500/30">
                            Neg Qty
                          </span>
                        ) : (
                          <span className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                            Standard
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-slate-400 truncate mt-0.5 font-sans">
                        {tx.Description || tx.ProductCD || tx.Country || 'Retail Purchase'}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="font-mono font-bold text-xs text-slate-200">
                        {tx.TotalAmount ? `£${Number(tx.TotalAmount).toFixed(2)}` : (tx.TransactionAmt ? `$${tx.TransactionAmt}` : '—')}
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono">
                        {tx.Country || 'UK'}
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="py-10 text-center text-slate-500 text-xs">
                No recent transactions loaded.
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between text-[11px] text-slate-400">
            <span>Verified database logs</span>
            <span className="text-cyan-400 font-mono font-semibold">{recentTx.length} Records</span>
          </div>
        </div>
      </section>

      {/* Explain Prediction Modal */}
      <ExplainPredictionModal
        isOpen={explainModalOpen}
        onClose={() => setExplainModalOpen(false)}
        explanation={explanationData}
        loading={explanationLoading}
        error={explanationError}
      />
    </div>
  );
}

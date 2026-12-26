import React, { useState, useEffect } from 'react';
import { 
  RotateCcw, 
  TrendingDown, 
  AlertCircle, 
  Package, 
  HelpCircle,
  Calendar,
  Layers,
  ArrowUpRight,
  Globe
} from 'lucide-react';
import { 
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, 
  Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell 
} from 'recharts';
import { getReturnAnalysis } from '../api';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

const COLOR_CYAN = '#06B6D4';
const COLOR_AMBER = '#F59E0B';
const COLOR_ROSE = '#F43F5E';
const COLOR_TEAL = '#14B8A6';
const COLOR_PURPLE = '#8B5CF6';

const INDICATOR_COLORS = [COLOR_CYAN, COLOR_AMBER, COLOR_ROSE];

export default function ReturnAnalysisPage({ setActivePage }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchReturns = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await getReturnAnalysis();
        setData(res);
      } catch (err) {
        console.error(err);
        setError('Cleaned Online Retail II dataset not found. Please upload or generate the dataset in Dataset Management.');
      } finally {
        setLoading(false);
      }
    };
    fetchReturns();
  }, []);

  if (loading) {
    return <LoadingSpinner message="Calculating return patterns and cancellation indicators..." />;
  }

  if (error || !data) {
    return (
      <div className="max-w-7xl mx-auto">
        <EmptyState
          title="Return Analysis Unavailable"
          description={error || "Please upload or generate the Online Retail II dataset."}
          actionLabel="Go to Dataset Management"
          onAction={() => setActivePage('datasets')}
        />
      </div>
    );
  }

  const { summary, indicator_breakdown, top_products, monthly_trends, country_analysis } = data;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Methodological Guidance Banner */}
      <div className="glass-card rounded-2xl p-5 border-l-4 border-l-amber-400 flex items-start space-x-3.5 bg-amber-500/[0.03]">
        <HelpCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
        <div className="text-xs text-slate-300 space-y-1">
          <div className="font-bold text-white">Crucial Data Mining Distinction: Inferred Indicators vs Verified Returns</div>
          <p className="text-slate-400 leading-relaxed">
            In historical retail data like UCI Online Retail II, negative quantities and invoices with 'C' prefixes indicate order cancellations, stock write-downs, or administrative corrections. 
            <strong className="text-amber-300"> {summary.verified_return_caveat}</strong>
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card rounded-2xl p-5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Analyzed Orders</span>
          <div className="text-2xl font-bold text-white mt-1 font-mono">
            {summary.total_records.toLocaleString()}
          </div>
          <p className="text-[10px] text-slate-400 mt-0.5">Across {summary.total_invoices.toLocaleString()} unique invoices</p>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Cancellation Invoices ('C')</span>
          <div className="text-2xl font-bold text-amber-400 mt-1 font-mono">
            {summary.cancellation_invoice_count.toLocaleString()}
          </div>
          <p className="text-[10px] text-slate-400 mt-0.5">{summary.cancellation_rate_pct}% of total records</p>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Negative Qty Events</span>
          <div className="text-2xl font-bold text-rose-400 mt-1 font-mono">
            {summary.negative_qty_count.toLocaleString()}
          </div>
          <p className="text-[10px] text-slate-400 mt-0.5">{summary.negative_qty_rate_pct}% of total records</p>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Inferred Deductions</span>
          <div className="text-2xl font-bold text-emerald-400 mt-1 font-mono">
            £{summary.total_inferred_deductions.toLocaleString()}
          </div>
          <p className="text-[10px] text-slate-400 mt-0.5">Gross revenue: £{summary.total_gross_revenue.toLocaleString()}</p>
        </div>
      </div>

      {/* Row: Indicator Breakdown & Monthly Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Indicator Types Breakdown Card */}
        <div className="glass-card rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-white">Transaction Status Classification</h3>
            <p className="text-xs text-slate-400 mt-0.5">Categorization of retail records by indicator type.</p>
          </div>

          <div className="h-52 w-full my-3">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={indicator_breakdown}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={76}
                  paddingAngle={4}
                  stroke="#070B14"
                  strokeWidth={3}
                >
                  {indicator_breakdown.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={INDICATOR_COLORS[index % INDICATOR_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const p = payload[0].payload;
                      return (
                        <div className="bg-[#0B1120]/95 backdrop-blur-xl text-white p-2.5 rounded-xl text-xs border border-white/10 shadow-2xl">
                          <div className="font-semibold text-slate-200">{p.name}</div>
                          <div className="text-cyan-400 font-mono font-bold mt-0.5">{p.count?.toLocaleString()} records</div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-2">
            {indicator_breakdown.map((ind, idx) => (
              <div key={idx} className="flex items-center justify-between text-xs p-2 rounded-xl bg-white/[0.03] border border-white/[0.05]">
                <div className="flex items-center space-x-2">
                  <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: INDICATOR_COLORS[idx] }}></div>
                  <span className="font-semibold text-slate-300">{ind.name}</span>
                </div>
                <span className="font-mono font-bold text-white">{ind.count.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Monthly Trend Chart */}
        <div className="glass-card rounded-2xl p-6 lg:col-span-2 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-white">Monthly Cancellation & Negative Qty Trajectory</h3>
            <p className="text-xs text-slate-400 mt-0.5">Tracking indicator fluctuations across invoice timeline.</p>
          </div>

          <div className="h-64 w-full my-3">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthly_trends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="retCancelGrad2" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={COLOR_AMBER} stopOpacity={0.4} />
                    <stop offset="95%" stopColor={COLOR_AMBER} stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="retNegGrad2" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={COLOR_ROSE} stopOpacity={0.35} />
                    <stop offset="95%" stopColor={COLOR_ROSE} stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255, 255, 255, 0.05)" />
                <XAxis dataKey="YearMonth" tick={{ fontSize: 9, fill: '#94A3B8' }} axisLine={{ stroke: 'rgba(255,255,255,0.08)' }} tickLine={false} />
                <YAxis tick={{ fontSize: 9, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <Tooltip 
                  content={({ active, payload, label }) => {
                    if (active && payload && payload.length) {
                      const p = payload[0].payload;
                      return (
                        <div className="bg-[#0B1120]/95 backdrop-blur-xl text-white p-2.5 rounded-xl text-xs border border-white/10 shadow-2xl">
                          <div className="font-semibold text-slate-200">Period: {label}</div>
                          <div className="mt-1 space-y-0.5 font-mono text-[11px]">
                            <div className="text-amber-400">Cancellations: {p.cancellation_invoices}</div>
                            <div className="text-rose-400">Negative Qty: {p.negative_qty_events}</div>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Legend verticalAlign="bottom" height={28} iconType="circle" formatter={(val) => <span className="text-[10px] text-slate-300">{val}</span>} />
                <Area type="monotone" dataKey="cancellation_invoices" name="Cancellation Invoices ('C')" stroke={COLOR_AMBER} strokeWidth={2.5} fill="url(#retCancelGrad2)" />
                <Area type="monotone" dataKey="negative_qty_events" name="Negative Qty Events" stroke={COLOR_ROSE} strokeWidth={2.5} fill="url(#retNegGrad2)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="text-[11px] text-slate-400 bg-white/[0.02] p-2.5 rounded-xl border border-white/[0.06] flex items-center justify-between">
            <span>Observation: Cancellation spikes typically correlate with seasonal retail sale volume or holiday return periods.</span>
            <span className="font-semibold text-cyan-400 font-mono">{monthly_trends?.length || 0} Periods</span>
          </div>
        </div>
      </div>

      {/* Row: Country Breakdown & Top Problematic Products */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Country-wise Cancellation Rates */}
        {country_analysis && country_analysis.length > 0 && (
          <div className="glass-card rounded-2xl p-6 flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                <Globe className="w-4 h-4 text-cyan-400" />
                <span>International Cancellation Rates</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">Top markets by volume with cancellation percentage.</p>
            </div>

            <div className="h-64 w-full my-3">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={country_analysis.slice(0, 6)} margin={{ top: 5, right: 10, left: -20, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255, 255, 255, 0.05)" />
                  <XAxis dataKey="Country" tick={{ fontSize: 9, fill: '#94A3B8' }} angle={-20} textAnchor="end" height={35} />
                  <YAxis tick={{ fontSize: 9, fill: '#94A3B8' }} />
                  <Tooltip 
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const p = payload[0].payload;
                        return (
                          <div className="bg-[#0B1120]/95 backdrop-blur-xl text-white p-2.5 rounded-xl text-xs border border-white/10 shadow-2xl">
                            <div className="font-semibold text-slate-200">{p.Country}</div>
                            <div className="mt-1 space-y-0.5 font-mono text-[11px]">
                              <div className="text-cyan-300">Orders: {p.total_transactions}</div>
                              <div className="text-amber-400">Cancel Rate: {p.cancellation_rate_pct}%</div>
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar dataKey="total_transactions" name="Transactions" fill={COLOR_CYAN} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="text-[11px] text-slate-400 text-center">
              Evaluated across top international shipping destinations
            </div>
          </div>
        )}

        {/* Top Problematic Products Table */}
        <div className={`glass-card rounded-2xl p-6 space-y-4 ${country_analysis?.length > 0 ? 'lg:col-span-2' : 'lg:col-span-3'}`}>
          <div>
            <h3 className="text-sm font-bold text-white">Catalogue Items by Return & Cancellation Indicators</h3>
            <p className="text-xs text-slate-400 mt-0.5">Ranked by aggregate cancellation and negative quantity adjustments.</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-white/[0.03] border-b border-white/[0.07] text-slate-400 font-semibold uppercase text-[10px] tracking-wider">
                  <th className="py-2.5 px-3">SKU</th>
                  <th className="py-2.5 px-3">Product Description</th>
                  <th className="py-2.5 px-3 text-center">Cancellations ('C')</th>
                  <th className="py-2.5 px-3 text-center">Negative Qty Records</th>
                  <th className="py-2.5 px-3 text-right">Lost Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04] font-mono text-[11px] text-slate-300">
                {top_products.slice(0, 7).map((p, i) => (
                  <tr key={i} className="hover:bg-white/[0.04] transition-colors">
                    <td className="py-2.5 px-3 font-semibold text-cyan-400">{p.StockCode}</td>
                    <td className="py-2.5 px-3 font-sans font-medium text-slate-200 max-w-xs truncate" title={p.Description}>{p.Description}</td>
                    <td className="py-2.5 px-3 text-center text-amber-400 font-bold">{p.cancellation_count}</td>
                    <td className="py-2.5 px-3 text-center text-rose-400 font-bold">{p.negative_qty_records}</td>
                    <td className="py-2.5 px-3 text-right font-bold text-rose-400">£{p.inferred_lost_amount?.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

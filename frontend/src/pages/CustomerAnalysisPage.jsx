import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Crown, 
  Sparkles, 
  AlertTriangle, 
  Layers, 
  DollarSign, 
  Calendar, 
  ShoppingBag,
  HelpCircle,
  Sliders
} from 'lucide-react';
import { 
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend,
  ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, ZAxis 
} from 'recharts';
import { getCustomerSegmentation } from '../api';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

const COLOR_CYAN = '#06B6D4';
const COLOR_BLUE = '#3B82F6';
const COLOR_PURPLE = '#8B5CF6';
const COLOR_TEAL = '#14B8A6';
const COLOR_AMBER = '#F59E0B';
const COLOR_ROSE = '#F43F5E';

const SEGMENT_COLORS = [COLOR_PURPLE, COLOR_CYAN, COLOR_BLUE, COLOR_TEAL, COLOR_AMBER, COLOR_ROSE];

export default function CustomerAnalysisPage({ setActivePage }) {
  const [nClusters, setNClusters] = useState(4);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchSegmentation = async (k) => {
    try {
      setLoading(true);
      setError(null);
      const res = await getCustomerSegmentation(k || nClusters);
      setData(res);
    } catch (err) {
      console.error(err);
      setError('Cleaned Online Retail II dataset not found. Please upload or generate the dataset in Dataset Management.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSegmentation(nClusters);
  }, [nClusters]);

  if (loading) {
    return <LoadingSpinner message="Calculating RFM scores and executing K-Means clustering..." />;
  }

  if (error || !data) {
    return (
      <div className="max-w-7xl mx-auto">
        <EmptyState
          title="Customer Analysis Unavailable"
          description={error || "Please upload or generate the Online Retail II dataset."}
          actionLabel="Go to Dataset Management"
          onAction={() => setActivePage('datasets')}
        />
      </div>
    );
  }

  const { summary, segments, scatter_points } = data;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Missing ID Policy Banner */}
      <div className="glass-card rounded-2xl p-5 border-l-4 border-l-cyan-400 flex items-start space-x-3.5 bg-blue-500/[0.03]">
        <HelpCircle className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
        <div className="text-xs text-slate-300 leading-relaxed">
          <strong className="text-white font-semibold">Integrity Policy:</strong> {summary.missing_customer_note}
          <div className="mt-1 text-slate-400 font-medium">
            Total unique customers analyzed: <strong className="text-cyan-300 font-mono">{summary.total_unique_customers?.toLocaleString()}</strong> · Guest checkouts excluded: <strong className="text-slate-300 font-mono">{summary.missing_customer_records?.toLocaleString()}</strong>
          </div>
        </div>
      </div>

      {/* Cluster Controller Bar */}
      <div className="glass-card rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-bold text-white flex items-center space-x-2">
            <Sliders className="w-4 h-4 text-cyan-400" />
            <span>K-Means Clustering Hyperparameters</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Segment customers based on normalized Recency, Frequency & Monetary vectors.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <label className="text-xs font-semibold text-slate-300">Cluster Count (k):</label>
          <div className="inline-flex p-1 bg-white/[0.04] rounded-xl border border-white/[0.08]">
            {[3, 4, 5, 6].map((k) => (
              <button
                key={k}
                onClick={() => setNClusters(k)}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  nClusters === k
                    ? 'bg-blue-600/40 text-cyan-300 border border-blue-500/40 shadow-[0_0_12px_rgba(6,182,212,0.25)]'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                k = {k}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card rounded-2xl p-4.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Customer Profiles</span>
          <div className="text-2xl font-bold text-white mt-1 font-mono">
            {summary.total_unique_customers?.toLocaleString()}
          </div>
          <p className="text-[10px] text-slate-400 mt-0.5">Verified customer IDs</p>
        </div>

        <div className="glass-card rounded-2xl p-4.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Customer Spend</span>
          <div className="text-2xl font-bold text-emerald-400 mt-1 font-mono">
            £{summary.total_customer_spend?.toLocaleString()}
          </div>
          <p className="text-[10px] text-slate-400 mt-0.5">Aggregated monetary volume</p>
        </div>

        <div className="glass-card rounded-2xl p-4.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Average Spend / Customer</span>
          <div className="text-2xl font-bold text-cyan-400 mt-1 font-mono">
            £{summary.avg_spend_per_customer?.toLocaleString()}
          </div>
          <p className="text-[10px] text-slate-400 mt-0.5">Mean customer lifetime value</p>
        </div>

        <div className="glass-card rounded-2xl p-4.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Generated Clusters</span>
          <div className="text-2xl font-bold text-purple-400 mt-1 font-mono">
            {segments.length} Segments
          </div>
          <p className="text-[10px] text-slate-400 mt-0.5">Distinct behavioural cohorts</p>
        </div>
      </div>

      {/* Row: Segmentation Distribution & 2D Cluster Projection */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Segment Share Pie */}
        <div className="glass-card rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-white">Segment Share Distribution</h3>
            <p className="text-xs text-slate-400 mt-0.5">Proportion of customer base in each cluster cohort.</p>
          </div>

          <div className="h-64 w-full my-4">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={segments}
                  dataKey="customer_count"
                  nameKey="segment_name"
                  cx="50%"
                  cy="50%"
                  outerRadius={84}
                  innerRadius={54}
                  paddingAngle={4}
                  stroke="#070B14"
                  strokeWidth={3}
                  label={({ segment_name, percentage }) => `${percentage}%`}
                >
                  {segments.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={SEGMENT_COLORS[index % SEGMENT_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const p = payload[0].payload;
                      return (
                        <div className="bg-[#0B1120]/95 backdrop-blur-xl text-white p-2.5 rounded-xl text-xs border border-white/10 shadow-2xl">
                          <div className="font-semibold text-slate-200">{p.segment_name}</div>
                          <div className="text-cyan-400 font-mono font-bold mt-1">{p.customer_count} customers ({p.percentage}%)</div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Legend verticalAlign="bottom" height={36} iconType="circle" formatter={(val) => <span className="text-[11px] text-slate-300">{val}</span>} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="text-[11px] text-slate-500 text-center">
            Cluster labels are assigned based on centroid Recency, Frequency, and Monetary scores.
          </div>
        </div>

        {/* 2D PCA Cluster Scatter Plot */}
        <div className="glass-card rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-white">2D Customer Feature Space (PCA Projection)</h3>
            <p className="text-xs text-slate-400 mt-0.5">Visualization of RFM distance between customer clusters.</p>
          </div>

          <div className="h-64 w-full my-4">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 10, right: 20, bottom: 10, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.05)" />
                <XAxis dataKey="pca_x" name="Principal Component 1" tick={{ fontSize: 9, fill: '#94A3B8' }} />
                <YAxis dataKey="pca_y" name="Principal Component 2" tick={{ fontSize: 9, fill: '#94A3B8' }} />
                <ZAxis range={[30, 30]} />
                <Tooltip 
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const p = payload[0].payload;
                      return (
                        <div className="bg-[#0B1120]/95 backdrop-blur-xl text-white p-2.5 rounded-xl shadow-2xl text-xs border border-white/10">
                          <div className="font-semibold text-slate-200">{p.Segment}</div>
                          <div className="mt-1 space-y-0.5 text-[11px] font-mono">
                            <div>Spend: <span className="text-emerald-400 font-bold">£{p.Monetary}</span></div>
                            <div>Recency: <span className="text-amber-400">{p.Recency} days</span></div>
                            <div>Orders: <span className="text-cyan-300">{p.Frequency}</span></div>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Scatter data={scatter_points} fill={COLOR_BLUE}>
                  {scatter_points.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={SEGMENT_COLORS[entry.Cluster % SEGMENT_COLORS.length]} />
                  ))}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </div>

          <div className="text-[11px] text-slate-400 bg-white/[0.02] p-2.5 rounded-xl border border-white/[0.06] text-center">
            PCA projects the 3-dimensional RFM vector into 2 principal components preserving cluster variance.
          </div>
        </div>
      </div>

      {/* Segment Profile Cards */}
      <div className="space-y-4">
        <div>
          <h3 className="text-sm font-bold text-white">Customer Segment Profiles</h3>
          <p className="text-xs text-slate-400">Average behavioral statistics and revenue contributions per cluster.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {segments.map((seg, i) => (
            <div 
              key={i} 
              className="glass-card rounded-2xl p-5 relative overflow-hidden flex flex-col justify-between"
              style={{ borderColor: SEGMENT_COLORS[i % SEGMENT_COLORS.length] + '40' }}
            >
              <div 
                className="absolute top-0 left-0 right-0 h-1"
                style={{ 
                  backgroundColor: SEGMENT_COLORS[i % SEGMENT_COLORS.length],
                  boxShadow: `0 0 10px ${SEGMENT_COLORS[i % SEGMENT_COLORS.length]}`
                }}
              ></div>

              <div>
                <div className="flex items-center justify-between mb-3 mt-1">
                  <span className="font-bold text-sm text-white">{seg.segment_name}</span>
                  <span 
                    className="text-[10px] font-bold px-2 py-0.5 rounded-full border"
                    style={{ 
                      backgroundColor: SEGMENT_COLORS[i % SEGMENT_COLORS.length] + '20',
                      color: SEGMENT_COLORS[i % SEGMENT_COLORS.length],
                      borderColor: SEGMENT_COLORS[i % SEGMENT_COLORS.length] + '40'
                    }}
                  >
                    Cluster {seg.cluster_id}
                  </span>
                </div>

                <div className="text-2xl font-bold text-white font-mono">
                  {seg.customer_count.toLocaleString()}{' '}
                  <span className="text-xs font-medium text-slate-500">({seg.percentage}%)</span>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-white/[0.06] space-y-2 text-xs">
                <div className="flex justify-between text-slate-400">
                  <span className="flex items-center space-x-1">
                    <Calendar className="w-3.5 h-3.5 text-slate-500" />
                    <span>Avg Recency:</span>
                  </span>
                  <strong className="font-mono text-slate-200">{seg.avg_recency_days} days</strong>
                </div>

                <div className="flex justify-between text-slate-400">
                  <span className="flex items-center space-x-1">
                    <ShoppingBag className="w-3.5 h-3.5 text-slate-500" />
                    <span>Avg Frequency:</span>
                  </span>
                  <strong className="font-mono text-slate-200">{seg.avg_frequency_orders} orders</strong>
                </div>

                <div className="flex justify-between text-slate-400">
                  <span className="flex items-center space-x-1">
                    <DollarSign className="w-3.5 h-3.5 text-slate-500" />
                    <span>Avg Spend:</span>
                  </span>
                  <strong className="font-mono text-slate-200">£{seg.avg_monetary_spend}</strong>
                </div>

                <div className="flex justify-between text-slate-400 pt-1 border-t border-white/[0.06]">
                  <span>Segment Value:</span>
                  <strong className="font-mono text-emerald-400 font-bold">£{seg.total_spend?.toLocaleString()}</strong>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
